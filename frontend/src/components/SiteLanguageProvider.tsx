"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type SiteLanguage = "id" | "en" | "zh-CN";
type TranslationLanguage = Exclude<SiteLanguage, "id">;
type Dictionary = Record<string, string>;
type Slot = { source: string; write: (value: string) => void };
type TranslationRecord = { source: string; rendered: string };

const Context = createContext<{ language: SiteLanguage; change: (language: SiteLanguage) => void; busy: boolean }>({
  language: "id", change: () => {}, busy: false,
});
export const useSiteLanguage = () => useContext(Context);

const excluded = "script,style,svg,code,pre,textarea,[contenteditable],.site-language,.request-handoff,.quote-success,[data-no-translate]";
const translatedAttributes = ["placeholder", "title", "aria-label", "alt"];
const feedback = {
  en: { loading: "Translating page…", error: "Translation is temporarily unavailable.", reset: "Back to Indonesian" },
  "zh-CN": { loading: "正在翻译页面…", error: "暂时无法翻译。", reset: "切换回印度尼西亚语" },
};
const dictionaryKey = (text: string) => text.replace(/\s+/gu, " ").trim();

function segments(text: string) {
  const result: string[] = [];
  let offset = 0;
  while (offset < text.length) {
    let end = Math.min(offset + 3000, text.length);
    if (end < text.length) {
      const space = text.lastIndexOf(" ", end);
      if (space > offset + 1500) end = space;
    }
    result.push(text.slice(offset, end));
    offset = end;
  }
  return result;
}

function collectSlots(root: Element, originals: WeakMap<Text, TranslationRecord>, attributes: WeakMap<Element, Map<string, TranslationRecord>>) {
  const slots: Slot[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement || node.parentElement.closest(excluded)) continue;
    const previous = originals.get(node);
    const record = previous?.rendered === node.data ? previous : { source: node.data, rendered: node.data };
    if (!/\p{L}/u.test(record.source)) continue;
    originals.set(node, record);
    slots.push({ source: record.source, write: value => {
      if (node.data !== record.rendered) return;
      if (node.data !== value) node.data = value;
      record.rendered = value;
    } });
  }

  root.querySelectorAll("[placeholder],[title],[aria-label],img[alt]").forEach(node => {
    if (node.closest(excluded) || node.matches("input[type=hidden]")) return;
    const records = attributes.get(node) ?? new Map<string, TranslationRecord>();
    attributes.set(node, records);
    for (const name of translatedAttributes) {
      const value = node.getAttribute(name);
      if (!value?.trim()) continue;
      const previous = records.get(name);
      const record = previous?.rendered === value ? previous : { source: value, rendered: value };
      records.set(name, record);
      slots.push({ source: record.source, write: next => {
        if (node.getAttribute(name) !== record.rendered) return;
        if (node.getAttribute(name) !== next) node.setAttribute(name, next);
        record.rendered = next;
      } });
    }
  });
  return slots;
}

async function translateWithGoogle(language: TranslationLanguage, texts: string[], cache: Map<string, string>, signal: AbortSignal) {
  let offset = 0;
  while (offset < texts.length) {
    const batch: string[] = [];
    let size = 0;
    while (offset < texts.length && batch.length < 60 && size + texts[offset].length <= 12000) {
      const text = texts[offset++];
      batch.push(text);
      size += text.length;
    }
    const response = await fetch("/api/translate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, texts: batch }), signal,
    });
    if (!response.ok) throw new Error("Translation provider unavailable");
    const { translations } = await response.json() as { translations: string[] };
    batch.forEach((source, index) => cache.set(source, translations[index] || source));
  }
}

