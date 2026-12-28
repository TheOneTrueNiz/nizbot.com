/* NizBot Pocket: keeps the last moment of a running game, so "Continue" goes on where you stopped. SPDX-License-Identifier: GPL-3.0-or-later
   A phone may end a page at any time once it is out of sight, and says so only once: when it is hidden. So the moment is taken right
   there, and every 30 seconds while you play, in case nothing is said at all.
   quiet: for so many ms nothing is written. Give 60000 when goOn gave 0: else a kept moment that did not load this once would be
   overwritten by the start of the game, and be gone. */
window.NizbotKeep = (emu, game, { store = NizbotStore, quiet = 0 } = {}) => {
  const m = emu.gameManager; let busy = null, again = false, picture = null, looking = false, over = false, last = Date.now(); const since = Date.now() + quiet;
  async function write() {
    do {
      again = false;
      // the game's own save and the state are read in one go, and nothing newer is read until both are stored: they always belong together
      m.functions.saveSaveFiles(); const state = m.getState();
      await new Promise(r => m.FS.syncfs(false, r)); await store.leave(game, state, picture); last = Date.now();
    } while (again);
  }
  const now = () => { if (over || Date.now() < since || !m.supportsStates()) return Promise.resolve(); if (busy) { again = true; return busy; } return busy = write().catch(x => console.warn("NizBot Pocket: the last moment was not kept.", x)).finally(() => { busy = null; }); };
  const runs = () => !document.hidden && !emu.paused;
  async function look() {                                                              // the picture for the tile; it comes only from a running game
    if (looking || !runs()) return; looking = true;
    const p = await Promise.race([m.screenshot(), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); looking = false; if (p) picture = p;
  }
  const hidden = () => { if (document.hidden) now(); }, first = setTimeout(look, 4e3);
  const tick = setInterval(async () => { if (runs() && Date.now() - last > 25e3) { await look(); now(); } }, 5e3);
  document.addEventListener("visibilitychange", hidden); addEventListener("pagehide", now);
  // leaving: the moment first, just as it was at the tap; the picture for the tile after it, it can be missed
  return { now, async stop() { await now(); await look(); if (picture) await store.leave(game, null, picture).catch(() => { }); over = true; clearInterval(tick); clearTimeout(first); document.removeEventListener("visibilitychange", hidden); removeEventListener("pagehide", now); } };
};
/* Goes on at a kept moment. A core says "fine" to the order in any case, may carry it out some pictures later, and in the first second not at
   all (measured: SMS Plus GX). So this looks for itself: of the bytes in which the game as it began and the kept moment differ, clearly more
   must be the kept ones; half a second first, because a game still starting up can grow like the kept moment by itself. At most four orders, so that a game that is already running on is never pulled back again and again.
   Gives which order took hold, 0 = none could be seen to. */
NizbotKeep.goOn = async (emu, state) => {
  const m = emu.gameManager, wait = ms => new Promise(r => setTimeout(r, ms)), from = m.getFrameNum(), until = Date.now() + 1e4;
  while (m.getFrameNum() - from < 30 && Date.now() < until) await wait(16);
  for (let order = 1; order <= 4; order++) {
    const before = m.getState(); m.loadState(state); if (before.length !== state.length) return 0;
    for (let look = 0; look < 6; look++) {
      await wait(100); const now = m.getState(); let kept = 0, start = 0;
      for (let i = 0; i < state.length; i++) if (before[i] !== state[i]) { if (now[i] === state[i]) kept++; else if (now[i] === before[i]) start++; }
      if (kept > 3 * start || !(kept + start)) return order;
    }
  }
  return 0;
};
