import { e, fill, urls, icon, logo, otherLang, jsonLd } from './helpers.mjs';

/**
 * Page shell: <head>, intro, header, search dialog, footer.
 * ctx: { site, ui, lang, env, assetV }
 * page: { title, description, path, altPath, body, image?, schema?, bodyClass?, noindex?, scripts? }
 */
export function layout(ctx, page) {
  const { site, ui, lang, env } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const alt = otherLang(lang);
  const abs = (p) => env.siteUrl + p;
  const ogImage = abs(`/assets/img/${page.image || site.hero.images.main}-960.webp`);
  const d = site.design;
  const c = site.contact;

  const nav = [
    [u.catalog(lang), t.nav_services, 'services'],
    [u.gallery(lang), t.nav_gallery, 'gallery'],
    [u.anchor(lang, 'despre'), t.nav_about, 'about'],
    [u.anchor(lang, 'recenzii'), t.nav_reviews, 'reviews'],
  ];
  const navLinks = nav
    .map(
      ([href, label, key]) =>
        `<li><a href="${href}"${page.current === key ? ' aria-current="page"' : ''}>${e(label)}</a></li>`
    )
    .join('');

  const langLinks = ['ro', 'ru']
    .map((l) =>
      l === lang
        ? `<span class="lang-current" aria-current="true" lang="${l}">${l.toUpperCase()}</span>`
        : `<a href="${page.altPath}" hreflang="${l}" lang="${l}" data-set-lang="${l}" aria-label="${e(
            ui[l].lang_name
          )}">${l.toUpperCase()}</a>`
    )
    .join('');

  // Only the keys the browser scripts need.
  const jsKeys = Object.keys(t).filter((k) => /^(search_|err_|sending|contact_sent|reviews_sent|gallery_)/.test(k));
  const jsStrings = Object.fromEntries(jsKeys.map((k) => [k, t[k]]));
  const pageData = {
    lang,
    phone: c.phone_display,
    catalog: u.catalog(lang),
    root: '/',
    searchIndex: `search-${lang}.json?v=${ctx.assetV}`,
    t: jsStrings,
  };

  return `<!doctype html>
<html lang="${lang}" class="no-js"${page.intro ? ' data-home' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(page.title)}</title>
<meta name="description" content="${e(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${abs(page.path)}">
<link rel="alternate" hreflang="${lang}" href="${abs(page.path)}">
<link rel="alternate" hreflang="${alt}" href="${abs(page.altPath)}">
<link rel="alternate" hreflang="x-default" href="${abs(lang === 'ro' ? page.path : page.altPath)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${e(site.brand)}">
<meta property="og:locale" content="${lang === 'ro' ? 'ro_RO' : 'ru_RU'}">
<meta property="og:title" content="${e(page.title)}">
<meta property="og:description" content="${e(page.description)}">
<meta property="og:url" content="${abs(page.path)}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#171A19">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/sofia-sans-condensed-${lang === 'ru' ? 'cyrillic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${ctx.assetV}">
<style id="design-tokens">:root{--forest:${e(d.forest)};--olive:${e(d.olive)};--sage:${e(d.sage)};--silver:${e(d.silver)}}</style>
<script src="/js/boot.js?v=${ctx.assetV}"></script>
${page.schema ? page.schema.map(jsonLd).join('\n') : ''}
</head>
<body class="${page.bodyClass || ''}" data-font="${e(d.font_pair)}">
<a class="skip" href="#main">${e(t.skip)}</a>
${page.intro ? intro(site) : ''}
<header class="site-header" data-header>
  <div class="wrap header-row">
    <a class="brand" href="${u.home(lang)}" aria-label="${e(site.brand)}">${logo(site)}</a>
    <div class="hist" data-hist hidden role="group" aria-label="${e(t.hist_label)}">
      <button class="icon-btn" type="button" data-hist-back aria-label="${e(t.hist_back)}" title="${e(t.hist_back)}">${icon.prev}</button>
      <button class="icon-btn" type="button" data-hist-fwd aria-label="${e(t.hist_fwd)}" title="${e(t.hist_fwd)}">${icon.next}</button>
    </div>
    <nav class="main-nav" aria-label="${e(t.nav_main)}"><ul>${navLinks}</ul></nav>
    <div class="header-tools">
      <button class="icon-btn" type="button" data-search-open aria-haspopup="dialog" aria-label="${e(t.search_open)}">${icon.search}</button>
      <div class="lang" role="group" aria-label="${e(t.lang_switch)}">${langLinks}</div>
      <a class="btn btn-primary btn-sm header-cta" href="${u.anchor(lang, 'contact')}">${e(t.nav_contact)}</a>
      <button class="icon-btn menu-btn" type="button" data-menu-open aria-haspopup="dialog" aria-label="${e(t.menu_open)}">${icon.menu}</button>
    </div>
  </div>
</header>

<dialog class="menu" data-menu aria-label="${e(t.nav_main)}">
  <div class="menu-top">
    <span class="brand">${logo(site)}</span>
    <button class="icon-btn" type="button" data-menu-close aria-label="${e(t.menu_close)}">${icon.close}</button>
  </div>
  <button class="menu-search" type="button" data-search-open>${icon.search}<span>${e(t.search_open)}</span></button>
  <nav aria-label="${e(t.nav_main)}"><ul class="menu-links">${navLinks}<li><a href="${u.anchor(lang, 'contact')}">${e(
    t.nav_contact
  )}</a></li></ul></nav>
  <div class="menu-foot">
    <a class="btn btn-primary" href="tel:${e(c.phone_e164)}">${icon.phone}<span>${e(c.phone_display)}</span></a>
    <a class="btn btn-ghost" href="${e(c.whatsapp_url)}" rel="noopener" target="_blank">${icon.whatsapp}<span>WhatsApp</span></a>
    <div class="lang lang-lg" role="group" aria-label="${e(t.lang_switch)}">${langLinks}</div>
  </div>
</dialog>

<dialog class="search" data-search aria-labelledby="search-title">
  <div class="search-panel">
    <div class="search-head">
      <h2 id="search-title" class="vh">${e(t.search_title)}</h2>
      <label class="search-field">${icon.search}<span class="vh">${e(t.search_title)}</span>
        <input type="search" data-search-input placeholder="${e(t.search_placeholder)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="search-results" aria-autocomplete="list">
      </label>
      <button class="icon-btn" type="button" data-search-close aria-label="${e(t.search_close)}">${icon.close}</button>
    </div>
    <p class="search-status" data-search-status role="status" aria-live="polite"></p>
    <ul class="search-results" id="search-results" data-search-results role="listbox" aria-label="${e(t.search_title)}"></ul>
    <a class="search-all" href="${u.catalog(lang)}">${e(t.search_all)}</a>
  </div>
</dialog>

<main id="main" tabindex="-1">
${page.body}
</main>

<footer class="site-footer field">
  <div class="sparkle sparkle-rule" aria-hidden="true"></div>
  <div class="wrap footer-grid">
    <div class="footer-brand">
      ${logo(site, { variant: 'full' })}
      <p>${e(site.hero.motto[lang])}</p>
    </div>
    <nav aria-label="${e(t.footer_nav)}">
      <ul class="footer-links">${navLinks}<li><a href="${u.anchor(lang, 'contact')}">${e(t.nav_contact)}</a></li></ul>
    </nav>
    <div>
      <ul class="footer-links">
        <li><a href="tel:${e(c.phone_e164)}">${e(c.phone_display)}</a></li>
        <li><a href="${e(c.whatsapp_url)}" rel="noopener" target="_blank">WhatsApp</a></li>
        <li><a href="${e(c.instagram_url)}" rel="noopener" target="_blank">Instagram</a></li>
      </ul>
    </div>
    <nav aria-label="${e(t.footer_legal)}">
      <ul class="footer-links">
        <li><a href="${u.legal(lang, 'privacy')}">${e(t.footer_privacy)}</a></li>
        <li><a href="${u.legal(lang, 'terms')}">${e(t.footer_terms)}</a></li>
        <li><a href="${u.legal(lang, 'cookies')}">${e(t.footer_cookies)}</a></li>
        <li><a href="${u.legal(lang, 'privacy')}#stergere">${e(t.footer_delete)}</a></li>
      </ul>
    </nav>
  </div>
  <div class="wrap footer-base">
    <p>© ${env.year} ${e(site.business.legal_name || site.brand)}${
    site.business.idno ? `, IDNO ${e(site.business.idno)}` : ''
  }${site.business.address ? `, ${e(site.business.address)}` : ''}. ${e(t.footer_rights)}</p>
  </div>
</footer>
<nav class="quickbar" data-quickbar aria-label="${e(t.quick_label)}">
  <a href="tel:${e(c.phone_e164)}">${icon.phone}<span>${e(t.contact_call)}</span></a>
  <a href="${e(c.whatsapp_url)}" rel="noopener" target="_blank">${icon.whatsapp}<span>WhatsApp</span></a>
</nav>
<script type="application/json" id="page-data">${JSON.stringify(pageData).replace(/</g, '\\u003c')}</script>
<script src="/js/config.js?v=${ctx.assetV}" defer></script>
<script src="/js/main.js?v=${ctx.assetV}" defer></script>
<script src="/js/search.js?v=${ctx.assetV}" defer></script>
${(page.scripts || []).map((s) => `<script src="/js/${s}?v=${ctx.assetV}" defer></script>`).join('\n')}
</body>
</html>
`;
}

