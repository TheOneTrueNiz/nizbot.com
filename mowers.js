// Three questions above the eight mowers. Nothing is sent, nothing is kept. What a company does not say never counts as "fits".
(() => {
  const f = document.querySelector(".ask3"), all = [...document.querySelectorAll(".mow")]; if (!f || !all.length) return; f.hidden = false;
  const look = () => {
    const d = new FormData(f), size = +d.get("size"), steep = +d.get("steep"), grass = d.get("grass"); let left = 0;
    for (const m of all) { const no = [], open = [];
      if (size && +m.dataset.acres < size) no.push(`up to ${{ "0.125": "1/8", "0.25": "1/4", "0.5": "1/2" }[m.dataset.acres] || m.dataset.acres} acre`);
      if (steep && +m.dataset.slope < steep) no.push(`slopes up to ${m.dataset.slope} percent`);
      if (grass && grass !== "other") m.dataset.bad.split(" ").includes(grass) ? no.push("not for this grass") : open.push("grass: ask first");
      const p = m.querySelector(".why-not"); m.classList.toggle("no", !!no.length); p.hidden = !no.length && !open.length; p.textContent = no.length ? "Not this one. The company says " + no.join(" and ") + "." : open.length ? "Could fit. The company says nothing about your grass, so ask first." : ""; left += !no.length; }
    f.querySelector(".left").textContent = size || steep || grass ? (left ? `${left} of 8 left.` : "None of the eight fits.") : "";
  };
  f.addEventListener("change", look); f.addEventListener("reset", () => setTimeout(look)); look();
})();
