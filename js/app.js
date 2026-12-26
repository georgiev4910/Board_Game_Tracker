/* Board Game Tracker 4.0 — UI + features */
(function () {
  const BGT = window.BGT;

  /* ---------- Navigation ---------- */
  BGT.go = function (id) {
    if (id === 'shelf') id = 'library';
    if (id === 'settings') {
      BGT._currentScreen = 'settings';
      document.querySelectorAll('.screen').forEach(function (s) {
        s.classList.toggle('active', s.id === 'screen-settings');
      });
      if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
      if (typeof BGT.renderMore === 'function') BGT.renderMore();
      window.scrollTo(0, 0);
      return;
    }
    if (id === 'companions') {
      BGT._currentScreen = 'companions';
      document.querySelectorAll('.screen').forEach(function (s) {
        s.classList.toggle('active', s.id === 'screen-companions');
      });
      if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
      BGT.renderCompanionList();
      window.scrollTo(0, 0);
      return;
    }
    BGT._currentScreen = id;
    if (id !== 'companion') {
      document.body.classList.remove('companion-open');
      const frame = document.getElementById('companionFrame');
      if (frame && frame.src && frame.src.indexOf('about:blank') === -1) {
        try { frame.src = 'about:blank'; } catch (e) {}
        frame.classList.remove('is-ready');
      }
      BGT._activeCompanion = null;
    }
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.toggle('active', s.id === 'screen-' + id);
    });
    if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
    else {
      document.querySelectorAll('.bottom-nav button').forEach(function (b) {
        b.classList.toggle('active', b.dataset.nav === id);
      });
    }
    if (id === 'home') BGT.renderHome();
    if (id === 'log') BGT.renderLog();
    if (id === 'stats') BGT.renderStats();
    if (id === 'more') {
      document.querySelectorAll('.acc.open').forEach(function (a) { a.classList.remove('open'); });
      BGT.renderMore();
    }
    if (id === 'random') BGT.renderRandom();
    if (id === 'library') BGT.renderLibrary();
    window.scrollTo(0, 0);
  };


  /* ---------- Companions (in-app host) ---------- */


  BGT.postToCompanion = function (msg) {
    const frame = document.getElementById('companionFrame');
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage({ type: 'bgt-parent', action: msg }, '*');
    } catch (e) {}
  };

  BGT.renderCompanionActions = function (c) {
    const host = document.getElementById('companionHostActions');
    if (!host) return;
    const actions = (c && c.actions) || [];
    let html = actions.map(function (a) {
      const id = String(a.id || '').replace(/"/g, '');
      const label = BGT.esc(a.label || a.id);
      const msg = String(a.msg || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return '<button type="button" class="btn btn-secondary btn-compact" data-c-act="' + id +
        '" onclick="BGT.postToCompanion(\'' + msg + '\')">' + label + '</button>';
    }).join('');
    html += '<button type="button" class="btn btn-primary btn-compact" id="companionLogBtn" onclick="BGT.logFromCompanion()">Запис</button>';
    host.innerHTML = html;
  };

  BGT.openCompanion = function (id, gameName) {
    const c = (typeof BGT.getCompanionById === 'function' && BGT.getCompanionById(id))
      || (typeof BGT.getCompanionForGame === 'function' && gameName && BGT.getCompanionForGame(gameName))
      || null;
    if (!c) {
      BGT.toast('Няма companion за тази игра', 'info');
      return;
    }
    BGT._companionReturnTo = BGT._currentScreen && BGT._currentScreen !== 'companion'
      ? BGT._currentScreen
      : 'companions';  /* hub page */
    BGT._activeCompanion = c;
    BGT._activeCompanionGame = gameName || (c.games && c.games[0]) || c.name;

    const title = document.getElementById('companionHostTitle');
    const sub = document.getElementById('companionHostSub');
    if (title) title.textContent = c.name;
    if (sub) sub.textContent = c.short || 'Companion';
    const bar = document.getElementById('companionHostBar') || document.querySelector('.companion-host-bar');
    if (bar) {
      bar.style.borderBottomColor = c.accent || '';
      bar.style.boxShadow = c.accent ? ('inset 0 -2px 0 ' + c.accent) : '';
    }
    BGT.renderCompanionActions(c);

    const frame = document.getElementById('companionFrame');
    const loading = document.getElementById('companionLoading');
    if (loading) loading.classList.remove('hide');
    if (frame) {
      frame.classList.remove('is-ready');
      const src = c.path + (c.path.indexOf('?') >= 0 ? '&' : '?') + 'embed=1&v=4-0-18';
      function markReady() {
        frame.classList.add('is-ready');
        if (loading) loading.classList.add('hide');
        try {
          var _plist = [];
          try { _plist = (typeof BGT.collectKnownPlayers === 'function') ? BGT.collectKnownPlayers() : (BGT.getTableGroup() || []); } catch (e) {}
          if (!_plist.length) { try { _plist = BGT.getTableGroup() || []; } catch (e2) {} }
          frame.contentWindow.postMessage({ type: 'bgt-parent', event: 'embed', players: _plist }, '*');
        } catch (e) {}
      }
      frame.onload = markReady;
      frame.onerror = function () {
        markReady();
        BGT.toast('Companion не се зареди', 'error');
      };
      frame.src = src;
      /* never leave black/blank forever */
      setTimeout(markReady, 800);
      setTimeout(markReady, 2500);
    }

    document.body.classList.add('companion-open');
    BGT._currentScreen = 'companion';
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.toggle('active', s.id === 'screen-companion');
    });
    if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
    window.scrollTo(0, 0);
  };

  BGT.closeCompanionTo = function (target) {
    try {
      const frame = document.getElementById('companionFrame');
      if (frame) {
        try { frame.src = 'about:blank'; } catch (e) {}
        frame.classList.remove('is-ready');
      }
      document.body.classList.remove('companion-open');
      const dest = (target && target !== 'companion') ? target : 'home';
      BGT._activeCompanion = null;
      BGT._companionReturnTo = null;
      BGT._currentScreen = dest;
      document.querySelectorAll('.screen').forEach(function (s) {
        s.classList.toggle('active', s.id === 'screen-' + dest || (dest === 'companions' && s.id === 'screen-more'));
      });
      if (dest === 'companions') {
        BGT.go('companions');
        return;
      }
      if (dest === 'home') BGT.renderHome();
      if (dest === 'log') BGT.renderLog();
      if (dest === 'more') BGT.renderMore();
      if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
      window.scrollTo(0, 0);
    } catch (err) {
      console.error('closeCompanionTo', err);
      try { BGT.go('home'); } catch (e2) {}
    }
  };

  BGT.closeCompanion = function () {
    BGT.closeCompanionTo(BGT._companionReturnTo || 'home');
  };

  BGT.resolveGameName = function (name) {
    if (!name) return '';
    const games = BGT.state.myGamesObj || {};
    const keys = Object.keys(games);
    if (games[name]) return name;
    const low = String(name).toLowerCase();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === low) return keys[i];
    }
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase().indexOf(low) !== -1 || low.indexOf(keys[i].toLowerCase()) !== -1) return keys[i];
    }
    /* registry alias */
    const c = typeof BGT.getCompanionForGame === 'function' ? BGT.getCompanionForGame(name) : null;
    if (c && c.games && c.games.length) {
      for (let j = 0; j < c.games.length; j++) {
        const g = c.games[j];
        if (games[g]) return g;
        for (let i = 0; i < keys.length; i++) {
          if (keys[i].toLowerCase() === String(g).toLowerCase()) return keys[i];
        }
      }
    }
    return name;
  };

  BGT.logFromCompanion = function () {
    let game = BGT._activeCompanionGame || '';
    if (!game && BGT._activeCompanion) {
      game = (BGT._activeCompanion.games && BGT._activeCompanion.games[0]) || BGT._activeCompanion.name || '';
    }
    game = BGT.resolveGameName(game);
    const frame = document.getElementById('companionFrame');
    if (frame) {
      try { frame.src = 'about:blank'; } catch (e) {}
      frame.classList.remove('is-ready');
    }
    document.body.classList.remove('companion-open');
    BGT._activeCompanion = null;
    BGT._companionReturnTo = null;
    /* stash companion scores so log form can prefill */
    try {
      if (BGT._pendingCompanionScores) {
        sessionStorage.setItem('bgtPendingScores', JSON.stringify({
          game: game,
          scores: BGT._pendingCompanionScores,
          winner: BGT._pendingCompanionWinner || ''
        }));
      }
    } catch (e) {}
    BGT._pendingCompanionScores = null;
    BGT._pendingCompanionWinner = null;
    if (game && typeof BGT.quickLog === 'function') BGT.quickLog(game);
    else BGT.go('log');
  };

  BGT.toggleAcc = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    const open = el.classList.contains('open');
    document.querySelectorAll('.acc.open').forEach(function (a) { a.classList.remove('open'); });
    if (!open) el.classList.add('open');
  };



  BGT.NAV_ITEMS = {
    home: { id: 'home', label: 'Начало', icon: './icons/nav-home.svg' },
    random: { id: 'random', label: 'Рандом', icon: './icons/nav-dice.svg' },
    log: { id: 'log', label: 'Запис', icon: './icons/nav-log.svg' },
    stats: { id: 'stats', label: 'Стат.', icon: './icons/nav-stats.svg' },
    more: { id: 'more', label: 'Още', icon: './icons/nav-settings.svg' },
    library: { id: 'library', label: 'Игри', icon: './icons/nav-shelf.svg' },
    companions: { id: 'companions', label: 'Companions', icon: './icons/nav-apps.svg' }
  };

  BGT.getNavSlots = function () {
    const count = Math.min(5, Math.max(1, Number(BGT.state.navCount) || 3));
    let slots = (BGT.state.navSlots || []).slice();
    const defaults = ['random', 'home', 'companions', 'log', 'more'];
    while (slots.length < 5) slots.push(defaults[slots.length] || 'home');
    return slots.slice(0, count);
  };

  BGT.setNavStyle = function (style) {
    BGT.state.navStyle = style === 'float' ? 'float' : 'bar';
    BGT.persistLocal();
    BGT.renderBottomNav();
    BGT.renderNavEditor();
  };

  BGT.setNavCount = function (n) {
    n = Number(n);
    if ([1, 3, 5].indexOf(n) === -1) n = 3;
    BGT.state.navCount = n;
    BGT.persistLocal();
    BGT.renderBottomNav();
    BGT.renderNavEditor();
  };

  BGT.setNavSlot = function (index, value) {
    const slots = (BGT.state.navSlots || ['random', 'home', 'stats', 'log', 'more']).slice();
    while (slots.length < 5) slots.push('home');
    slots[index] = value;
    BGT.state.navSlots = slots;
    BGT.persistLocal();
    BGT.renderBottomNav();
    BGT.renderNavEditor();
  };

  BGT.renderNavEditor = function () {
    const box = document.getElementById('navSlotEditor');
    if (!box) return;
    const count = Math.min(5, Math.max(1, Number(BGT.state.navCount) || 3));
    const slots = BGT.getNavSlots();
    const keys = Object.keys(BGT.NAV_ITEMS);
    box.innerHTML = slots.map(function (cur, i) {
      const opts = keys.map(function (k) {
        const it = BGT.NAV_ITEMS[k];
        return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + it.label + '</option>';
      }).join('');
      return '<div class="nav-slot-row"><span class="nav-slot-i">' + (i + 1) + '</span>' +
        '<select onchange="BGT.setNavSlot(' + i + ', this.value)">' + opts + '</select></div>';
    }).join('');

    document.querySelectorAll('[data-nav-style]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.navStyle === (BGT.state.navStyle || 'bar'));
    });
    document.querySelectorAll('[data-nav-count]').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.navCount) === count);
    });
  };

  BGT.applyNavChrome = function () {
    const slots = BGT.getNavSlots();
    const hasMore = slots.indexOf('more') !== -1;
    const menu = document.getElementById('topMenuBtn');
    if (menu) menu.classList.toggle('hidden', hasMore);
    const nav = document.getElementById('bottomNav');
    if (nav) {
      const style = BGT.state.navStyle || 'bar';
      const count = slots.length;
      nav.classList.toggle('nav-float', style === 'float');
      nav.classList.toggle('nav-bar', style !== 'float');
      nav.dataset.count = String(count);
      nav.style.gridTemplateColumns = 'repeat(' + count + ', 1fr)';
    }
  };

  BGT.renderBottomNav = function () {
    const nav = document.getElementById('bottomNav');
    if (!nav) return;
    const slots = BGT.getNavSlots();
    const cur = BGT._currentScreen || 'home';
    const style = BGT.state.navStyle || 'bar';
    const count = slots.length;
    const mid = Math.floor(count / 2);

    nav.innerHTML = slots.map(function (key, i) {
      const it = BGT.NAV_ITEMS[key] || BGT.NAV_ITEMS.home;
      const active = cur === it.id ? ' active' : '';
      const isCenter = (count >= 3 && i === mid);
      if (isCenter && (it.id === 'home' || it.id === 'log')) {
        return '<button type="button" data-nav="' + it.id + '" class="nav-home-main' + active + '" onclick="BGT.go(\'' + it.id + '\')">' +
          '<span class="nav-log-orb"><img class="icon" src="' + it.icon + '" alt=""></span><span>' + it.label + '</span></button>';
      }
      return '<button type="button" data-nav="' + it.id + '" class="' + active.trim() + '" onclick="BGT.go(\'' + it.id + '\')">' +
        '<img class="icon" src="' + it.icon + '" alt=""><span>' + it.label + '</span></button>';
    }).join('');
    BGT.applyNavChrome();
  };

  BGT.isGameActive = function (name) {
    const inactive = BGT.state.inactiveGames || [];
    return inactive.indexOf(name) === -1;
  };
  BGT.getActiveGames = function () {
    return Object.keys(BGT.state.myGamesObj || {}).filter(BGT.isGameActive);
  };

  BGT.collectKnownPlayers = function () {
    const set = new Set();
    function add(p) {
      p = String(p || '').trim();
      if (p) set.add(p);
    }
    try { BGT.getTableGroup().forEach(add); } catch (e) {}
    (BGT.state.myPlayers || []).forEach(add);
    const tables = BGT.state.tables || {};
    Object.keys(tables).forEach(function (k) {
      (tables[k] || []).forEach(add);
    });
    (BGT.state.gameLogs || []).forEach(function (l) {
      if (!l) return;
      if (l.type === 'coop') (l.participants || []).forEach(add);
      else {
        Object.keys(l.scores || {}).forEach(add);
        (l.winners || []).forEach(add);
        if (l.winner) add(l.winner);
      }
    });
    /* names already linked on any account */
    const links = BGT.state.accountLinks || {};
    Object.keys(links).forEach(function (k) { add(links[k]); });
    return Array.from(set).sort(function (a, b) { return a.localeCompare(b, 'bg'); });
  };




  /* ---------- Collection / ownership ---------- */
  BGT.getOwnership = function (player) {
    const map = BGT.state.gameOwnership || {};
    return map[player] || {};
  };
  BGT.ownsGame = function (player, game) {
    const o = BGT.getOwnership(player);
    if (Object.keys(o).length === 0) return true; /* default: all owned until customized */
    return !!o[game];
  };
  BGT.setOwnsGame = function (player, game, on) {
    if (!player || !game) return;
    BGT.state.gameOwnership = BGT.state.gameOwnership || {};
    BGT.state.gameOwnership[player] = BGT.state.gameOwnership[player] || {};
    if (on) BGT.state.gameOwnership[player][game] = true;
    else delete BGT.state.gameOwnership[player][game];
    /* if user toggles first time from "all default", seed other games as owned */
    BGT.persistLocal();
    if (typeof BGT.saveAll === 'function') BGT.saveAll();
  };
  BGT.initOwnershipIfEmpty = function (player) {
    BGT.state.gameOwnership = BGT.state.gameOwnership || {};
    if (BGT.state.gameOwnership[player] && Object.keys(BGT.state.gameOwnership[player]).length) return;
    const all = {};
    Object.keys(BGT.state.myGamesObj || {}).forEach(function (g) { all[g] = true; });
    BGT.state.gameOwnership[player] = all;
  };

  /* ---------- Home ---------- */
  BGT.setHomeMode = function (mode) {
    BGT.state.homeMode = (mode === 'table') ? 'table' : 'h2h';
    BGT.persistLocal();
    const h2h = document.getElementById('homeH2HSettings');
    if (h2h) h2h.classList.toggle('hidden', mode !== 'h2h');
    BGT.renderHome();
  };

  BGT.setHomeH2H = function () {
    const a = document.getElementById('homeH2HLeft');
    const b = document.getElementById('homeH2HRight');
    BGT.state.homeH2HLeft = a ? a.value : '';
    BGT.state.homeH2HRight = b ? b.value : '';
    BGT.persistLocal();
    BGT.renderHome();
  };

  BGT.collectHomePlayers = function () {
    if (typeof BGT.collectKnownPlayers === 'function') return BGT.collectKnownPlayers();
    return BGT.getTableGroup().slice();
  };

  BGT.renderHomeModeSettings = function () {
    const sel = document.getElementById('homeModeSelect');
    if (sel) sel.value = BGT.state.homeMode || 'h2h';
    const h2h = document.getElementById('homeH2HSettings');
    if (h2h) h2h.classList.toggle('hidden', (BGT.state.homeMode || 'h2h') !== 'h2h');
    const players = BGT.collectHomePlayers();
    const fill = function (id, cur) {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = players.map(function (p) {
        return '<option value="' + BGT.esc(p) + '"' + (p === cur ? ' selected' : '') + '>' + BGT.esc(p) + '</option>';
      }).join('') || '<option value="">—</option>';
      if (cur) el.value = cur;
    };
    let left = BGT.state.homeH2HLeft || '';
    let right = BGT.state.homeH2HRight || '';
    const me = BGT.getMyLinkedPlayer();
    if (!left && me) left = me;
    if (!right && players.length) {
      right = players.find(function (p) { return p !== left; }) || players[0] || '';
    }
    fill('homeH2HLeft', left);
    fill('homeH2HRight', right);
  };

  BGT.renderHomeButtons = function () {
    return '<div class="grid-2" style="margin-bottom:12px">' +
      '<button type="button" class="action-tile" onclick="BGT.go(\'log\')"><img class="icon-lg" src="./icons/nav-log.svg" alt=""><span class="t">Запис</span><span class="d">Логни резултат</span></button>' +
      '<button type="button" class="action-tile" onclick="BGT.go(\'random\')"><img class="icon-lg" src="./icons/nav-dice.svg" alt=""><span class="t">Рандом</span><span class="d">Какво играем?</span></button>' +
      '<button type="button" class="action-tile" onclick="BGT.go(\'stats\')"><img class="icon-lg" src="./icons/nav-stats.svg" alt=""><span class="t">Статистика</span><span class="d">Победи и серии</span></button>' +
      '<button type="button" class="action-tile" onclick="BGT.go(\'library\')"><img class="icon-lg" src="./icons/nav-shelf.svg" alt=""><span class="t">Игри</span><span class="d">Библиотека</span></button>' +
      '</div>';
  };

  BGT.setHomeH2HSide = function (side, name) {
    name = String(name || '').trim();
    if (!name) return;
    let left = BGT.state.homeH2HLeft || '';
    let right = BGT.state.homeH2HRight || '';
    if (side === 'left') {
      if (name === right) {
        /* swap */
        BGT.state.homeH2HRight = left;
        BGT.state.homeH2HLeft = name;
      } else {
        BGT.state.homeH2HLeft = name;
      }
    } else {
      if (name === left) {
        BGT.state.homeH2HLeft = right;
        BGT.state.homeH2HRight = name;
      } else {
        BGT.state.homeH2HRight = name;
      }
    }
    BGT.persistLocal();
    BGT.renderHome();
  };

  BGT.renderHomeH2H = function () {
    if (!BGT.canViewStats()) {
      return '<div class="panel"><div class="empty">Влез и свържи профил, за да видиш H2H.</div></div>';
    }
    const players = BGT.collectHomePlayers();
    let a = BGT.state.homeH2HLeft || BGT.getMyLinkedPlayer() || '';
    let b = BGT.state.homeH2HRight || '';
    if (!b) b = players.find(function (p) { return p !== a; }) || '';
    if (!a && players.length) a = players[0];
    if ((!b || a === b) && players.length > 1) {
      b = players.find(function (p) { return p !== a; }) || players[1];
    }
    if (!a || !b || a === b) {
      return '<div class="panel"><div class="empty">Нужни са поне двама на масата (Още → Масата).</div></div>';
    }
    BGT.state.homeH2HLeft = a;
    BGT.state.homeH2HRight = b;

    let aw = 0, bw = 0, n = 0;
    (BGT.state.gameLogs || []).forEach(function (l) {
      if (l.type === 'coop') return;
      const keys = Object.keys(l.scores || {});
      if (keys.length === 2 && keys.indexOf(a) !== -1 && keys.indexOf(b) !== -1) {
        n++;
        const w = BGT.getPvpWinners(l);
        if (w.indexOf(a) !== -1 && w.indexOf(b) === -1) aw++;
        else if (w.indexOf(b) !== -1 && w.indexOf(a) === -1) bw++;
      }
    });
    const total = aw + bw;
    const pct = total ? Math.round(aw / total * 100) : 50;

    function nameSelect(side, current) {
      let opts = players.map(function (p) {
        return '<option value="' + BGT.esc(p) + '"' + (p === current ? ' selected' : '') + '>' + BGT.esc(p) + '</option>';
      }).join('');
      return '<select class="h2h-name-select" onchange="BGT.setHomeH2HSide(\'' + side + '\', this.value)">' + opts + '</select>';
    }

    /* last 1v1 between a,b for rematch */
    let lastGame = '';
    for (let i = 0; i < (BGT.state.gameLogs || []).length; i++) {
      const l = BGT.state.gameLogs[i];
      if (l.type === 'coop') continue;
      const keys = Object.keys(l.scores || {});
      if (keys.length === 2 && keys.indexOf(a) !== -1 && keys.indexOf(b) !== -1) {
        lastGame = l.game || '';
        break;
      }
    }
    let rematch = '';
    if (lastGame) {
      const gSafe = String(lastGame).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      rematch = '<button type="button" class="btn btn-secondary btn-compact" style="width:100%;margin-top:10px" onclick="BGT.quickLog(\'' +
        gSafe + '\')">Реванш · ' + BGT.esc(lastGame) + '</button>';
    }

        function formDotsHtml(player) {
      if (BGT.state.formGuide === false) return '';
      const form = BGT.getPlayerForm(player, 5);
      if (!form.length) {
        return '<div class="h2h-form" title="Няма партии"><span class="form-dot empty"></span><span class="form-dot empty"></span><span class="form-dot empty"></span><span class="form-dot empty"></span><span class="form-dot empty"></span></div>';
      }
      const ordered = form.slice().reverse();
      while (ordered.length < 5) ordered.unshift(null);
      return '<div class="h2h-form" aria-label="Последни 5">' + ordered.map(function (f) {
        if (!f) return '<span class="form-dot empty"></span>';
        const title = (f.game || '') + ' · ' + (f.result === 'W' ? 'Победа' : (f.result === 'D' ? 'Равен' : 'Загуба'));
        return '<span class="form-dot ' + f.result.toLowerCase() + '" title="' + BGT.esc(title) + '"></span>';
      }).join('') + '</div>';
    }

    return '<div class="panel"><h3>Head-to-head</h3>' +
      '<div class="home-h2h">' +
      '<div class="h2h-side">' + nameSelect('left', a) + '<div class="sub">' + aw + ' победи</div>' + formDotsHtml(a) + '</div>' +
      '<div class="score">' + aw + '–' + bw + '</div>' +
      '<div class="h2h-side">' + nameSelect('right', b) + '<div class="sub">' + bw + ' победи</div>' + formDotsHtml(b) + '</div>' +
      '</div>' +
      '<div class="home-h2h-bar">' +
      '<span class="h2h-seg ' + (aw > bw ? 'win' : (aw < bw ? 'lose' : 'tie')) + '" style="flex:' + Math.max(aw, 0.0001) + '"></span>' +
      '<span class="h2h-seg ' + (bw > aw ? 'win' : (bw < aw ? 'lose' : 'tie')) + '" style="flex:' + Math.max(bw, 0.0001) + '"></span>' +
      '</div>' +
      (BGT.state.formGuide !== false ? '<div class="h2h-form-caption">Последни 5</div>' : '') +
      '<div class="hint" style="margin-top:6px">' + n + ' директни 1v1</div>' +
      rematch + '</div>';

  };

  BGT.renderHomeWinsTable = function () {
    if (!BGT.canViewStats()) {
      return '<div class="panel"><div class="empty">Влез за таблица с победи</div></div>';
    }
    const logs = BGT.state.gameLogs || [];
    if (!logs.length) return '<div class="panel"><div class="empty">Няма партии</div></div>';
    const players = BGT.collectHomePlayers();
    if (!players.length) return '<div class="panel"><div class="empty">Няма играчи</div></div>';
    const gamesMap = {};
    logs.forEach(function (l) {
      if (!l.game) return;
      if (!gamesMap[l.game]) {
        gamesMap[l.game] = {};
        players.forEach(function (p) { gamesMap[l.game][p] = 0; });
      }
      if (l.type === 'coop') {
        if (l.coopResult === 'win') {
          (l.participants || []).forEach(function (p) {
            if (gamesMap[l.game][p] != null) gamesMap[l.game][p]++;
          });
        }
      } else {
        BGT.getPvpWinners(l).forEach(function (p) {
          if (gamesMap[l.game][p] != null) gamesMap[l.game][p]++;
        });
      }
    });
    const games = Object.keys(gamesMap).sort(function (x, y) { return x.localeCompare(y, 'bg'); });
    let html = '<div class="panel"><h3>Победи по игри</h3><div style="overflow:auto"><table class="home-wins-table"><thead><tr><th>Игра</th>';
    players.forEach(function (p) { html += '<th>' + BGT.esc(p) + '</th>'; });
    html += '</tr></thead><tbody>';
    games.forEach(function (g) {
      const row = gamesMap[g];
      const vals = players.map(function (p) { return row[p] || 0; });
      const max = Math.max.apply(null, vals);
      const leaders = vals.filter(function (v) { return v === max && max > 0; }).length;
      const gSafe = String(g).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const viewer = BGT.getMyLinkedPlayer() || '';
      const myV = viewer ? (row[viewer] || 0) : 0;
      const iLead = viewer && max > 0 && myV === max && leaders === 1;
      const iTie = viewer && max > 0 && myV === max && leaders > 1;
      const mark = iLead ? '<span class="win-mark">🏆</span> ' : (iTie ? '<span class="win-mark tie">🤝</span> ' : '');
      html += '<tr class="' + (iLead ? 'row-my-lead' : (iTie ? 'row-my-tie' : '')) + '"><td><button type="button" class="game-stat-btn" onclick="BGT.openStatsGameDetail(\'' + gSafe + '\')">' + mark + BGT.esc(g) + '</button></td>';
      players.forEach(function (p) {
        const v = row[p] || 0;
        let cls = '';
        if (max > 0 && v === max) cls = leaders > 1 ? 'tie' : 'lead';
        let cell = String(v);
        if (viewer && p === viewer && max > 0 && v === max) cell = (leaders === 1 ? '🏆 ' : '🤝 ') + v;
        html += '<td class="' + cls + '">' + cell + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="hint">Зелено = водач · жълто = равенство</div></div>';
    return html;
  };


  BGT.getPlayerForm = function (player, n) {
    n = n || 5;
    if (!player) return [];
    const logs = (BGT.getScopedLogs() || []).slice().sort(function (a, b) {
      return new Date(b.date || 0) - new Date(a.date || 0);
    });
    const out = [];
    for (let i = 0; i < logs.length && out.length < n; i++) {
      const l = logs[i];
      if (!l) continue;
      if (l.type === 'coop') {
        if ((l.participants || []).indexOf(player) === -1) continue;
        out.push({
          result: l.coopResult === 'win' ? 'W' : 'L',
          game: l.game || '',
          date: l.date || '',
          id: l.id
        });
      } else {
        const scores = l.scores || {};
        if (!Object.prototype.hasOwnProperty.call(scores, player)) continue;
        const winners = BGT.getPvpWinners(l);
        let result = 'L';
        if (winners.indexOf(player) !== -1) {
          result = winners.length > 1 ? 'D' : 'W';
        } else {
          /* pure draw if all equal and no winners listed */
          const vals = Object.keys(scores).map(function (k) { return Number(scores[k]); });
          const max = Math.max.apply(null, vals);
          const leaders = Object.keys(scores).filter(function (k) { return Number(scores[k]) === max; });
          if (leaders.length > 1 && leaders.indexOf(player) !== -1) result = 'D';
        }
        out.push({ result: result, game: l.game || '', date: l.date || '', id: l.id });
      }
    }
    return out;
  };

  BGT.renderFormGuide = function () {
    /* Form dots live inside H2H panel under each player */
    const wrap = document.getElementById('homeFormGuide');
    if (wrap) wrap.hidden = true;
  };

  BGT.renderHomeEmpty = function (kind) {
    const empty = document.getElementById('homeEmpty');
    const card = document.getElementById('homeEmptyCard');
    if (!empty || !card) return;
    let html = '';
    if (kind === 'guest') {
      html =
        '<h3>Добре дошъл</h3>' +
        '<p>Като гост можеш да ползваш Companions и рандомайзера. Статистиките и записът на партии се пазят само с акаунт.</p>' +
        '<div class="home-empty-actions">' +
        '<button type="button" class="btn btn-primary" onclick="BGT.go(\'companions\')">Отвори Companions</button>' +
        '<button type="button" class="btn btn-secondary" onclick="BGT.go(\'random\')">Какво да играем?</button>' +
        '<button type="button" class="btn btn-secondary" onclick="BGT.go(\'more\')">Вход за статистики</button>' +
        '</div>';
    } else if (kind === 'link') {
      html =
        '<h3>Свържи профила си</h3>' +
        '<p>Влязъл си, но още няма „Аз съм“. Свържи играч, за да видиш лични статистики.</p>' +
        '<div class="home-empty-actions">' +
        '<button type="button" class="btn btn-primary" onclick="BGT.go(\'more\')">Към акаунт</button>' +
        '<button type="button" class="btn btn-secondary" onclick="BGT.go(\'companions\')">Companions</button>' +
        '</div>';
    } else if (kind === 'first-game') {
      html =
        '<h3>Добави първата си игра</h3>' +
        '<p>Библиотеката е празна. Добави игра, за да записваш партии и да ползваш рандомайзера с твоите кутии.</p>' +
        '<div class="home-empty-actions">' +
        '<button type="button" class="btn btn-primary" onclick="BGT.go(\'more\')">Към библиотека / игри</button>' +
        '<button type="button" class="btn btn-secondary" onclick="BGT.go(\'companions\')">Междувременно · Companions</button>' +
        '</div>';
    } else if (kind === 'first-log') {
      html =
        '<h3>Запиши първата партия</h3>' +
        '<p>Имаш игри в библиотеката, но още няма резултати. Първият запис отключва статистики и H2H.</p>' +
        '<div class="home-empty-actions">' +
        '<button type="button" class="btn btn-primary" onclick="BGT.go(\'log\')">Запиши партия</button>' +
        '<button type="button" class="btn btn-secondary" onclick="BGT.go(\'random\')">Какво да играем?</button>' +
        '</div>';
    }
    card.innerHTML = html;
    empty.classList.toggle('hidden', !html);
  };

  BGT.renderHome = function () {
    const me = BGT.getMyLinkedPlayer();
    const can = BGT.canViewStats();
    const logged = BGT.isLoggedIn();
    const activeGames = (typeof BGT.getActiveGames === 'function')
      ? BGT.getActiveGames()
      : Object.keys(BGT.state.myGamesObj || {}).filter(function (g) {
          return typeof BGT.isGameActive !== 'function' || BGT.isGameActive(g);
        });
    const gameCount = activeGames.length;
    const scoped = can ? (BGT.getScopedLogs() || []) : [];
    const logCount = scoped.length;

    const guest = document.getElementById('homeGuest');
    const guestText = document.getElementById('homeGuestText');
    const guestTitle = document.getElementById('homeGuestTitle');
    if (guest) {
      let show = false;
      if (!logged) {
        show = true;
        if (guestTitle) guestTitle.textContent = 'Гост режим';
        if (guestText) {
          guestText.textContent =
            'Статистиките и sync се пазят само с акаунт. Като гост ползвай Companions и рандомайзера без проблем.';
        }
      } else if (!me) {
        show = true;
        if (guestTitle) guestTitle.textContent = 'Почти готово';
        if (guestText) {
          guestText.textContent = 'Свържи „Аз съм“ в Още → Акаунт, за да видиш лични статистики.';
        }
      }
      guest.classList.toggle('hidden', !show);
    }

    // Empty states — only for new/empty accounts, never for users with data
    let emptyKind = '';
    if (!logged) emptyKind = 'guest';
    else if (!me) emptyKind = 'link';
    else if (gameCount === 0) emptyKind = 'first-game';
    else if (logCount === 0) emptyKind = 'first-log';
    BGT.renderHomeEmpty(emptyKind);

    const hello = document.getElementById('homeHello');
    if (hello) {
      hello.textContent = me ? ('Здравей, ' + me) : (logged ? 'Board Game Tracker' : 'Board Game Tracker');
    }
    const sub = document.getElementById('homeSub');
    if (sub) {
      if (can && logCount > 0) sub.textContent = 'Готови за следващата партия?';
      else if (can && gameCount > 0) sub.textContent = 'Време е за първия запис.';
      else if (can) sub.textContent = 'Започни с библиотеката от игри.';
      else if (logged) sub.textContent = 'Свържи играч, за да отключиш статистиките.';
      else sub.textContent = 'Companions и рандомайзер · без акаунт.';
    }

    const set = function (id, v) {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set('homeStatGames', can ? gameCount : '–');
    set('homeStatLogs', can ? logCount : '–');
    set('homeStatTable', can ? (BGT.getTableGroup().length || '–') : '–');

    const summary = document.getElementById('homeSummaryPanel');
    if (summary) summary.classList.toggle('is-dimmed', !can);

    const main = document.getElementById('homeMain');
    if (main) {
      if (!can || logCount === 0) {
        main.innerHTML = '';
      } else {
        const mode = BGT.state.homeMode === 'table' ? 'table' : 'h2h';
        main.innerHTML = mode === 'table' ? BGT.renderHomeWinsTable() : BGT.renderHomeH2H();
      }
    }

    const cta = document.querySelector('.home-cta');
    if (cta) {
      // Show CTAs for logged users with data; hide for pure empty onboarding (empty card has buttons)
      const hideCta = (BGT.state.homeCta === false) || (!can) || (can && logCount === 0 && gameCount === 0);
      // For first-log keep main CTAs visible alongside empty card is ok - or hide duplicate
      const hideDup = (!can) || (can && logCount === 0);
      cta.classList.toggle('hidden', BGT.state.homeCta === false || hideDup);
    }
    if (typeof BGT.renderFormGuide === 'function') BGT.renderFormGuide();

    /* weekly one-liner under main */
    let weekEl = document.getElementById('homeWeekLine');
    if (!weekEl) {
      weekEl = document.createElement('div');
      weekEl.id = 'homeWeekLine';
      weekEl.className = 'home-week-line';
      const cta = document.querySelector('.home-cta');
      if (cta && cta.parentNode) cta.parentNode.insertBefore(weekEl, cta);
      else if (main && main.parentNode) main.parentNode.appendChild(weekEl);
    }
    if (weekEl) weekEl.innerHTML = BGT.renderWeekLine(can, scoped);

    const stage = document.getElementById('heroStage');
    if (stage) {
      const on = !!BGT.state.interactiveHero;
      stage.classList.toggle('hidden', !on);
      stage.setAttribute('aria-hidden', on ? 'false' : 'true');
    }

    BGT.renderProfileChip();
  };

  BGT.renderWeekLine = function (can, scoped) {
    if (!can || !scoped || !scoped.length) return '';
    const now = Date.now();
    const week = scoped.filter(function (l) {
      const t = new Date(l.date || 0).getTime();
      return t && (now - t) < 7 * 24 * 3600 * 1000;
    });
    if (!week.length) return '<span class="muted">Тази седмица още няма партии</span>';
    const wins = {};
    week.forEach(function (l) {
      if (l.type === 'coop') return;
      BGT.getPvpWinners(l).forEach(function (p) {
        wins[p] = (wins[p] || 0) + 1;
      });
    });
    let top = null, topN = 0;
    Object.keys(wins).forEach(function (p) {
      if (wins[p] > topN) { topN = wins[p]; top = p; }
    });
    let text = 'Тази седмица · ' + week.length + (week.length === 1 ? ' партия' : ' партии');
    if (top) text += ' · води ' + top + ' (' + topN + ')';
    return BGT.esc(text);
  };

  BGT.openMyStats = function () {
    if (!BGT.isLoggedIn()) {
      BGT.toast('Статистиките са достъпни само с акаунт', 'info');
      return BGT.go('more');
    }
    if (!BGT.getMyLinkedPlayer()) {
      BGT.toast('Свържи „Аз съм“ в Още → Акаунт', 'info');
      return BGT.go('more');
    }
    BGT._statsPlayer = BGT.getMyLinkedPlayer();
    BGT.go('stats');
    if (typeof BGT.setStatsTab === 'function') BGT.setStatsTab('player');
  };

  BGT.renderProfileChip = function () {
    const chip = document.getElementById('profileChip');
    if (!chip) return;
    const me = BGT.getMyLinkedPlayer();
    if (me && BGT.isLoggedIn()) {
      chip.classList.add('show');
      chip.querySelector('.profile-avatar').textContent = me.charAt(0).toUpperCase();
      chip.querySelector('.profile-name').textContent = me;
    } else {
      chip.classList.remove('show');
    }
  };

  /* ---------- Log ---------- */
  BGT.onLogGameChange = function () {
    const box = document.getElementById('logExpansions');
    if (!box) return;
    const game = (document.getElementById('logGameSelect') || {}).value || '';
    if (!game) { box.innerHTML = ''; return; }
    const all = BGT.getAllExpansions(game);
    const owned = BGT.getOwnedExpansions(game);
    if (!all.length) {
      box.innerHTML = '<div class="hint">Няма въведени разширения за тази игра (редактирай от Игри → ✎).</div>';
      return;
    }
    box.innerHTML = '<div class="hint">Разширения (собственост): ' +
      all.map(function (e) {
        const has = owned.indexOf(e) !== -1;
        return '<span class="chip' + (has ? ' active' : '') + '" style="pointer-events:none">' + BGT.esc(e) + (has ? ' ✓' : '') + '</span>';
      }).join(' ') + '</div>';
  };
  BGT.renderLog = function () {
    const games = BGT.getActiveGames().sort(function (a, b) {
      return a.localeCompare(b, 'bg');
    });
    const sel = document.getElementById('logGameSelect');
    if (sel) {
      const cur = sel.value;
      sel.innerHTML = '<option value="">— Избери игра —</option>' +
        games.map(function (g) {
          const pr = BGT.getGamePlayerRange(g);
          const label = g + ' (' + pr[0] + '–' + pr[1] + 'p)';
          return '<option value="' + BGT.esc(g) + '"' + (g === cur ? ' selected' : '') + '>' + BGT.esc(label) + '</option>';
        }).join('');
      sel.onchange = BGT.onLogGameChange;
    }
    BGT.onLogGameChange();
    BGT.renderLogPlayers();
    const status = document.getElementById('logAccountStatus');
    if (status) {
      if (!BGT.isLoggedIn()) status.textContent = 'Влез в акаунт, за да запишеш.';
      else if (!BGT.getMyLinkedPlayer()) status.textContent = 'Свържи „Аз съм“ в Настройки.';
      else status.textContent = 'Маса: ' + (BGT.getTableGroup().join(', ') || '—');
    }
  };

  BGT.setLogMode = function (mode) {
    BGT.state.currentLogFilter = mode;
    document.querySelectorAll('[data-log-mode]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.logMode === mode);
    });
    const coop = document.getElementById('logCoopResult');
    if (coop) coop.classList.toggle('hidden', mode !== 'coop');
    BGT.renderLogPlayers();
  };

  BGT.renderLogPlayers = function () {
    const box = document.getElementById('logPlayers');
    if (!box) return;
    const table = BGT.getTableGroup();
    const mode = BGT.state.currentLogFilter;
    box.innerHTML = table.map(function (p) {
      const id = 'lp_' + encodeURIComponent(p).replace(/%/g, '_');
      return '<div class="player-card" id="card_' + id + '">' +
        '<input type="checkbox" data-player="' + BGT.esc(p) + '" onchange="BGT.toggleLogPlayer(this)">' +
        '<span class="name">' + BGT.esc(p) + '</span>' +
        (mode === 'pvp'
          ? '<input type="number" inputmode="numeric" placeholder="pts" disabled data-score-for="' + BGT.esc(p) + '">'
          : '') +
        '</div>';
    }).join('') || '<div class="empty">Добави играчи в Масата (меню Още)</div>';
  };


  BGT.getLastComposition = function () {
    try {
      const raw = localStorage.getItem('bgLastComposition');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    /* fallback: last log players */
    const last = (BGT.state.gameLogs || [])[0];
    if (!last) return [];
    if (last.type === 'coop') return last.participants || [];
    return Object.keys(last.scores || {});
  };
  BGT.saveLastComposition = function (players) {
    try { localStorage.setItem('bgLastComposition', JSON.stringify(players || [])); } catch (e) {}
  };
  BGT.applyLastComposition = function () {
    const players = BGT.getLastComposition();
    if (!players.length) return BGT.toast('Няма предишен състав', 'info');
    document.querySelectorAll('#logPlayers input[type=checkbox]').forEach(function (cb) {
      const on = players.indexOf(cb.dataset.player) !== -1;
      cb.checked = on;
      BGT.toggleLogPlayer(cb);
    });
    BGT.toast('Състав: ' + players.join(', '), 'info');
  };

  BGT.toggleLogPlayer = function (cb) {
    const card = cb.closest('.player-card');
    if (card) card.classList.toggle('selected', cb.checked);
    const score = card && card.querySelector('input[type=number]');
    if (score) score.disabled = !cb.checked;
  };

  BGT.submitLog = async function () {
    if (!BGT.isLoggedIn()) {
      BGT.toast('Записът на партии изисква акаунт — статистиките се пазят само след вход', 'info');
      BGT.go('more');
      return;
    }
    if (!BGT.getMyLinkedPlayer()) {
      BGT.toast('Свържи „Аз съм“ в Настройки', 'info');
      BGT.go('more');
      return;
    }
    const game = document.getElementById('logGameSelect').value;
    if (!game) return BGT.toast('Избери игра', 'info');
    const mode = BGT.state.currentLogFilter;
    const checked = Array.from(document.querySelectorAll('#logPlayers input[type=checkbox]:checked'));
    const dateEl = document.getElementById('logDate');
    const dateVal = dateEl && dateEl.value ? new Date(dateEl.value).toISOString() : new Date().toISOString();

    let entry;
    if (mode === 'coop') {
      if (!checked.length) return BGT.toast('Избери отбор', 'info');
      const res = document.querySelector('[data-coop-res].active');
      if (!res) return BGT.toast('Избери успех или неуспех', 'info');
      entry = {
        id: crypto.randomUUID(),
        game: game,
        type: 'coop',
        participants: checked.map(function (c) { return c.dataset.player; }),
        coopResult: res.dataset.coopRes,
        date: dateVal
      };
    } else {
      if (checked.length < 2) return BGT.toast('Избери поне 2 играчи', 'info');
      const scores = {};
      for (let i = 0; i < checked.length; i++) {
        const p = checked[i].dataset.player;
        const inp = document.querySelector('input[data-score-for="' + p.replace(/"/g, '\\"') + '"]');
        const v = inp ? Number(inp.value) : NaN;
        if (!Number.isFinite(v)) return BGT.toast('Попълни точките', 'info');
        scores[p] = v;
      }
      const sorted = Object.entries(scores).sort(function (a, b) { return b[1] - a[1]; });
      const top = sorted[0][1];
      const winners = sorted.filter(function (x) { return x[1] === top; }).map(function (x) { return x[0]; });
      entry = {
        id: crypto.randomUUID(),
        game: game,
        type: 'pvp',
        scores: scores,
        winners: winners,
        winner: winners[0],
        date: dateVal
      };
    }
    BGT.state.gameLogs = [entry].concat(BGT.state.gameLogs || []);
    const comp = entry.type === 'coop' ? (entry.participants || []) : Object.keys(entry.scores || {});
    BGT.saveLastComposition(comp);
    BGT._lastSavedLogId = entry.id;
    BGT.saveAll();
    BGT.toast('✓ Записана · ' + entry.game, null, {
      duration: 8000,
      actionLabel: 'Отмени',
      action: function () { BGT.undoLastLog(); }
    });
    BGT.renderLogPlayers();
    document.getElementById('logGameSelect').value = '';
    if (dateEl) dateEl.value = '';
    BGT.updateSyncPill('local');
    if (typeof BGT.renderHome === 'function') BGT.renderHome();
  };

  BGT.undoLastLog = function () {
    const id = BGT._lastSavedLogId;
    if (!id) return BGT.toast('Няма какво да отмениш', 'info');
    const before = (BGT.state.gameLogs || []).length;
    BGT.state.gameLogs = (BGT.state.gameLogs || []).filter(function (l) { return l.id !== id; });
    if (BGT.state.gameLogs.length === before) {
      return BGT.toast('Записът вече не е наличен', 'info');
    }
    if (typeof BGT.markLogDeleted === 'function') BGT.markLogDeleted(id);
    BGT._lastSavedLogId = null;
    BGT.saveAll();
    BGT.toast('Записът е отменен', 'info');
    if (typeof BGT.renderHome === 'function') BGT.renderHome();
    if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
  };

  /* ---------- Randomizer ---------- */
  BGT.getGamePlayerRange = function (name) {
    const custom = (BGT.state.gamePlayers || {})[name];
    if (Array.isArray(custom) && custom.length >= 2) return [Number(custom[0]) || 1, Number(custom[1]) || 6];
    const conf = (BGT.GAME_PLAYERS || {})[name];
    if (Array.isArray(conf) && conf.length >= 2) return [Number(conf[0]) || 1, Number(conf[1]) || 6];
    return [2, 6];
  };
  BGT.setGamePlayerRange = function (name, min, max) {
    let a = Math.max(1, Math.min(20, Number(min) || 1));
    let b = Math.max(1, Math.min(20, Number(max) || a));
    if (b < a) { const t = a; a = b; b = t; }
    BGT.state.gamePlayers = BGT.state.gamePlayers || {};
    BGT.state.gamePlayers[name] = [a, b];
  };
  BGT.gameSupportsPlayers = function (name, n) {
    if (n === 'all' || n == null) return true;
    const num = Number(n);
    const range = BGT.getGamePlayerRange(name);
    if (num >= 5) return range[1] >= 5;
    return num >= range[0] && num <= range[1];
  };
  BGT.isSoloCapable = function (name) {
    return BGT.getGamePlayerRange(name)[0] <= 1;
  };


  /* getCompanionForGame: registry.js */

  BGT.renderCompanionList = function () {
    const cbox = document.getElementById('companionList');
    if (!cbox) return;
    const list = BGT.COMPANION_REGISTRY || BGT.COMPANIONS || [];
    if (!list.length) {
      cbox.innerHTML = '<div class="empty">Няма companion apps</div>';
      return;
    }
    cbox.innerHTML = list.map(function (c) {
      const id = BGT.esc(c.id || '');
      const accent = BGT.esc(c.accent || '');
      const icon = c.icon ? '<img class="c-icon" src="' + BGT.esc(c.icon) + '" alt="">' : '<div class="c-icon emoji">🎲</div>';
      return '<button type="button" class="companion-tile" style="--c-accent:' + accent + '" onclick="BGT.openCompanion(\'' + id + '\')">' +
        '<div class="c-badge">' + icon + '</div>' +
        '<div class="c-body">' +
          '<div class="c-title">' + BGT.esc(c.name) + '</div>' +
        '</div>' +
        '<div class="c-go">→</div>' +
      '</button>';
    }).join('');
  };


  BGT.countRandPool = function () {
    const mode = BGT.state.randMode || 'all';
    let names = BGT.getActiveGames();
    if (mode === 'pvp' || mode === 'coop') {
      names = names.filter(function (g) { return BGT.state.myGamesObj[g] === mode; });
    }
    names = names.filter(function (g) {
      return BGT.gameSupportsPlayers(g, BGT.state.randPlayers);
    });
    return names;
  };

  BGT.renderRandom = function () {
    if (!BGT.state.randMode) BGT.state.randMode = 'all';
    document.querySelectorAll('[data-rand-pl]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randPl) === String(BGT.state.randPlayers));
    });
    document.querySelectorAll('[data-rand-pri]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randPri) === String(BGT.state.randPriority));
    });
    document.querySelectorAll('[data-rand-mode]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randMode) === String(BGT.state.randMode || 'all'));
    });
    const pool = BGT.countRandPool();
    const hint = document.getElementById('randPoolHint');
    if (hint) {
      hint.textContent = pool.length
        ? (pool.length + ' игри в пула с тези филтри')
        : 'Няма игри за тези филтри — смени броя играчи или типа';
    }
  };

  BGT.rollGame = function (mode) {
    if (mode == null || mode === undefined) mode = BGT.state.randMode || 'all';
    else BGT.state.randMode = mode;
    BGT.renderRandom();
    let names = BGT.getActiveGames();
    if (mode === 'pvp' || mode === 'coop') {
      names = names.filter(function (g) { return BGT.state.myGamesObj[g] === mode; });
    }
    /* player count */
    names = names.filter(function (g) {
      return BGT.gameSupportsPlayers(g, BGT.state.randPlayers);
    });
    /* ownership — if linked player has ownership map, prefer owned */
    /* Рафтът вече не филтрира рандома — активните игри = какво може да падне */
    if (!names.length) {
      BGT.toast('Няма подходящи игри', 'info');
      return;
    }
    /* priority: less played more likely */
    let pick;
    if (String(BGT.state.randPriority) === '1') {
      const counts = {};
      names.forEach(function (g) { counts[g] = 0; });
      (BGT.getScopedLogs() || BGT.state.gameLogs || []).forEach(function (l) {
        if (counts[l.game] != null) counts[l.game]++;
      });
      const weights = names.map(function (g) {
        return { g: g, w: 1 / (1 + (counts[g] || 0)) };
      });
      const sum = weights.reduce(function (a, x) { return a + x.w; }, 0);
      let r = Math.random() * sum;
      pick = weights[0].g;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i].w;
        if (r <= 0) { pick = weights[i].g; break; }
      }
    } else {
      pick = names[Math.floor(Math.random() * names.length)];
    }
    const out = document.getElementById('randResult');
    if (!out) return;
    if (out.dataset.spinning === '1') return;
    out.dataset.spinning = '1';

    const pool = names.slice();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const companion = BGT.getCompanionForGame(pick);
    const pr = BGT.getGamePlayerRange(pick);
    const safePick = String(pick).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    function finalHtml(game) {
      const comp = BGT.getCompanionForGame(game);
      let extra = '';
      if (comp) {
        const cid = String(comp.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const gSafe = String(game || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        extra = '<button type="button" class="btn btn-secondary" style="margin-top:8px;width:100%" onclick="BGT.openCompanion(\'' +
          cid + '\', \'' + gSafe + '\')">Companion · ' + BGT.esc(comp.name) + '</button>';
      }
      return '<div class="panel rand-result-panel">' +
        '<div class="rand-burst" aria-hidden="true">✨</div>' +
        '<div class="hint" style="text-align:center">Падна се</div>' +
        '<div class="rand-final-name">' + BGT.esc(game) + '</div>' +
        '<div class="hint" style="text-align:center">' +
          ((BGT.state.myGamesObj[game] === 'coop') ? 'Co-op' : 'PvP') +
          ' · ' + pr[0] + '–' + pr[1] + ' играчи</div>' +
        '<button type="button" class="btn btn-primary" onclick="BGT.quickLog(\'' + safePick + '\')">Запиши резултат</button>' +
        extra +
        '</div>';
    }

    if (reduce) {
      out.innerHTML = finalHtml(pick);
      out.dataset.spinning = '0';
      return;
    }

    out.innerHTML =
      '<div class="panel rand-spin-stage">' +
      '<div class="rand-spin-label">Завъртане…</div>' +
      '<div class="rand-spin-window"><div class="rand-spin-name is-blur" id="randSpinName">—</div></div>' +
      '<div class="rand-spin-dots"><span></span><span></span><span></span></div>' +
      '</div>';

    const nameEl = document.getElementById('randSpinName');
    let ticks = 0;
    const totalTicks = 18 + Math.floor(Math.random() * 8);
    const spin = setInterval(function () {
      ticks++;
      if (nameEl) {
        const flash = pool[Math.floor(Math.random() * pool.length)];
        nameEl.textContent = flash;
        nameEl.classList.add('is-blur');
      }
      if (ticks >= totalTicks) {
        clearInterval(spin);
        if (nameEl) {
          nameEl.textContent = pick;
          nameEl.classList.remove('is-blur');
          nameEl.classList.add('is-land');
        }
        setTimeout(function () {
          out.innerHTML = finalHtml(pick);
          out.dataset.spinning = '0';
        }, 420);
      }
    }, 70);
  };

  BGT.quickLog = function (game) {
    game = typeof BGT.resolveGameName === 'function' ? BGT.resolveGameName(game) : game;
    BGT.go('log');
    setTimeout(function () {
      const sel = document.getElementById('logGameSelect');
      if (!sel) return;
      /* exact or case-insensitive option match */
      let matched = '';
      const opts = Array.from(sel.options || []);
      for (let i = 0; i < opts.length; i++) {
        if (opts[i].value === game) { matched = opts[i].value; break; }
      }
      if (!matched && game) {
        const low = String(game).toLowerCase();
        for (let i = 0; i < opts.length; i++) {
          if (String(opts[i].value).toLowerCase() === low) { matched = opts[i].value; break; }
        }
      }
      if (!matched && game) {
        const low = String(game).toLowerCase();
        for (let i = 0; i < opts.length; i++) {
          if (String(opts[i].value).toLowerCase().indexOf(low) !== -1) { matched = opts[i].value; break; }
        }
      }
      if (matched) {
        sel.value = matched;
        if (typeof BGT.onLogGameChange === 'function') BGT.onLogGameChange();
        const type = (BGT.state.myGamesObj || {})[matched];
        if (type === 'coop') BGT.setLogMode('coop');
        else BGT.setLogMode('pvp');
      }
      if (typeof BGT.renderLogPlayers === 'function') BGT.renderLogPlayers();
      /* prefill scores from companion if any */
      try {
        var raw = sessionStorage.getItem('bgtPendingScores');
        if (raw) {
          var pend = JSON.parse(raw);
          sessionStorage.removeItem('bgtPendingScores');
          if (pend && pend.scores) {
            Object.keys(pend.scores).forEach(function (name) {
              var cb = document.querySelector('#logPlayers input[type=checkbox][data-player="' + name.replace(/"/g, '') + '"]');
              if (cb) { cb.checked = true; if (typeof BGT.toggleLogPlayer === 'function') BGT.toggleLogPlayer(cb); }
              var inp = document.querySelector('#logPlayers input[data-score-for="' + name.replace(/"/g, '') + '"]');
              if (inp) { inp.disabled = false; inp.value = pend.scores[name]; }
            });
          }
        }
      } catch (e) {}
    }, 80);
  };

  /* Stats module: js/stats.js */

  /* ---------- Shelf (collection) ---------- */
  BGT.renderShelf = function () {
    BGT.go('library');
  };

  BGT.renderShelfList = function () {
    const player = (document.getElementById('shelfPlayer') || {}).value || BGT.getMyLinkedPlayer();
    const box = document.getElementById('shelfList');
    if (!box || !player) {
      if (box) box.innerHTML = '<div class="empty">Няма играчи</div>';
      return;
    }
    BGT.initOwnershipIfEmpty(player);
    const games = BGT.getActiveGames().sort(function (a, b) {
      return a.localeCompare(b, 'bg');
    });
    box.innerHTML = games.map(function (g) {
      const on = BGT.ownsGame(player, g);
      const type = BGT.state.myGamesObj[g];
      return '<div class="list-row">' +
        '<div class="meta"><div class="title">' + BGT.esc(g) + '</div>' +
        '<div class="sub">' + (type === 'coop' ? 'Co-op' : 'PvP') + '</div></div>' +
        '<button type="button" class="toggle' + (on ? ' on' : '') + '" title="Притежавам" ' +
        'onclick="BGT.toggleOwn(\'' + String(player).replace(/'/g, "\\'") + '\',\'' + String(g).replace(/'/g, "\\'") + '\', this)"></button>' +
        '</div>';
    }).join('');
  };

  BGT.toggleOwn = function (player, game, btn) {
    BGT.initOwnershipIfEmpty(player);
    const next = !BGT.ownsGame(player, game);
    BGT.setOwnsGame(player, game, next);
    if (btn) btn.classList.toggle('on', next);
    BGT.toast(next ? ('✓ ' + game + ' е в колекцията') : (game + ' е махната'), 'info');
  };

  /* ---------- More / settings ---------- */
  BGT.renderMore = function () {
    const user = window.__bgtAuthUser;
    const loginFields = document.getElementById('authLoginFields');
    const loggedIn = document.getElementById('authLoggedIn');
    const authBox = document.getElementById('authStatus');
    if (user) {
      if (loginFields) loginFields.classList.add('hidden');
      if (loggedIn) loggedIn.classList.remove('hidden');
      if (authBox) {
        authBox.innerHTML = '<div class="list-row"><div class="meta"><div class="title">' +
          BGT.esc(user.email || 'Акаунт') +
          (BGT.isAdmin() ? ' <span class="admin-badge">ADMIN</span>' : '') +
          '</div><div class="sub">Аз съм: ' +
          BGT.esc(BGT.getMyLinkedPlayer() || '— не е свързано') +
          '</div></div></div>' +
          '<button type="button" class="btn btn-danger" style="margin-top:10px" onclick="BGT.doLogout()">Изход от акаунта</button>';
      }
    } else {
      if (loginFields) loginFields.classList.remove('hidden');
      if (loggedIn) loggedIn.classList.add('hidden');
      if (authBox) authBox.innerHTML = '<div class="empty">Не си влязъл — въведи email и парола</div>';
    }

    const linkSel = document.getElementById('linkPlayerSelect');
    if (linkSel) {
      const players = (typeof BGT.collectKnownPlayers === 'function') ? BGT.collectKnownPlayers() : [];
      const me = BGT.getMyLinkedPlayer();
      if (!players.length) {
        linkSel.innerHTML = '<option value="">— Няма играчи в архива —</option>';
      } else {
        linkSel.innerHTML = '<option value="">— Избери съществуващ —</option>' +
          players.map(function (p) {
            return '<option value="' + BGT.esc(p) + '"' + (p === me ? ' selected' : '') + '>' + BGT.esc(p) + '</option>';
          }).join('');
      }
      const hint = document.getElementById('linkPlayersHint');
      if (hint) {
        hint.textContent = players.length
          ? ('Намерени ' + players.length + ' играчи от архива/масата')
          : 'Архивът още се зарежда или е празен — изчакай 1–2 сек или създай нов играч по-долу.';
      }
    }

    const tableList = document.getElementById('tableList');
    if (tableList) {
      const tg = BGT.getTableGroup();
      tableList.innerHTML = tg.map(function (p) {
        const rm = BGT.isAdmin()
          ? '<button class="btn btn-secondary" style="width:auto;min-height:36px;padding:0 10px" onclick="BGT.removeFromTable(\'' + String(p).replace(/'/g, "\\'") + '\')">✕</button>'
          : '';
        return '<div class="list-row"><div class="meta"><div class="title">' + BGT.esc(p) +
          '</div></div>' + rm + '</div>';
      }).join('') || '<div class="empty">Масата е празна</div>';
    }

    /* prefs toggles */
    [['togDice', 'interactiveDice'], ['togHero', 'interactiveHero'], ['togSplash', 'showSplash']].forEach(function (pair) {
      const el = document.getElementById(pair[0]);
      if (el) el.classList.toggle('on', !!BGT.state[pair[1]]);
    });
    BGT.applyInteractivePrefs();

    BGT.renderCompanionList();
    BGT.renderProfileChip();
    BGT.applyAdminUI();
    BGT.renderHomeModeSettings();
    if (typeof BGT.renderNavEditor === 'function') BGT.renderNavEditor();
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.themePick === (BGT.state.theme || 'dark'));
    });
    var g = document.getElementById('togGlass');
    if (g) g.classList.toggle('on', BGT.state.glassEffect !== false);
    const fg = document.getElementById('togFormGuide');
    if (fg) fg.classList.toggle('on', BGT.state.formGuide !== false);
    const hc = document.getElementById('togHomeCta');
    if (hc) hc.classList.toggle('on', BGT.state.homeCta !== false);
    if (typeof BGT.applyAppIconChoice === 'function') BGT.applyAppIconChoice();
    BGT.applyInteractivePrefs();
  };

  BGT.togglePref = function (key, btn) {
    BGT.state[key] = !BGT.state[key];
    BGT.persistLocal();
    if (btn) btn.classList.toggle('on', !!BGT.state[key]);
    BGT.applyInteractivePrefs();
    BGT.toast(BGT.state[key] ? 'Включено' : 'Изключено', 'info');
    if ((key === 'homeCta' || key === 'formGuide') && typeof BGT.renderHome === 'function') BGT.renderHome();
  };

  BGT.applyInteractivePrefs = function () {
    const die = document.getElementById('diceLogo');
    if (die) {
      die.style.pointerEvents = BGT.state.interactiveDice ? '' : 'none';
      die.style.opacity = BGT.state.interactiveDice ? '' : '0.55';
    }
    const stage = document.getElementById('heroStage');
    if (stage) {
      stage.style.pointerEvents = BGT.state.interactiveHero ? '' : 'none';
      stage.classList.toggle('hero-locked', !BGT.state.interactiveHero);
    }
  };

  let _newGameType = 'pvp';
  BGT.setNewGameType = function (t) {
    _newGameType = t;
    document.querySelectorAll('[data-new-game-type]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.newGameType === t);
    });
  };
  BGT.addGame = function () {
    const inp = document.getElementById('newGameName');
    const name = (inp && inp.value || '').trim();
    if (!name) return BGT.toast('Въведи име', 'info');
    const minEl = document.getElementById('newGameMin');
    const maxEl = document.getElementById('newGameMax');
    const min = minEl ? Number(minEl.value) : 2;
    const max = maxEl ? Number(maxEl.value) : 4;
    BGT.state.myGamesObj = BGT.state.myGamesObj || {};
    BGT.state.myGamesObj[name] = _newGameType || 'pvp';
    BGT.setGamePlayerRange(name, min, max);
    BGT.state.inactiveGames = (BGT.state.inactiveGames || []).filter(function (g) { return g !== name; });
    BGT.saveAll();
    if (inp) inp.value = '';
    BGT.toast('В библиотеката: ' + name + ' (' + BGT.getGamePlayerRange(name).join('–') + ' играчи)');
    BGT.renderLibrary();
  };
  BGT.activateGame = function (name, type) {
    BGT.state.myGamesObj = BGT.state.myGamesObj || {};
    if (!BGT.state.myGamesObj[name]) BGT.state.myGamesObj[name] = type || 'pvp';
    if (!(BGT.state.gamePlayers || {})[name]) {
      const conf = (BGT.GAME_PLAYERS || {})[name] || [2, 4];
      BGT.setGamePlayerRange(name, conf[0], conf[1]);
    }
    BGT.state.inactiveGames = (BGT.state.inactiveGames || []).filter(function (g) { return g !== name; });
    BGT.saveAll();
    BGT.toast('Активна: ' + name);
    BGT.renderLibrary();
  };
  BGT.deactivateGame = function (name) {
    if (!BGT.isAdmin()) return BGT.toast('Само админ може да изключва игри', 'info');
    BGT.state.inactiveGames = BGT.state.inactiveGames || [];
    if (BGT.state.inactiveGames.indexOf(name) === -1) BGT.state.inactiveGames.push(name);
    BGT.saveAll();
    BGT.toast('Деактивирана: ' + name, 'info');
    BGT.renderLibrary();
  };
  BGT.toggleGameType = function (name) {
    const cur = BGT.state.myGamesObj[name];
    BGT.state.myGamesObj[name] = cur === 'coop' ? 'pvp' : 'coop';
    BGT.saveAll();
    BGT.renderLibrary();
  };
  let _libFilter = 'active';
  BGT.setLibFilter = function (f) {
    _libFilter = f;
    document.querySelectorAll('[data-lib-filter]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.libFilter === f);
    });
    BGT.renderLibrary();
  };

  BGT.escAttr = function (s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  };


  BGT.getOwnedExpansions = function (game) {
    const map = (BGT.state.gameExpansions || {})[game] || {};
    return Object.keys(map).filter(function (k) { return !!map[k]; }).sort(function (a, b) {
      return a.localeCompare(b, 'bg');
    });
  };
  BGT.getAllExpansions = function (game) {
    const map = (BGT.state.gameExpansions || {})[game] || {};
    return Object.keys(map).sort(function (a, b) { return a.localeCompare(b, 'bg'); });
  };

  let _editGameName = null;
  let _editGameType = 'pvp';
  BGT.openGameEdit = function (name) {
    _editGameName = name;
    _editGameType = (BGT.state.myGamesObj || {})[name] || 'pvp';
    const title = document.getElementById('gameEditTitle');
    if (title) title.textContent = name;
    const range = BGT.getGamePlayerRange(name);
    const minEl = document.getElementById('editGameMin');
    const maxEl = document.getElementById('editGameMax');
    if (minEl) minEl.value = range[0];
    if (maxEl) maxEl.value = range[1];
    document.getElementById('editTypePvp') && document.getElementById('editTypePvp').classList.toggle('active', _editGameType === 'pvp');
    document.getElementById('editTypeCoop') && document.getElementById('editTypeCoop').classList.toggle('active', _editGameType === 'coop');
    BGT.renderEditExpList();
    const sheet = document.getElementById('gameEditSheet');
    if (sheet) { sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); }
  };
  BGT.closeGameEdit = function () {
    const sheet = document.getElementById('gameEditSheet');
    if (sheet) { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); }
    _editGameName = null;
  };
  BGT.setEditGameType = function (t) {
    _editGameType = t;
    document.getElementById('editTypePvp') && document.getElementById('editTypePvp').classList.toggle('active', t === 'pvp');
    document.getElementById('editTypeCoop') && document.getElementById('editTypeCoop').classList.toggle('active', t === 'coop');
  };
  BGT.renderEditExpList = function () {
    const box = document.getElementById('editExpList');
    if (!box || !_editGameName) return;
    const map = (BGT.state.gameExpansions || {})[_editGameName] || {};
    const keys = Object.keys(map).sort(function (a, b) { return a.localeCompare(b, 'bg'); });
    if (!keys.length) {
      box.innerHTML = '<div class="empty">Няма въведени разширения</div>';
      return;
    }
    box.innerHTML = keys.map(function (exp) {
      const on = !!map[exp];
      const ea = String(exp).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return '<div class="list-row"><div class="meta"><div class="title">' + BGT.esc(exp) + '</div></div>' +
        '<button type="button" class="toggle' + (on ? ' on' : '') + '" onclick="BGT.toggleEditExpansion(\'' + ea + '\', this)"></button></div>';
    }).join('');
  };
  BGT.toggleEditExpansion = function (exp, btn) {
    if (!_editGameName) return;
    BGT.state.gameExpansions = BGT.state.gameExpansions || {};
    BGT.state.gameExpansions[_editGameName] = BGT.state.gameExpansions[_editGameName] || {};
    const cur = !!BGT.state.gameExpansions[_editGameName][exp];
    BGT.state.gameExpansions[_editGameName][exp] = !cur;
    if (btn) btn.classList.toggle('on', !cur);
  };
  BGT.addEditExpansion = function () {
    if (!_editGameName) return;
    const inp = document.getElementById('editExpNew');
    const name = (inp && inp.value || '').trim();
    if (!name) return;
    BGT.state.gameExpansions = BGT.state.gameExpansions || {};
    BGT.state.gameExpansions[_editGameName] = BGT.state.gameExpansions[_editGameName] || {};
    BGT.state.gameExpansions[_editGameName][name] = true;
    if (inp) inp.value = '';
    BGT.renderEditExpList();
  };
  BGT.saveGameEdit = function () {
    if (!_editGameName) return;
    const min = document.getElementById('editGameMin');
    const max = document.getElementById('editGameMax');
    BGT.setGamePlayerRange(_editGameName, min && min.value, max && max.value);
    BGT.state.myGamesObj = BGT.state.myGamesObj || {};
    BGT.state.myGamesObj[_editGameName] = _editGameType;
    BGT.saveAll();
    BGT.toast('Запазено: ' + _editGameName + ' (' + BGT.getGamePlayerRange(_editGameName).join('–') + 'p)');
    BGT.closeGameEdit();
    BGT.renderLibrary();
  };

  BGT.renderLibrary = function () {
    const box = document.getElementById('libraryList');
    if (!box) return;
    const q = ((document.getElementById('libSearch') || {}).value || '').trim().toLowerCase();
    const catalog = Object.assign({}, BGT.CATALOG_GAMES || {}, BGT.state.myGamesObj || {});
    let names = Object.keys(catalog).sort(function (a, b) { return a.localeCompare(b, 'bg'); });
    if (q) names = names.filter(function (n) { return n.toLowerCase().indexOf(q) !== -1; });
    if (_libFilter === 'active') {
      names = names.filter(function (n) { return BGT.state.myGamesObj[n] && BGT.isGameActive(n); });
    } else if (_libFilter === 'inactive') {
      names = names.filter(function (n) { return BGT.state.myGamesObj[n] && !BGT.isGameActive(n); });
    } else if (_libFilter === 'catalog') {
      names = names.filter(function (n) { return !BGT.state.myGamesObj[n]; });
    }
    box.innerHTML = names.map(function (g) {
      const inLib = !!BGT.state.myGamesObj[g];
      const active = inLib && BGT.isGameActive(g);
      const type = BGT.state.myGamesObj[g] || catalog[g] || 'pvp';
      const ga = BGT.escAttr(g);
      let actions = '';
      if (!inLib) {
        actions += '<button type="button" class="btn btn-primary btn-xs" onclick="BGT.activateGame(\'' + ga + '\',\'' + type + '\')">Добави</button>';
      } else if (active) {
        actions += '<button type="button" class="btn btn-secondary btn-xs" onclick="BGT.openGameEdit(\'' + ga + '\')">✎</button>';
        if (BGT.isAdmin()) {
          actions += '<button type="button" class="btn btn-secondary btn-xs" onclick="BGT.deactivateGame(\'' + ga + '\')">Изкл.</button>';
        }
      } else if (BGT.isAdmin()) {
        actions += '<button type="button" class="btn btn-primary btn-xs" onclick="BGT.activateGame(\'' + ga + '\')">Вкл.</button>';
      }
      const pr = BGT.getGamePlayerRange(g);
      const exps = BGT.getOwnedExpansions(g);
      let sub = (type === 'coop' ? 'Co-op' : 'PvP') + ' · ' + pr[0] + '–' + pr[1] + 'p' +
        (pr[0] <= 1 ? ' · соло' : '') +
        (active ? '' : (inLib ? ' · изключена' : ' · каталог'));
      if (exps.length) sub += ' · ' + exps.join(', ');
      return '<div class="list-row' + (active || !inLib ? '' : ' dim') + '"><div class="meta"><div class="title">' +
        BGT.esc(g) + '</div><div class="sub">' + BGT.esc(sub) + '</div></div>' + actions + '</div>';
    }).join('') || '<div class="empty">Няма игри в този филтър</div>';
  };


  BGT.setLogMode = function (mode) {
    BGT.state.currentLogFilter = mode;
    document.querySelectorAll('[data-log-mode]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.logMode === mode);
    });
    const coop = document.getElementById('logCoopResult');
    if (coop) coop.classList.toggle('hidden', mode !== 'coop');
    BGT.renderLogPlayers();
  };

  BGT.renderLogPlayers = function () {
    const box = document.getElementById('logPlayers');
    if (!box) return;
    const table = BGT.getTableGroup();
    const mode = BGT.state.currentLogFilter;
    box.innerHTML = table.map(function (p) {
      const id = 'lp_' + encodeURIComponent(p).replace(/%/g, '_');
      return '<div class="player-card" id="card_' + id + '">' +
        '<input type="checkbox" data-player="' + BGT.esc(p) + '" onchange="BGT.toggleLogPlayer(this)">' +
        '<span class="name">' + BGT.esc(p) + '</span>' +
        (mode === 'pvp'
          ? '<input type="number" inputmode="numeric" placeholder="pts" disabled data-score-for="' + BGT.esc(p) + '">'
          : '') +
        '</div>';
    }).join('') || '<div class="empty">Добави играчи в Масата (меню Още)</div>';
  };


  BGT.getLastComposition = function () {
    try {
      const raw = localStorage.getItem('bgLastComposition');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    /* fallback: last log players */
    const last = (BGT.state.gameLogs || [])[0];
    if (!last) return [];
    if (last.type === 'coop') return last.participants || [];
    return Object.keys(last.scores || {});
  };
  BGT.saveLastComposition = function (players) {
    try { localStorage.setItem('bgLastComposition', JSON.stringify(players || [])); } catch (e) {}
  };
  BGT.applyLastComposition = function () {
    const players = BGT.getLastComposition();
    if (!players.length) return BGT.toast('Няма предишен състав', 'info');
    document.querySelectorAll('#logPlayers input[type=checkbox]').forEach(function (cb) {
      const on = players.indexOf(cb.dataset.player) !== -1;
      cb.checked = on;
      BGT.toggleLogPlayer(cb);
    });
    BGT.toast('Състав: ' + players.join(', '), 'info');
  };

  BGT.toggleLogPlayer = function (cb) {
    const card = cb.closest('.player-card');
    if (card) card.classList.toggle('selected', cb.checked);
    const score = card && card.querySelector('input[type=number]');
    if (score) score.disabled = !cb.checked;
  };

  BGT.submitLog = async function () {
    if (!BGT.isLoggedIn()) {
      BGT.toast('Записът на партии изисква акаунт — статистиките се пазят само след вход', 'info');
      BGT.go('more');
      return;
    }
    if (!BGT.getMyLinkedPlayer()) {
      BGT.toast('Свържи „Аз съм“ в Настройки', 'info');
      BGT.go('more');
      return;
    }
    const game = document.getElementById('logGameSelect').value;
    if (!game) return BGT.toast('Избери игра', 'info');
    const mode = BGT.state.currentLogFilter;
    const checked = Array.from(document.querySelectorAll('#logPlayers input[type=checkbox]:checked'));
    const dateEl = document.getElementById('logDate');
    const dateVal = dateEl && dateEl.value ? new Date(dateEl.value).toISOString() : new Date().toISOString();

    let entry;
    if (mode === 'coop') {
      if (!checked.length) return BGT.toast('Избери отбор', 'info');
      const res = document.querySelector('[data-coop-res].active');
      if (!res) return BGT.toast('Избери успех или неуспех', 'info');
      entry = {
        id: crypto.randomUUID(),
        game: game,
        type: 'coop',
        participants: checked.map(function (c) { return c.dataset.player; }),
        coopResult: res.dataset.coopRes,
        date: dateVal
      };
    } else {
      if (checked.length < 2) return BGT.toast('Избери поне 2 играчи', 'info');
      const scores = {};
      for (let i = 0; i < checked.length; i++) {
        const p = checked[i].dataset.player;
        const inp = document.querySelector('input[data-score-for="' + p.replace(/"/g, '\\"') + '"]');
        const v = inp ? Number(inp.value) : NaN;
        if (!Number.isFinite(v)) return BGT.toast('Попълни точките', 'info');
        scores[p] = v;
      }
      const sorted = Object.entries(scores).sort(function (a, b) { return b[1] - a[1]; });
      const top = sorted[0][1];
      const winners = sorted.filter(function (x) { return x[1] === top; }).map(function (x) { return x[0]; });
      entry = {
        id: crypto.randomUUID(),
        game: game,
        type: 'pvp',
        scores: scores,
        winners: winners,
        winner: winners[0],
        date: dateVal
      };
    }
    BGT.state.gameLogs = [entry].concat(BGT.state.gameLogs || []);
    const comp = entry.type === 'coop' ? (entry.participants || []) : Object.keys(entry.scores || {});
    BGT.saveLastComposition(comp);
    BGT._lastSavedLogId = entry.id;
    BGT.saveAll();
    BGT.toast('✓ Записана · ' + entry.game, null, {
      duration: 8000,
      actionLabel: 'Отмени',
      action: function () { BGT.undoLastLog(); }
    });
    BGT.renderLogPlayers();
    document.getElementById('logGameSelect').value = '';
    if (dateEl) dateEl.value = '';
    BGT.updateSyncPill('local');
    if (typeof BGT.renderHome === 'function') BGT.renderHome();
  };

  BGT.undoLastLog = function () {
    const id = BGT._lastSavedLogId;
    if (!id) return BGT.toast('Няма какво да отмениш', 'info');
    const before = (BGT.state.gameLogs || []).length;
    BGT.state.gameLogs = (BGT.state.gameLogs || []).filter(function (l) { return l.id !== id; });
    if (BGT.state.gameLogs.length === before) {
      return BGT.toast('Записът вече не е наличен', 'info');
    }
    if (typeof BGT.markLogDeleted === 'function') BGT.markLogDeleted(id);
    BGT._lastSavedLogId = null;
    BGT.saveAll();
    BGT.toast('Записът е отменен', 'info');
    if (typeof BGT.renderHome === 'function') BGT.renderHome();
    if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
  };

  /* ---------- Randomizer ---------- */
  BGT.getGamePlayerRange = function (name) {
    const custom = (BGT.state.gamePlayers || {})[name];
    if (Array.isArray(custom) && custom.length >= 2) return [Number(custom[0]) || 1, Number(custom[1]) || 6];
    const conf = (BGT.GAME_PLAYERS || {})[name];
    if (Array.isArray(conf) && conf.length >= 2) return [Number(conf[0]) || 1, Number(conf[1]) || 6];
    return [2, 6];
  };
  BGT.setGamePlayerRange = function (name, min, max) {
    let a = Math.max(1, Math.min(20, Number(min) || 1));
    let b = Math.max(1, Math.min(20, Number(max) || a));
    if (b < a) { const t = a; a = b; b = t; }
    BGT.state.gamePlayers = BGT.state.gamePlayers || {};
    BGT.state.gamePlayers[name] = [a, b];
  };
  BGT.gameSupportsPlayers = function (name, n) {
    if (n === 'all' || n == null) return true;
    const num = Number(n);
    const range = BGT.getGamePlayerRange(name);
    if (num >= 5) return range[1] >= 5;
    return num >= range[0] && num <= range[1];
  };
  BGT.isSoloCapable = function (name) {
    return BGT.getGamePlayerRange(name)[0] <= 1;
  };


  /* getCompanionForGame: registry.js */



  BGT.countRandPool = function () {
    const mode = BGT.state.randMode || 'all';
    let names = BGT.getActiveGames();
    if (mode === 'pvp' || mode === 'coop') {
      names = names.filter(function (g) { return BGT.state.myGamesObj[g] === mode; });
    }
    names = names.filter(function (g) {
      return BGT.gameSupportsPlayers(g, BGT.state.randPlayers);
    });
    return names;
  };

  BGT.renderRandom = function () {
    if (!BGT.state.randMode) BGT.state.randMode = 'all';
    document.querySelectorAll('[data-rand-pl]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randPl) === String(BGT.state.randPlayers));
    });
    document.querySelectorAll('[data-rand-pri]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randPri) === String(BGT.state.randPriority));
    });
    document.querySelectorAll('[data-rand-mode]').forEach(function (b) {
      b.classList.toggle('active', String(b.dataset.randMode) === String(BGT.state.randMode || 'all'));
    });
    const pool = BGT.countRandPool();
    const hint = document.getElementById('randPoolHint');
    if (hint) {
      hint.textContent = pool.length
        ? (pool.length + ' игри в пула с тези филтри')
        : 'Няма игри за тези филтри — смени броя играчи или типа';
    }
  };

  BGT.rollGame = function (mode) {
    if (mode == null || mode === undefined) mode = BGT.state.randMode || 'all';
    else BGT.state.randMode = mode;
    BGT.renderRandom();
    let names = BGT.getActiveGames();
    if (mode === 'pvp' || mode === 'coop') {
      names = names.filter(function (g) { return BGT.state.myGamesObj[g] === mode; });
    }
    /* player count */
    names = names.filter(function (g) {
      return BGT.gameSupportsPlayers(g, BGT.state.randPlayers);
    });
    /* ownership — if linked player has ownership map, prefer owned */
    /* Рафтът вече не филтрира рандома — активните игри = какво може да падне */
    if (!names.length) {
      BGT.toast('Няма подходящи игри', 'info');
      return;
    }
    /* priority: less played more likely */
    let pick;
    if (String(BGT.state.randPriority) === '1') {
      const counts = {};
      names.forEach(function (g) { counts[g] = 0; });
      (BGT.getScopedLogs() || BGT.state.gameLogs || []).forEach(function (l) {
        if (counts[l.game] != null) counts[l.game]++;
      });
      const weights = names.map(function (g) {
        return { g: g, w: 1 / (1 + (counts[g] || 0)) };
      });
      const sum = weights.reduce(function (a, x) { return a + x.w; }, 0);
      let r = Math.random() * sum;
      pick = weights[0].g;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i].w;
        if (r <= 0) { pick = weights[i].g; break; }
      }
    } else {
      pick = names[Math.floor(Math.random() * names.length)];
    }
    const out = document.getElementById('randResult');
    if (!out) return;
    if (out.dataset.spinning === '1') return;
    out.dataset.spinning = '1';

    const pool = names.slice();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const companion = BGT.getCompanionForGame(pick);
    const pr = BGT.getGamePlayerRange(pick);
    const safePick = String(pick).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    function finalHtml(game) {
      const comp = BGT.getCompanionForGame(game);
      let extra = '';
      if (comp) {
        const cid = String(comp.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const gSafe = String(game || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        extra = '<button type="button" class="btn btn-secondary" style="margin-top:8px;width:100%" onclick="BGT.openCompanion(\'' +
          cid + '\', \'' + gSafe + '\')">Companion · ' + BGT.esc(comp.name) + '</button>';
      }
      return '<div class="panel rand-result-panel">' +
        '<div class="rand-burst" aria-hidden="true">✨</div>' +
        '<div class="hint" style="text-align:center">Падна се</div>' +
        '<div class="rand-final-name">' + BGT.esc(game) + '</div>' +
        '<div class="hint" style="text-align:center">' +
          ((BGT.state.myGamesObj[game] === 'coop') ? 'Co-op' : 'PvP') +
          ' · ' + pr[0] + '–' + pr[1] + ' играчи</div>' +
        '<button type="button" class="btn btn-primary" onclick="BGT.quickLog(\'' + safePick + '\')">Запиши резултат</button>' +
        extra +
        '</div>';
    }

    if (reduce) {
      out.innerHTML = finalHtml(pick);
      out.dataset.spinning = '0';
      return;
    }

    out.innerHTML =
      '<div class="panel rand-spin-stage">' +
      '<div class="rand-spin-label">Завъртане…</div>' +
      '<div class="rand-spin-window"><div class="rand-spin-name is-blur" id="randSpinName">—</div></div>' +
      '<div class="rand-spin-dots"><span></span><span></span><span></span></div>' +
      '</div>';

    const nameEl = document.getElementById('randSpinName');
    let ticks = 0;
    const totalTicks = 18 + Math.floor(Math.random() * 8);
    const spin = setInterval(function () {
      ticks++;
      if (nameEl) {
        const flash = pool[Math.floor(Math.random() * pool.length)];
        nameEl.textContent = flash;
        nameEl.classList.add('is-blur');
      }
      if (ticks >= totalTicks) {
        clearInterval(spin);
        if (nameEl) {
          nameEl.textContent = pick;
          nameEl.classList.remove('is-blur');
          nameEl.classList.add('is-land');
        }
        setTimeout(function () {
          out.innerHTML = finalHtml(pick);
          out.dataset.spinning = '0';
        }, 420);
      }
    }, 70);
  };

  BGT.quickLog = function (game) {
    game = typeof BGT.resolveGameName === 'function' ? BGT.resolveGameName(game) : game;
    BGT.go('log');
    setTimeout(function () {
      const sel = document.getElementById('logGameSelect');
      if (!sel) return;
      /* exact or case-insensitive option match */
      let matched = '';
      const opts = Array.from(sel.options || []);
      for (let i = 0; i < opts.length; i++) {
        if (opts[i].value === game) { matched = opts[i].value; break; }
      }
      if (!matched && game) {
        const low = String(game).toLowerCase();
        for (let i = 0; i < opts.length; i++) {
          if (String(opts[i].value).toLowerCase() === low) { matched = opts[i].value; break; }
        }
      }
      if (!matched && game) {
        const low = String(game).toLowerCase();
        for (let i = 0; i < opts.length; i++) {
          if (String(opts[i].value).toLowerCase().indexOf(low) !== -1) { matched = opts[i].value; break; }
        }
      }
      if (matched) {
        sel.value = matched;
        if (typeof BGT.onLogGameChange === 'function') BGT.onLogGameChange();
        const type = (BGT.state.myGamesObj || {})[matched];
        if (type === 'coop') BGT.setLogMode('coop');
        else BGT.setLogMode('pvp');
      }
      if (typeof BGT.renderLogPlayers === 'function') BGT.renderLogPlayers();
    }, 80);
  };

  /* Stats module: js/stats.js */

  /* ---------- Shelf (collection) ---------- */
  BGT.renderShelf = function () {
    BGT.go('library');
  };

  BGT.renderShelfList = function () {
    const player = (document.getElementById('shelfPlayer') || {}).value || BGT.getMyLinkedPlayer();
    const box = document.getElementById('shelfList');
    if (!box || !player) {
      if (box) box.innerHTML = '<div class="empty">Няма играчи</div>';
      return;
    }
    BGT.initOwnershipIfEmpty(player);
    const games = BGT.getActiveGames().sort(function (a, b) {
      return a.localeCompare(b, 'bg');
    });
    box.innerHTML = games.map(function (g) {
      const on = BGT.ownsGame(player, g);
      const type = BGT.state.myGamesObj[g];
      return '<div class="list-row">' +
        '<div class="meta"><div class="title">' + BGT.esc(g) + '</div>' +
        '<div class="sub">' + (type === 'coop' ? 'Co-op' : 'PvP') + '</div></div>' +
        '<button type="button" class="toggle' + (on ? ' on' : '') + '" title="Притежавам" ' +
        'onclick="BGT.toggleOwn(\'' + String(player).replace(/'/g, "\\'") + '\',\'' + String(g).replace(/'/g, "\\'") + '\', this)"></button>' +
        '</div>';
    }).join('');
  };

  BGT.toggleOwn = function (player, game, btn) {
    BGT.initOwnershipIfEmpty(player);
    const next = !BGT.ownsGame(player, game);
    BGT.setOwnsGame(player, game, next);
    if (btn) btn.classList.toggle('on', next);
    BGT.toast(next ? ('✓ ' + game + ' е в колекцията') : (game + ' е махната'), 'info');
  };

  /* ---------- More / settings ---------- */
  BGT.renderLogsManage = function () {
    const box = document.getElementById('logsManageList');
    if (!box) return;
    const q = ((document.getElementById('logsSearch') || {}).value || '').trim().toLowerCase();
    let list = (BGT.state.gameLogs || []).slice();
    if (q) list = list.filter(function (l) { return String(l.game || '').toLowerCase().indexOf(q) !== -1; });
    list = list.slice(0, 60);
    if (!list.length) {
      box.innerHTML = '<div class="empty">Няма записи</div>';
      return;
    }
    box.innerHTML = list.map(function (l) {
      let sub = BGT.formatDate(l.date);
      if (l.type === 'coop') sub += ' · ' + (l.coopResult === 'win' ? 'Успех' : 'Неуспех');
      else if (l.winners) sub += ' · ' + (l.winners || []).join(', ');
      const id = String(l.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return '<div class="list-row list-tap" onclick="BGT.openLogSheet(\'' + id + '\')"><div class="meta"><div class="title">' + BGT.esc(l.game) +
        '</div><div class="sub">' + BGT.esc(sub) + '</div></div><span class="chev">›</span></div>';
    }).join('');
  };


  BGT.openHomeDetail = function (kind) {
    const sheet = document.getElementById('homeDetailSheet');
    const title = document.getElementById('homeDetailTitle');
    const body = document.getElementById('homeDetailBody');
    if (!sheet || !body) return;
    const can = BGT.canViewStats();
    if (kind === 'games') {
      if (title) title.textContent = 'Игри';
      body.innerHTML = BGT.renderHomeGamesDetail();
    } else if (kind === 'logs') {
      if (title) title.textContent = 'Партии';
      body.innerHTML = BGT.renderHomeLogsDetail('');
    } else if (kind === 'table') {
      if (title) title.textContent = 'На масата';
      body.innerHTML = BGT.renderHomeTableDetail();
    }
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
  };

  BGT.closeHomeDetail = function () {
    const sheet = document.getElementById('homeDetailSheet');
    if (sheet) {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');
    }
  };

  BGT.renderHomeGamesDetail = function () {
    if (!BGT.canViewStats()) return '<div class="empty">Влез за детайли</div>';
    const logs = BGT.getScopedLogs() || [];
    const players = BGT.collectHomePlayers();
    const map = {};
    logs.forEach(function (l) {
      if (!l.game) return;
      if (!map[l.game]) {
        map[l.game] = { plays: 0, wins: {} };
        players.forEach(function (p) { map[l.game].wins[p] = 0; });
      }
      map[l.game].plays++;
      if (l.type === 'coop') {
        if (l.coopResult === 'win') {
          (l.participants || []).forEach(function (p) {
            if (map[l.game].wins[p] != null) map[l.game].wins[p]++;
          });
        }
      } else {
        BGT.getPvpWinners(l).forEach(function (p) {
          if (map[l.game].wins[p] != null) map[l.game].wins[p]++;
        });
      }
    });
    const games = Object.keys(map).sort(function (a, b) { return map[b].plays - map[a].plays; });
    if (!games.length) return '<div class="empty">Няма играни игри</div>';
    const viewer = BGT.getMyLinkedPlayer() || '';
    return games.map(function (g) {
      const row = map[g];
      const vals = players.map(function (p) { return row.wins[p] || 0; });
      const max = Math.max.apply(null, vals.concat([0]));
      const chips = players.map(function (p) {
        const v = row.wins[p] || 0;
        let cls = 'hd-chip';
        if (max > 0 && v === max) cls += ' lead';
        if (viewer && p === viewer) cls += ' me';
        return '<span class="' + cls + '"><span class="hd-chip-name">' + BGT.esc(p) + '</span><span class="hd-chip-n">' + v + '</span></span>';
      }).join('');
      return '<div class="home-detail-row">' +
        '<div class="hd-main"><div class="hd-title">' + BGT.esc(g) + '</div><div class="hd-chips">' + chips + '</div></div>' +
        '<div class="hd-meta">' + row.plays + '×</div></div>';
    }).join('');
  };

  BGT.renderHomeLogsDetail = function (filterGame) {
    if (!BGT.canViewStats()) return '<div class="empty">Влез за детайли</div>';
    filterGame = filterGame || '';
    const logs = (BGT.getScopedLogs() || []).slice().sort(function (a, b) {
      return new Date(b.date || 0) - new Date(a.date || 0);
    });
    const games = Array.from(new Set(logs.map(function (l) { return l.game; }).filter(Boolean))).sort(function (a, b) {
      return a.localeCompare(b, 'bg');
    });
    let html = '<div class="home-detail-filter"><label style="font-weight:800;font-size:12px;color:var(--muted)">Игра</label>' +
      '<select id="homeLogsFilter" onchange="BGT.filterHomeLogs(this.value)">' +
      '<option value="">Всички игри</option>';
    games.forEach(function (g) {
      html += '<option value="' + BGT.esc(g) + '"' + (g === filterGame ? ' selected' : '') + '>' + BGT.esc(g) + '</option>';
    });
    html += '</select></div>';
    const filtered = filterGame ? logs.filter(function (l) { return l.game === filterGame; }) : logs;
    if (!filtered.length) html += '<div class="empty">Няма партии</div>';
    else {
      const viewer = BGT.getMyLinkedPlayer() || '';
      html += filtered.map(function (l) {
        const date = BGT.formatDate(l.date);
        let typeLabel = l.type === 'coop' ? 'Co-op' : 'PvP';
        let resultHtml = '';
        let iWon = false;
        if (l.type === 'coop') {
          const ok = l.coopResult === 'win';
          iWon = ok && viewer && (l.participants || []).indexOf(viewer) !== -1;
          resultHtml = '<span class="hd-result ' + (ok ? 'win' : 'lose') + '">' + (ok ? 'Успех' : 'Неуспех') + '</span>';
          resultHtml += '<span class="hd-scores">' + BGT.esc((l.participants || []).join(', ')) + '</span>';
        } else {
          const winners = BGT.getPvpWinners(l);
          iWon = viewer && winners.indexOf(viewer) !== -1;
          const entries = Object.entries(l.scores || {}).sort(function (a, b) { return (b[1] || 0) - (a[1] || 0); });
          resultHtml = entries.map(function (e) {
            const isW = winners.indexOf(e[0]) !== -1;
            return '<span class="hd-score' + (isW ? ' winner' : '') + (viewer && e[0] === viewer ? ' me' : '') + '">' +
              (isW ? '🏆 ' : '') + BGT.esc(e[0]) + ' <b>' + e[1] + '</b></span>';
          }).join('');
        }
        const id = String(l.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return '<button type="button" class="home-detail-row' + (iWon ? ' is-win' : '') + '" onclick="BGT.closeHomeDetail();BGT.openLogSheet(\'' + id + '\')">' +
          '<div class="hd-main">' +
            '<div class="hd-title">' + BGT.esc(l.game || '—') + '</div>' +
            '<div class="hd-sub"><span class="hd-date">' + BGT.esc(date) + '</span><span class="hd-type">' + typeLabel + '</span></div>' +
            '<div class="hd-scores-row">' + resultHtml + '</div>' +
          '</div>' +
          '<div class="hd-meta">›</div></button>';
      }).join('');
    }
    return html;
  };

  BGT.filterHomeLogs = function (game) {
    const body = document.getElementById('homeDetailBody');
    if (body) body.innerHTML = BGT.renderHomeLogsDetail(game || '');
  };

  BGT.renderHomeTableDetail = function () {
    const table = BGT.getTableGroup() || [];
    if (!table.length) {
      return '<div class="empty">Няма играчи на масата</div>' +
        '<button type="button" class="btn btn-secondary" style="width:100%;margin-top:12px" onclick="BGT.closeHomeDetail();BGT.go(\'more\')">Към настройки на масата</button>';
    }
    const logs = BGT.canViewStats() ? (BGT.getScopedLogs() || []) : [];
    return table.map(function (p) {
      let plays = 0, wins = 0;
      logs.forEach(function (l) {
        if (l.type === 'coop') {
          if ((l.participants || []).indexOf(p) !== -1) {
            plays++;
            if (l.coopResult === 'win') wins++;
          }
        } else if (l.scores && Object.prototype.hasOwnProperty.call(l.scores, p)) {
          plays++;
          if (BGT.getPvpWinners(l).indexOf(p) !== -1) wins++;
        }
      });
      return '<div class="home-detail-row">' +
        '<div><div class="t">' + BGT.esc(p) + '</div><div class="s">' + plays + ' партии · ' + wins + ' победи</div></div>' +
        '<div class="n">' + (plays ? Math.round(wins / plays * 100) + '%' : '—') + '</div></div>';
    }).join('') +
      '<button type="button" class="btn btn-secondary" style="width:100%;margin-top:14px" onclick="BGT.closeHomeDetail();BGT.go(\'more\')">Управление на масата</button>';
  };


  BGT.openLogsSheet = function () {
    const s = document.getElementById('logsListSheet');
    if (!s) return;
    BGT.renderLogsManage();
    s.classList.add('open');
    s.setAttribute('aria-hidden', 'false');
  };
  BGT.closeLogsSheet = function () {
    const s = document.getElementById('logsListSheet');
    if (s) { s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); }
  };
  BGT.openLogSheet = function (id) {
    const log = (BGT.state.gameLogs || []).find(function (l) { return l.id === id; });
    if (!log) return BGT.toast('Записът не е намерен', 'info');
    _sheetLogId = id;
    BGT.closeLogsSheet();
    const sheet = document.getElementById('logSheet');
    const title = document.getElementById('logSheetTitle');
    const body = document.getElementById('logSheetBody');
    if (title) title.textContent = log.game || 'Партия';
    let html = '<div class="sheet-meta">' + BGT.formatDate(log.date) + ' · ' + (log.type === 'coop' ? 'Co-op' : 'PvP') + '</div>';
    if (log.type === 'coop') {
      html += '<div class="list-row"><div class="meta"><div class="title">Резултат</div><div class="sub">' +
        (log.coopResult === 'win' ? 'Успех' : 'Неуспех') + '</div></div></div>';
      html += '<div class="list-row"><div class="meta"><div class="title">Отбор</div><div class="sub">' +
        BGT.esc((log.participants || []).join(', ')) + '</div></div></div>';
    } else {
      const scores = Object.entries(log.scores || {}).sort(function (a, b) { return Number(b[1]) - Number(a[1]); });
      scores.forEach(function (e) {
        const isW = (log.winners || []).includes(e[0]) || log.winner === e[0];
        html += '<div class="list-row"><div class="meta"><div class="title">' + (isW ? '🏆 ' : '') + BGT.esc(e[0]) +
          '</div></div><div class="sheet-score">' + e[1] + '</div></div>';
      });
    }
    html += '<div class="field" style="margin-top:12px"><label>Редакция на точки (PvP)</label></div>';
    if (log.type !== 'coop') {
      Object.keys(log.scores || {}).forEach(function (p) {
        html += '<div class="field"><label>' + BGT.esc(p) + '</label><input type="number" data-edit-score="' + BGT.esc(p) + '" value="' + log.scores[p] + '"></div>';
      });
      html += '<button type="button" class="btn btn-primary" onclick="BGT.saveLogEdits()">Запази промените</button>';
    }
    if (body) body.innerHTML = html;
    if (sheet) { sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); }
  };
  BGT.closeLogSheet = function () {
    const s = document.getElementById('logSheet');
    if (s) { s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); }
    _sheetLogId = null;
  };
  BGT.saveLogEdits = function () {
    if (!_sheetLogId) return;
    const log = (BGT.state.gameLogs || []).find(function (l) { return l.id === _sheetLogId; });
    if (!log || log.type === 'coop') return;
    const scores = {};
    document.querySelectorAll('#logSheetBody [data-edit-score]').forEach(function (inp) {
      scores[inp.getAttribute('data-edit-score')] = Number(inp.value);
    });
    log.scores = scores;
    const sorted = Object.entries(scores).sort(function (a, b) { return b[1] - a[1]; });
    const top = sorted[0][1];
    log.winners = sorted.filter(function (x) { return x[1] === top; }).map(function (x) { return x[0]; });
    log.winner = log.winners[0];
    BGT.saveAll();
    BGT.toast('Записът е обновен');
    BGT.openLogSheet(_sheetLogId);
    if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
  };
  BGT.deleteLogFromSheet = function () {
    if (!_sheetLogId) return;
    BGT.deleteLog(_sheetLogId);
    BGT.closeLogSheet();
  };
  BGT.deleteLog = function (id) {
    if (!id) return;
    if (!BGT.isAdmin()) return BGT.toast('Само админ може да трие партии', 'info');
    if (!confirm('Изтриване на този запис?')) return;
    if (!confirm('Сигурно?')) return;
    if (typeof BGT.markLogDeleted === 'function') BGT.markLogDeleted(id);
    BGT.state.gameLogs = (BGT.state.gameLogs || []).filter(function (l) { return l.id !== id; });
    BGT.saveAll();
    BGT.toast('Записът е изтрит');
    BGT.renderLogsManage();
    if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
    if (typeof BGT.renderHome === 'function') BGT.renderHome();
  };

  BGT.forcePullCloud = async function () {
    if (!BGT.isLoggedIn()) return BGT.toast('Влез в акаунт', 'info');
    BGT.toast('Изтегляне от облака…', 'info');
    try {
      const fn = window.forcePullFromCloud;
      if (!fn) return BGT.toast('Cloud модулът не е готов — refresh', 'info');
      const ok = await fn();
      const n = (BGT.state.gameLogs || []).length;
      if (ok) BGT.toast('Заредени ' + n + ' партии от облака');
      else BGT.toast('Неуспешно изтегляне (' + n + ' локални)', 'info');
      if (typeof BGT.updateSyncPill === 'function') BGT.updateSyncPill(ok ? 'ok' : 'off');
      BGT.renderHome();
      if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
      BGT.renderMore();
    } catch (e) {
      BGT.toast('Грешка: ' + (e.message || 'pull'), 'info');
    }
  };

  BGT.forcePushCloud = async function () {
    if (!BGT.isLoggedIn()) return BGT.toast('Влез в акаунт', 'info');
    if (!BGT.isAdmin()) return BGT.toast('Само админ може да качи архива принудително', 'info');
    const n = (BGT.state.gameLogs || []).length;
    if (!n) return BGT.toast('Локално няма партии за качване', 'info');
    if (!confirm('Качване на ' + n + ' локални партии в облака?\nЛаптопът става източник; merge пази и евентуални нови id от облака.')) return;
    BGT.toast('Качване…', 'info');
    if (typeof BGT.updateSyncPill === 'function') BGT.updateSyncPill('local');
    try {
      const fn = window.saveDataToFirebase || (window.BGTCloud && window.BGTCloud.save);
      if (!fn) return BGT.toast('Cloud модулът не е готов', 'info');
      const ok = await fn({ forceLogs: true, forcePush: true });
      if (ok) {
        BGT.toast('Облакът е обновен (' + (BGT.state.gameLogs || []).length + ' партии)');
        if (typeof BGT.updateSyncPill === 'function') BGT.updateSyncPill('ok');
      } else {
        const why = window.__bgtLastCloudError || 'неизвестна грешка';
        BGT.toast('Качването не успя: ' + why, 'info');
        console.error('forcePush failed', why);
      }
    } catch (e) {
      BGT.toast('Грешка: ' + (e.message || e.code || 'sync'), 'info');
      console.error(e);
    }
  };

  BGT.exportLogs = function () {
    const data = {
      exportedAt: new Date().toISOString(),
      gameLogs: BGT.state.gameLogs || [],
      myGamesObj: BGT.state.myGamesObj,
      myPlayers: BGT.state.myPlayers
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bgt-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    BGT.toast('Backup изтеглен');
  };
  BGT.importLogs = function (ev) {
    const file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(reader.result);
        const incoming = Array.isArray(data.gameLogs) ? data.gameLogs : (Array.isArray(data) ? data : []);
        if (!incoming.length) return BGT.toast('Няма партии в файла', 'info');
        if (!confirm('Импорт на ' + incoming.length + ' партии (merge с текущите)?')) return;
        const mapped = incoming.map(function (l) {
          return Object.assign({}, l, { id: BGT.ensureLogId(l) });
        });
        BGT.state.gameLogs = BGT.mergeLogsById(BGT.state.gameLogs || [], mapped);
        if (data.myGamesObj) BGT.state.myGamesObj = Object.assign({}, BGT.state.myGamesObj, data.myGamesObj);
        BGT.saveAll();
        BGT.toast('Импортирани / слети партии');
        BGT.renderMore();
      } catch (e) {
        BGT.toast('Невалиден JSON', 'info');
      }
      ev.target.value = '';
    };
    reader.readAsText(file);
  };

  BGT.doLogin = async function () {
    const email = document.getElementById('authEmail').value.trim();
    const pass = document.getElementById('authPass').value;
    try {
      await window.authSignIn(email, pass);
      BGT.toast('Влязохте успешно');
      BGT.renderMore();
    } catch (e) {
      BGT.toast('Грешка: ' + (e.message || 'вход'), 'info');
    }
  };
  BGT.doRegister = async function () {
    const email = document.getElementById('authEmail').value.trim();
    const pass = document.getElementById('authPass').value;
    try {
      await window.authRegister(email, pass);
      BGT.toast('Регистрацията е успешна');
      BGT.renderMore();
    } catch (e) {
      BGT.toast('Грешка: ' + (e.message || 'регистрация'), 'info');
    }
  };
  BGT.doLogout = async function () {
    try {
      if (typeof window.authSignOut === 'function') await window.authSignOut();
      else if (window.BGTCloud && window.BGTCloud.signOut) await window.BGTCloud.signOut();
      document.body.classList.remove('bgt-authed', 'bgt-linked', 'bgt-admin');
      window.__bgtAuthUser = null;
      if (typeof BGT.updateSyncPill === 'function') BGT.updateSyncPill('off');
      BGT.toast('Излязохте', 'info');
    } catch (e) {
      BGT.toast('Грешка при изход: ' + (e.message || ''), 'info');
    }
    BGT.renderMore();
    BGT.renderHome();
  };
  BGT.applyAccountLink = function (name) {
    const user = window.__bgtAuthUser;
    if (!user) return BGT.toast('Първо влез', 'info');
    name = String(name || '').trim();
    if (!name) return BGT.toast('Избери или въведи име', 'info');
    BGT.state.accountLinks = BGT.state.accountLinks || {};
    BGT.state.accountLinks[user.uid] = name;
    if (user.email) BGT.state.accountLinks['email:' + String(user.email).toLowerCase()] = name;
    BGT.state.activePlayer = name;
    const tg = BGT.getTableGroup();
    if (tg.indexOf(name) === -1) {
      tg.push(name);
      BGT.setTableGroup(tg);
    }
    BGT.saveAll();
    document.body.classList.add('bgt-linked');
    BGT.toast('Свързан като ' + name);
    BGT.renderMore();
    BGT.renderHome();
    if (typeof BGT.renderStatsBody === 'function') BGT.renderStatsBody();
  };

  BGT.linkMe = function () {
    const name = (document.getElementById('linkPlayerSelect') || {}).value;
    if (!name) return BGT.toast('Избери съществуващ играч от списъка', 'info');
    BGT.applyAccountLink(name);
  };

  BGT.linkMeAsNew = function () {
    const inp = document.getElementById('linkNewPlayerName');
    const name = (inp && inp.value || '').trim();
    if (!name) return BGT.toast('Въведи име за нов играч', 'info');
    BGT.applyAccountLink(name);
    if (inp) inp.value = '';
  };
  BGT.addToTable = function () {
    const inp = document.getElementById('newPlayerName');
    const name = (inp && inp.value || '').trim();
    if (!name) return;
    const tg = BGT.getTableGroup();
    if (tg.includes(name)) return BGT.toast('Вече е на масата', 'info');
    tg.push(name);
    BGT.setTableGroup(tg);
    if (inp) inp.value = '';
    BGT.saveAll();
    BGT.renderMore();
  };
  BGT.removeFromTable = function (name) {
    if (!BGT.isAdmin()) return BGT.toast('Само админ може да маха играчи от масата', 'info');
    BGT.setTableGroup(BGT.getTableGroup().filter(function (p) { return p !== name; }));
    BGT.saveAll();
    BGT.renderMore();
  };
  BGT.applyChromeTheme = function () {
    var theme = BGT.state.theme === 'light' ? 'light' : 'dark';
    BGT.state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-glass', BGT.state.glassEffect ? 'on' : 'off');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#eef2f7' : '#05080f');
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.themePick === theme);
    });
    var g = document.getElementById('togGlass');
    if (g) g.classList.toggle('on', !!BGT.state.glassEffect);
  };


  BGT.getAppIconSrc = function () {
    return (BGT.state.appIconStyle === 'classic')
      ? './icons/app-icon-classic.jpg'
      : './icons/app-icon.jpg';
  };

  BGT.applyAppIconChoice = function () {
    const src = BGT.getAppIconSrc();
    document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(function (l) {
      l.setAttribute('href', src);
    });
    document.querySelectorAll('link[rel="icon"]').forEach(function (l) {
      l.setAttribute('href', src);
    });
    // visual selection UI
    document.querySelectorAll('[data-app-icon]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-app-icon') === (BGT.state.appIconStyle || 'premium'));
    });
  };

  BGT.setAppIconStyle = function (style) {
    BGT.state.appIconStyle = style === 'classic' ? 'classic' : 'premium';
    BGT.persistLocal();
    BGT.applyAppIconChoice();
    BGT.toast(style === 'classic' ? 'Класическа app икона' : 'Нова app икона', 'info');
  };

  BGT.setTheme = function (theme) {
    BGT.state.theme = (theme === 'light') ? 'light' : 'dark';
    BGT.applyChromeTheme();
    BGT.persistLocal();
    BGT.toast(BGT.state.theme === 'light' ? 'Светла тема' : 'Тъмна тема', 'info');
  };

  BGT.toggleGlass = function (el) {
    BGT.state.glassEffect = !BGT.state.glassEffect;
    if (el) el.classList.toggle('on', BGT.state.glassEffect);
    BGT.applyChromeTheme();
    BGT.persistLocal();
    BGT.toast(BGT.state.glassEffect ? 'Glass: включен' : 'Glass: изключен', 'info');
  };

  BGT.toggleTheme = function () {
    BGT.setTheme(BGT.state.theme === 'light' ? 'dark' : 'light');
  };

  BGT.refreshAll = function () {
    const active = document.querySelector('.screen.active');
    const id = active ? active.id.replace('screen-', '') : 'home';
    BGT.go(id);
    /* always refresh account/link UI after cloud hydrate */
    if (typeof BGT.renderMore === 'function') BGT.renderMore();
  };


  /* ---------- Playful interactions ---------- */
  const DICE_FACES = { 1: '⚀', 2: '⚁', 3: '⚂', 4: '⚃', 5: '⚄', 6: '⚅' };
  const DICE_WORDS = { 1: 'едно', 2: 'две', 3: 'три', 4: 'четири', 5: 'пет', 6: 'шест' };
  const HERO_SETS = [
    ['./icons/nav-dice.svg', './icons/nav-log.svg', './icons/nav-stats.svg'],
    ['./icons/game-everdell.svg', './icons/game-heat.svg', './icons/game-sky.svg'],
    ['./icons/game-carc.svg', './icons/game-castle.svg', './icons/game-spirit.svg'],
    ['./icons/nav-shelf.svg', './icons/nav-home.svg', './icons/nav-apps.svg']
  ];
  const HERO_LINES = [
    'Добра партия!', 'Нова кампания?', 'Кой води?', 'Време за реванш',
    'Зарът е благосклонен', 'Масата вика', 'Една още…', 'Легендите се пишат тук'
  ];

  BGT.rollDiceLogo = function () {
    if (!BGT.state.interactiveDice) return;
    const el = document.getElementById('diceLogo');
    const face = document.getElementById('diceFace');
    const stage = document.getElementById('diceStage');
    const stageDie = document.getElementById('diceStageDie');
    const stageFace = document.getElementById('diceStageFace');
    const stageLabel = document.getElementById('diceStageLabel');
    if (!el || !face || el.classList.contains('rolling') || !stage) return;
    if (stage.classList.contains('active')) return;

    el.classList.add('rolling');
    /* fly from top bar to center */
    stage.classList.add('active');
    stage.setAttribute('aria-hidden', 'false');
    stageDie.classList.remove('settle', 'return');
    stageDie.classList.add('drop');
    stageLabel.textContent = '';
    stageLabel.classList.remove('show');

    let n = 0;
    const iv = setInterval(function () {
      const r = 1 + Math.floor(Math.random() * 6);
      const f = DICE_FACES[r];
      face.textContent = f;
      if (stageFace) stageFace.textContent = f;
      n++;
      if (n > 14) {
        clearInterval(iv);
        const num = 1 + Math.floor(Math.random() * 6);
        const final = DICE_FACES[num];
        face.textContent = final;
        if (stageFace) stageFace.textContent = final;
        el.classList.remove('rolling');
        stageDie.classList.remove('drop');
        stageDie.classList.add('settle');
        if (stageLabel) {
          stageLabel.textContent = num + ' · ' + DICE_WORDS[num];
          stageLabel.classList.add('show');
        }
        try { if (navigator.vibrate) navigator.vibrate([12, 40, 12]); } catch (e) {}

        setTimeout(function () {
          stageDie.classList.remove('settle');
          stageDie.classList.add('return');
          stageLabel.classList.remove('show');
          setTimeout(function () {
            stage.classList.remove('active');
            stage.setAttribute('aria-hidden', 'true');
            stageDie.classList.remove('return');
            face.textContent = final;
          }, 480);
        }, 1600);
      }
    }, 50);
  };

  BGT.playHeroShow = function () {
    if (!BGT.state.interactiveHero) return;
    const stage = document.getElementById('heroStage');
    const result = document.getElementById('heroResult');
    const hint = document.getElementById('heroHint');
    if (!stage || stage.classList.contains('playing')) return;
    stage.classList.add('playing');
    if (result) { result.classList.remove('show'); result.textContent = ''; }
    if (hint) hint.style.opacity = '0.4';
    const icons = [document.getElementById('hi0'), document.getElementById('hi1'), document.getElementById('hi2')];
    let ticks = 0;
    const pool = HERO_SETS.flat();
    const iv = setInterval(function () {
      icons.forEach(function (el) {
        if (!el) return;
        const img = el.querySelector('img');
        if (img) img.src = pool[Math.floor(Math.random() * pool.length)];
      });
      ticks++;
      if (ticks > 12) {
        clearInterval(iv);
        const set = HERO_SETS[Math.floor(Math.random() * HERO_SETS.length)];
        icons.forEach(function (el, i) {
          const img = el && el.querySelector('img');
          if (img) img.src = set[i];
        });
        const line = HERO_LINES[Math.floor(Math.random() * HERO_LINES.length)];
        if (result) {
          result.textContent = line;
          result.classList.add('show');
        }
        if (hint) {
          hint.textContent = 'докосни пак';
          hint.style.opacity = '';
        }
        stage.classList.remove('playing');
        try { if (navigator.vibrate) navigator.vibrate([10, 30, 10]); } catch (e) {}
      }
    }, 50);
  };


  BGT.updateSyncPill = function (state) {
    const el = document.getElementById('syncPill');
    if (!el) return;
    if (state === 'ok') {
      el.textContent = '☁';
      el.className = 'sync-pill ok';
      el.title = 'Синхронизирано';
    } else if (state === 'local') {
      el.textContent = '↑';
      el.className = 'sync-pill pending';
      el.title = 'Локални промени';
    } else if (state === 'off') {
      el.textContent = '○';
      el.className = 'sync-pill';
      el.title = 'Офлайн / гост';
    } else {
      el.textContent = '·';
      el.className = 'sync-pill';
    }
  };

  BGT.runSplash = function () {
    const splash = document.getElementById('splash');
    const face = document.getElementById('splashFace');
    if (!splash) return;
    /* само първо отваряне в тази tab-сесия — refresh не показва отново */
    let already = false;
    try { already = sessionStorage.getItem('bgSplashShown') === '1'; } catch (e) {}
    if (!BGT.state.showSplash || already) {
      splash.classList.add('done');
      return;
    }
    try { sessionStorage.setItem('bgSplashShown', '1'); } catch (e) {}
    let n = 0;
    const faces = [1, 2, 3, 4, 5, 6];
    const iv = setInterval(function () {
      if (face) face.textContent = DICE_FACES[faces[n % 6]];
      n++;
    }, 120);
    setTimeout(function () {
      clearInterval(iv);
      if (face) face.textContent = '⚄';
      splash.classList.add('hiding');
      setTimeout(function () {
        splash.classList.add('done');
        splash.classList.remove('hiding');
      }, 500);
    }, 3200);
  };

  /* boot */
  
  window.addEventListener('message', function (ev) {
    let d = ev && ev.data;
    if (typeof d === 'string') {
      try { d = JSON.parse(d); } catch (e) { return; }
    }
    if (!d || d.type !== 'bgt-companion') return;
    try { console.info('[BGT] companion message', d); } catch (e) {}
    if (d.event === 'back' || d.event === 'close') {
      BGT.closeCompanionTo(BGT._companionReturnTo || 'home');
    }
    if (d.event === 'home') BGT.closeCompanionTo('home');
    if (d.event === 'log') {
      if (d.game) BGT._activeCompanionGame = d.game;
      else if (BGT._activeCompanion && BGT._activeCompanion.games && BGT._activeCompanion.games[0]) {
        BGT._activeCompanionGame = BGT._activeCompanion.games[0];
      }
      if (d.scores && typeof d.scores === 'object') {
        BGT._pendingCompanionScores = d.scores;
        BGT._pendingCompanionWinner = d.winner || '';
      }
      BGT.logFromCompanion();
    }
    if (d.event === 'ready' && d.title) {
      const t = document.getElementById('companionHostTitle');
      if (t) t.textContent = d.title;
    }
  });

