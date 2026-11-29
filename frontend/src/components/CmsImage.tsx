"use client";
import Image, { getImageProps, type ImageProps } from "next/image";
import { useSectionEdit } from "./PublicText";
import { useId } from "react";
import { isPublicBlobUrl } from "../data/safeUrls";
import { cmsImagePath, cmsImageWidths } from "../data/cmsImageSizes";
import { corporateLogoFrames, corporateLogoSheet } from "../data/corporateLogos";
const logoSheetProps = getImageProps({ src: corporateLogoSheet, alt: "", width: 1437, height: 1095 }).props;
const logoSheetSrc = logoSheetProps.srcSet?.split(",")[0].trim().split(/\s+/)[0] || logoSheetProps.src;
const bundledWebp: Record<string, string> = {
  "/images/cnc-bending-visual-v1.png": "/images/cnc-bending-visual-v1.webp",
  "/images/hero-steel-logistics-v1.png": "/images/hero-steel-logistics-v1.webp",
  "/images/hero-steel-warehouse-v2.png": "/images/hero-steel-warehouse-v2.webp",
};
const heroImageWidths: Record<string, number[]> = {
  "/images/laser-cutting-illustration.jpg": [640, 1200, 1800],
  "/images/cnc-bending-visual-v1.png": [640, 1200, 1672],
  "/images/steel-indonesia/toko-mahameru.jpg": [640, 1080],
};

export default function CmsImage({ transparentLogo = false, cleanLogo = false, responsiveHero = false, ...props }: ImageProps & { transparentLogo?: boolean; cleanLogo?: boolean; responsiveHero?: boolean }) {
  const edit = useSectionEdit();
  const replacement = typeof props.src === "string" ? edit("image", props.src) : undefined;
  if (replacement !== undefined && replacement) props = { ...props, src:replacement };
  const imageStyle = props.fill && props.style ? { ...props.style, width: "100%", height: "100%", position: "absolute" as const } : props.style;
  const filterId = `logo-paper-${useId().replace(/:/g, "")}`;
  if (replacement === "") return null;
  const logo = typeof props.src === "string" ? corporateLogoFrames[props.src] : undefined;
  if (logo) return <svg xmlns="http://www.w3.org/2000/svg" viewBox={logo.viewBox} preserveAspectRatio="xMidYMid meet"
    width={props.fill ? undefined : props.width} height={props.fill ? undefined : props.height}
    className={`corporate-logo ${props.className || ""}`} role={props.alt ? "img" : undefined} aria-label={props.alt || undefined} aria-hidden={props.alt ? undefined : true}
    data-corporate-logo={logo.name} data-logo-source={String(props.src)} focusable="false"
    style={{ ...(props.fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } as const : {}), ...props.style, ...(transparentLogo ? { background:"transparent", borderRadius:0, boxShadow:"none" } : {}), overflow: "hidden" }}>
    {transparentLogo && <defs><filter id={filterId} colorInterpolationFilters="sRGB">
      {/* Remove near-white paper, retaining the original dark and colored artwork. */}
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -6 -6 -6 0 17" />
    </filter></defs>}
    {cleanLogo && <defs><filter id={`${filterId}-clean`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -4 0 2.5"/><feMorphology operator="erode" radius="0.3"/></filter></defs>}
    <image href={cleanLogo ? corporateLogoSheet : logoSheetSrc} x="0" y="0" width="1437" height="1095" style={{ clipPath: logo.clip }} filter={cleanLogo ? `url(#${filterId}-clean)` : transparentLogo ? `url(#${filterId})` : undefined} />
    {logo.wordmark&&<text className="corporate-logo-wordmark" x="345" y="538" textAnchor="middle" textLength="570" lengthAdjust="spacingAndGlyphs" fill="#d00000" fontSize="68" fontWeight="900" fontFamily="var(--font-archivo), Arial, sans-serif">{logo.wordmark}</text>}
  </svg>;
  if (typeof props.src === "string" && !transparentLogo) {
    const src = props.src;
    const widths = responsiveHero ? heroImageWidths[src] : undefined;
    let sources: string[] | undefined;
    if (widths) {
      const base = src.slice(0, src.lastIndexOf("."));
      sources = widths.map((width, index) => `${base}${index === widths.length - 1 ? "" : `-${width}`}.webp ${width}w`);
    } else if (responsiveHero && cmsImagePath.test(src)) {
      sources = cmsImageWidths.map(width => `${src}?w=${width} ${width}w`);
    }
    if (sources) return <picture><source type="image/webp" srcSet={sources.join(", ")} sizes={props.sizes} /><Image {...props} style={imageStyle} unoptimized /></picture>;
    const webp = bundledWebp[src];
    if (webp) props = { ...props, src: webp };
  }
  const privateOrExternal = typeof props.src === "string" && (props.src.startsWith("/") && !props.src.startsWith("/images/") && props.src !== "/mbi-mark.svg" || props.src.startsWith("https://") && !isPublicBlobUrl(props.src));
  if (transparentLogo) return <>
    <svg aria-hidden="true" focusable="false" style={{position:"absolute",width:0,height:0,overflow:"hidden"}}>
      <defs><filter id={filterId} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -6 -6 -6 0 17" result="paperless"/><feComposite in="paperless" in2="SourceGraphic" operator="in"/></filter></defs>
    </svg>
    <Image {...props} unoptimized={props.unoptimized || privateOrExternal} style={{...imageStyle,filter:[imageStyle?.filter,`url(#${filterId})`].filter(Boolean).join(" "),background:"transparent"}}/>
  </>;
  return <Image {...props} style={imageStyle} unoptimized={props.unoptimized || privateOrExternal} />;
}
