/*! Board Game Tracker — companion top chrome only (v2.8) */
(function () {

  var IS_EMBED = (function () {
    try {
      if (window.parent && window.parent !== window) return true;
      return /[?&]embed=1(?:&|$)/.test(location.search || '');
    } catch (e) { return false; }
  })();
  try { window.BGT_COMPANION_EMBED = IS_EMBED; } catch (e) {}

  var LANG_KEY = 'bgCompanionLang';

  var APP_META = {
    'everdell.html': {
      title: 'EVERDELL', sub: 'Companion', icon: '🌲', accent: '#16a34a',
      extra: { title: 'Точки', icon: '🧮', run: function () {
        if (typeof window.openScoreCalculator === 'function') window.openScoreCalculator();
      }}
    },
    'heat.html': { title: 'HEAT', sub: 'Companion', icon: '🏎️', accent: '#ef4444' },
    'carcassonne.html': { title: 'CARCASSONNE', sub: 'Companion', icon: '🏰', accent: '#eab308' },
    'skyteam.html': {
      title: 'SKY TEAM', sub: 'Рандомайзер', icon: '✈️', accent: '#0ea5e9',
      extra: { title: 'Писти', icon: '📋', run: function () {
        if (typeof window.openFlightLog === 'function') window.openFlightLog();
      }}
    },
    'castles.html': {
      title: 'BURGUNDY', sub: 'Castles', icon: '🏯', accent: '#e11d48',
      extra: { title: "Зарове", icon: '🎲', run: function () {
        if (typeof window.goToDiceScreen === 'function') window.goToDiceScreen();
        else if (typeof goToDiceScreen === 'function') goToDiceScreen();
      }}
    },
    'spirit_island.html': { title: 'SPIRIT ISLAND', sub: 'Companion', icon: '🏝️', accent: '#14b8a6' }
  };

  function fileName() {
    try {
      return ((location.pathname || '').split('/').pop() || '').toLowerCase();
    } catch (e) { return ''; }
  }

  function getMeta() {
    var key = fileName();
    var path = '';
    try { path = (location.pathname || '').toLowerCase(); } catch (e) {}
    if (APP_META[key]) return APP_META[key];
    if (/heat/i.test(key) || /\/heat\//.test(path)) return APP_META['heat.html'];
    if (/everdell/i.test(path)) return APP_META['everdell.html'];
    if (/carcassonne/i.test(path)) return APP_META['carcassonne.html'];
    if (/skyteam|sky.?team/i.test(path)) return APP_META['skyteam.html'];
    if (/castles|burgundy/i.test(path)) return APP_META['castles.html'];
    if (/spirit/i.test(path)) return APP_META['spirit_island.html'];
    return { title: 'COMPANION', sub: 'Board Game Tracker', icon: '🎲', accent: '#22c55e' };
  }

  function getLang() {
    try { return localStorage.getItem(LANG_KEY) || 'bg'; } catch (e) { return 'bg'; }
  }
  function setLang(l) {
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
  }

  window.bgtGetLang = getLang;
  window.bgtSetLang = setLang;
  window.currentLang = getLang();

  function syncLangLabel() {
    var lang = getLang();
    window.currentLang = lang;
    var el = document.getElementById('bgt-top-lang-label');
    if (el) el.textContent = lang.toUpperCase();
    var el2 = document.getElementById('lang-btn-text');
    if (el2) el2.textContent = lang.toUpperCase();
    document.documentElement.lang = lang;
  }

  window.bgtToggleLanguage = function () {
    var appToggle = window.toggleLanguage;
    if (typeof appToggle === 'function' && appToggle !== window.bgtToggleLanguage) {
      try { appToggle(); syncLangLabel(); return; } catch (e) {}
    }
    var next = getLang() === 'bg' ? 'en' : 'bg';
    setLang(next);
    window.currentLang = next;
    syncLangLabel();
    document.querySelectorAll('[data-i18n-bg]').forEach(function (node) {
      var bg = node.getAttribute('data-i18n-bg');
      var en = node.getAttribute('data-i18n-en') || bg;
      node.textContent = next === 'en' ? en : bg;
    });
    if (typeof window.softRenderApp === 'function') { try { window.softRenderApp(); return; } catch (e) {} }
    if (typeof window.renderApp === 'function') { try { window.renderApp(); return; } catch (e) {} }
  };

  function shellRoot() {
    return (
      document.querySelector('body > div.w-full') ||
      document.querySelector('body > .container') ||
      document.querySelector('body > main') ||
      document.querySelector('body > #app') ||
      document.body
    );
  }

  function hideOldHeaders() {
    document.querySelectorAll('.top-header, header.sticky, header[class*="sticky"], header[class*="border-b"], header[class*="backdrop"]').forEach(function (el) {
      if (el.id === 'bgt-top') return;
      el.classList.add('bgt-old-header-hidden');
      el.style.display = 'none';
    });
    var bottom = document.getElementById('bgt-chrome');
    if (bottom && bottom.parentNode) bottom.parentNode.removeChild(bottom);
    var suite = document.getElementById('suite-chrome');
    if (suite && suite.parentNode) suite.parentNode.removeChild(suite);
  }

  function mountTop() {
    if (document.getElementById('bgt-top')) return;
    var meta = getMeta();
    var lang = getLang();
    document.documentElement.style.setProperty('--bgt-accent', meta.accent || '#22c55e');
    document.body.classList.add('bgt-has-top');

    var bar = document.createElement('header');
    bar.id = 'bgt-top';
    bar.setAttribute('role', 'banner');

    var extraBtn = '';
    if (meta.extra) {
      extraBtn = '<button type="button" class="bgt-top-btn extra" id="bgt-top-extra" title="' +
        (meta.extra.title || '') + '">' + (meta.extra.icon || '★') + '</button>';
    }

    bar.innerHTML =
      '<div class="bgt-top-nav">' +
        '<a class="bgt-top-btn home" href="./index.html" title="Начало">🏠</a>' +
        '<button type="button" class="bgt-top-btn back" id="bgt-top-back" title="Назад">←</button>' +
        '<a class="bgt-top-btn log" href="./index.html#log" title="Запис">📝</a>' +
        '<a class="bgt-top-btn apps" href="./index.html#companions" title="Companion апове">🎮</a>' +
        extraBtn +
        '<button type="button" class="bgt-top-btn lang" id="bgt-top-lang" title="Език">🌐 <span id="bgt-top-lang-label">' +
          lang.toUpperCase() + '</span></button>' +
      '</div>' +
      '<div class="bgt-top-brand">' +
        '<div class="bgt-top-text">' +
          '<div class="bgt-top-title">' + meta.title + '</div>' +
          '<div class="bgt-top-sub">' + (meta.sub || '') + '</div>' +
        '</div>' +
        '<div class="bgt-top-logo" aria-hidden="true">' + meta.icon + '</div>' +
      '</div>';

    var shell = shellRoot();
    shell.insertBefore(bar, shell.firstChild);

    var back = document.getElementById('bgt-top-back');
    if (back) {
      back.addEventListener('click', function () {
        if (typeof window.goBackStep === 'function') {
          try { window.goBackStep(); return; } catch (e) {}
        }
        if (typeof window.goHome === 'function') {
          try { window.goHome(); return; } catch (e) {}
        }
        if (history.length > 1) history.back();
        else location.href = './index.html';
      });
    }

    var extra = document.getElementById('bgt-top-extra');
    if (extra && meta.extra && typeof meta.extra.run === 'function') {
      extra.addEventListener('click', function () { meta.extra.run(); });
    }

    var langBtn = document.getElementById('bgt-top-lang');
    if (langBtn) {
      langBtn.addEventListener('click', function () { window.bgtToggleLanguage(); });
    }

    hideOldHeaders();
    setTimeout(hideOldHeaders, 50);
    setTimeout(hideOldHeaders, 300);
  }

  function boot() {
    mountTop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

  /* 4.0 embed: parent shell owns navigation */
  function applyEmbedMode() {
    if (!IS_EMBED) return;
    try {
      document.documentElement.classList.add('bgt-embed');
      document.body.classList.add('bgt-embed');
      var style = document.createElement('style');
      style.textContent = [
        'html.bgt-embed .bgt-comp-topbar, .bgt-embed .bgt-comp-topbar { display: none !important; }',
        '.bgt-embed .bgt-bottom-chrome { display: none !important; }',
        'body.bgt-embed { padding-bottom: 0 !important; }'
      ].join('\n');
      document.head.appendChild(style);
      // notify parent of title
      try {
        var meta = getMeta();
        window.parent.postMessage({ type: 'bgt-companion', event: 'ready', title: meta.title, accent: meta.accent }, '*');
      } catch (e) {}
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyEmbedMode);
  } else {
    applyEmbedMode();
  }


  window.addEventListener('message', function (ev) {
    var data = ev && ev.data;
    if (!data || data.type !== 'bgt-parent') return;
    var action = data.action || data.event;
    try {
      if (action === 'openScore' && typeof window.openScoreCalculator === 'function') window.openScoreCalculator();
      else if (action === 'openFlights' && typeof window.openFlightLog === 'function') window.openFlightLog();
      else if (action === 'openDice') {
        if (typeof window.goToDiceScreen === 'function') window.goToDiceScreen();
        else if (typeof goToDiceScreen === 'function') goToDiceScreen();
      } else if (action === 'toggleLang') {
        if (typeof window.bgtToggleLanguage === 'function') window.bgtToggleLanguage();
        else if (typeof window.toggleLanguage === 'function') window.toggleLanguage();
      } else if (action === 'embed') {
        applyEmbedMode();
      }
    } catch (e) {}
  });

  function companionGameHint() {
    var meta = getMeta();
    if (meta && meta.title) return meta.title;
    return '';
  }

  function postParent(event, extra) {
    try {
      var payload = Object.assign({ type: 'bgt-companion', event: event }, extra || {});
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
        return true;
      }
    } catch (e) {}
    return false;
  }

  function goTracker(where) {
    where = where || 'home';
    if (postParent(where === 'home' ? 'home' : 'back')) return;
    try { window.top.location.href = '../../index.html'; } catch (e1) {
      try { location.href = '../../index.html'; } catch (e2) {}
    }
  }

  function injectSuiteBar() {
    if (document.querySelector('.bgt-suite-bar')) return;
    var meta = getMeta();
    var bar = document.createElement('div');
    bar.className = 'bgt-suite-bar';
    bar.innerHTML =
      '<button type="button" class="bgt-nav-btn" data-act="tracker" title="Към тракера">⌂ Начало</button>' +
      '<div class="bgt-mark">' + (meta.icon || '🎲') + '</div>' +
      '<div class="bgt-titles"><strong></strong><span></span></div>' +
      '<div class="bgt-actions"></div>';
    bar.querySelector('strong').textContent = meta.title || 'Companion';
    bar.querySelector('span').textContent = 'Board Game Suite';
    bar.querySelector('[data-act="tracker"]').addEventListener('click', function () {
      goTracker('home');
    });
    var actions = bar.querySelector('.bgt-actions');
    if (meta.extra && typeof meta.extra.run === 'function') {
      var extraBtn = document.createElement('button');
      extraBtn.type = 'button';
      extraBtn.className = 'bgt-soft';
      extraBtn.textContent = meta.extra.title || 'Extra';
      extraBtn.addEventListener('click', function () { try { meta.extra.run(); } catch (e) {} });
      actions.appendChild(extraBtn);
    }
    var logBtn = document.createElement('button');
    logBtn.type = 'button';
    logBtn.className = 'bgt-accent';
    logBtn.textContent = 'Запис';
    logBtn.addEventListener('click', function () {
      if (postParent('log', { game: companionGameHint() })) return;
      try { location.href = '../../index.html'; } catch (e) {}
    });
    actions.appendChild(logBtn);
    var langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'bgt-soft';
    langBtn.id = 'bgt-top-lang-label';
    langBtn.textContent = (getLang() || 'bg').toUpperCase();
    langBtn.addEventListener('click', function () { window.bgtToggleLanguage(); });
    actions.appendChild(langBtn);
    var body = document.body;
    if (body.firstChild) body.insertBefore(bar, body.firstChild);
    else body.appendChild(bar);
    if (IS_EMBED) postParent('ready', { title: meta.title, accent: meta.accent });
    /* always route tracker exits through parent */
    window.goToTracker = function () { goTracker('home'); };
    /* legacy headers kept (styled by suite.css); suite bar hidden if header exists */
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectSuiteBar);
  } else {
    injectSuiteBar();
  }
