// Three questions above the eight mowers. Nothing is sent, nothing is kept. What a company does not say never counts as "fits".
(() => {
  const f = document.querySelector(".ask3"), all = [...document.querySelectorAll(".mow")]; if (!f || !all.length) return; f.hidden = false;
  const look = () => {
    const d = new FormData(f), size = +d.get("size"), steep = +d.get("steep"), grass = d.get("grass"); let left = 0, asks = 0;
    for (const m of all) { const no = [], open = [];
      if (size && !m.dataset.acres) open.push("size");
      else if (size && +m.dataset.acres < size) no.push(`up to ${{ "0.125": "1/8", "0.25": "1/4", "0.5": "1/2" }[m.dataset.acres] || m.dataset.acres} acre`);
      if (steep && +m.dataset.slope < steep) no.push(`slopes up to ${m.dataset.slope} percent`);
      if (grass && grass !== "other") m.dataset.bad.split(" ").includes(grass) ? no.push("not for this grass") : open.push("grass");
      const p = m.querySelector(".why-not"); m.classList.toggle("no", !!no.length); m.classList.toggle("but", !no.length && !!open.length); p.hidden = !no.length && !open.length; p.textContent = no.length ? "Not this one. The company says " + no.join(" and ") + "." : open.length ? open.map((o) => o === "size" ? "The company doesn\u2019t say how big a yard it\u2019s made for." : "The company says nothing about your grass, so ask first.").join(" ") : ""; left += !no.length && !open.length; asks += !no.length && !!open.length; }
    const q = document.querySelector(".askfirst"); q.hidden = !asks; q.textContent = asks === 1 ? "Ask this one first:" : "Ask these first:"; document.querySelector(".askfirst.out").hidden = !all.some((m) => m.classList.contains("no"));
    f.querySelector("button").hidden = !(size || steep || grass);
    f.querySelector(".left").textContent = size || steep || grass ? `${left ? left + (left === 1 ? " of 8 fits" : " of 8 fit") : "None of the eight fits"} by the companies\u2019 own numbers.${asks ? ` Ask about ${asks} more.` : ""}` : "";
  };
  f.addEventListener("change", look); f.addEventListener("reset", () => setTimeout(look)); look();
})();
