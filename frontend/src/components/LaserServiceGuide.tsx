"use client";
import Link from "next/link";
import PublicText, { PublicSection, sectionListAttributes, useSectionList } from "./PublicText";
import type { Article } from "../data/articles";
const processes = [
  {title:"Potong",label:"Laser cutting",service:"Laser Cutting",text:"Pola, panel, ornamen, dan komponen plat.",path:"M5 5h14v14H5z M9 9l6 6m0-6-6 6"},
  {title:"Tekuk",label:"Bending plat",service:"Bending",text:"Tekukan sesuai arah, sudut, dan ukuran.",path:"M4 5v14h16 M9 5v9h11"},
  {title:"Rakit",label:"Fabrikasi",service:"Fabrikasi",text:"Perakitan, pengelasan, dan finishing.",path:"M4 8h6v6H4z M14 10h6v6h-6z M10 11h4 M7 14v5h10v-3"},
];
export default function LaserServiceGuide({ articles }: { articles: Article[] }) {
  const choices=useSectionList("serviceGuideChoices",processes.map(item=>({id:item.title,title:item.title,label:item.label,service:item.service,text:item.text,action:`Bahas ${item.label.toLowerCase()}`})),"guide","services");
  return <PublicText><PublicSection section="guide" page="services"><section className="home-section laser-service-guide service-guide-compact" aria-labelledby="laser-guide-heading"><div className="home-shell">
    <h2 id="laser-guide-heading">Cutting laser plat besi, bending, dan fabrikasi</h2><p>Jasa cutting laser Tambun & Bekasi, sesuai gambar kerja Anda.</p>
    <nav {...sectionListAttributes("serviceGuideChoices",choices)} className="service-process-options" aria-label="Pilih proses pengerjaan">{choices.map((item,index)=>{const icon=processes.find(value=>value.service===item.service)||processes[index%processes.length];return <Link href="#request" data-service-choice={String(item.service||item.label)} key={String(item.id)}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={icon.path}/></svg><strong>{String(item.title||"")}<small>{String(item.label||"")}</small></strong><p>{String(item.text||"")}</p><span>{String(item.action||`Bahas ${String(item.label||"").toLowerCase()}`)}</span></Link>;})}</nav>
    <div id="estimasi-harga" className="service-flow-heading scroll-mt-32">
      <div>
        <h3>Cara minta harga cutting laser plat besi</h3>
        <p>Harga potong plat bergantung pada jenis dan ketebalan bahan, panjang jalur potong, jumlah lubang, jumlah komponen, serta kebutuhan tekuk dan finishing. Cantumkan juga apakah bahan sudah tersedia atau perlu disiapkan.</p>
        <p>Untuk gambar DWG atau DXF, tuliskan satuan ukuran dan tandai garis potong, posisi lubang, serta garis tekuk. Kalau perlu jasa tekuk plat, sertakan arah dan sudut tekuk, panjang sisi, dan ukuran akhir setelah ditekuk. PDF atau foto dengan sketsa berdimensi bisa dipakai untuk peninjauan awal.</p>
        <h4>Contoh spesifikasi untuk dikirim</h4>
        <p>Panel dari plat besi 3 mm, ukuran 200 × 300 mm, sebanyak 12 buah. Lampirkan gambar dengan diameter dan posisi empat lubang. Jika satu sisi perlu ditekuk 90°, tandai arah tekuk dan tulis panjang sisi yang diinginkan pada gambar.</p>
      </div>
      <Link href="#request" className="home-button home-button-primary">Mulai isi kebutuhan</Link>
    </div>
    {articles.length>0&&<nav className="service-reading-links" aria-label="Panduan menyiapkan desain">{articles.map(article=><Link href={`/informasi/${article.slug}`} key={article.id}>{article.title}<span aria-hidden="true">↗</span></Link>)}</nav>}
  </div></section></PublicSection></PublicText>;
}
