// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import noImageEndpoint from './integrations/no-image-endpoint.ts';
import og from './integrations/og.ts';
import search, { spanish404 } from './integrations/search.ts';
import sitemap from './integrations/sitemap.ts';

export default defineConfig({
  site: 'https://shroomieshq.xyz',
  trailingSlash: 'always',
  i18n: {
    // locale list lives here and in src/i18n/index.ts; PT and JA can join later
    locales: ['en', 'es'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // the wall API answers in well under a second; the cap stops a hung database call from billing for minutes
  adapter: vercel({ maxDuration: 10 }),
  integrations: [noImageEndpoint(), og(), search(), spanish404(), sitemap()],
  // LA '26 is the default room: /room/ holds it, so its own address points there (one canonical page)
  redirects: { '/room/la-2026/': '/room/', '/es/room/la-2026/': '/es/room/' },
  security: {
    // Astro adds hashes for its own scripts and styles; frame-ancestors only works as a header (vercel.json).
    csp: {
      // 'wasm-unsafe-eval' lets the search run Pagefind's WebAssembly; it does not allow eval() of JavaScript
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        'frame-src https://open.spotify.com https://www.youtube-nocookie.com',
        'media-src https://audio-ssl.itunes.apple.com', // Apple's 30-second previews, requested only when play is pressed
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        'upgrade-insecure-requests',
      ],
    },
  },
});
