/* NizBot Pocket: what stands on a tile. SPDX-License-Identifier: GPL-3.0-or-later
   Only words and order, no screen and no storage. A name comes out of a file: the page sets it as text, never as HTML. */
window.NizbotWords = (() => {
  const END = /\.(gbc?|gba|nes|sms|md|gen|zip)$/i, TAG = /\s*(\([^()]*\)|\[[^\[\]]*\])/g;
  // "Moon_Garden, The (Europe) (Rev 1).gba" > "The Moon Garden". A name the player typed has no such ending and stays as typed.
  function title(name) {
    name = String(name); if (!END.test(name)) return name.trim() || "Game";
    const bare = name.replace(END, "").replace(/_/g, " "), t = bare.replace(TAG, "").replace(/\s+/g, " ").trim() || bare.trim();
    return t.replace(/^(.+?), (The|A|An)(?= - |$)/, "$2 $1") || "Game";
  }
  // two files with one title: each shows what tells them apart, "Moon Garden (Europe)"
  function titles(games, now = Date.now()) {
    const all = named(games), n = [...all.values()].map(x => x.toLowerCase());
    for (const g of games) { const x = all.get(g.id).toLowerCase(); if (n.indexOf(x) !== n.lastIndexOf(x) && g.added) all.set(g.id, title(g.name) + ", added " + stamp(g.added, now)); }
    return all;
  }
  const stamp = (at, now) => { const d = new Date(at), n = new Date(now), same = d.toDateString() === n.toDateString(); return d.toLocaleString("en-US", same ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  function named(games) {
    const t = games.map(g => title(g.name)), low = t.map(x => x.toLowerCase());
    return new Map(games.map((g, i) => {
      if (low.indexOf(low[i]) === low.lastIndexOf(low[i])) return [g.id, t[i]];
      const tags = END.test(g.name) ? g.name.replace(END, "").replace(/_/g, " ").match(TAG) : null; return [g.id, t[i] + (tags ? " " + tags.map(x => x.trim()).join(" ") : ` .${g.ext}`)];
    }));
  }
  const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;       // calendar days, not 24 hours: summer time does not shift them
  function played(at, now = Date.now()) {
    if (!at) return "Not played yet";
    const d = new Date(at), n = new Date(now), ago = day(n) - day(d);
    if (ago <= 0) return "Played today"; if (ago === 1) return d.getHours() >= 18 ? "Played last night" : "Played yesterday";
    if (ago < 7) return "Played on " + d.toLocaleDateString("en-US", { weekday: "long" });
    return "Played on " + d.toLocaleDateString("en-US", { month: "long", day: "numeric", ...(d.getFullYear() === n.getFullYear() ? {} : { year: "numeric" }) });
  }
  const hue = id => parseInt(String(id).slice(0, 6), 16) % 360 || 0;                    // the color of a tile without a picture: always the same for one game
  const KINDS = [[".gba", ["gba"]], [".gb and .gbc", ["gb", "gbc"]], [".nes", ["nes"]], [".sms", ["sms"]], [".md and .gen", ["md", "gen"]]];
  /* games as NizbotStore.games() gives them, last played first. now: the one to continue. rows: only those that hold something. */
  function shelves(games) {
    const now = games.find(g => g.played) || null, fresh = games.filter(g => !g.played).sort((a, b) => b.added - a.added).slice(0, 12);
    const kinds = KINDS.map(([name, e]) => ({ name, games: games.filter(g => e.includes(g.ext)) })).filter(r => r.games.length);
    // one kind only: its ending as a heading says nothing. Few games: one row, everything in it.
    if (games.length <= 6 || kinds.length === 1) return { now, rows: games.length ? [{ name: "Your games", games }] : [] };
    return { now, rows: [...(fresh.length ? [{ name: "Just added", games: fresh }] : []), ...kinds] };
  }
  return { title, titles, played, hue, shelves };
})();
