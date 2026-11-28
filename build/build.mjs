// Static site generator for AIM Construct. No dependencies.
//   node build/build.mjs            -> writes ./dist
// Content comes from ./content (the seed). When SUPABASE_URL and SUPABASE_ANON_KEY
// are set, the published snapshot stored in Supabase replaces the seed (see build/source.mjs).
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { urls, LANGS, logo } from '../site/templates/helpers.mjs';
import { homePage, catalogPage, servicePage, galleryPage, legalPage, notFoundPage } from '../site/templates/pages.mjs';
import { loadContent } from './source.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// OUT_DIR lets the preview build live next to the production build.
const dist = path.join(root, process.env.OUT_DIR || 'dist');
// PREVIEW_RELATIVE=1 rewrites every root-absolute URL to a relative one, so the site
// can be opened from any folder or host path (used for previews, never for production).
const relative = !!process.env.PREVIEW_RELATIVE;
const warnings = [];
const warn = (m) => warnings.push(m);

const env = {
  siteUrl: (process.env.SITE_URL || 'http://localhost:8788').replace(/\/$/, ''),
  supabaseUrl: (process.env.SUPABASE_URL || '').replace(/\/$/, ''),
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '',
  year: new Date().getFullYear(),
};
if (!process.env.SITE_URL) warn('SITE_URL is not set: canonical URLs and the sitemap point to http://localhost:8788.');
if (!env.supabaseUrl) warn('SUPABASE_URL is not set: the contact and review forms will tell visitors to phone instead.');
if (!env.turnstileSiteKey) warn('TURNSTILE_SITE_KEY is not set: forms have no CAPTCHA widget.');

const { site, ui, gallery, legal, categories, reviews, source } = await loadContent(root, env, warn);

/* ---------- normalise the catalogue ---------- */
const HEX = /^#[0-9a-f]{6}$/i;
for (const k of ['forest', 'olive', 'sage', 'silver']) if (!HEX.test(site.design[k])) throw new Error(`design.${k} must be a #rrggbb colour`);

const services = {};
const slugSeen = { ro: new Set(), ru: new Set() };
const catalog = { categories: [], byId: {}, services };
for (const file of categories) {
  const cat = { ...file.category, items: [] };
  const pool = site.category_images[cat.id] || [];
  file.services.forEach((s, i) => {
    if (services[s.id]) throw new Error(`Duplicate service id: ${s.id}`);
    for (const l of LANGS) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug[l])) throw new Error(`Bad slug ${s.slug[l]}`);
      if (slugSeen[l].has(s.slug[l])) throw new Error(`Duplicate ${l} slug: ${s.slug[l]}`);
      slugSeen[l].add(s.slug[l]);
      if (s.summary[l].length > 160) warn(`Summary longer than 160 characters: ${s.id} (${l})`);
    }
    const svc = { ...s, category: cat.id, image: s.image !== undefined ? s.image : pool.length ? pool[i % pool.length] : null };
    if (!svc.image) warn(`No photo for service "${s.name.ro}" (a neutral panel is shown instead).`);
    services[s.id] = svc;
    if (s.active !== false) cat.items.push(svc);
  });
  catalog.categories.push(cat);
  catalog.byId[cat.id] = cat;
}
for (const m of site.main_services) for (const id of m.featured) if (!services[id]) throw new Error(`main_services refers to unknown service: ${id}`);
const b = site.business;
for (const k of ['legal_name', 'idno', 'address', 'email']) if (!b[k]) warn(`business.${k} is empty: legal pages show a visible placeholder.`);

/* ---------- output helpers ---------- */
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const pages = [];
async function emit(urlPath, html, { index = true } = {}) {
  const file = urlPath.endsWith('/') ? path.join(dist, urlPath, 'index.html') : path.join(dist, urlPath);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  if (index) pages.push(urlPath);
}

/* ---------- assets ---------- */
const cssDir = path.join(root, 'site/css');
const css = (await Promise.all((await readdir(cssDir)).filter((f) => f.endsWith('.css')).sort().map((f) => readFile(path.join(cssDir, f), 'utf8')))).join('\n');
await mkdir(path.join(dist, 'css'), { recursive: true });
await writeFile(path.join(dist, 'css/site.css'), css);
await cp(path.join(root, 'site/js'), path.join(dist, 'js'), { recursive: true });
await cp(path.join(root, 'site/assets'), path.join(dist, 'assets'), { recursive: true });
// Public browser configuration. Only values that are safe to expose belong here.
await writeFile(
  path.join(dist, 'js/config.js'),
  `window.AIM_CONFIG=${JSON.stringify({ apiBase: env.supabaseUrl, anonKey: env.supabaseAnonKey, turnstileSiteKey: env.turnstileSiteKey })};\n`
);
const jsFiles = await readdir(path.join(dist, 'js'));
const hash = createHash('sha1').update(css);
for (const f of jsFiles.sort()) hash.update(await readFile(path.join(dist, 'js', f)));
const assetV = hash.digest('hex').slice(0, 8);

