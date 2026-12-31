// ebikes-list.js : the ONE list of the e-bike page is its table. The road reads it from there; no name, weight or mile is typed a second time.
//   import { bikes } from './ebikes-list.js';   bikes(document.querySelector('table'))
//   -> [{ id, name, maker, model, link, pounds, weightText, low, high, upTo, rangeNote, rangeText, row }]   in the order of the table (= by weight, a bike without one last)
// "25-45 mi": low 25, high 45, upTo false. "up to 50 mi": low null, high 50, upTo true: the maker names no lower end, so the road may not draw one as if it were his.
// "up to 120 mi with both batteries": rangeNote 'with both batteries'. It belongs beside the number wherever the number is said, on the road too: without it the claim is another one.
// Throws, with the name of the bike, when a cell does not read like that: then the page shows its table and no road, never a road with a wrong number.
export function bikes(table) {
  const out = [...table.querySelectorAll('tbody tr')].map(row => {
    const a = row.querySelector('th a'), name = a?.textContent.trim(), cell = n => row.querySelector(`td[data-col="${n}"]`)?.textContent.trim() ?? '', bad = w => { throw new Error(`${name ?? row.id}: ${w}`); };
    if (!name || !row.id) bad('no name or no id');
    const weightText = cell('Weight'), rangeText = cell("Range, maker's claim"), p = /^(?:(\d+) lb\b|not stated)/.exec(weightText), r = /^(?:(up to) |(\d+)-)(\d+) mi(?: (\D.*))?$/.exec(rangeText);
    if (!p) bad(`weight "${weightText}"`); if (!r) bad(`range "${rangeText}"`);
    const low = r[2] ? +r[2] : null, high = +r[3]; if (low !== null && low >= high || high > 300) bad(`range "${rangeText}"`);
    const [maker, ...m] = name.split(' ');
    return { id: row.id, name, maker, model: m.join(' ').replace(/ \(.*\)$/, ''), link: a.href, pounds: p[1] ? +p[1] : null, weightText, low, high, upTo: !!r[1], rangeNote: r[4] ?? '', rangeText, row };
  });
  if (!out.length) throw new Error('no rows');
  out.forEach((b, i) => { if (i && (b.pounds ?? 1e9) < (out[i - 1].pounds ?? 1e9)) throw new Error(`${b.name}: not in the order of weight`); });
  return out;
}
// how many still roll at a mile, if the makers are right: exactly at the claimed end one still rolls
export const rolling = (list, mile) => list.filter(b => b.high >= mile);
