import { e, fill, urls, img, icon } from './helpers.mjs';
import { layout, contactSection, consentField, honeypot, breadcrumbs, breadcrumbSchema } from './layout.mjs';

/* ---------- shared bits ---------- */

const galleryItem = (ctx, p, { sizes, eager = false } = {}) =>
  img(p.image, { alt: p.alt[ctx.lang], sizes, width: p.width, height: p.height, eager });

function photo(ctx, name, sizes, eager = false) {
  const p = ctx.gallery.projects.find((x) => x.image === name);
  return p ? galleryItem(ctx, p, { sizes, eager }) : '';
}

function stars(ctx, n) {
  const t = ctx.ui[ctx.lang];
  return `<span class="stars" role="img" aria-label="${e(fill(t.reviews_stars, { n }))}">${[1, 2, 3, 4, 5]
    .map((i) => `<span class="star${i <= n ? ' is-on' : ''}">${icon.star}</span>`)
    .join('')}</span>`;
}

const serviceLink = (ctx, s) =>
  `<a class="service-link" href="${urls(ctx.site).service(ctx.lang, s)}"><span class="service-link-name">${e(
    s.name[ctx.lang]
  )}</span><span class="service-link-sum">${e(s.summary[ctx.lang])}</span></a>`;

/* ---------- home ---------- */

