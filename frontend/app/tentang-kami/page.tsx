import AboutMergedPage from "../../src/screens/AboutMergedPage";
import { readPublicSiteContent } from "../../src/lib/siteContentStore";
import { connection } from "next/server";

export const metadata = { title: { absolute: "Tentang Mahameru Baja Indonesia" }, description: "Kenali Mahameru Baja Indonesia dan lima divisi kami di Bekasi, dari toko besi dan suplai material proyek hingga cutting laser, bending, dan fabrikasi.", alternates: { canonical: "/tentang-kami" } };

export default async function Page() {
  await connection();
  return <AboutMergedPage content={await readPublicSiteContent()} />;
}
