/*! Board Game Tracker 4.0 — companion chrome */
(function () {
  var IS_EMBED = (function () {
    try {
      if (/(?:\?|&)embed=1(?:&|$)/.test(location.search || '')) return true;
      if (window.parent && window.parent !== window) return true;
    } catch (e) {}
    return false;
  })();
  try { window.BGT_COMPANION_EMBED = IS_EMBED; } catch (e) {}

  var LANG_KEY = 'bgCompanionLang';

  var APP_META = {
    everdell: {
      title: 'Everdell', sub: 'Companion', icon: '🌲', accent: '#16a34a',
      game: 'Everdell',
      extra: { title: 'Точки', run: function () {
        if (typeof window.openScoreCalculator === 'function') window.openScoreCalculator();
      }}
    },
    heat: { title: 'Heat', sub: 'Companion', icon: '🏎️', accent: '#ef4444', game: 'Heat' },
    carcassonne: { title: 'Carcassonne', sub: 'Companion', icon: '🏰', accent: '#eab308', game: 'Каркасон' },
    skyteam: {
      title: 'Sky Team', sub: 'Companion', icon: '✈️', accent: '#0ea5e9', game: 'Sky team',
      extra: { title: 'Писти', run: function () {
        if (typeof window.openFlightLog === 'function') window.openFlightLog();
      }}
    },
    castles: {
      title: 'Castles', sub: 'Companion', icon: '🏯', accent: '#e11d48', game: 'Castles of Burgundy',
      extra: { title: 'Зарове', run: function () {
        if (typeof window.goToDiceScreen === 'function') window.goToDiceScreen();
      }}
    },
    spirit_island: { title: 'Spirit Island', sub: 'Companion', icon: '🏝️', accent: '#14b8a6', game: 'Spirit Island' },
    spirit: { title: 'Spirit Island', sub: 'Companion', icon: '🏝️', accent: '#14b8a6', game: 'Spirit Island' },
    cascadia: { title: 'Cascadia', sub: 'Score', icon: '🦌', accent: '#3b82a0', game: 'Cascadia' }
  };

  function pathKey() {
    try {
      var p = (location.pathname || '').toLowerCase();
      if (p.indexOf('everdell') >= 0) return 'everdell';
      if (p.indexOf('heat') >= 0) return 'heat';
      if (p.indexOf('carcassonne') >= 0) return 'carcassonne';
      if (p.indexOf('skyteam') >= 0 || p.indexOf('sky-team') >= 0) return 'skyteam';
      if (p.indexOf('castles') >= 0 || p.indexOf('burgundy') >= 0) return 'castles';
      if (p.indexOf('spirit') >= 0) return 'spirit_island';
      if (p.indexOf('cascadia') >= 0) return 'cascadia';
    } catch (e) {}
    return '';
  }

  function getMeta() {
    var key = pathKey();
    if (APP_META[key]) return APP_META[key];
    var acc = document.documentElement.getAttribute('data-accent') || '';
    if (APP_META[acc]) return APP_META[acc];
    return { title: 'Companion', sub: 'Board Game Suite', icon: '🎲', accent: '#22c55e', game: '' };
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

  window.bgtToggleLanguage = function () {
    if (typeof window.toggleLanguage === 'function' && window.toggleLanguage !== window.bgtToggleLanguage) {
      try { window.toggleLanguage(); return; } catch (e) {}
    }
    var next = getLang() === 'bg' ? 'en' : 'bg';
    setLang(next);
    window.currentLang = next;
    var el = document.getElementById('bgt-top-lang-label');
    if (el) el.textContent = next.toUpperCase();
    var el2 = document.getElementById('lang-btn-text');
    if (el2) el2.textContent = next.toUpperCase();
  };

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

  window.goToTracker = function () {
    if (postParent('home')) return;
    var paths = ['../../index.html', '../index.html', './index.html'];
    for (var i = 0; i < paths.length; i++) {
      try { window.top.location.href = paths[i]; return; } catch (e) {}
    }
  };

  window.logToTracker = function () {
    var meta = getMeta();
    if (postParent('log', { game: meta.game || meta.title || '' })) return;
    window.goToTracker();
  };

  function ensureBridge() {
    // always available for onclick handlers
    if (typeof window.goToTracker !== 'function') {
      window.goToTracker = function () { postParent('home'); };
    }
    if (typeof window.logToTracker !== 'function') {
      window.logToTracker = function () {
        var meta = getMeta();
        postParent('log', { game: meta.game || meta.title || '' });
      };
    }
  }

  function mountTop() {
    ensureBridge();
    var existing = document.getElementById('bgt-top');
    if (existing) {
      // Wire buttons if static HTML already has the bar
      var logo = document.getElementById('bgt-top-logo') || existing.querySelector('.bgt-logo');
      var trackerBtn = existing.querySelector('#bgt-top-tracker, [onclick*="goToTracker"]');
      var logBtn = existing.querySelector('#bgt-top-log, [onclick*="logToTracker"]');
      if (logo && !logo._bgtWired) {
        logo._bgtWired = true;
        logo.addEventListener('click', function () { window.goToTracker(); });
      }
      // hide any OTHER headers
      document.querySelectorAll('header, .top-header').forEach(function (el) {
        if (el.id === 'bgt-top') return;
        el.style.display = 'none';
      });
      return;
    }

    var meta = getMeta();
    document.documentElement.style.setProperty('--bgt-accent', meta.accent || '#22c55e');
    document.documentElement.style.setProperty('--accent', meta.accent || '#22c55e');

    var bar = document.createElement('header');
    bar.id = 'bgt-top';
    bar.className = 'bgt-app-header';
    bar.setAttribute('role', 'banner');

    var extra = '';
    if (meta.extra && meta.extra.title) {
      extra = '<button type="button" class="bgt-hbtn" id="bgt-top-extra">' + meta.extra.title + '</button>';
    }

    bar.innerHTML =
      '<div class="bgt-app-header-inner">' +
        '<button type="button" class="bgt-hbtn" id="bgt-top-back" title="Назад">←</button>' +
        '<button type="button" class="bgt-logo" id="bgt-top-logo" title="Към тракера">' +
          '<span class="bgt-logo-mark">' + (meta.icon || '🎲') + '</span>' +
        '</button>' +
        '<div class="bgt-app-header-title">' +
          '<strong>' + (meta.title || 'Companion') + '</strong>' +
          '<span>' + (IS_EMBED ? 'Board Game Suite' : (meta.sub || 'Companion')) + '</span>' +
        '</div>' +
        '<button type="button" class="bgt-hbtn" id="bgt-top-lang" title="Език"><span id="bgt-top-lang-label">' +
          getLang().toUpperCase() + '</span></button>' +
        extra +
        '<button type="button" class="bgt-hbtn bgt-hbtn-accent" id="bgt-top-log">Запис</button>' +
        '<button type="button" class="bgt-hbtn bgt-hbtn-accent" id="bgt-top-tracker" title="Към тракера">Тракер</button>' +
      '</div>';

    // Prefer insert at top of body / shell
    var shell = document.querySelector('body > div.w-full') || document.body;
    if (shell.firstChild) shell.insertBefore(bar, shell.firstChild);
    else shell.appendChild(bar);

    // Hide OTHER headers (not ours)
    document.querySelectorAll('header, .top-header').forEach(function (el) {
      if (el.id === 'bgt-top') return;
      el.style.display = 'none';
    });

    var back = document.getElementById('bgt-top-back');
    if (back) {
      back.addEventListener('click', function () {
        if (typeof window.goBackStep === 'function') {
          try { window.goBackStep(); return; } catch (e) {}
        }
        if (typeof window.goHome === 'function') {
          try { window.goHome(); return; } catch (e) {}
        }
      });
    }

    var logo = document.getElementById('bgt-top-logo');
    if (logo) logo.addEventListener('click', function () { window.goToTracker(); });

    var tracker = document.getElementById('bgt-top-tracker');
    if (tracker) tracker.addEventListener('click', function () { window.goToTracker(); });

    var log = document.getElementById('bgt-top-log');
    if (log) log.addEventListener('click', function () { window.logToTracker(); });

    var langBtn = document.getElementById('bgt-top-lang');
    if (langBtn) langBtn.addEventListener('click', function () { window.bgtToggleLanguage(); });

    var extraBtn = document.getElementById('bgt-top-extra');
    if (extraBtn && meta.extra && typeof meta.extra.run === 'function') {
      extraBtn.addEventListener('click', function () {
        try { meta.extra.run(); } catch (e) {}
      });
    }

    if (IS_EMBED) {
      postParent('ready', { title: meta.title, accent: meta.accent });
    }
  }

  /** Select-all on number fields so typing replaces 0 → 7 (not 70/07). Works for dynamic inputs too. */
  function wireNumberSelectAll() {
    if (document.documentElement.getAttribute('data-bgt-numselect') === '1') return;
    document.documentElement.setAttribute('data-bgt-numselect', '1');
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'INPUT' || t.readOnly || t.disabled) return;
      var type = (t.getAttribute('type') || '').toLowerCase();
      var mode = (t.getAttribute('inputmode') || '').toLowerCase();
      if (type !== 'number' && mode !== 'numeric' && mode !== 'decimal') return;
      setTimeout(function () {
        try { t.select(); } catch (err) {}
      }, 0);
    }, true);
  }

  function boot() {
    try {
      document.documentElement.classList.add(IS_EMBED ? 'bgt-embed' : 'bgt-standalone');
      document.body.classList.add(IS_EMBED ? 'bgt-embed' : 'bgt-standalone');
    } catch (e) {}
    wireNumberSelectAll();
    mountTop();
    // re-hide foreign headers after app paints
    setTimeout(function () {
      document.querySelectorAll('header, .top-header').forEach(function (el) {
        if (el.id === 'bgt-top') return;
        el.style.display = 'none';
      });
    }, 100);
    setTimeout(function () {
      document.querySelectorAll('header, .top-header').forEach(function (el) {
        if (el.id === 'bgt-top') return;
        el.style.display = 'none';
      });
    }, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