/** Opening animation: the logo sits in a frame, then the two sashes slide apart. Shown once per session. */
function intro(site) {
  return `<div class="intro" data-intro aria-hidden="true">
  <div class="intro-sash intro-sash-l sparkle"></div>
  <div class="intro-sash intro-sash-r sparkle"></div>
  <div class="intro-logo">${logo(site, { variant: 'full' })}</div>
</div>`;
}

export function consentField(ctx, id, key = 'consent') {
  const { ui, lang, site } = ctx;
  const t = ui[lang];
  const link = `<a href="${urls(site).legal(lang, 'privacy')}">${e(t.consent_link)}</a>`;
  return `<div class="field field-check">
    <input type="checkbox" id="${id}" name="consent" required aria-describedby="${id}-err">
    <label for="${id}">${fill(e(t[key]), { link })}</label>
    <p class="field-error" id="${id}-err" data-error-for="consent"></p>
  </div>`;
}

/** Honeypot: hidden from people and assistive tech, attractive to bots. */
export const honeypot = (ctx, id) => `<div class="hp" aria-hidden="true">
    <label for="${id}">${e(ctx.ui[ctx.lang].hp_label)}</label>
    <input type="text" id="${id}" name="website" tabindex="-1" autocomplete="off">
  </div>`;

export function contactSection(ctx, { headingLevel = 2, prefill = '' } = {}) {
  const { site, ui, lang } = ctx;
  const t = ui[lang];
  const c = site.contact;
  const H = `h${headingLevel}`;
  return `<section class="contact" id="contact" aria-labelledby="contact-title">
  <div class="wrap contact-grid">
    <div class="contact-copy">
      <${H} id="contact-title" class="display">${e(t.contact_title)}</${H}>
      <p class="lead">${e(t.contact_sub)}</p>
      <p class="contact-direct-label">${e(t.contact_direct)}</p>
      <ul class="contact-direct">
        <li><a class="contact-phone" href="tel:${e(c.phone_e164)}">${icon.phone}<span>${e(c.phone_display)}</span></a></li>
        <li><a class="btn btn-ghost" href="${e(c.whatsapp_url)}" rel="noopener" target="_blank">${icon.whatsapp}<span>${e(
    t.contact_whatsapp
  )}</span></a></li>
        <li><a class="btn btn-ghost" href="${e(c.instagram_url)}" rel="noopener" target="_blank">${icon.instagram}<span>${e(
    t.contact_instagram
  )}</span></a></li>
      </ul>
    </div>
    <form class="form" data-form="contact" novalidate>
      <div class="field">
        <label for="c-name">${e(t.contact_name)}</label>
        <input id="c-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80" aria-describedby="c-name-err">
        <p class="field-error" id="c-name-err" data-error-for="name"></p>
      </div>
      <div class="field">
        <label for="c-phone">${e(t.contact_phone)}</label>
        <input id="c-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="24" aria-describedby="c-phone-hint c-phone-err">
        <p class="field-hint" id="c-phone-hint">${e(t.contact_phone_hint)}</p>
        <p class="field-error" id="c-phone-err" data-error-for="phone"></p>
      </div>
      <div class="field">
        <label for="c-message">${e(t.contact_message)} <span class="optional">(${e(t.contact_optional)})</span></label>
        <textarea id="c-message" name="message" rows="4" maxlength="1500" aria-describedby="c-message-err">${e(prefill)}</textarea>
        <p class="field-error" id="c-message-err" data-error-for="message"></p>
      </div>
      ${consentField(ctx, 'c-consent')}
      ${honeypot(ctx, 'c-website')}
      <div class="captcha" data-captcha></div>
      <button class="btn btn-primary btn-lg" type="submit">${e(t.contact_submit)}</button>
      <p class="form-status" data-form-status role="status" aria-live="polite"></p>
    </form>
  </div>
</section>`;
}

export function breadcrumbs(ctx, items) {
  const t = ctx.ui[ctx.lang];
  return `<nav class="crumbs" aria-label="${e(t.breadcrumb)}"><ol>${items
    .map(([label, href]) => (href ? `<li><a href="${href}">${e(label)}</a></li>` : `<li aria-current="page">${e(label)}</li>`))
    .join('')}</ol></nav>`;
}

export const breadcrumbSchema = (ctx, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, href], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    ...(href ? { item: ctx.env.siteUrl + href } : {}),
  })),
});
