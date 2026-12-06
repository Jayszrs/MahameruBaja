"use client";
import type { WebsiteAppearance } from "../data/websiteAppearance";
import ServiceAlbums from "../components/ServiceAlbums";
import { useDivisionDirectory } from "../components/DivisionDirectory";
import Image from "../components/CmsImage";
import DivisionVision from "../components/DivisionVision";
import DivisionCollage from "../components/DivisionCollage";
import ProjectAlbums from "../components/ProjectAlbums";
import type { GalleryProject } from "../data/projectGallery";
import Link from "next/link";
import type { Division } from "../data/divisionContent";
import type { TeamContact } from "../data/siteContent";
import { resolvedInventoryProducts, stockSummary, type InventoryItem } from "../data/inventory";
import ContactDirectory from "../components/ContactDirectory";
import DivisionLocation from "../components/DivisionLocation";
import RotatingHeroMedia from "../components/RotatingHeroMedia";
import PublicText, { PublicSection, sectionListAttributes, useSectionList } from "../components/PublicText";
import { serviceDescription } from "../data/serviceDescriptions";
import { groupVision } from "../data/companyIdentity";
import { divisionServiceHeading } from "../data/divisionSeo";

import { unitSections, unitSectionLabels, type UnitSection } from "../data/unitSections";