document.addEventListener('DOMContentLoaded', function () {
    /* Number inputs: select all on focus so 0 is replaced, not prefixed (70 / 07) */
    if (document.documentElement.getAttribute('data-bgt-numselect') !== '1') {
      document.documentElement.setAttribute('data-bgt-numselect', '1');
      document.addEventListener('focusin', function (e) {
        var t = e.target;
        if (!t || t.tagName !== 'INPUT' || t.readOnly || t.disabled) return;
        var type = (t.getAttribute('type') || '').toLowerCase();
        var mode = (t.getAttribute('inputmode') || '').toLowerCase();
        if (type !== 'number' && mode !== 'numeric' && mode !== 'decimal') return;
        setTimeout(function () { try { t.select(); } catch (err) {} }, 0);
      }, true);
    }
    if (typeof BGT.applyChromeTheme === 'function') BGT.applyChromeTheme();
    if (typeof BGT.applyAppIconChoice === 'function') BGT.applyAppIconChoice();
    else document.documentElement.setAttribute('data-theme', BGT.state.theme === 'light' ? 'light' : 'dark');
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.themePick === (BGT.state.theme || 'dark'));
    });
    var g = document.getElementById('togGlass');
    if (g) g.classList.toggle('on', BGT.state.glassEffect !== false);
    const fg = document.getElementById('togFormGuide');
    if (fg) fg.classList.toggle('on', BGT.state.formGuide !== false);
    const hc = document.getElementById('togHomeCta');
    if (hc) hc.classList.toggle('on', BGT.state.homeCta !== false);
    (function () {
      const meta = document.querySelector('meta[name="theme-color"]');
      const colors = { dark: '#05080f', light: '#e7ecf4', glass: '#0b1220', xp: '#3a6ea5', w98: '#008080' };
      if (meta) meta.setAttribute('content', colors[BGT.state.theme] || '#05080f');
    })();
    BGT.applyInteractivePrefs();
    BGT.updateSyncPill(BGT.isLoggedIn() ? 'ok' : 'off');
    BGT.renderCompanionList();
    BGT._currentScreen = 'home';
    if (typeof BGT.renderBottomNav === 'function') BGT.renderBottomNav();
    
    var homeBtn = document.getElementById('companionHomeBtn');
    var logBtn = document.getElementById('companionLogBtn');
    if (homeBtn) homeBtn.addEventListener('click', function (e) {
      e.preventDefault();
      BGT.closeCompanionTo('home');
    });
    if (logBtn) logBtn.addEventListener('click', function (e) {
      e.preventDefault();
      BGT.logFromCompanion();
    });

    BGT.go('home');
    BGT.runSplash();
  });
})();
