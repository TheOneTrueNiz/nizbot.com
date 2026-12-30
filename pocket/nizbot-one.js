/* One game, one window. Two windows with the same game would each write their own save over the other's, and the one put away last would win (found by Gemini, 12-30).
   So the window that begins last has the game: the one before it keeps save and place once more, lets go, and says so. Nobody is asked.
   wants   a word to the other windows: who holds this game, please keep it and let go
   lock    held while a game is played; the browser takes it back when a window ends, however it ends
   owner   who may write. Looked at before every writing, for a window that slept through all this in the background: it wakes with old data and must not write it */
window.NizbotOne = (() => {
  const me = Math.random().toString(36).slice(2), WANTS = "nizbot-wants", owner = id => "nizbot-owner-" + id, lock = id => "nizbot-game-" + id, L = navigator.locks, wait = ms => new Promise(r => setTimeout(r, ms));
  const get = k => { try { return localStorage.getItem(k); } catch (x) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (x) { } };
  let id = null, free = null, lost = null;                                             // the game of this window, how to let go of it, and whom to tell
  const mine = () => { const o = id && get(owner(id)); return !o || o === me; };       // nothing written down, or nothing readable: as it was before
  const hold = (name, how) => new Promise(done => { L.request(name, how, l => { if (!l) return done(null); return new Promise(go => done(go)); }).then(() => 0, () => { done(null); if (id && name === lock(id) && !mine()) gone(); }); });
  const ask = to => { put(WANTS, `${to} ${me} ${Date.now()}`); };
  /* waits until the other one has let go; asleep or stuck: after three seconds it is taken. Gives a function that lets go */
  async function take(game) {
    let go = null; if (L) { go = await hold(lock(game), { ifAvailable: true }); if (!go) { ask(game); const c = new AbortController(), t = setTimeout(() => c.abort(), 3000); go = await hold(lock(game), { signal: c.signal }); clearTimeout(t); } }
    put(owner(game), me); if (L && !go) go = await hold(lock(game), { steal: true }); if (!L) { ask(game); await wait(400); } return go || (() => { });
  }
  function gone(kept) { const f = lost; lost = null; if (f) f(kept); }
  addEventListener("storage", e => { if (e.key !== WANTS || !e.newValue || !id) return; const [game, who] = e.newValue.split(" "); if (who !== me && (game === id || game === "*")) gone(mine()); });
  return {
    mine,
    /* before the save is read. tell(may): the game is wanted elsewhere; may: this window still owns it and writes once more, then calls letGo */
    async begin(game, tell) { const go = await take(game); id = game; free = go; lost = tell; },
    letGo() { const f = free; free = null; lost = null; if (f) f(); },
    /* the shelf changes a save by hand (deletes it): whoever plays that game lets go first */
    async clear(game) { (await take(game))(); },
    /* a copy of saves is brought back: every game that is being played anywhere */
    async clearAll() { if (!L || !L.query) { ask("*"); return wait(400); } const held = async () => (await L.query()).held.map(l => l.name).filter(n => n.startsWith("nizbot-game-")).map(n => n.slice(12)); for (const g of await held()) (await take(g))(); }
  };
})();
