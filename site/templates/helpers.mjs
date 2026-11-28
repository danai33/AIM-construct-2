// Shared, dependency-free helpers. Used by the build script and (later) by the admin preview.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for HTML content and attribute values. */
export const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Fill {placeholders} in a UI string. Values are inserted as given (escape before passing). */
export const fill = (str, vars = {}) =>
  String(str).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

export const LANGS = ['ro', 'ru'];
export const otherLang = (lang) => (lang === 'ro' ? 'ru' : 'ro');

/** URL builders. Every public path is produced here so links cannot drift apart. */
export function urls(site) {
  const r = site.routes;
  return {
    home: (l) => `/${l}/`,
    catalog: (l) => `/${l}/${r[l].services}/`,
    category: (l, cat) => `/${l}/${r[l].services}/#${cat.slug[l]}`,
    service: (l, s) => `/${l}/${r[l].services}/${s.slug[l]}/`,
    gallery: (l) => `/${l}/${r[l].gallery}/`,
    legal: (l, key) => `/${l}/${r[l][key]}/`,
    anchor: (l, id) => `/${l}/#${id}`,
  };
}

/** Responsive <img>. `name` is the base file name in /assets/img. */
export function img(name, { alt, sizes, width, height, eager = false, cls = '' }) {
  const src = `/assets/img/${name}`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${src}-960.webp" srcset="${src}-480.webp 480w, ${src}-960.webp 960w" sizes="${e(
    sizes
  )}" width="${width}" height="${height}" alt="${e(alt)}"${
    eager ? ' fetchpriority="high"' : ' loading="lazy"'
  } decoding="async">`;
}

export const jsonLd = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

/** Inline icons. Decorative: always aria-hidden, the control carries the label. */
export const icon = {
  search: `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>`,
  close: `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>`,
  menu: `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h18M3 12h18M3 17h18"/></svg>`,
  phone: `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>`,
  whatsapp: `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1Z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a4 4 0 0 1-2.2-2.200l.8-1-1-2Z"/></svg>`,
  instagram: `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.500" width="17" height="17" rx="4.500"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6" fill="currentColor"/></svg>`,
  star: `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="m12 2.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8Z"/></svg>`,
  prev: `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>`,
  next: `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>`,
};

/**
 * The AIM Construct logo, redrawn as vector strokes from the owner's artwork
 * (roof outline, AIM, CONSTRUCT between two rules). Strokes use currentColor so the
 * same drawing works on any surface, and each line has pathLength=1 so the opening
 * animation can draw it.
 *   variant 'full'    : complete lockup (intro, footer)
 *   variant 'compact' : roof + AIM, with CONSTRUCT set beside it as text (header, where
 *                       the lockup's small lettering would be too small to read)
 */
const LOGO_LINES = [
  ['roof-l', 'M212 697 742 430'],
  ['roof-r', 'M676 352 1036 556V800H935'],
  ['post', 'M742 391V602'],
  ['a', 'M318 806 432 618 548 806'],
  ['a-bar', 'M398 740H499'],
  ['i', 'M607 618V806'],
  ['m', 'M700 806V618L818 740 935 618V806'],
];
export function logo(site, { variant = 'compact', cls = '' } = {}) {
  const lines = LOGO_LINES.map(([n, d], i) => `<path class="logo-line" style="--i:${i}" data-line="${n}" pathLength="1" d="${d}"/>`).join('');
  if (variant === 'full') {
    return `<svg class="logo-full ${cls}" viewBox="160 335 935 580" role="img" aria-label="${e(site.brand)}"><g fill="none" stroke="currentColor" stroke-width="12" stroke-miterlimit="3">${lines}</g><g class="logo-word"><path class="logo-rule" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" d="M305 868H172"/><path class="logo-rule" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" d="M948 868H1082"/><text x="627" y="886" text-anchor="middle" textLength="560" lengthAdjust="spacing" font-size="50" fill="currentColor">CONSTRUCT</text></g></svg>`;
  }
  return `<span class="logo ${cls}"><svg class="logo-mark" viewBox="200 340 850 480" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="14" stroke-miterlimit="3">${lines}</g></svg><span class="logo-text">CONSTRUCT</span></span>`;
}
