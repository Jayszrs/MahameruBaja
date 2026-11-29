"use client";
import { useSectionList, sectionListAttributes } from "./PublicText";
import { useEffect, useState } from "react";
import Image from "./CmsImage";

export default function RotatingHeroMedia({ images, className = "" }: { images: string[]; className?: string }) {
  const rows=useSectionList("heroImages",images.map(src=>({src})));
  const sources = [...new Set(rows.map(row=>row.src).filter(Boolean))];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [canRotate, setCanRotate] = useState(false);
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set());
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const activeIndex = active % sources.length;
  const activeSource = sources[activeIndex];
  const nextSource = sources.slice(activeIndex + 1).concat(sources.slice(0, activeIndex)).find(src => !failed.has(src));
  const nextIndex = nextSource ? sources.indexOf(nextSource) : -1;
  const upcoming = canRotate && !paused && activeSource && (loaded.has(activeSource) || failed.has(activeSource)) ? nextSource : undefined;
  const nextReady = Boolean(upcoming && loaded.has(upcoming));

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCanRotate(!document.hidden && !motion.matches);
    sync();
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    if (!nextReady) return;
    const timer = window.setTimeout(() => setActive(nextIndex), 5000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, nextIndex, nextReady]);

  return <div {...sectionListAttributes("heroImages",rows)} className={`rotating-hero-media ${className}`}>
    <div aria-hidden="true">{[activeSource, upcoming].filter((src): src is string => Boolean(src)).map(src => (
      <Image key={src} src={src} alt="" fill sizes="100vw" responsiveHero loading="eager"
        fetchPriority={src === activeSource ? "high" : "low"} className={src === activeSource ? "is-active" : undefined}
        onLoad={() => setLoaded(current => current.has(src) ? current : new Set(current).add(src))}
        onError={() => setFailed(current => current.has(src) ? current : new Set(current).add(src))} />
    ))}</div>
    {sources.length > 1 && <button type="button" data-cms-static className="carousel-keyboard-control" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? "Lanjutkan pergantian gambar" : "Hentikan pergantian gambar"}</button>}
  </div>;
}