function hero(ctx) {
  const { site, ui, lang } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const h = site.hero;
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1 id="hero-title" class="hero-title">${e(site.brand)}</h1>
      <p class="hero-motto">${e(h.motto[lang])}</p>
      <p class="hero-lead">${e(h.lead[lang])}</p>
      <div class="hero-actions">
        <a class="btn btn-primary btn-lg" href="#servicii">${e(t.hero_cta_services)}</a>
        <a class="btn btn-ghost btn-lg" href="#contact">${e(t.hero_cta_consult)}</a>
      </div>
    </div>
    <div class="glazing sparkle" data-glazing>
      <div class="pane pane-main">${photo(ctx, h.images.main, '(min-width: 900px) 56vw, 100vw', true)}</div>
      <div class="pane pane-l">${photo(ctx, h.images.left, '(min-width: 900px) 28vw, 50vw')}</div>
      <div class="pane pane-r">${photo(ctx, h.images.right, '(min-width: 900px) 28vw, 50vw')}</div>
    </div>
  </div>
</section>`;
}

function servicesSection(ctx) {
  const { site, ui, lang, catalog } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const rows = site.main_services
    .map((m, i) => {
      const cat = catalog.byId[m.category];
      const featured = m.featured.map((id) => catalog.services[id]).filter((s) => s && s.active !== false);
      const cats = [m.category, ...(m.also || [])].map((id) => catalog.byId[id]);
      return `<article class="sash sash-${i + 1}" data-reveal>
      <div class="sash-photo">${photo(ctx, m.image, '(min-width: 900px) 42vw, 100vw')}</div>
      <div class="sash-body">
        <h3 class="sash-title">${e(m.title[lang])}</h3>
        <p>${e(m.text[lang])}</p>
        <ul class="sash-list">${featured
          .map((s) => `<li><a href="${u.service(lang, s)}">${e(s.name[lang])}</a></li>`)
          .join('')}</ul>
        <p class="sash-more">${cats
          .map((c) => `<a href="${u.category(lang, c)}">${e(c.name[lang])}</a>`)
          .join('')}</p>
      </div>
    </article>`;
    })
    .join('\n');
  return `<section class="section services" id="servicii" aria-labelledby="services-title">
  <div class="wrap">
    <header class="section-head">
      <h2 id="services-title" class="display">${e(t.services_title)}</h2>
      <p class="lead">${e(t.services_intro)}</p>
    </header>
    <div class="sashes">${rows}</div>
    <div class="catalog-cta">
      <a class="btn btn-primary btn-xl" href="${u.catalog(lang)}">${e(t.catalog_button)}</a>
    </div>
  </div>
</section>`;
}

function aboutSection(ctx) {
  const { site, lang } = ctx;
  const a = site.about;
  return `<section class="section about" id="despre" aria-labelledby="about-title">
  <div class="wrap about-grid">
    <div>
      <h2 id="about-title" class="display">${e(a.title[lang])}</h2>
      <p class="about-statement">${e(a.statement[lang])}</p>
    </div>
    <div class="about-text">${a.paragraphs[lang].map((p) => `<p>${e(p)}</p>`).join('')}</div>
  </div>
</section>`;
}

function gallerySection(ctx) {
  const { site, ui, lang, gallery } = ctx;
  const t = ui[lang];
  const items = gallery.projects.slice(0, 4);
  if (!items.length) return '';
  return `<section class="section gallery-teaser" id="lucrari" aria-labelledby="gallery-title">
  <div class="wrap">
    <header class="section-head section-head-row">
      <div>
        <h2 id="gallery-title" class="display">${e(t.gallery_title)}</h2>
        <p class="lead">${e(t.gallery_intro)}</p>
      </div>
      <a class="btn btn-ghost" href="${urls(site).gallery(lang)}">${e(t.gallery_all)}</a>
    </header>
    <ul class="teaser-grid">${items
      .map(
        (p, i) => `<li class="teaser teaser-${i + 1}"><a href="${urls(site).gallery(lang)}#${p.id}">
        ${galleryItem(ctx, p, { sizes: '(min-width: 900px) 40vw, 100vw' })}
        <span class="teaser-cap">${e(p.title[lang])}</span></a></li>`
      )
      .join('')}</ul>
  </div>
</section>`;
}

function reviewsSection(ctx) {
  const { ui, lang, reviews } = ctx;
  const t = ui[lang];
  const n = reviews.length;
  const avg = n ? (reviews.reduce((s, r) => s + r.rating, 0) / n).toFixed(1).replace('.', ',') : null;
  const summary = n
    ? `<p class="reviews-avg"><span class="reviews-avg-num">${avg}</span>${stars(ctx, Math.round(parseFloat(avg.replace(',', '.'))))}<span>${e(
        fill(n === 1 ? t.reviews_avg_one : t.reviews_avg, { avg, n })
      )}</span></p>`
    : `<p class="reviews-empty">${e(t.reviews_empty)}</p>`;
  const list = n
    ? `<ul class="reviews-list">${reviews
        .map(
          (r) => `<li class="review"><div class="review-head">${stars(ctx, r.rating)}<span class="review-name">${e(r.name)}</span><time datetime="${e(
            r.date
          )}">${e(new Date(r.date).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'ru-RU', { year: 'numeric', month: 'long' }))}</time></div><p>${e(r.text)}</p></li>`
        )
        .join('')}</ul>`
    : '';
  const radios = [1, 2, 3, 4, 5]
    .map(
      (i) =>
        `<input class="vh" type="radio" name="rating" id="r-star-${i}" value="${i}" required><label for="r-star-${i}" title="${e(
          i === 1 ? t.reviews_star_1 : fill(t.reviews_star_n, { n: i })
        )}"><span class="vh">${e(i === 1 ? t.reviews_star_1 : fill(t.reviews_star_n, { n: i }))}</span>${icon.star}</label>`
    )
    .join('');
  return `<section class="section reviews" id="recenzii" aria-labelledby="reviews-title">
  <div class="wrap reviews-grid">
    <div class="reviews-main">
      <h2 id="reviews-title" class="display">${e(t.reviews_title)}</h2>
      ${summary}
      ${list}
    </div>
    <form class="form form-panel" data-form="review" novalidate aria-labelledby="review-form-title">
      <h3 id="review-form-title">${e(t.reviews_form_title)}</h3>
      <p class="field-hint">${e(t.reviews_form_note)}</p>
      <fieldset class="field rating" aria-describedby="r-rating-err">
        <legend>${e(t.reviews_rating)}</legend>
        <div class="rating-stars">${radios}</div>
        <p class="field-error" id="r-rating-err" data-error-for="rating"></p>
      </fieldset>
      <div class="field">
        <label for="r-name">${e(t.reviews_name)}</label>
        <input id="r-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="60" aria-describedby="r-name-err">
        <p class="field-error" id="r-name-err" data-error-for="name"></p>
      </div>
      <div class="field">
        <label for="r-text">${e(t.reviews_text)}</label>
        <textarea id="r-text" name="text" rows="4" required minlength="10" maxlength="1000" aria-describedby="r-text-err"></textarea>
        <p class="field-error" id="r-text-err" data-error-for="text"></p>
      </div>
      ${consentField(ctx, 'r-consent', 'consent_review')}
      ${honeypot(ctx, 'r-website')}
      <div class="captcha" data-captcha></div>
      <button class="btn btn-secondary" type="submit">${e(t.reviews_submit)}</button>
      <p class="form-status" data-form-status role="status" aria-live="polite"></p>
    </form>
  </div>
</section>`;
}

