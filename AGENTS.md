# AGENTS.md

## What this is

A static Preact SPA plus a headless Node library/CLI that renders SVG and PNG title
cards. There is no backend: PNG is rasterized client-side (canvas) in the browser and
with `@resvg/resvg-js` in Node.

## Commands

```bash
vp install          # install (pnpm)
vp dev              # dev server
vp build            # production build -> dist/
vp preview          # serve dist/
vp test             # vitest
vp check            # format + lint + type-check (type-aware lint is enabled in vite.config.ts)
vp pack             # library + CLI -> dist-node/ (mod.js, cli.js)
npm run cli -- --help
```

## Architecture

| Path                               | Role                                                                                                                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/layouts/definitions/*`        | The 4 layouts (`card`, `widecard`, `widescreen`, `badge`). Each exports `defaultOptions`, `getDimensions`, `generate(options) => SVG string`, optional `normalize`, and `fields`. |
| `src/layouts/common-fields.ts`     | Shared declarative field groups (background, border, typography, media).                                                                                                          |
| `src/layouts/types.ts`             | `LayoutField` descriptors and `LayoutDefinition` (see `registerLayout`).                                                                                                          |
| `src/components/fields/Field.tsx`  | Renders any field type from its descriptor; `DynamicFieldRenderer.tsx` filters (`visibleIf`), groups and maps them.                                                               |
| `src/generators/svg-builder.ts`    | 160-line SVG **string** builder (`El`, `Svg`). No DOM, no svg.js.                                                                                                                 |
| `src/generators/svg-base.ts`       | Card chrome: a11y metadata, font imports, gradients, shadow filter, background painting.                                                                                          |
| `src/generators/elements.ts`       | Logo, title, multi-line description.                                                                                                                                              |
| `src/generators/vertical-stack.ts` | Alignment math for logo + text.                                                                                                                                                   |
| `src/utils/normalizer.ts`          | The only place defaults and coercion happen. No schema library.                                                                                                                   |
| `src/utils/cli-parser.ts`          | Flag → nested option mapping (`--bg-color`, `--background.color`, `--title-font-size`), plus `--help` generated from field descriptors.                                           |
| `src/utils/url-params.ts`          | `?format=badge&title=…` → options, by reusing the CLI parser.                                                                                                                     |
| `src/utils/headless-export.ts`     | `generateSVGString` / `generatePNGBuffer` / `writeCardToFile` for Node.                                                                                                           |

Data flow: `CardOptions` → `generateSVG()` → layout `generate()` → SVG string →
`innerHTML` (preview), Blob download (SVG/PNG in browser), or resvg (CLI/PNG).

## Rules

- **No schema library.** Types are plain interfaces in `src/types.ts` and in each
  layout definition; runtime normalization is hand-written in `normalizer.ts`.
- **SVG is a string.** Never interpolate user text into markup directly — use
  `El.text()` / `El.attr()`, which escape through `escapeXml()`.
- **Adding an option** = update the options interface, its value in `defaultOptions`,
  and a `LayoutField` descriptor. The descriptor alone drives the form, the CLI help
  and `--help` examples, so the three can't drift.
- **Adding a layout** = an object satisfying `LayoutDefinition` passed to
  `registerLayout()`; it is automatically exposed in the UI, the CLI and
  `?format=…`. `tests/render.test.ts` sweeps every registered layout through resvg.
- **Layout math** belongs in `vertical-stack.ts` / the layout file, not in components.

## Gotchas

- `coerceValue` turns numeric-looking flag values into numbers; a `title` of `2024`
  therefore falls back to the default (pre-existing; string-only options need a
  non-numeric value).
- Fonts are `@import`ed inside the SVG. An SVG loaded as an image (browser PNG export
  and CLI PNG) cannot fetch them, so those paths fall back to system fonts. Fixing
  this means inlining base64 `@font-face` or rasterizing text to paths.
- The SVG root no longer carries `version="1.1"` or `xmlns:xlink` (images use `href`,
  not `xlink:href`); consumers that parse as XML should not depend on them.
- Tests run in `node` env; use `tests/dom.ts` (`ensureTestDom`, `svgNode`) to render
  Preact or to query generated markup.
