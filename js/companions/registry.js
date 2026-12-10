/* Board Game Tracker 4.0 — Companion registry
 * To add a new companion:
 * 1. Create folder companions/{id}/index.html (UI + rules logic)
 * 2. Optional: companions/{id}/data.js for expansions / tables you want to edit often
 * 3. Register below in BGT.COMPANION_REGISTRY
 */
(function () {
  const BGT = window.BGT || (window.BGT = {});

  /** @type {Array<{
   *  id: string,
   *  name: string,
   *  short: string,
   *  tone: string,
   *  accent: string,
   *  path: string,
   *  games: string[],
   *  icon?: string
   * }>} */
  BGT.COMPANION_REGISTRY = [
    {
      id: 'everdell',
      name: 'Everdell',
      short: 'Гора · точки',
      tone: 'forest',
      accent: '#16a34a',
      path: './companions/everdell/index.html',
      games: ['Everdell', 'Everdell Pearlbrook', 'Everdell Spirecrest', 'Everdell Newleaf'],
      icon: './icons/game-everdell.svg'
    },
    {
      id: 'heat',
      name: 'Heat',
      short: 'Състезание',
      tone: 'fire',
      accent: '#ef4444',
      path: './companions/heat/index.html',
      games: ['Heat', 'Heat: Pedal to the Metal'],
      icon: './icons/game-heat.svg'
    },
    {
      id: 'carcassonne',
      name: 'Carcassonne',
      short: 'Плочи · мийпъли',
      tone: 'sun',
      accent: '#eab308',
      path: './companions/carcassonne/index.html',
      games: ['Carcassonne'],
      icon: './icons/game-carc.svg'
    },
    {
      id: 'skyteam',
      name: 'Sky Team',
      short: 'Писти · полети',
      tone: 'sky',
      accent: '#0ea5e9',
      path: './companions/skyteam/index.html',
      games: ['Sky Team'],
      icon: './icons/game-sky.svg'
    },
    {
      id: 'castles',
      name: 'Castles of Burgundy',
      short: 'Зарове',
      tone: 'ruby',
      accent: '#e11d48',
      path: './companions/castles/index.html',
      games: ['The Castles of Burgundy', 'Castles of Burgundy'],
      icon: './icons/game-castle.svg'
    },
    {
      id: 'spirit_island',
      name: 'Spirit Island',
      short: 'Духове · експанжъни',
      tone: 'teal',
      accent: '#14b8a6',
      path: './companions/spirit_island/index.html',
      games: ['Spirit Island'],
      icon: './icons/game-spirit.svg'
    }
  ];

  /* Legacy alias used by older 3.x code */
  BGT.COMPANIONS = BGT.COMPANION_REGISTRY.map(function (c) {
    return {
      id: c.id,
      name: c.name,
      file: c.path,
      tone: c.tone,
      games: c.games,
      icon: c.icon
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
      if ((c.games || []).some(function (x) { return g === String(x).toLowerCase() || g.indexOf(String(x).toLowerCase()) !== -1; })) {
        return c;
      }
      if (g.indexOf(c.id.replace('_', ' ')) !== -1 || g.indexOf(c.name.toLowerCase()) !== -1) return c;
    }
    return null;
  };
})();
