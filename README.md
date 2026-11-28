# AIM Construct

Public website for AIM Construct: window and door installation, replacement and
repair, carpentry and finishing work. Romanian and Russian.

Plain HTML, CSS and JavaScript. No framework and no runtime dependencies: a small
Node script turns the content in `content/` into static pages in `dist/`.

## Run it

```bash
npm run build
```

```bash
npm run serve
```

Then open http://localhost:8788. Node 20 or newer is required. The build prints a
list of things still to resolve before launch (missing company details, missing
photos, unset environment variables).

## Layout

| Path | What it holds |
|---|---|
| `content/site.json` | Brand, contact links, colours, hero, about, order of the home sections |
| `content/ui.json` | Every interface string, in `ro` and `ru` |
| `content/services/*.json` | One file per category: 39 services with full page content in both languages |
| `content/gallery.json` | Gallery projects (title, description, alt text, category) |
| `content/legal.json` | Privacy, terms and cookie pages (drafts, need legal review) |
| `site/templates/` | Page templates as plain JS functions returning HTML strings |
| `site/css/` | Stylesheets, concatenated in file-name order into one `site.css` |
| `site/js/` | Browser scripts: navigation, search, gallery, forms |
| `site/assets/` | Self-hosted fonts (SIL OFL), photos, favicon |
| `build/` | `build.mjs` (generator), `source.mjs` (where content comes from), `seed.mjs` (seed migration), `serve.mjs` (local preview) |
| `supabase/` | Migrations and Edge Functions, see `docs/supabase.md` |
| `docs/` | Architecture notes and the content brief |

## Decisions worth knowing

- **Static pages, generated.** Each service has a real HTML page per language, so
  search engines get full content and correct `hreflang` pairs. Publishing from the
  admin panel will trigger a rebuild rather than rendering content in the browser.
- **URLs.** `/ro/servicii/<slug>/` and `/ru/uslugi/<slug>/`. `/` redirects to the
  remembered language, else the browser's, else Romanian. All paths come from
  `urls()` in `site/templates/helpers.mjs`.
- **Search** runs in the browser on `search-<lang>.json`, built from names and
  keywords in both languages, with diacritics folded.
- **Forms** post to Supabase Edge Functions (`submit-contact`, `submit-review`).
  A success message is shown only when the server answers `{ "saved": true }`.
  Until `SUPABASE_URL` is set the forms tell the visitor to phone instead.
- **Reviews** are never seeded. Only approved rows from the database are rendered.
- **Sparkled graphite** (`site/css/03-sparkle.css`) is used on frame-like elements
  only: the hero frame, primary buttons, the footer rule, the intro sashes. It has a
  static variant for `prefers-reduced-motion` and is removed for `prefers-contrast: more`.
- **Security headers** including a Content-Security-Policy are generated into
  `dist/_headers` for Cloudflare Pages. No inline scripts are used.

## Cloudflare Pages

Build command `npm run build`, output directory `dist`, environment variables as
in `.env.example`.

## Status

- Phase 3, public site: done.
- Phase 4, backend: schema, security policies, seed and form endpoints are in
  `supabase/` and are applied by the Supabase GitHub integration. The remaining
  dashboard steps are in `docs/supabase.md`.
- Phase 5, admin panel: next.

## Other builds

```bash
node build/seed.mjs
```

regenerates the seed migration from `content/` (only useful before the first deploy).

```bash
OUT_DIR=dist-preview PREVIEW_RELATIVE=1 node build/build.mjs
```

writes a copy with relative URLs that works from any folder, for previews.
