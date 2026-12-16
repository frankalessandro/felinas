/**
 * Sitemap para Google (Search Console). Se genera en el build, sin dependencias: son pocas
 * páginas y cada una declara su versión en el otro idioma (xhtml:link), igual que el <head>.
 * Al agregar una página nueva, sumarla a PAGES.
 */
import type { APIRoute } from "astro";
import { LANGS, localizePath } from "../i18n";

const PAGES = ["/", "/academia/", "/show/"];

export const GET: APIRoute = ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;

  const urls = PAGES.flatMap((page) =>
    LANGS.map((lang) => {
      const alternates = LANGS.map(
        (alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${abs(localizePath(alt, page))}"/>`,
      ).join("\n");
      return `  <url>
    <loc>${abs(localizePath(lang, page))}</loc>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(localizePath("es", page))}"/>
  </url>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
