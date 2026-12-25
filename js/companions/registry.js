/* Board Game Tracker 4.0 — Companion registry */
(function () {
  const BGT = window.BGT || (window.BGT = {});

  BGT.COMPANION_REGISTRY = [
    {
      id: 'everdell',
      name: 'Everdell',
      short: 'Гора · точки',
      tone: 'forest',
      accent: '#16a34a',
      path: './companions/everdell/index.html',
      games: ['Everdell', 'Everdell Pearlbrook', 'Everdell Spirecrest', 'Everdell Newleaf'],
      icon: './icons/game-everdell.jpg',
      actions: [
        { id: 'score', label: 'Точки', msg: 'openScore' },
        { id: 'lang', label: 'BG/EN', msg: 'toggleLang' }
      ]
    },
    {
      id: 'heat',
      name: 'Heat',
      short: 'Състезание',
      tone: 'fire',
      accent: '#ef4444',
      path: './companions/heat/index.html',
      games: ['Heat', 'Heat: Pedal to the Metal'],
      icon: './icons/game-heat.jpg',
      actions: [
        { id: 'lang', label: 'BG/EN', msg: 'toggleLang' }
      ]
    },
    {
      id: 'carcassonne',
      name: 'Carcassonne',
      short: 'Плочи',
      tone: 'sun',
      accent: '#eab308',
      path: './companions/carcassonne/index.html',
      games: ['Carcassonne', 'Каркасон'],
      icon: './icons/game-carcassonne.jpg',
      actions: [
        { id: 'lang', label: 'BG/EN', msg: 'toggleLang' }
      ]
    },
    {
      id: 'skyteam',
      name: 'Sky Team',
      short: 'Писти · полети',
      tone: 'sky',
      accent: '#0ea5e9',
      path: './companions/skyteam/index.html',
      games: ['Sky Team', 'Sky team'],
      icon: './icons/game-sky.jpg',
      actions: [
        { id: 'flights', label: 'Писти', msg: 'openFlights' },
        { id: 'lang', label: 'BG/EN', msg: 'toggleLang' }
      ]
    },
    {
      id: 'castles',
      name: 'Castles of Burgundy',
      short: 'Зарове',
      tone: 'ruby',
      accent: '#e11d48',
      path: './companions/castles/index.html',
      games: ['The Castles of Burgundy', 'Castles of Burgundy'],
      icon: './icons/game-castles.jpg',
      actions: [
        { id: 'dice', label: 'Зарове', msg: 'openDice' }
      ]
    },
    {
      id: 'spirit_island',
      name: 'Spirit Island',
      short: 'Духове',
      tone: 'teal',
      accent: '#14b8a6',
      path: './companions/spirit_island/index.html',
      games: ['Spirit Island'],
      icon: './icons/game-spirit.jpg',
      actions: [
        { id: 'lang', label: 'BG/EN', msg: 'toggleLang' }
      ]
    },
    {
      id: 'cascadia',
      name: 'Cascadia',
      short: 'Score · PNW',
      tone: 'lake',
      accent: '#3b82a0',
      path: './companions/cascadia/index.html',
      games: ['Cascadia', 'Cascadia Landmarks', 'Каскадия'],
      icon: './icons/game-cascadia.jpg',
      actions: [
        { id: 'score', label: 'Точки', msg: 'openScore' }
      ]
    },
    {
      id: 'duel',
      name: '7 Wonders Duel',
      short: 'Score · Duel',
      tone: 'gold',
      accent: '#c9a227',
      path: './companions/duel/index.html',
      games: ['7 Wonder Duel', '7 Wonders Duel'],
      icon: './icons/game-duel.jpg',
      actions: [
        { id: 'score', label: 'Точки', msg: 'openScore' }
      ]
    },
    {
      id: 'beerbread',
      name: 'Хляб и Бира',
      short: 'Beer & Bread',
      tone: 'amber',
      accent: '#b45309',
      path: './companions/beerbread/index.html',
      games: ['Хляб и Бира', 'Beer & Bread', 'Beer and Bread'],
      icon: './icons/game-beerbread.jpg',
      actions: [
        { id: 'score', label: 'Точки', msg: 'openScore' }
      ]
    },
    {
      id: 'ttr',
      name: 'Ticket to Ride Europe',
      short: 'Карта · билети',
      tone: 'rail',
      accent: '#b91c1c',
      path: './companions/ttr/index.html',
      games: ['Ticket to ride', 'Ticket to Ride', 'Ticket to Ride Europe', 'Ticket to Ride: Europe'],
      icon: './icons/game-ttr.jpg',
      actions: [
        { id: 'score', label: 'Точки', msg: 'openScore' }
      ]
    }
  ];

  BGT.COMPANIONS = BGT.COMPANION_REGISTRY.map(function (c) {
    return {
      id: c.id, name: c.name, file: c.path, tone: c.tone,
      games: c.games, icon: c.icon, short: c.short, accent: c.accent
    };
  });

  BGT.getCompanionById = function (id) {
    id = String(id || '').toLowerCase();
    return (BGT.COMPANION_REGISTRY || []).find(function (c) { return c.id === id; }) || null;
  };

  BGT.getCompanionForGame = function (gameName) {
    const g = String(gameName || '').toLowerCase();
    const list = BGT.COMPANION_REGISTRY || [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if ((c.games || []).some(function (x) {
        return g === String(x).toLowerCase() || g.indexOf(String(x).toLowerCase()) !== -1;
      })) return c;
      if (g.indexOf(c.name.toLowerCase()) !== -1) return c;
    }
    return null;
  };
})();