export default function DivisionSubPage({ division, section, contacts, inventory = [], projects = [], appearance = [] }: { division: Division; section: UnitSection; contacts: TeamContact[]; inventory?: InventoryItem[]; projects?: GalleryProject[]; appearance?: WebsiteAppearance[] }) {
  const custom = appearance.find(row => row.published && row.ownerDivision === division.slug);
  const openingHero = section === "produk" ? custom?.productHeroImage || division.hero : division.hero;
  const cards = custom?.services || division.offerings.map((title, index) => ({ id: String(index), title, text: division.offeringDescriptions[title] || serviceDescription(division.slug, title), image: division.images[index % division.images.length]?.src || division.hero, alt: title, href: `/unit/${division.slug}/kontak`, ctaLabel: "Tanyakan layanan ini" }));
  const base = `/unit/${division.slug}`;
  const copy = {headline:division.aboutHeadline || division.title,values:division.values.length ? division.values : [division.intro]};
  const helpingSteps = useSectionList("aboutEngineeringSteps", division.values.map((title, index) => ({ id: `unit-${division.slug}-${index + 1}`, title, description: division.process[index] || "" })), "intro", "home");
  const galleryPhotos=useSectionList("unitGalleryPhotos",division.images.map((photo,index)=>({id:`${division.slug}-gallery-${index+1}`,src:photo.src,title:photo.title,alt:photo.title})) ,"unitGallery","gallery");
  const catalog = resolvedInventoryProducts(inventory).filter(p => inventory.some(i => i.division === division.slug && i.productId === p.id && i.listed));
  const title = section === "tentang" ? copy.headline : section === "produk" ? "Cari material untuk pekerjaan Anda." : section === "layanan" ? divisionServiceHeading(division) : section === "galeri" ? "Lihat material dan hasil pekerjaan kami." : "Hubungi tim kami.";
  return <PublicText><div className={`unit-subpage unit-theme-${division.slug}`}>
    <PublicSection section="opening" page={section === "produk" ? "products" : section === "layanan" ? "services" : section === "galeri" ? "gallery" : "about"}><section id={section === "layanan" ? "jasa-pembuka" : section === "galeri" ? "galeri-pembuka" : undefined} className="unit-sub-hero"><RotatingHeroMedia className="unit-sub-hero-image" images={[openingHero, ...division.images.filter(image => image.src !== openingHero).map(image => image.src)]} /><div className="industrial-container"><nav aria-label="Jejak halaman" data-cms-static><Link href="/">Beranda</Link><span>/</span><Link href={base}>{division.name}</Link><span>/</span><span>{unitSectionLabels[section]}</span></nav><p className="industrial-eyebrow">{unitSectionLabels[section]} / {division.label}</p><h1>{title}</h1><p>{section === "kontak" ? "Tanyakan pilihan produk, harga, pengiriman, atau jasa yang Anda butuhkan. Tim kami siap membantu." : division.intro}</p></div></section></PublicSection>
    {section === "tentang" && <PublicSection section="intro" page="home"><><section className="unit-about industrial-container company-division-main"><DivisionCollage division={division} projects={projects} /><div data-reveal><p className="industrial-eyebrow">MENGENAL {division.name}</p><h2>Kenali tim dan layanan kami.</h2><p>{division.description}</p><Link href={`${base}/${division.kind === "material" ? "produk" : "layanan"}`}>Lihat pilihan produk & layanan ↗</Link></div></section><section className="unit-values"><div className="industrial-container"><p className="industrial-eyebrow">CARA KAMI MEMBANTU</p><div>{helpingSteps.map((step, i) => <article key={String(step.id)} data-reveal><span>{String(i + 1).padStart(2, "0")}</span><h3>{String(step.title || "")}</h3>{step.description && <p>{String(step.description)}</p>}</article>)}</div></div></section></></PublicSection>}
    {section === "layanan" && <><div className="industrial-container home-actions"><a className="home-button home-button-dark" href="#album-desain">Jelajahi desain</a><a className="home-button" href="#portofolio-jasa">Lihat hasil pekerjaan ↗</a></div><PublicSection section="unitServices" page="services"><section id="unit-service-list" className="unit-service-list industrial-container">{cards.map((card, index) => <article data-cms-owned key={card.id}><div className="unit-service-photo">{card.image && <Image src={card.image} alt={card.alt || card.title} fill sizes="(max-width:760px) 100vw, 50vw" />}</div><div><p className="industrial-eyebrow">LAYANAN / {index + 1}</p><h2>{card.title}</h2><p>{card.text}</p><Link href={card.href || `${base}/kontak`} className="industrial-button">{card.ctaLabel || "Tanyakan layanan ini"} ↗</Link></div></article>)}</section></PublicSection><ServiceAlbums projects={projects} divisionScope={division.slug} /></>}
    {section === "produk" && <section className="unit-catalog industrial-container"><div className="unit-section-intro"><p className="industrial-eyebrow">PILIHAN MATERIAL / {division.label}</p><h2>Temukan produk yang sesuai.</h2><p>Pilihan kategori untuk kebutuhan divisi ini. Konfirmasikan ukuran, ketersediaan, serta harga dengan tim.</p></div><div className="unit-product-grid">{catalog.map(product => <article key={product.id}><Link href={`/produk/${product.slug}?unit=${division.slug}`}><div><Image src={product.image} alt={product.name} fill sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw" /></div><small>{product.category}</small><h3>{product.name}</h3><p>{product.shortSpec}</p><p className="unit-product-stock">{stockSummary(inventory.find(i => i.productId === product.id && i.division === division.slug)!)}</p><span>Lihat spesifikasi ↗</span></Link></article>)}</div>{!catalog.length && <p className="unit-catalog-empty">Belum ada produk material yang diterbitkan untuk divisi ini. Hubungi admin untuk kebutuhan produk atau layanan; stok divisi lain tidak otomatis ditampilkan di sini.</p>}<Link className="industrial-button" href={`${base}/kontak`}>Tanyakan produk lainnya ↗</Link></section>}
    {section === "galeri" && <PublicSection section="unitGallery" page="gallery"><section id="unit-gallery" className="unit-gallery industrial-container" {...sectionListAttributes("unitGalleryPhotos",galleryPhotos)}><div className="unit-section-intro" data-reveal><p className="industrial-eyebrow">GALERI / {division.label}</p><h2>Lihat dari dekat.</h2><p>{division.description}</p></div><div className="unit-gallery-grid">{galleryPhotos.map((photo, i) => <figure key={String(photo.id)} data-reveal><div><div data-parallax={i % 2 ? "0.1" : "0.18"}><Image src={String(photo.src)} alt={String(photo.alt||photo.title)} fill sizes="(max-width: 760px) 100vw, 66vw" /></div></div><figcaption><span>{String(i + 1).padStart(2,"0")}</span>{String(photo.title)}</figcaption></figure>)}</div></section></PublicSection>}
    {section === "galeri" && projects.length > 0 && <PublicSection section="albums" page="gallery"><ProjectAlbums projects={projects.filter(project => project.kind !== "design")} /></PublicSection>}
    {section === "tentang" && <DivisionVision slug={division.slug} />}
    {section === "kontak" && <ContactDirectory contacts={contacts} divisionSlug={division.slug} />}
    {section === "kontak" && <DivisionLocation slug={division.slug} />}
    {section !== "kontak" && <PublicSection section={section === "galeri" ? "cta" : "unit-cta"} page={section === "galeri" ? "gallery" : "services"}><section id={section === "galeri" ? "unit-gallery-cta" : "unit-service-cta"} className="unit-sub-cta industrial-container" data-reveal><h2>Sudah punya<br />gambaran kebutuhan?</h2><Link href={`${base}/kontak`} className="industrial-button">Hubungi tim {division.name} ↗</Link></section></PublicSection>}
  </div></PublicText>;
}
