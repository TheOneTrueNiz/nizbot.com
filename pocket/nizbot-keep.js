/* NizBot Pocket: keeps the last moment of a running game, so "Continue" goes on where you stopped. SPDX-License-Identifier: GPL-3.0-or-later
   A phone may end a page at any time once it is out of sight, and says so only once: when it is hidden. So the moment is taken right
   there, after five seconds and then every 30 while you play, in case nothing is said at all.
   quiet: for so many ms no moment is written, only the cartridge's own save. Give 60000 when goOn gave 0: else a kept moment that did not load this once would be
   overwritten by the start of the game, and be gone. */
window.NizbotKeep = (emu, game, { store = NizbotStore, quiet = 0 } = {}) => {
  const m = emu.gameManager; let busy = null, again = false, picture = null, looking = false, over = false, going = false, owed = false, last = Date.now();      // owed: only the cartridge's save was written, the moment comes when the quiet time is over
  const since = Date.now() + quiet;
  async function write() {
    do {
      again = false;
      // the game's own save and the state are read in one go, and nothing newer is read until both are stored: they always belong together
      const can = m.supportsStates(), early = Date.now() < since; if (!going) m.functions.saveSaveFiles(); let state = can ? m.getState() : null;
      // leaving: the moment is the one of the tap. Then 24 pictures go by: mGBA hands out a save only some 15 pictures after the game last wrote (measured by Plumb)
      if (going) { const n = m.getFrameNum(), end = Date.now() + 2500; while (!emu.paused && Date.now() < end && m.getFrameNum() - n < 24) await new Promise(r => setTimeout(r, 16)); m.functions.saveSaveFiles(); }
      await new Promise(r => m.FS.syncfs(false, r)); if (state && early && await store.moment(game)) state = null;      // quiet: the older moment is still good, it stays. If the save has moved on, it is not, and this one counts
      if (state) await store.leave(game, state, picture); owed = !state && can; last = Date.now();
    } while (again);
  }
  const now = () => { if (over) return Promise.resolve(); if (busy) { again = true; return busy; } return busy = write().catch(x => console.warn("NizBot Pocket: the last moment was not kept.", x)).finally(() => { busy = null; }); };
  const runs = () => !document.hidden && !emu.paused;
  async function look() {                                                              // the picture for the tile; it comes only from a running game
    if (looking || !runs()) return; looking = true;
    const p = await Promise.race([m.screenshot(), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); looking = false; if (p) picture = p;
  }
  const hidden = () => { if (document.hidden) now(); }, first = setTimeout(async () => { if (runs()) { await look(); now(); } }, 5e3);
  const tick = setInterval(async () => { if (runs() && (Date.now() - last > 25e3 || owed && Date.now() >= since)) { await look(); now(); } }, 5e3);
  document.addEventListener("visibilitychange", hidden); addEventListener("pagehide", now);
  // save and moment belong together: once both are stored for the last time, the player's own save on closing the page must not follow
  const seal = () => { m.functions.saveSaveFiles = m.saveSaveFiles = () => {}; m.FS.syncfs = (into, done) => { (done || into)(null); }; };
  // leaving: the moment first, just as it was at the tap; the picture for the tile after it, it can be missed
  return { now, async stop() { going = true; await now(); if (m.supportsStates()) seal(); await look(); if (picture) await store.leave(game, null, picture).catch(() => { }); over = true; clearInterval(tick); clearTimeout(first); document.removeEventListener("visibilitychange", hidden); removeEventListener("pagehide", now); } };
};
/* Goes on at a kept moment. A core says "fine" to the order in any case, may carry it out some pictures later, and in the first second not at
   all (measured: SMS Plus GX). So this looks for itself, picture by picture: in how many bytes is the game another than the kept moment? When the
   order takes hold that number falls at once to less than half. Half a second first, because a game still starting up can grow like the kept
   moment by itself. At most four orders. Start and moment nearly the same (under 512 bytes, mostly counters): it may not be
   seen, and there is little to lose, so two orders are enough and count as done.
   Gives which order took hold, 0 = none could be seen to. */
NizbotKeep.goOn = async (emu, state) => {
  const m = emu.gameManager, wait = ms => new Promise(r => setTimeout(r, ms)), from = m.getFrameNum(), until = Date.now() + 1e4;
  while (m.getFrameNum() - from < 30 && Date.now() < until) await wait(16);
  const apart = now => { let n = 0; for (let i = 0; i < state.length; i++) if (now[i] !== state[i]) n++; return n; };
  for (let order = 1; order <= 4; order++) {
    const before = m.getState(); if (before.length !== state.length) return 0;
    const far = apart(before), end = Date.now() + 600; m.loadState(state); if (!far) return order; 
    while (Date.now() < end) { await wait(16); if (apart(m.getState()) * 2 < far) return order; }
    if (far < 512 && far * 20 < state.length && order === 2) return order;
  }
  return 0;
};