export function homePage(ctx) {
  const { site, ui, lang, env } = ctx;
  const t = ui[lang];
  const other = lang === 'ro' ? 'ru' : 'ro';
  const sections = {
    services: servicesSection,
    about: aboutSection,
    gallery: gallerySection,
    reviews: reviewsSection,
    contact: (c) => contactSection(c),
  };
  const body = [hero(ctx), ...site.home_sections.filter((k) => sections[k]).map((k) => sections[k](ctx))].join('\n');
  const b = site.business;
  const business = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': env.siteUrl + '/#business',
    name: site.brand,
    url: env.siteUrl + urls(site).home(lang),
    telephone: site.contact.phone_e164,
    image: `${env.siteUrl}/assets/img/${site.hero.images.main}-960.webp`,
    slogan: site.hero.motto[lang],
    sameAs: [site.contact.instagram_url],
    ...(b.legal_name ? { legalName: b.legal_name } : {}),
    ...(b.email ? { email: b.email } : {}),
    ...(b.address ? { address: b.address } : {}),
    ...(b.area_served ? { areaServed: b.area_served } : {}),
  };
  if (ctx.reviews.length) {
    business.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: (ctx.reviews.reduce((s, r) => s + r.rating, 0) / ctx.reviews.length).toFixed(1),
      reviewCount: ctx.reviews.length,
    };
  }
  return layout(ctx, {
    title: t.home_title,
    description: t.home_meta,
    path: `/${lang}/`,
    altPath: `/${other}/`,
    body,
    intro: true,
    bodyClass: 'page-home',
    schema: [business],
    scripts: ['forms.js'],
  });
}

/* ---------- catalog ---------- */

export function catalogPage(ctx) {
  const { site, ui, lang, catalog } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const other = lang === 'ro' ? 'ru' : 'ro';
  const cats = catalog.categories.filter((c) => c.items.length);
  const body = `<div class="page-head">
  <div class="wrap">
    ${breadcrumbs(ctx, [[t.home, u.home(lang)], [t.catalog_title]])}
    <h1 class="display display-xl">${e(t.catalog_title)}</h1>
    <p class="lead">${e(t.catalog_intro)}</p>
    <nav class="jump" aria-label="${e(t.catalog_jump)}"><ul>${cats
      .map((c) => `<li><a href="#${c.slug[lang]}">${e(c.name[lang])}</a></li>`)
      .join('')}</ul></nav>
  </div>
</div>
<div class="wrap catalog">
${cats
  .map(
    (c, i) => `<section class="cat" id="${c.slug[lang]}" aria-labelledby="cat-${c.id}">
    <header class="cat-head">
      <span class="cat-letter" aria-hidden="true">${'ABCDEFGH'[i]}</span>
      <div>
        <h2 id="cat-${c.id}">${e(c.name[lang])}</h2>
        <p>${e(c.intro[lang])}</p>
      </div>
      <p class="cat-count">${e(fill(t.catalog_count, { n: c.items.length }))}</p>
    </header>
    <ul class="cat-list">${c.items.map((s) => `<li>${serviceLink(ctx, s)}</li>`).join('')}</ul>
  </section>`
  )
  .join('\n')}
</div>
${contactSection(ctx)}`;
  return layout(ctx, {
    title: `${t.catalog_title} | ${site.brand}`,
    description: t.catalog_meta,
    path: u.catalog(lang),
    altPath: u.catalog(other),
    current: 'services',
    body,
    schema: [breadcrumbSchema(ctx, [[t.home, u.home(lang)], [t.catalog_title]])],
    scripts: ['forms.js'],
  });
}

/* ---------- service ---------- */

