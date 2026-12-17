import { describe, expect, it } from 'vitest';
import { sitemapXml } from '../../integrations/sitemap';

const page = (url: string, head: string) => ({ url, html: `<html><head>${head}</head><body></body></html>` });

describe('sitemapXml', () => {
  it('lists indexable pages with their language twins and leaves noindex pages out', () => {
    const xml = sitemapXml([
      page('https://shroomieshq.xyz/music/', '<link rel="alternate" hreflang="en" href="https://shroomieshq.xyz/music/" /><link rel="alternate" hreflang="es" href="https://shroomieshq.xyz/es/music/" />'),
      page('https://shroomieshq.xyz/admin/', '<meta name="robots" content="noindex, nofollow" />'),
    ]);
    expect(xml).toContain('<loc>https://shroomieshq.xyz/music/</loc>');
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="es" href="https://shroomieshq.xyz/es/music/"/>');
    expect(xml).not.toContain('/admin/');
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });
});
