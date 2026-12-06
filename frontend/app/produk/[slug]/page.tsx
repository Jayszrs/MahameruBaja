import { notFound } from "next/navigation";
import { readPublicSiteContent } from "../../../src/lib/siteContentStore";
import { connection } from "next/server";
import ProductDetailPage from "../../../src/screens/ProductDetailPage";
import { products } from "../../../src/data/products";
import { resolvedInventoryProducts } from "../../../src/data/inventory";
import { readPublicDivisions } from "../../../src/lib/divisionStore";
import { siteDisplayName } from "../../../src/lib/structuredData";

export function generateStaticParams() { return products.map((product) => ({ slug: product.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ inventory }, divisions] = await Promise.all([readPublicSiteContent(), readPublicDivisions()]);
  const listed = inventory.filter(item => item.listed);
  const product = resolvedInventoryProducts(inventory).find(item => item.slug === slug && listed.some(row => row.productId === item.id));
  if (!product) return {};
  const stores = divisions.filter(division => division.slug.startsWith("retail-") && listed.some(item => item.productId === product.id && item.division === division.slug));
  const title = `${product.name} | ${siteDisplayName}`;
  const description = stores.length ? `${product.name} di katalog Mahameru Baja. Cek stok dan harga melalui ${stores.map(store => store.name).join(" atau ")}.` : product.description;
  const url = `/produk/${product.slug}`;
  return { title: { absolute: title }, description, alternates: { canonical: url }, openGraph: { siteName: siteDisplayName, title, description, url } };
}
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ unit?: string }> }) {
  await connection();
  const { inventory } = await readPublicSiteContent();
  const { slug } = await params;
  if (!resolvedInventoryProducts(inventory).some(product => product.slug === slug && inventory.some(item => item.productId === product.id && item.listed))) notFound();
  return <ProductDetailPage inventory={inventory.filter(i => i.listed)} selectedDivision={(await searchParams).unit} />;
}
