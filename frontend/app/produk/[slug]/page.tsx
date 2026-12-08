import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { readPublicSiteContent } from "../../../src/lib/siteContentStore";
import { connection } from "next/server";
import ProductDetailPage from "../../../src/screens/ProductDetailPage";
import { products } from "../../../src/data/products";
import { resolvedInventoryProducts } from "../../../src/data/inventory";
import { readPublicDivisions } from "../../../src/lib/divisionStore";
import { siteOrigin } from "../../../src/lib/siteOrigin";
import { breadcrumbSchema, jsonLd, siteDisplayName } from "../../../src/lib/structuredData";

export function generateStaticParams() { return products.map((product) => ({ slug: product.slug })); }

const readProduct = cache(async (slug: string) => {
  const { inventory } = await readPublicSiteContent();
  const listed = inventory.filter(row => row.listed);
  const product = resolvedInventoryProducts(inventory).find(item => item.slug === slug && listed.some(row => row.productId === item.id));
  return { product, listed };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [{ product, listed }, divisions] = await Promise.all([readProduct(slug), readPublicDivisions()]);
  if (!product) return {};
  const suppliers = divisions.filter(division => listed.some(item => item.productId === product.id && item.division === division.slug));
  const areas = [...new Set(suppliers.map(division => division.area).filter(Boolean))];
  const location = areas.length ? ` untuk ${new Intl.ListFormat("id", { type: "disjunction" }).format(areas)}` : "";
  const summary = product.description.replace(/\s+/g, " ").trim();
  const title = `${product.name} | ${siteDisplayName}`;
  const description = `${summary}${/[.!?]$/.test(summary) ? "" : "."} Tanyakan stok dan harga${location}.`;
  const url = `/produk/${product.slug}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { siteName: siteDisplayName, title, description, url, images: [{ url: product.image, alt: product.name }] },
  };
}
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ unit?: string }> }) {
  await connection();
  const { slug } = await params;
  const { product, listed } = await readProduct(slug);
  if (!product) notFound();
  const breadcrumbs = breadcrumbSchema(siteOrigin(), `/produk/${product.slug}`, product.name, { path: "/produk", name: "Produk" });
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", ...breadcrumbs }) }} />
    <ProductDetailPage inventory={listed} selectedDivision={(await searchParams).unit} />
  </>;
}