/* ---------- pages ---------- */
const u = urls(site);
for (const lang of LANGS) {
  const ctx = { site, ui, lang, env, gallery, legal, catalog, reviews, assetV };
  await emit(u.home(lang), homePage(ctx));
  await emit(u.catalog(lang), catalogPage(ctx));
  await emit(u.gallery(lang), galleryPage(ctx));
  for (const cat of catalog.categories) for (const s of cat.items) await emit(u.service(lang, s), servicePage(ctx, s));
  for (const key of ['privacy', 'terms', 'cookies']) await emit(u.legal(lang, key), legalPage(ctx, key));

  // Search index: `n` name, `k` keywords, `x` the other language's name and keywords (all normalised).
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е').replace(/[^a-z0-9а-я]+/g, ' ').trim();
  const o = lang === 'ro' ? 'ru' : 'ro';
  const featured = new Set(site.main_services.flatMap((m) => m.featured.slice(0, 2)));
  const items = catalog.categories.flatMap((cat) =>
    cat.items.map((s) => ({
      t: s.name[lang],
      c: cat.name[lang],
      u: u.service(lang, s),
      n: norm(s.name[lang]),
      k: norm([...(s.keywords?.[lang] || []), cat.name[lang]].join(' ')),
      x: norm([s.name[o], ...(s.keywords?.[o] || [])].join(' ')),
      ...(featured.has(s.id) ? { f: 1 } : {}),
    }))
  );
  await writeFile(path.join(dist, `search-${lang}.json`), JSON.stringify({ items }));
}
await emit('/404.html', notFoundPage({ site, ui, lang: 'ro', env, gallery, legal, catalog, reviews, assetV }), { index: false });

// Root: shows the logo and goes straight to the site. The script picks the remembered
// language, else the browser's, else Romanian; without scripts a refresh goes to Romanian.
await emit(
  '/index.html',
  `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${site.brand}</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${env.siteUrl}/ro/"><link rel="alternate" hreflang="ro" href="${env.siteUrl}/ro/"><link rel="alternate" hreflang="ru" href="${env.siteUrl}/ru/"><link rel="alternate" hreflang="x-default" href="${env.siteUrl}/ro/"><link rel="stylesheet" href="/css/site.css?v=${assetV}"><script src="/js/redirect.js?v=${assetV}"></script><noscript><meta http-equiv="refresh" content="0; url=/ro/"></noscript></head><body><main class="root-logo"><a href="/ro/" aria-label="${site.brand}">${logo(site, { variant: 'full' })}</a></main></body></html>`,
  { index: false }
);

/* ---------- sitemap, robots, headers ---------- */
const pairs = new Map();
const alt = (p) => {
  // Map a /ro/... URL to its /ru/... twin using the same builders the templates use.
  for (const cat of catalog.categories) for (const s of cat.items) if (u.service('ro', s) === p) return u.service('ru', s);
  for (const fn of [u.home, u.catalog, u.gallery]) if (fn('ro') === p) return fn('ru');
  for (const key of ['privacy', 'terms', 'cookies']) if (u.legal('ro', key) === p) return u.legal('ru', key);
  return null;
};
for (const p of pages.filter((x) => x.startsWith('/ro/'))) pairs.set(p, alt(p));
const today = new Date().toISOString().slice(0, 10);
const entry = (loc, ro, ru) =>
  `<url><loc>${env.siteUrl}${loc}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="ro" href="${env.siteUrl}${ro}"/><xhtml:link rel="alternate" hreflang="ru" href="${env.siteUrl}${ru}"/><xhtml:link rel="alternate" hreflang="x-default" href="${env.siteUrl}${ro}"/></url>`;
await writeFile(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...pairs]
    .flatMap(([ro, ru]) => [entry(ro, ro, ru), entry(ru, ro, ru)])
    .join('\n')}\n</urlset>\n`
);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`);

const connect = ["'self'", env.supabaseUrl].filter(Boolean).join(' ');
const csp = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${env.supabaseUrl}`.trim(),
  "font-src 'self'",
  `connect-src ${connect}`,
  'frame-src https://challenges.cloudflare.com',
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');
await writeFile(
  path.join(dist, '_headers'),
  `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/css/*
  Cache-Control: public, max-age=31536000, immutable

/js/*
  Cache-Control: public, max-age=31536000, immutable
`
);

if (relative) await relativise();

async function relativise() {
  const walk = async (dir) => (await Promise.all((await readdir(dir, { withFileTypes: true })).map((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])))).flat();
  const fix = (p) => {
    const m = p.match(/^([^?#]*)(.*)$/);
    return (m[1] === '' || m[1].endsWith('/') ? m[1] + 'index.html' : m[1]) + m[2];
  };
  for (const file of await walk(dist)) {
    const rel = path.relative(dist, file);
    const depth = rel.split(path.sep).length - 1;
    const up = depth ? '../'.repeat(depth) : './';
    if (file.endsWith('.html')) {
      let h = await readFile(file, 'utf8');
      h = h.replace(/(\s(?:href|src)=")\/(?!\/)([^"]*)"/g, (m, a, p) => `${a}${up}${fix(p)}"`);
      h = h.replace(/srcset="([^"]+)"/g, (m, v) => `srcset="${v.replace(/(^|,\s*)\//g, `$1${up}`)}"`);
      h = h.replace('"root":"/"', `"root":"${up}"`);
      await writeFile(file, h);
    } else if (rel === path.join('css', 'site.css')) {
      await writeFile(file, (await readFile(file, 'utf8')).replace(/url\(\/assets\//g, 'url(../assets/'));
    } else if (/^search-\w+\.json$/.test(rel)) {
      const j = JSON.parse(await readFile(file, 'utf8'));
      for (const it of j.items) it.u = fix(it.u);
      await writeFile(file, JSON.stringify(j));
    } else if (rel === path.join('js', 'redirect.js')) {
      await writeFile(file, (await readFile(file, 'utf8')).replace("'/' + lang + '/'", "lang + '/index.html'"));
    }
  }
}

console.log(`Built ${pages.length} pages (+ root, 404) from ${source} into dist/  [assets ${assetV}]`);
if (warnings.length) console.log('\nTo resolve before launch:\n' + warnings.map((w) => '  - ' + w).join('\n'));
