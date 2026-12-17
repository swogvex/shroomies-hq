<p align="center">
  <img src=".github/readme/banner.svg" alt="Shroomies HQ, the unofficial fan HQ for Tiffany Day" width="100%">
</p>

<p align="center">
  <b>A fan site for Tiffany Day, built like a corkboard covered in flyers.</b><br>
  Every release, a tracker for the next one, a fan wall, and stickers hidden on every page.
</p>

<p align="center">
  <img alt="status" src="https://img.shields.io/badge/status-pre--launch-c7f26a?style=flat-square&labelColor=121216">
  <img alt="ci" src="https://img.shields.io/github/actions/workflow/status/swogvex/shroomies-hq/ci.yml?branch=main&style=flat-square&labelColor=121216&label=ci">
  <img alt="lighthouse" src="https://img.shields.io/badge/lighthouse-95%2B-c7f26a?style=flat-square&labelColor=121216">
  <img alt="accessibility" src="https://img.shields.io/badge/WCAG-2.2%20AA-9aa6ff?style=flat-square&labelColor=121216">
  <img alt="cookies" src="https://img.shields.io/badge/cookies-none-ededea?style=flat-square&labelColor=121216">
  <img alt="languages" src="https://img.shields.io/badge/lang-english%20%7C%20espa%C3%B1ol-ededea?style=flat-square&labelColor=121216">
  <img alt="license" src="https://img.shields.io/badge/license-all%20rights%20reserved-ff4a1c?style=flat-square&labelColor=121216">
</p>

<p align="center">
  <a href="https://shroomieshq.xyz">shroomieshq.xyz</a> ·
  <a href="#-how-its-built">how it's built</a> ·
  <a href="SECURITY.md">security</a> ·
  <a href="ACCESSIBILITY.md">accessibility</a> ·
  <a href="README.es.md">español</a>
</p>

---

## ── the tracklist

The site is a CD. A remote with an LCD runs it, every section is a track, and each era of her music
has its own colour.

<p align="center">
  <img src=".github/readme/tracklist.svg" alt="Tracklist: 01 Portal, 02 The Shelf, 03 The Waveform, 06 The Journal, 07 Corkboard and B1 Aura reading are live; 04 Tiff's room and 05 Scrapbook are coming soon" width="100%">
</p>

<table>
  <tr>
    <td width="33%" align="center"><img src=".github/readme/screen-home.webp" alt="The home page: song of the day with a 30-second preview, days since the last release, and the remote"><br><sub><b>01 portal</b> · song of the day</sub></td>
    <td width="33%" align="center"><img src=".github/readme/screen-music.webp" alt="The Shelf: era switch and a shelf of CDs per era"><br><sub><b>02 the shelf</b> · every release</sub></td>
    <td width="33%" align="center"><img src=".github/readme/screen-tracker.webp" alt="The Waveform: stat tiles and the career waveform"><br><sub><b>03 the waveform</b> · release tracker</sub></td>
  </tr>
</table>

> **Unofficial.** Made by a fan, not affiliated with or endorsed by Tiffany Day or her label. No
> lyrics, no hosted audio: previews and players are the official ones, and load only when you press play.

## ── how it's built

<p align="center">
  <img src=".github/readme/how-it-works.svg" alt="Markdown content, MusicBrainz and tour dates feed an Astro build that runs every night. Vercel in Frankfurt serves the static site and the wall API; the wall lives in Neon Postgres in the EU and Resend mails the owner a weekly digest" width="100%">
</p>

<p>
  <img alt="Astro" src="https://img.shields.io/badge/astro-121216?style=flat-square&logo=astro&logoColor=ededea">
  <img alt="TypeScript" src="https://img.shields.io/badge/typescript-121216?style=flat-square&logo=typescript&logoColor=ededea">
  <img alt="Vercel" src="https://img.shields.io/badge/vercel-121216?style=flat-square&logo=vercel&logoColor=ededea">
  <img alt="Neon" src="https://img.shields.io/badge/neon%20postgres-121216?style=flat-square&logo=postgresql&logoColor=ededea">
  <img alt="Vitest" src="https://img.shields.io/badge/vitest-121216?style=flat-square&logo=vitest&logoColor=ededea">
  <img alt="Playwright" src="https://img.shields.io/badge/playwright-121216?style=flat-square&logo=playwright&logoColor=ededea">
</p>

Plain HTML and CSS first; the few interactive parts are small vanilla TypeScript islands. No UI
framework, three runtime dependencies.

```text
src/
├─ content/     releases, eras, journal, pages · Markdown, EN + ES
├─ views/       one view per section, shared by both languages
├─ components/  the remote, stickers, the wall, the era skins…
├─ scripts/     the small client-side islands
└─ pages/       routes, the wall API and the nightly jobs
```

<details>
<summary><b>run it locally</b></summary>

```bash
# Node 24
npm ci
npm run dev        # http://localhost:4321
npm run check      # types
npm test           # unit tests
npm run build && npm run test:e2e
```

The fan wall needs a Postgres database (`.env.example` lists the variables); everything else runs
without one. The code is here to read, not to reuse: see [license](#-license).
</details>

## ── privacy & security

| | |
|---|---|
| **visitors** | no cookies, no accounts, no ads · settings stay in your browser |
| **analytics** | Vercel Web Analytics and Speed Insights · cookie-free totals only |
| **fan wall** | no email asked · IPs only as a daily hash, deleted after 24 h · every note read before it shows |
| **headers** | strict Content Security Policy · HSTS · no third-party request before you click |

Found a vulnerability? Please read [SECURITY.md](SECURITY.md) instead of opening an issue.
Full privacy policy: [shroomieshq.xyz/privacy](https://shroomieshq.xyz/privacy/).

## ── support

Shroomies HQ is free, ad-free and made in my spare time. If it makes your day a bit better:

<a href="https://ko-fi.com/swogvex"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/support%20on-ko--fi-ff8fc7?style=for-the-badge&logo=kofi&logoColor=121216&labelColor=ededea"></a>

Bugs, typos and ideas: [CONTRIBUTING.md](CONTRIBUTING.md) · help: [SUPPORT.md](SUPPORT.md).

## ── license

**All rights reserved** ([LICENSE](LICENSE)). The code, designs, stickers and texts are published to
be read, not reused. Photos are used with written permission, for this site only.
Fonts and data keep their own licences: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<p align="center"><sub>made in spain by a shroomie · <code>shroomieshq.xyz</code> · © 2026 swogvex</sub></p>
