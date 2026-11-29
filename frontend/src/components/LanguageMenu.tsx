"use client";

import { useSiteLanguage, type SiteLanguage } from "./SiteLanguageProvider";

export default function LanguageMenu() {
  const { language, change, busy } = useSiteLanguage();
  return <label className="site-language" data-no-translate>
    <span className="language-visible-label">Bahasa / Language</span>
    <select aria-label="Bahasa / Language" value={language} aria-busy={busy} onChange={event => change(event.target.value as SiteLanguage)}>
      <option value="id" lang="id">ID</option>
      <option value="en" lang="en">English</option>
      <option value="zh-CN" lang="zh-CN">简体中文</option>
    </select>
  </label>;
}
