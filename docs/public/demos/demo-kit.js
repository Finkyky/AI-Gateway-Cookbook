(function () {
  function esc(text) {
    return String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  function getPath(obj, key) {
    if (!obj) return undefined;
    return String(key).split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
  }

  function pick(pack, lang, key) {
    if (!pack) return key;
    let value = getPath(pack[lang], key);
    if (value == null) value = getPath(pack.en, key);
    if (value == null) value = getPath(pack.zh, key);
    return value == null ? key : value;
  }

  function fmt(value, params) {
    if (typeof value !== 'string') return value;
    if (!params) return value;
    return value.replace(/\{(\w+)\}/g, (_, name) => (params[name] == null ? '' : params[name]));
  }

  function mount(options) {
    const pack = options.pack || {};
    let onChange = options.onChange || function () {};
    let lang = (window.demoInitialLang && window.demoInitialLang()) || 'zh';

    function t(key, params) {
      return fmt(pick(pack, lang, key), params);
    }

    function apply(nextLang) {
      if (nextLang) lang = nextLang;
      const meta = ((window.DEMO_LANGS || []).find((item) => item.code === lang)) || {};
      document.documentElement.dataset.lang = lang;
      window.demoShowExercise(lang);
      document.documentElement.lang = meta.htmlLang || lang;
      document.title = t('title');
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const value = t(el.dataset.i18n);
        if (typeof value === 'string') el.textContent = value;
      });
      const seg = document.getElementById('langSeg');
      if (seg && window.DEMO_LANGS) {
        seg.innerHTML = window.DEMO_LANGS.map((item) =>
          `<button type="button" data-setlang="${item.code}"${item.code === lang ? ' class="active"' : ''}>${item.label}</button>`,
        ).join('');
        seg.onclick = (event) => {
          const btn = event.target.closest('button[data-setlang]');
          if (btn) apply(btn.dataset.setlang);
        };
      }
      onChange(lang);
    }

    return {
      t,
      lang: () => lang,
      apply,
      start: () => apply(lang),
      esc,
    };
  }

  window.demoKit = { mount, pick, fmt, esc };
})();