export function servicePage(ctx, s) {
  const { site, ui, lang, catalog, env } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const other = lang === 'ro' ? 'ru' : 'ro';
  const cat = catalog.byId[s.category];
  const related = cat.items.filter((x) => x.id !== s.id);
  const crumbs = [[t.home, u.home(lang)], [t.catalog_title, u.catalog(lang)], [cat.name[lang], u.category(lang, cat)], [s.name[lang]]];
  const list = (arr) => `<ul class="ticks">${arr.map((x) => `<li>${e(x)}</li>`).join('')}</ul>`;
  const figure = s.image
    ? `<figure class="service-figure">${photo(ctx, s.image, '(min-width: 900px) 44vw, 100vw', true)}</figure>`
    : `<div class="service-figure service-figure-empty sparkle" role="img" aria-label="${e(t.service_noimg)}"><span>${e(
        t.service_noimg
      )}</span></div>`;
  const body = `<article class="service">
  <header class="page-head service-head">
    <div class="wrap service-head-grid">
      <div>
        ${breadcrumbs(ctx, crumbs)}
        <h1 class="display display-xl">${e(s.name[lang])}</h1>
        <p class="lead">${e(s.intro[lang])}</p>
        <a class="btn btn-primary btn-lg" href="#contact">${e(t.hero_cta_consult)}</a>
      </div>
      ${figure}
    </div>
  </header>
  <div class="wrap service-body">
    <section class="service-block service-what" aria-labelledby="s-what">
      <h2 id="s-what">${e(t.service_what)}</h2>
      <p>${e(s.what[lang])}</p>
    </section>
    <div class="service-cols">
      <section class="service-block" aria-labelledby="s-inc">
        <h2 id="s-inc">${e(t.service_included)}</h2>
        ${list(s.included[lang])}
      </section>
      <section class="service-block" aria-labelledby="s-mat">
        <h2 id="s-mat">${e(t.service_materials)}</h2>
        ${list(s.materials[lang])}
      </section>
    </div>
    <section class="service-block" aria-labelledby="s-steps">
      <h2 id="s-steps">${e(t.service_steps)}</h2>
      <ol class="steps">${s.steps[lang]
        .map((st) => `<li><h3>${e(st.title)}</h3><p>${e(st.text)}</p></li>`)
        .join('')}</ol>
    </section>
    <section class="service-block service-benefits" aria-labelledby="s-ben">
      <h2 id="s-ben">${e(t.service_benefits)}</h2>
      <ul class="benefits">${s.benefits[lang].map((x) => `<li>${e(x)}</li>`).join('')}</ul>
    </section>
  </div>
</article>
${contactSection(ctx, { prefill: s.name[lang] })}
${
  related.length
    ? `<section class="section related" aria-labelledby="related-title">
  <div class="wrap">
    <h2 id="related-title" class="display">${e(t.service_related)}</h2>
    <ul class="cat-list">${related.map((x) => `<li>${serviceLink(ctx, x)}</li>`).join('')}</ul>
  </div>
</section>`
    : ''
}`;
  return layout(ctx, {
    title: `${s.name[lang]} | ${site.brand}`,
    description: s.summary[lang],
    path: u.service(lang, s),
    altPath: u.service(other, s),
    current: 'services',
    image: s.image,
    body,
    schema: [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: s.name[lang],
        description: s.summary[lang],
        category: cat.name[lang],
        url: env.siteUrl + u.service(lang, s),
        provider: { '@id': env.siteUrl + '/#business', '@type': 'HomeAndConstructionBusiness', name: site.brand, telephone: site.contact.phone_e164 },
      },
      breadcrumbSchema(ctx, crumbs),
    ],
    scripts: ['forms.js'],
  });
}

/* ---------- gallery ---------- */

export function galleryPage(ctx) {
  const { site, ui, lang, gallery } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const other = lang === 'ro' ? 'ru' : 'ro';
  const used = gallery.categories.filter((c) => gallery.projects.some((p) => p.category === c.id));
  const body = `<div class="page-head">
  <div class="wrap">
    ${breadcrumbs(ctx, [[t.home, u.home(lang)], [t.gallery_title]])}
    <h1 class="display display-xl">${e(t.gallery_title)}</h1>
    <p class="lead">${e(t.gallery_intro)}</p>
    ${
      used.length > 1
        ? `<div class="filters" role="group" aria-label="${e(t.gallery_filter)}">
      <button type="button" class="chip is-on" data-filter="all" aria-pressed="true">${e(t.gallery_filter_all)}</button>
      ${used.map((c) => `<button type="button" class="chip" data-filter="${c.id}" aria-pressed="false">${e(c.name[lang])}</button>`).join('')}
    </div>`
        : ''
    }
  </div>
</div>
<div class="wrap">
  <ul class="masonry" data-gallery>${gallery.projects
    .map(
      (p, i) => `<li class="shot" id="${p.id}" data-cat="${p.category}">
      <figure>
        <button type="button" class="shot-btn" data-shot="${i}" data-full="/assets/img/${p.image}-full.webp" data-w="${p.width}" data-h="${p.height}" aria-label="${e(
        fill(t.gallery_open, { t: p.title[lang] })
      )}">${galleryItem(ctx, p, { sizes: '(min-width: 1100px) 31vw, (min-width: 640px) 46vw, 100vw', eager: i < 2 })}</button>
        <figcaption><h2>${e(p.title[lang])}</h2><p>${e(p.description[lang])}</p></figcaption>
      </figure>
    </li>`
    )
    .join('')}</ul>
  <p class="gallery-empty" data-gallery-empty hidden>${e(t.gallery_empty)}</p>
</div>
<dialog class="lightbox" data-lightbox aria-label="${e(t.gallery_title)}">
  <button type="button" class="icon-btn lightbox-close" data-lb-close aria-label="${e(t.gallery_close)}">${icon.close}</button>
  <button type="button" class="icon-btn lightbox-nav lightbox-prev" data-lb-prev aria-label="${e(t.gallery_prev)}">${icon.prev}</button>
  <figure class="lightbox-fig"><img data-lb-img alt=""><figcaption><strong data-lb-title></strong><span data-lb-desc></span></figcaption></figure>
  <button type="button" class="icon-btn lightbox-nav lightbox-next" data-lb-next aria-label="${e(t.gallery_next)}">${icon.next}</button>
</dialog>
${contactSection(ctx)}`;
  return layout(ctx, {
    title: `${t.gallery_title} | ${site.brand}`,
    description: t.gallery_meta,
    path: u.gallery(lang),
    altPath: u.gallery(other),
    current: 'gallery',
    body,
    schema: [breadcrumbSchema(ctx, [[t.home, u.home(lang)], [t.gallery_title]])],
    scripts: ['gallery.js', 'forms.js'],
  });
}

