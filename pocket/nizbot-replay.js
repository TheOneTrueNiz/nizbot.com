/* NizBot Pocket: notes which keys were pressed at which picture, so that we can watch somebody's game again and see where it is hard.
   SPDX-License-Identifier: GPL-3.0-or-later
   Only for the builds of our own game named in BUILDS, only after a yes before every single game, only from switching on. It stays on this phone
   until the player gives it away. Nothing about the player, the phone or the time is in it, and it is not part of "Save a copy". */
window.NizbotReplay = (() => {
  const BUILDS = ["ef446af26948f7a04d0061d1deb91edae72c437c6281fc5c84ca820dcc2746fb"];                                                                   // SHA-256 of the cartridges it may be asked for; empty: never asked
  const ENGINE = "mgba-1d9dbb1 emulatorjs-4.2.3", KEYS = { 0: "B", 2: "SELECT", 3: "START", 4: "UP", 5: "DOWN", 6: "LEFT", 7: "RIGHT", 8: "A" };
  const HOUR = 215019, MOST = 1e6, EVERY = 600, PLACE = "nizbot-run";
  const hex = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("");
  const kept = () => { try { return JSON.parse(localStorage.getItem(PLACE)); } catch (x) { return null; } };
  const drop = id => { try { const r = kept(); if (!id || r && r.id === id) localStorage.removeItem(PLACE); } catch (x) { } };
  /* May it be asked? Gives the cartridge's sum, or null: another game, no secure page, or a kept place, for a game that goes on cannot be watched again. */
  const may = async (data, moment) => { if (!BUILDS.length || moment || !crypto.subtle) return null; const sum = await hex(data); return BUILDS.includes(sum) ? sum : null; };

  function start(emu, id, sum, save) {
    const m = emu.gameManager, list = [], sums = [], held = new Set(), press = m.simulateInput.bind(m), shot = m.screenshot.bind(m); let size = 400, over = null, next = EVERY, busy = false, line = Promise.resolve();
    const b64 = b => { let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }, began = save && save.length && save.length <= 32768 ? `save ${save.length} ${b64(save)}` : "save none"; size += began.length;
    // two photographs at the same moment would share one file: one after the other
    m.screenshot = () => line = line.catch(() => { }).then(() => Promise.race([shot(), new Promise((_, n) => setTimeout(() => n(new Error("no picture")), 1500))]));
    async function look() {                                                            // the sum of the picture on the screen, in the machine's own 32 steps
      const png = await m.screenshot(), p = await createImageBitmap(new Blob([png], { type: "image/png" }), { colorSpaceConversion: "none" }), c = document.createElement("canvas"); c.width = 160; c.height = 144; if (p.width !== 160 || p.height !== 144) throw new Error("another size");
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(p, 0, 0); const d = x.getImageData(0, 0, 160, 144).data, o = new Uint8Array(69120); for (let i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i] >> 3; o[j++] = d[i + 1] >> 3; o[j++] = d[i + 2] >> 3; } return hex(o);
    }
    function write(why, last) {                                                        // last: [picture, sum]; what came later is left out
      const s = [...sums.filter(x => x[0] < last[0]), last], l = list.filter(x => x[0] < last[0]);
      const text = ["NIZBOT-KEYS 1", "game " + sum, `engine ${ENGINE} pocket-${window.NizbotTouch.version}`, "began switch-on", began, "ended " + why, "pictures " + last[0], ...s.map(x => `sum ${x[0]} ${x[1]}`), "changes " + l.length, ...l.map(x => `${x[0]} ${x[1]}`), "END", ""].join("\n");
      localStorage.setItem(PLACE, JSON.stringify({ id, text, pictures: last[0], fresh: true }));
    }
    const fail = x => { console.warn("NizBot Pocket: the keys are not noted anymore.", x); undo(); over = over || Promise.resolve(); drop(); sign.remove(); };      // the game goes on, the noting is gone
    const back = []; const hook = (o, name, f) => { const was = o[name], own = Object.hasOwn(o, name); if (typeof was !== "function") return; o[name] = f(was); back.push(() => { if (own) o[name] = was; else delete o[name]; }); };
    const undo = () => { clearInterval(tick); for (const f of back.splice(0)) f(); m.screenshot = shot; };
    hook(m, "simulateInput", () => (player, key, value) => {
      try {
        const name = KEYS[key]; if (key === 28 && value) end("rewind");
        if (name && !over && player === 0) {
          const n = m.getFrameNum(), down = value ? 1 : 0; if (down) held.add(name); else held.delete(name);
          const now = [...held].sort().join("+") || "-", at = list.at(-1);
          // the engine looks at the keys once a picture: only what is held at its end counts, and a tap that goes down and up within one it never sees (measured, all five kinds of game)
          if (at && at[0] === n) { at[1] = now; size += now.length; } else if (!at || at[1] !== now) { list.push([n, now]); size += 12 + now.length; }
        }
      } catch (x) { fail(x); }
      return press(player, key, value);
    });
    for (const [o, name, why] of [[m, "loadState", "state"], [m, "quickLoad", "state"], [m, "restart", "state"], [m, "setCheat", "state"], [m, "toggleRewind", "rewind"]]) hook(o, name, was => (...a) => { if (name !== "toggleRewind" || a[0]) end(why); return was.apply(o, a); });
    const tick = setInterval(async () => {
      try {
        const n = m.getFrameNum(); if (n >= HOUR || size > MOST - 2000) return void end("cap"); if (busy || emu.paused || n < next) return;
        const at = Math.floor(n / EVERY) * EVERY; next = at + EVERY; if (n - at > 4) return;      // too late for this one: left out, the game never waits
        busy = true; const s = await look().catch(() => null); busy = false; if (!s || over || m.getFrameNum() - at > 60) return;
        sums.push([at, s]); size += 80; if (sums.length % (size < 2e5 ? 1 : 6) === 0) write("player", [at, s]);      // should the phone end the page: good up to here
      } catch (x) { fail(x); }
    }, 25);
    const sign = document.createElement("button"); sign.id = "noting"; sign.type = "button"; sign.setAttribute("aria-label", "Your keys are being noted. Tap to stop."); sign.onclick = () => end("stopped"); document.body.append(sign);
    function end(why) {                                                                // the first reason counts
      if (over) return over;
      const n = m.getFrameNum() + 1; sign.remove();
      return over = (async () => {
        try {
          if (n < 60) { drop(); return; }
          if (why === "state" || why === "rewind") { const l = sums.at(-1); if (l) write(why, l); else drop(); }      // the picture is another one already: good up to the last sum
          else { const s = await look(); write(why, [n, s]); }
        } catch (x) { const l = sums.at(-1); try { if (l) write(why, l); else drop(); } catch (y) { drop(); } } finally { undo(); }
      })();
    }
    return { end };
  }
  const file = () => { const r = kept(); return r && new File([r.text], "nizbot-run.keys", { type: "text/plain" }); }, seen = () => { const r = kept(); if (r) try { localStorage.setItem(PLACE, JSON.stringify({ ...r, fresh: false })); } catch (x) { } };
  return { any: BUILDS.length > 0, may, start, kept, drop, file, seen };
})();
