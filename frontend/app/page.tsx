import HomePage from "../src/screens/HomePage";
import { connection } from "next/server";
import { readPublicSiteContent } from "../src/lib/siteContentStore";
import { siteOrigin, siteTitleDomain } from "../src/lib/siteOrigin";
import { readPublicDivisions } from "../src/lib/divisionStore";
import { divisionBusinessSchema, jsonLd, organizationSchema, siteDisplayName, websiteSchema } from "../src/lib/structuredData";

const title = `Mahameru Baja | ${siteTitleDomain}`;
const description = "Mahameru Baja melayani pembelian besi dan baja, suplai material proyek, serta jasa cutting laser, bending plat, dan fabrikasi di Bekasi, Tambun, dan Cibitung.";

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { siteName: siteDisplayName, url: "/", title, description, images: [{ url: "/images/laser-cutting-illustration.jpg", width: 1800, height: 1013, alt: "MBI Laser Cutting — ilustrasi proses produksi" }] },
};

export default async function Page() {
  await connection();
  const [stored, divisions] = await Promise.all([readPublicSiteContent(), readPublicDivisions()]);
  const content = { ...stored, contacts: stored.contacts.filter(c => c.published), reviews: stored.reviews.filter(r => r.published), socialAccounts: stored.socialAccounts.filter(a => a.published), socialPosts: stored.socialPosts.filter(p => p.published) };
  const base = siteOrigin();
  const schema = { "@context": "https://schema.org", "@graph": [
    { ...organizationSchema(base), subOrganization: divisions.map(division => ({ "@id": `${base}/unit/${division.slug}#business` })) },
    websiteSchema(base),
    ...divisions.map(division => divisionBusinessSchema(division, base)),
  ] };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} /><HomePage content={content} /></>;
}
