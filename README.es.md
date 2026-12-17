<p align="center">
  <img src=".github/readme/banner.svg" alt="Shroomies HQ, el cuartel fan no oficial de Tiffany Day" width="100%">
</p>

<p align="center">
  <b>Una web fan de Tiffany Day, hecha como un corcho lleno de flyers.</b><br>
  Toda su música, un contador hasta el próximo lanzamiento, un muro de fans y pegatinas escondidas en cada página.
</p>

<p align="center">
  <img alt="estado" src="https://img.shields.io/badge/estado-antes%20del%20lanzamiento-c7f26a?style=flat-square&labelColor=121216">
  <img alt="ci" src="https://img.shields.io/github/actions/workflow/status/swogvex/shroomies-hq/ci.yml?branch=main&style=flat-square&labelColor=121216&label=ci">
  <img alt="lighthouse" src="https://img.shields.io/badge/lighthouse-95%2B-c7f26a?style=flat-square&labelColor=121216">
  <img alt="accesibilidad" src="https://img.shields.io/badge/WCAG-2.2%20AA-9aa6ff?style=flat-square&labelColor=121216">
  <img alt="cookies" src="https://img.shields.io/badge/cookies-ninguna-ededea?style=flat-square&labelColor=121216">
  <img alt="idiomas" src="https://img.shields.io/badge/idioma-english%20%7C%20espa%C3%B1ol-ededea?style=flat-square&labelColor=121216">
  <img alt="licencia" src="https://img.shields.io/badge/licencia-todos%20los%20derechos%20reservados-ff4a1c?style=flat-square&labelColor=121216">
</p>

<p align="center">
  <a href="https://shroomieshq.xyz/es/">shroomieshq.xyz</a> ·
  <a href="#-cómo-está-hecha">cómo está hecha</a> ·
  <a href="SECURITY.md">seguridad</a> ·
  <a href="ACCESSIBILITY.md">accesibilidad</a> ·
  <a href="README.md">english</a>
</p>

---

## ── la lista de pistas

La web es un CD: se maneja con un mando con pantalla LCD, cada sección es una pista y cada etapa de su
música tiene su propio color.

<p align="center">
  <img src=".github/readme/tracklist.svg" alt="Lista de pistas: 01 Portal, 02 The Shelf, 03 The Waveform, 06 The Journal, 07 Corkboard y B1 Aura reading ya están; 04 Tiff's room y 05 Scrapbook llegan pronto" width="100%">
</p>

<table>
  <tr>
    <td width="33%" align="center"><img src=".github/readme/screen-home.webp" alt="La portada: canción del día con un avance de 30 segundos, días desde el último lanzamiento y el mando"><br><sub><b>01 portal</b> · canción del día</sub></td>
    <td width="33%" align="center"><img src=".github/readme/screen-music.webp" alt="The Shelf: selector de era y una estantería de CDs por era"><br><sub><b>02 the shelf</b> · toda la música</sub></td>
    <td width="33%" align="center"><img src=".github/readme/screen-tracker.webp" alt="The Waveform: cifras y la onda de su carrera"><br><sub><b>03 the waveform</b> · el contador</sub></td>
  </tr>
</table>

> **No oficial.** La hace un fan, sin relación con Tiffany Day ni con su sello. Sin letras y sin audio
> alojado: los avances y reproductores son los oficiales, y solo se cargan cuando pulsas play.

## ── cómo está hecha

<p align="center">
  <img src=".github/readme/how-it-works.svg" alt="El contenido en Markdown, MusicBrainz y las fechas de gira alimentan una compilación de Astro que se ejecuta cada noche. Vercel en Fráncfort sirve la web estática y la API del muro; el muro se guarda en Neon Postgres en la UE y Resend manda un resumen semanal" width="100%">
</p>

<p>
  <img alt="Astro" src="https://img.shields.io/badge/astro-121216?style=flat-square&logo=astro&logoColor=ededea">
  <img alt="TypeScript" src="https://img.shields.io/badge/typescript-121216?style=flat-square&logo=typescript&logoColor=ededea">
  <img alt="Vercel" src="https://img.shields.io/badge/vercel-121216?style=flat-square&logo=vercel&logoColor=ededea">
  <img alt="Neon" src="https://img.shields.io/badge/neon%20postgres-121216?style=flat-square&logo=postgresql&logoColor=ededea">
  <img alt="Vitest" src="https://img.shields.io/badge/vitest-121216?style=flat-square&logo=vitest&logoColor=ededea">
  <img alt="Playwright" src="https://img.shields.io/badge/playwright-121216?style=flat-square&logo=playwright&logoColor=ededea">
</p>

HTML y CSS primero; las pocas partes interactivas son islas pequeñas en TypeScript sin framework.
Tres dependencias en producción.

```text
src/
├─ content/     lanzamientos, eras, diario, páginas · Markdown, EN + ES
├─ views/       una vista por sección, compartida por los dos idiomas
├─ components/  el mando, las pegatinas, el muro, las pieles de era…
├─ scripts/     las islas pequeñas del navegador
└─ pages/       rutas, la API del muro y las tareas nocturnas
```

<details>
<summary><b>ejecutarla en local</b></summary>

```bash
# Node 24
npm ci
npm run dev        # http://localhost:4321
npm run check      # tipos
npm test           # pruebas unitarias
npm run build && npm run test:e2e
```

El muro de fans necesita una base de datos Postgres (`.env.example` lista las variables); todo lo demás
funciona sin ella. El código está para leerlo, no para reutilizarlo: mira la [licencia](#-licencia).
</details>

## ── privacidad y seguridad

| | |
|---|---|
| **visitantes** | sin cookies, sin cuentas, sin anuncios · los ajustes se quedan en tu navegador |
| **analítica** | Vercel Web Analytics y Speed Insights · solo totales, sin cookies |
| **muro de fans** | no pide email · la IP solo como un hash diario, borrado a las 24 h · cada nota se lee antes de salir |
| **cabeceras** | Content Security Policy estricta · HSTS · ninguna petición a terceros antes de que pulses |

¿Has encontrado una vulnerabilidad? Lee [SECURITY.md](SECURITY.md) en vez de abrir un issue.
Política de privacidad completa: [shroomieshq.xyz/es/privacy](https://shroomieshq.xyz/es/privacy/).

## ── apoyar

Shroomies HQ es gratis, sin anuncios y la hago en mi tiempo libre. Si te alegra un poco el día:

<a href="https://ko-fi.com/swogvex"><img alt="Apoyar en Ko-fi" src="https://img.shields.io/badge/apoyar%20en-ko--fi-ff8fc7?style=for-the-badge&logo=kofi&logoColor=121216&labelColor=ededea"></a>

Errores, erratas e ideas: [CONTRIBUTING.md](CONTRIBUTING.md) · ayuda: [SUPPORT.md](SUPPORT.md).

## ── licencia

**Todos los derechos reservados** ([LICENSE](LICENSE)). El código, los diseños, las pegatinas y los
textos se publican para leerlos, no para reutilizarlos. Las fotos se usan con permiso escrito, solo para
esta web. Las tipografías y los datos mantienen sus propias licencias:
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<p align="center"><sub>hecha en españa por un shroomie · <code>shroomieshq.xyz</code> · © 2026 swogvex</sub></p>
