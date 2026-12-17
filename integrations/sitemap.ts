// sitemap.xml from the built pages (19-quality SEO). Pages marked noindex (admin, dev, 404, wall delete…) stay out;
// each page lists its language twins from the hreflang links Base.astro already printed.
import type { AstroIntegration } from 'astro';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function sitemapXml(pages: { url: string; html: string }[]): string {
  const entries = pages
    .filter((p) => !/<meta name="robots" content="noindex/.test(p.html))
    .sort((a, b) => a.url.localeCompare(b.url))
    .map((p) => {
      const alts = [...p.html.matchAll(/<link rel="alternate" hreflang="([a-z-]+)" href="([^"]+)"/g)]
        .map(([, lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
        .join('');
      return `<url><loc>${p.url}</loc>${alts}</url>`;
    });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`;
}

export default function sitemap(): AstroIntegration {
  let site = '';
  return {
    name: 'shq:sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site!;
      },
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const pages = (readdirSync(root, { recursive: true }) as string[])
          .map((f) => f.replaceAll('\\', '/'))
          .filter((f) => f.endsWith('index.html')) // every page is <route>/index.html (trailingSlash: 'always'); 404.html is not a page
          .map((f) => ({ url: new URL(f.slice(0, -'index.html'.length), site).href, html: readFileSync(root + f, 'utf8') }));
        const xml = sitemapXml(pages);
        writeFileSync(root + 'sitemap.xml', xml);
        logger.info(`sitemap: ${xml.split('<url>').length - 1} pages`);
      },
    },
  };
}