/* ---------- legal + 404 ---------- */

export function legalPage(ctx, key) {
  const { site, ui, lang, legal } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const other = lang === 'ro' ? 'ru' : 'ro';
  const doc = legal[key][lang];
  const b = site.business;
  const vars = {
    brand: e(site.brand),
    legal_name: e(b.legal_name || (lang === 'ro' ? '[denumirea juridică a companiei]' : '[юридическое наименование компании]')),
    idno: e(b.idno || '[IDNO]'),
    address: e(b.address || (lang === 'ro' ? '[adresa juridică]' : '[юридический адрес]')),
    email: b.email ? `<a href="mailto:${e(b.email)}">${e(b.email)}</a>` : lang === 'ro' ? '[adresa de email]' : '[адрес электронной почты]',
    phone: `<a href="tel:${e(site.contact.phone_e164)}">${e(site.contact.phone_display)}</a>`,
    updated: e(legal.updated),
  };
  const body = `<div class="page-head">
  <div class="wrap">
    ${breadcrumbs(ctx, [[t.home, u.home(lang)], [doc.title]])}
    <h1 class="display display-xl">${e(doc.title)}</h1>
    <p class="lead">${fill(e(doc.updated_label), vars)}</p>
  </div>
</div>
<div class="wrap prose">
${doc.sections
  .map(
    (sec) => `<section${sec.id ? ` id="${sec.id}"` : ''}><h2>${e(sec.h)}</h2>${sec.p
      .map((p) => (Array.isArray(p) ? `<ul>${p.map((li) => `<li>${fill(e(li), vars)}</li>`).join('')}</ul>` : `<p>${fill(e(p), vars)}</p>`))
      .join('')}</section>`
  )
  .join('\n')}
</div>`;
  return layout(ctx, {
    title: `${doc.title} | ${site.brand}`,
    description: doc.description,
    path: u.legal(lang, key),
    altPath: u.legal(other, key),
    body,
  });
}

export function notFoundPage(ctx) {
  const { site, ui, lang } = ctx;
  const t = ui[lang];
  const u = urls(site);
  const o = lang === 'ro' ? 'ru' : 'ro';
  const body = `<div class="page-head notfound">
  <div class="wrap">
    <h1 class="display display-xl">${e(t.notfound_title)}</h1>
    <p class="lead">${e(t.notfound_text)}</p>
    <p class="hero-actions"><a class="btn btn-primary" href="${u.catalog(lang)}">${e(t.catalog_title)}</a><a class="btn btn-ghost" href="${u.home(lang)}">${e(t.home)}</a></p>
    <p class="lead" lang="${o}">${e(ui[o].notfound_title)}. <a href="${u.catalog(o)}">${e(ui[o].catalog_title)}</a></p>
  </div>
</div>`;
  return layout(ctx, { title: `${t.notfound_title} | ${site.brand}`, description: t.notfound_text, path: '/404.html', altPath: u.home(o), body, noindex: true });
}
