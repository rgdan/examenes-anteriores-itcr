# Working in this repository

## Purpose and architecture

This independent, Spanish-language static site helps students browse past ITCR exams. It is not an official service and is not affiliated with TEC. Contact the project at [@eeepycar on Telegram](https://t.me/eeepycar). It is built with Next.js static export, React, TypeScript, and CSS, then hosted on GitHub Pages. The build prepares course pages and Open Graph images from the local `exams/` archive; requests are served as static files, with no request-time rendering or application server.

| Location | Responsibility |
| --- | --- |
| `src/app/` | Spanish routes and metadata |
| `src/components/` | Shared page layouts, course/exam browsing, navigation, and browser controls |
| `src/lib/` | Archive catalog parsing, grouping, route helpers, and labels |
| `assets/` | Source favicon and local fonts |
| `docs/images/` | Documentation screenshots and social-image examples |
| `.generated/` | Ignored catalog generated from the local archive |
| `scripts/` | Archive preparation, index and Open Graph generation, preview, and exported-artifact checks |
| `tests/` | Node tests and browser interaction checks |
| `next.config.ts` | Static export and GitHub Pages base path |

`src/app/` and `src/lib/` read the archive catalog at build time. Keep catalog loading, grouping, and archive processing on the build side; do not import the full archive catalog into client components. Pass client code only the page data it needs. The browser stores the appearance preference, never catalog data or PDF contents.

## Local development

Use Node.js 22 or later. A fresh checkout needs an authorized local archive under `exams/`; Git ignores that directory. Preserve an existing local archive. `npm run dev` and `npm run build` run preparation steps that regenerate `.generated/index.json`, copy indexed PDFs into generated public assets, and prepare course preview images.

```sh
npm ci
npm run dev
```

The local app is available at `http://localhost:3000/examenes-anteriores-itcr/`. The exported-site preview is available at `http://localhost:3000/examenes-anteriores-itcr/` after `npm run preview`.

## Change conventions

- Make the smallest complete change. Read the affected flow and its callers before editing; keep routes, generated pages, metadata, and checks consistent.
- Preserve the repository's semantic HTML and authored CSS. Use existing helpers and components. Keep shared student-facing labels in `src/lib/labels.ts`.
- Use native links for navigation and buttons for actions. Preserve keyboard use, visible focus, contrast, responsive layouts, and reduced-motion preferences.
- Validate archive filenames and metadata at the build boundary. Preserve direct PDF links and their preview fallback.
- Keep `exams/`, generated `.generated/index.json`, local archive metadata, and temporary browser artifacts out of commits. Do not replace a user's local archive.
- Treat the catalog as build input. Do not add archive catalogs or PDF contents to client bundles.

## Data and navigation contracts

- Public routes use `/<school>/<subject>/`; preserve the `/examenes-anteriores-itcr` GitHub Pages base path and links that work when opened directly. The header shows the project name as text. Phones use a native school popover with direct links; its button works without scripts and older browsers retain inline links. All exam years start collapsed.
- Archive names use positive partial numbers without leading zeroes. Summer exams use `verano/`. Enunciado and solution files use `_E` and `_S` and share the same exam identity; preserve variants and variations when changing grouping.

## Skills and project guidance

- Consult globally installed Modern Web Guidance when available for web platform changes; keep developer skills outside this repository.
- Antislop may be selected through the current session's skills. It is not bundled in this repository; follow it when explicitly active rather than expecting a local copy.

## Verification

For changes that affect the static app, run the relevant checks. Full local verification after preparing the archive:

```sh
npm run build
npm run verify
npm test && npm run typecheck
npm run test:browser
```

Run browser tests after a successful build and exported-artifact verification. Report the checks actually run and any limitations. Do not claim a live deployment, browser, device, or external link was verified unless it was.

## Design implementation

Use native HTML controls and authored CSS. Do not add a UI component library. The visual direction is documented in `docs/DESIGN.md`.
