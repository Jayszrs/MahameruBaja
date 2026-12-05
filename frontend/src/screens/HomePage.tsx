"use client";
import { useEffect } from "react";
import PublicText, { PublicSection } from "../components/PublicText";
import { useDivisionDirectory } from "../components/DivisionDirectory";
import Image from "../components/CmsImage";
import Link from "next/link";
import DivisionCardMedia from "../components/DivisionCardMedia";
import { appearanceForSite } from "../data/websiteAppearance";
import type { SiteContent } from "../data/siteContent";
import { type Division } from "../data/divisionContent";
import UnifiedHomeContent from "../components/UnifiedHomeContent";
import { mainLogo } from "../data/companyIdentity";



const businessRoutes = [
  { index: "01", tag: "Toko besi · Tambun", title: "Mahameru Baja", text: "Beli besi dan material bangunan di Tambun untuk kebutuhan satuan, renovasi, atau bengkel. Tanyakan ukuran, stok, dan harga ke tim toko.", href: "/unit/retail-tambun", image: "/images/steel-indonesia/toko-mahameru.jpg", imageAlt: "Toko besi Mahameru Baja" },
  { index: "02", tag: "Toko besi · Cibitung", title: "Garuda Marginal Baja", text: "Cari besi, hollow, pipa, atau plat melalui toko di Cibitung. Tim membantu mengecek pilihan material sesuai kebutuhan Anda.", href: "/unit/retail-cibitung", image: "/images/steel-indonesia/hollow.jpg", imageAlt: "Besi hollow di jalur toko material" },
  { index: "03", tag: "Suplai proyek · Tambun & Cibitung", title: "Mahameru Baja Indonesia", text: "Kirim daftar material, volume, dan lokasi proyek di Tambun, Cibitung, dan Bekasi. Tim menyiapkan pengecekan kebutuhan, penawaran, dan jadwal suplai.", href: "/unit/trading-proyek", image: "/images/steel-indonesia/besi-beton.jpg", imageAlt: "Besi beton untuk kebutuhan proyek" },
  { index: "04", tag: "Jasa produksi · Sesuai gambar", title: "MBI Laser Cutting", text: "Potong dan tekuk plat sesuai gambar kerja. Kirim file, jenis material, ukuran, dan jumlah untuk ditinjau sebelum penawaran.", href: "/unit/laser-cutting", image: "/images/laser-cutting-illustration.jpg", imageAlt: "Ilustrasi proses laser cutting plat" },
];


function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg className="public-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      {diagonal ? <path d="M7 17 17 7M8 7h9v9" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
    </svg>
  );
}

function BusinessRoutes({ content, division }: { content: SiteContent; division?: Division }) {
  const appearance = appearanceForSite(content.websiteAppearance, division?.slug);
  const { divisions, divisionIdentity } = useDivisionDirectory();
  return (
    <PublicText><PublicSection section="divisions" page="home"><section className="home-section home-routes" id="pilih-divisi" data-static-motion aria-labelledby="routes-heading">
      <div className="home-shell">
        <div className="home-section-heading">
          <div><p className="home-eyebrow text-brand"><span />Jaringan Mahameru Group</p><h2 id="routes-heading">5 layanan kebutuhan baja.<br />Satu Mahameru.</h2></div>
          <p>Beli besi, suplai proyek, potong, tekuk, hingga fabrikasi. Pilih kebutuhan Anda, langsung temui tim yang menanganinya.</p>
        </div>
        <div className="home-route-list">
          {divisions.map((division, index) => {
            const route = { index: String(index+1).padStart(2,"0"), tag:division.label, title:division.name, text:division.intro, href:`/unit/${division.slug}`, image:division.hero, imageAlt:division.name };
            return (
            <Link href={route.href} prefetch={false} className="home-route-card" key={route.index}>
              <DivisionCardMedia key={division.routeMedia?.media||route.image} media={division.routeMedia} fallback={route.image} alt={route.imageAlt}/>
              <span className="home-route-number">{route.index}</span>
              <Image className="route-division-logo" src={division.slug === "laser-cutting" ? mainLogo : divisionIdentity[division.slug].logo} alt={`Logo ${division.name}`} width={140} height={120} transparentLogo />
              <div><small>{route.tag}</small><h3>{division.name}</h3><p>{route.text}</p></div>
              <strong>Buka website divisi <Arrow diagonal /></strong>
            </Link>
          ); })}
        </div>
        <PublicSection section="needs" page="home"><div className="home-needs" data-home-section="needs" aria-label="Pilih berdasarkan kebutuhan">
          <p>Quick Call to Action — Mulai dari kebutuhan Anda</p>
          <div>
            {appearance.needs.map(item => <Link key={item.id} href={item.href || "/kontak"}>{item.image && <Image src={item.image} alt={item.alt || ""} width={48} height={48} />}<span>{item.title}{item.text && <small>{item.text}</small>}</span><Arrow diagonal /></Link>)}
          </div>
        </div></PublicSection>
      </div>
    </section></PublicSection></PublicText>
  );
}

export default function HomePage({ content, division }: { content: SiteContent; division?: Division }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("release") !== "168a883") return;
    url.searchParams.delete("release");
    window.history.replaceState(null, "", url);
  }, []);

  return <UnifiedHomeContent content={content} division={division}><BusinessRoutes content={content} division={division} /></UnifiedHomeContent>;
}
