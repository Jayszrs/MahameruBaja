import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ARTICLE_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.PUBLIC_QA_URL || "http://localhost:3000";
const canonicalOrigin = process.env.SEO_CANONICAL_ORIGIN || "https://mahamerubaja.com";
const artifacts = process.env.PUBLIC_QA_ARTIFACT_DIR || "tmp/local-seo";
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.PUBLIC_QA_CHROME ? { executablePath: process.env.PUBLIC_QA_CHROME } : {}) });
const results = [];
try {
  const crawler = await browser.newContext({ javaScriptEnabled: false });
  const page = await crawler.newPage();
  let guideArticle;
  for (const route of ["/", "/jasa", "/produk", "/unit/retail-tambun", "/unit/retail-cibitung", "/unit/laser-cutting", "/unit/trading-proyek", "/unit/fabrikasi-erection", "/unit/laser-cutting/layanan", "/unit/fabrikasi-erection/layanan", "/unit/trading-proyek/produk"]) {
    const response = await page.goto(`${base}${route}`, { waitUntil: "load" });
    assert.equal(response.status(), 200, route);
    assert(!/noindex/i.test(response.headers()["x-robots-tag"] || ""), route);
    const data = await page.evaluate(() => ({
      title: document.title,
      headings: [...document.querySelectorAll("h1")].map(node => node.textContent),
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      description: document.querySelector('meta[name="description"]')?.content,
      og: document.querySelector('meta[property="og:url"]')?.content,
      robots: document.querySelector('meta[name="robots"]')?.content || "",
      siteName: document.querySelector('meta[property="og:site_name"]')?.content,
      icons: [...document.querySelectorAll('link[rel="icon"]')].map(node => new URL(node.href).pathname),
      serviceLinks: [...document.querySelectorAll('.footer-local-services a')].map(node => ({ href: node.getAttribute('href'), text: node.textContent })),
      graph: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(node => {
        const data = JSON.parse(node.textContent);
        return data["@graph"] || [data];
      }),
      localText: document.querySelector(".local-business-details")?.textContent,
      guide: document.querySelector(".laser-service-guide")?.textContent,
      text: document.body.textContent,
    }));
    assert.equal(new URL(data.canonical).href, new URL(route, canonicalOrigin).href, route);
    assert(data.og, `${route} has its own Open Graph URL`);
    assert.equal(new URL(data.og).href, new URL(route, canonicalOrigin).href, `${route} share URL`);
    assert.equal(data.headings.length, 1, `${route} has one server-rendered h1`);
    assert(data.description && data.graph.length > 0, `${route} metadata and JSON-LD`);
    assert(!/noindex/i.test(data.robots), `${route} indexable`);
    assert.equal(data.siteName, "Mahameru Baja", `${route} uses the business site name`);
    if (route === "/") {
      const website = data.graph.find(node => node["@type"] === "WebSite");
      assert.equal(website?.name, "Mahameru Baja");
      assert(website.alternateName.includes("Mahameru"));
      const organization = data.graph.find(node => node["@type"] === "Organization");
      assert.equal(organization?.logo?.url, `${canonicalOrigin}/icon-512x512.png`);
      assert.equal(organization.logo.width, 512);
      assert.equal(organization.logo.height, 512);
    }
    assert.deepEqual(data.icons, ["/favicon.png"], `${route} declares the Mahameru Baja favicon`);
    assert(data.serviceLinks.length >= 8 && data.serviceLinks.every(link => /bekasi/i.test(link.text)), `${route} useful Bekasi service links`);
    if (route.startsWith('/unit/')) assert.match(data.title, /bekasi/i, `${route} local title`);
    const businesses = data.graph.filter(node => ["HardwareStore", "LocalBusiness"].includes(node["@type"]));
    assert(businesses.length, `${route} business identity`);
    for (const business of businesses) {
      assert(business.address.streetAddress && business.address.addressCountry === "ID");
      assert.equal(business.aggregateRating, undefined, "No self-serving review markup");
      if (route !== "/") assert(data.text.includes(business.address.streetAddress), `${route}: schema address also visible`);
    }
    if (route === "/jasa") {
      assert.match(data.headings[0], /cutting laser Bekasi/i);
      assert(data.graph.some(node => node["@type"] === "Service"));
      assert.match(data.localText, /DWG.*DXF/s);
      assert.match(data.guide, /cutting laser.*gambar kerja/is);
      assert.match(data.guide, /cara minta harga cutting laser plat besi/i);
      assert.match(data.guide, /jasa tekuk plat/i);
      for (const keyword of ["cutting laser tambun", "cutting laser bekasi", "jasa cutting laser"]) {
        assert(data.text.toLowerCase().includes(keyword), `${route}: requested phrase is visible without JavaScript: ${keyword}`);
      }
      guideArticle = await page.locator('.service-reading-links a').first().getAttribute('href').catch(() => null);
    }
    if (route === "/produk") {
      assert.match(data.headings[0], /besi.*baja Bekasi/i);
      assert.equal(businesses.length, 2);
      assert.equal(data.localText,undefined,"Removed product appendix stays absent");
    }
    results.push({ route, title: data.title, serverRendered: true, businesses: businesses.length });
  }
  if (guideArticle) {
    const response = await page.goto(`${base}${guideArticle}`, { waitUntil: "load" });
    assert.equal(response.status(), 200);
    const graph = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(node => JSON.parse(node.textContent)["@graph"] || []));
    assert(graph.some(node => node["@type"] === "Article" && node.datePublished), "Published guide has Article data without JavaScript");
    assert(await page.locator('a[href="/jasa"]').count(), "Guide links back to laser cutting service");
    results.push({ route: guideArticle, articleSchema: true, serverRendered: true });
  }
  await crawler.close();

  const robots = await fetch(`${base}/robots.txt`);
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert(robotsText.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
  assert(!/^Disallow: \/\s*$/m.test(robotsText));
  const pngIcons = [
    ["favicon.png", 96],
    ["favicon-96x96.png", 96],
    ["apple-touch-icon.png", 180],
    ["icon-192x192.png", 192],
    ["icon-512x512.png", 512],
  ];
  for (const [file, size] of pngIcons) {
    const response = await fetch(`${base}/${file}`);
    assert.equal(response.status, 200, file);
    assert.match(response.headers.get('content-type'), /image\/png/);
    const metadata = await require('sharp')(Buffer.from(await response.arrayBuffer())).metadata();
    assert.equal(metadata.width, size); assert.equal(metadata.height, size);
  }
  const icon = await fetch(`${base}/favicon.ico`);
  assert.equal(icon.status, 200);
  assert.match(icon.headers.get("content-type"), /image\/(?:x-icon|vnd\.microsoft\.icon)/);
  const iconBytes = Buffer.from(await icon.arrayBuffer());
  assert.equal(iconBytes.readUInt16LE(2), 1, 'Valid ICO resource');
  const sitemap = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  assert.equal(new Set(urls).size, urls.length);
  for (const route of ["/jasa", "/produk", "/unit/laser-cutting"]) assert(urls.includes(`${canonicalOrigin}${route}`));
  assert(urls.every(url => url.startsWith(canonicalOrigin) && !/^\/(admin|api|cari|laser-cutting)(\/|$)/.test(new URL(url).pathname)));
  const legacy = await fetch(`${base}/laser-cutting`, { redirect: "manual" });
  assert.equal(legacy.status, 308);
  assert.equal(new URL(legacy.headers.get("location"), base).pathname, "/jasa");

  const context = await browser.newContext({ reducedMotion: "reduce" });
  const ui = await context.newPage();
  const errors = [];
  ui.on("pageerror", error => errors.push(error.message));
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1440, 1000]]) {
    await ui.setViewportSize({ width, height });
    for (const route of ["/jasa", "/produk", "/"]) {
      await ui.goto(`${base}${route}`, { waitUntil: "load" });
      await ui.waitForTimeout(1200);
      assert(await ui.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} fits ${width}px`);
      const launcher = ui.getByRole("button", { name: /^Promo & informasi/ });
      if (await launcher.count()) {
        const popup = ui.locator(".poster-welcome[open]");
        await popup.waitFor();
        await ui.waitForFunction(() => document.querySelector('.poster-welcome-image img')?.naturalWidth > 0);
        const posterBounds = await popup.boundingBox();
        assert(posterBounds.x >= 0 && posterBounds.y >= 0 && posterBounds.x + posterBounds.width <= width + 1 && posterBounds.y + posterBounds.height <= height + 1, "Automatic poster fits viewport");
        if (width === 390 && route === "/") await ui.screenshot({ path: `${artifacts}/automatic-poster-390.png` });
        await ui.keyboard.press("Escape");
        await popup.waitFor({ state: "detached" });
        await ui.waitForTimeout(900);
        assert.equal(await popup.count(), 0, "Closing the automatic poster keeps it dismissed");
        const rect = await launcher.boundingBox();
        assert(rect.width < width * .7 && rect.height < height * .12, "Compact promo control");
        await launcher.click();
        await ui.locator(".poster-welcome[open]").waitFor();
        await ui.waitForFunction(() => document.querySelector('.poster-welcome-image img')?.naturalWidth > 0);
        await ui.keyboard.press("Escape");
        await ui.locator(".poster-welcome[open]").waitFor({ state: "detached" });
        assert(await launcher.evaluate(node => node === document.activeElement), "Restore focus to promo launcher");
      }
      if (route !== "/" && [390, 1440].includes(width)) {
        if (route === "/jasa") await ui.locator('.footer-local-services').screenshot({ path: `${artifacts}/footer-services-${width}.png` });
        if (route === "/jasa") await ui.locator('.laser-service-guide').screenshot({ path: `${artifacts}/laser-guide-${width}.png` });
        if(route === "/jasa")await ui.locator(".local-business-details").screenshot({ path: `${artifacts}/${route.slice(1)}-local-${width}.png` });
        await ui.evaluate(() => window.scrollTo(0, 0));
        await ui.screenshot({ path: `${artifacts}/${route.slice(1)}-hero-${width}.png` });
      }
    }
  }
  const banner = ui.getByRole("button", { name: /^Buka banner/ }).first();
  if (await banner.count()) {
    await banner.click();
    await ui.locator(".promo-preview-dialog[open]").waitFor();
    await ui.keyboard.press("Escape");
    await ui.locator(".promo-preview-dialog").waitFor({ state: "detached" });
    assert.equal(await ui.evaluate(() => document.body.style.overflow), "");
  }
  await ui.locator('.site-navbar a[href="/jasa"]').first().click();
  await ui.waitForTimeout(1000);
  assert.equal(await ui.locator('.poster-welcome[open]').count(), 0, "Client navigation does not reopen a dismissed poster");
  assert.deepEqual(errors, [], "No browser runtime errors");
  console.log(JSON.stringify({ passed: true, pages: results, sitemapUrls: urls.length, widths: [320, 390, 768, 1440], artifacts }, null, 2));
} finally { await browser.close(); }
