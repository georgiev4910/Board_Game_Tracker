# Companions (Board Game Tracker 4.0)

Each companion lives in `companions/{id}/` and is opened **inside** the main app (not a separate site).

## Add a new companion

1. Create folder `companions/mygame/`
2. Put `index.html` with the tool UI and rules logic
3. Optional: `data.js` — expansions, card lists, tables (easy to edit)
4. Register in `js/companions/registry.js`:

```js
{
  id: 'mygame',
  name: 'My Game',
  short: 'Short label',
  tone: 'forest',
  accent: '#22c55e',
  path: './companions/mygame/index.html',
  games: ['Exact Game Name In Tracker'],
  icon: './icons/game-mygame.svg'
}
```

5. Link game names in the tracker library to match `games: []`.

When opened from the tracker, the page loads with `?embed=1` and hides its own top chrome — the parent shell provides Back + Log.
