// Contact and review forms. Validation here is for the visitor's convenience only;
// the server validates everything again. Success is shown only when the server
// confirms the row was saved.
(function () {
  'use strict';
  var AIM = window.AIM;
  var cfg = window.AIM_CONFIG || {};
  var ENDPOINTS = { contact: 'submit-contact', review: 'submit-review' };

  // Accepts +373 XX XXX XXX, 0XX XXX XXX, and other international numbers (8-15 digits).
  function validPhone(v) {
    var s = v.replace(/[\s().-]/g, '');
    if (!/^\+?\d+$/.test(s)) return false;
    var digits = s.replace(/^\+/, '');
    if (s.charAt(0) === '+') return digits.indexOf('373') === 0 ? digits.length === 11 : digits.length >= 8 && digits.length <= 15;
    if (digits.indexOf('373') === 0) return digits.length === 11;
    if (digits.charAt(0) === '0') return digits.length === 9;
    return digits.length === 8;
  }

  var rules = {
    contact: {
      name: function (v) { return v.trim().length >= 2 ? '' : 'err_name'; },
      phone: function (v) { return validPhone(v) ? '' : 'err_phone'; },
      message: function (v) { return v.length <= 1500 ? '' : ['err_message_long', { n: 1500 }]; },
      consent: function (v, f) { return f.elements.consent.checked ? '' : 'err_consent'; }
    },
    review: {
      rating: function (v) { return /^[1-5]$/.test(v) ? '' : 'err_rating'; },
      name: function (v) { return v.trim().length >= 2 ? '' : 'err_name'; },
      text: function (v) { return v.trim().length < 10 ? 'err_review_short' : v.length > 1000 ? ['err_message_long', { n: 1000 }] : ''; },
      consent: function (v, f) { return f.elements.consent.checked ? '' : 'err_consent'; }
    }
  };

  function msg(code) { return Array.isArray(code) ? AIM.t(code[0], code[1]) : AIM.t(code); }
  function value(form, name) {
    var el = form.elements[name];
    if (!el) return '';
    return el.value !== undefined ? el.value : '';
  }
  function setError(form, name, code) {
    var out = form.querySelector('[data-error-for="' + name + '"]');
    if (out) out.textContent = code ? msg(code) : '';
    var el = form.elements[name];
    var nodes = el && el.length && !el.tagName ? Array.prototype.slice.call(el) : [el];
    nodes.forEach(function (n) { if (n) { if (code) n.setAttribute('aria-invalid', 'true'); else n.removeAttribute('aria-invalid'); } });
  }
  function validate(form, kind) {
    var first = null;
    Object.keys(rules[kind]).forEach(function (name) {
      var code = rules[kind][name](value(form, name), form);
      setError(form, name, code);
      if (code && !first) first = name;
    });
    if (first) {
      var el = form.elements[first];
      (el.tagName ? el : el[0]).focus();
    }
    return !first;
  }
  function setStatus(form, text, cls) {
    var s = form.querySelector('[data-form-status]');
    s.textContent = text;
    s.className = 'form-status' + (cls ? ' ' + cls : '');
  }

  // Cloudflare Turnstile is loaded only when a site key is configured and a form is first touched.
  var tsLoading = null;
  function loadTurnstile() {
    if (!cfg.turnstileSiteKey) return Promise.resolve(null);
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!tsLoading) {
      tsLoading = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.async = true;
        s.onload = function () { resolve(window.turnstile); };
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    return tsLoading;
  }
  function mountCaptcha(form) {
    if (form._ts !== undefined || !cfg.turnstileSiteKey) return;
    form._ts = null;
    loadTurnstile().then(function (ts) {
      if (!ts) return;
      form._ts = ts.render(form.querySelector('[data-captcha]'), { sitekey: cfg.turnstileSiteKey, theme: 'dark', language: AIM.data.lang });
    }).catch(function () { form._ts = undefined; });
  }

  document.querySelectorAll('[data-form]').forEach(function (form) {
    var kind = form.dataset.form;
    var started = Date.now();
    form.addEventListener('focusin', function () { mountCaptcha(form); }, { once: true });
    // Clear a field's error as soon as the visitor corrects it.
    form.addEventListener('input', function (ev) {
      var name = ev.target.name;
      if (name && rules[kind][name] && form.querySelector('[data-error-for="' + name + '"]').textContent) {
        setError(form, name, rules[kind][name](value(form, name), form));
      }
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      setStatus(form, '');
      if (!validate(form, kind)) return;
      if (!cfg.apiBase) { setStatus(form, AIM.t('err_offline', { phone: AIM.data.phone }), 'is-error'); return; }
      var token = '';
      if (cfg.turnstileSiteKey) {
        token = window.turnstile && form._ts != null ? window.turnstile.getResponse(form._ts) : '';
        if (!token) { mountCaptcha(form); setStatus(form, AIM.t('err_captcha'), 'is-error'); return; }
      }
      var payload = { lang: AIM.data.lang, name: value(form, 'name').trim(), consent: true, website: value(form, 'website'), elapsed: Date.now() - started, token: token, page: location.pathname };
      if (kind === 'contact') { payload.phone = value(form, 'phone').trim(); payload.message = value(form, 'message').trim(); }
      else { payload.rating = Number(value(form, 'rating')); payload.text = value(form, 'text').trim(); }

      var btn = form.querySelector('[type=submit]'), label = btn.textContent;
      btn.disabled = true; btn.textContent = AIM.t('sending');
      fetch(cfg.apiBase + '/functions/v1/' + ENDPOINTS[kind], {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
      }).then(function (res) {
        if (res.status === 200 && res.body && res.body.saved === true) {
          form.reset();
          setStatus(form, AIM.t(kind === 'contact' ? 'contact_sent' : 'reviews_sent'), 'is-ok');
        } else if (res.status === 429) {
          setStatus(form, AIM.t('err_rate'), 'is-error');
        } else if (res.status === 422 && res.body && res.body.fields) {
          Object.keys(res.body.fields).forEach(function (name) { setError(form, name, res.body.fields[name]); });
          if (res.body.fields.captcha) setStatus(form, AIM.t('err_captcha'), 'is-error');
        } else {
          setStatus(form, AIM.t('err_server', { phone: AIM.data.phone }), 'is-error');
        }
      }).catch(function () {
        setStatus(form, AIM.t('err_server', { phone: AIM.data.phone }), 'is-error');
      }).then(function () {
        btn.disabled = false; btn.textContent = label;
        if (window.turnstile && form._ts != null) window.turnstile.reset(form._ts);
      });
    });
  });
})();