export default function SiteLanguageProvider({ children, useGoogleTranslation = false }: { children: ReactNode; useGoogleTranslation?: boolean }) {
  const pathname = usePathname();
  const [language, setLanguage] = useState<SiteLanguage>("id");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const originals = useRef(new WeakMap<Text, TranslationRecord>());
  const attributes = useRef(new WeakMap<Element, Map<string, TranslationRecord>>());
  const dictionaries = useRef<Partial<Record<TranslationLanguage, Dictionary>>>({});
  const googleCache = useRef({ en: new Map<string, string>(), "zh-CN": new Map<string, string>() });
  const hasTranslated = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mbi-language");
      if (saved === "en" || saved === "zh-CN") setLanguage(saved);
    } catch { /* The switch remains usable without storage. */ }
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      document.documentElement.lang = "id";
      setBusy(false);
      setStatus("");
      return;
    }
    const root = document.querySelector(".public-site");
    if (!root) return;
    if (language === "id") {
      if (hasTranslated.current) collectSlots(root, originals.current, attributes.current).forEach(slot => slot.write(slot.source));
      hasTranslated.current = false;
      document.documentElement.lang = "id";
      setBusy(false);
      setStatus("");
      return;
    }
    const target = language;
    const controller = new AbortController();
    let running = false;
    let dirty = false;
    let failed = false;
    let googleUnavailable = false;
    let timer: ReturnType<typeof setTimeout>;

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => void scan(), 150);
    }

    async function scan() {
      if (running) { dirty = true; return; }
      if (failed || controller.signal.aborted) return;
      running = true;
      dirty = false;
      try {
        const slots = collectSlots(root!, originals.current, attributes.current);
        let dictionary = dictionaries.current[target];
        if (!dictionary) {
          setBusy(true);
          setStatus(feedback[target].loading);
          const response = await fetch(`/translations/${target}.json`, { signal: controller.signal });
          if (!response.ok) throw new Error("Missing language dictionary");
          dictionary = await response.json() as Dictionary;
          dictionaries.current[target] = dictionary;
        }
        const cloud = googleCache.current[target];
        const bundled = dictionary;
        const lookup = (key: string) => Object.hasOwn(bundled, key) ? bundled[key] : cloud.get(key);
        const apply = () => {
          slots.forEach(slot => slot.write(segments(slot.source).map(part => {
            const translation = lookup(dictionaryKey(part));
            return translation ? part.replace(part.trim(), translation) : part;
          }).join("")));
          document.documentElement.lang = target;
          hasTranslated.current = true;
        };
        if (controller.signal.aborted) return;
        apply();
        setStatus("");

        if (useGoogleTranslation && !googleUnavailable) {
          const missing = [...new Set(slots.flatMap(slot => segments(slot.source)).map(dictionaryKey))]
            .filter(text => /\p{L}/u.test(text) && !lookup(text) && !/^(?:https?:\/\/|mailto:|tel:|@\S+$)/i.test(text));
          if (missing.length) {
            try {
              await translateWithGoogle(target, missing, cloud, controller.signal);
              if (!controller.signal.aborted) apply();
            } catch { googleUnavailable = true; }
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          failed = true;
          setStatus(feedback[target].error);
        }
      } finally {
        running = false;
        if (!controller.signal.aborted) {
          setBusy(false);
          if (dirty && !failed) schedule();
        }
      }
    }

    const observer = new MutationObserver(schedule);
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: translatedAttributes });
    void scan();
    return () => { controller.abort(); clearTimeout(timer); observer.disconnect(); };
  }, [language, pathname, useGoogleTranslation]);

  function change(next: SiteLanguage) {
    setStatus("");
    setLanguage(next);
    try { localStorage.setItem("mbi-language", next); } catch { /* The selection works for the current visit. */ }
  }

  return <Context.Provider value={{ language, change, busy }}>
    {children}
    {language !== "id" && !pathname.startsWith("/admin") && status &&
      <div className="site-translation-status" role="status" lang={language} data-no-translate>
        {status}<button type="button" onClick={() => change("id")} aria-label={feedback[language].reset}>ID</button>
      </div>}
  </Context.Provider>;
}
