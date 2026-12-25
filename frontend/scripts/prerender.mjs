// Runs after `vite build`: writes ready HTML for public pages, sitemap.xml and robots.txt.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SITE_URL = (process.env.SITE_URL || "http://localhost:4173").replace(/\/$/, "");
const DIST = path.resolve("dist");
const SSR = path.resolve("dist-ssr/entry-server.js");

const { PUBLIC_PATHS, breadcrumbsFor, metaFor, render } = await import(pathToFileURL(SSR));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function head(pagePath) {
  const m = metaFor(pagePath);
  const url = SITE_URL + (m.path === "/" ? "/" : m.path);
  const crumbs = breadcrumbsFor(pagePath);
  const tags = [
    `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="robots" content="${m.index ? "index, follow" : "noindex"}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Flyghting" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og-image.jpg" />`,
    `<meta property="og:image:alt" content="Aircraft wing above the clouds at sunrise" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  if (crumbs) {
    const data = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.label,
        item: SITE_URL + c.to,
      })),
    };
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`);
  }
  return tags.join("\n    ");
}

const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8");

// Shell for pages that depend on the visitor (results, bookings, administration)
fs.writeFileSync(
  path.join(DIST, "app.html"),
  template
    .replace(
      "<!--seo-->",
      `<meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <title>Flyghting</title>\n    <meta name="robots" content="noindex" />`
    )
    .replace("<!--app-->", "")
);

for (const p of PUBLIC_PATHS) {
  const html = template
    .replace("<!--seo-->", () => head(p))
    .replace('<div id="root"><!--app-->', () => `<div id="root" data-path="${p}">${render(p)}`);
  const dir = path.join(DIST, p);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

const urls = PUBLIC_PATHS.filter((p) => metaFor(p).index);
fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`)
    .join("\n")}\n</urlset>\n`
);
fs.writeFileSync(
  path.join(DIST, "robots.txt"),
  `User-agent: *\nDisallow: /api/\nDisallow: /admin\nDisallow: /bookings\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
);
fs.rmSync(path.resolve("dist-ssr"), { recursive: true, force: true });
console.log(`Prerendered ${PUBLIC_PATHS.length} pages, ${urls.length} in sitemap.xml (${SITE_URL})`);
