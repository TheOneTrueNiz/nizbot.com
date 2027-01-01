// Two questions above the eight robot vacuums. Nothing is sent, nothing is kept. No test found never counts as a fit.
(() => {
  const f = document.querySelector(".ask3"), all = [...document.querySelectorAll(".mow[data-h]")]; if (!f || !all.length) return; f.hidden = false;
  const look = () => {
    const d = new FormData(f), gap = +d.get("gap"), pet = d.get("pet"); let fit = 0, tight = 0, untested = 0;
    for (const m of all) { const h = +m.dataset.h, no = [], but = []; let t = false, u = false;
      if (gap && gap < h) no.push(`It needs ${h.toFixed(2)} inches.`); else if (gap && gap - h < +m.dataset.room) { t = true; but.push("Tight. Measure twice."); }
      if (pet === "yes" && m.dataset.hair === "wraps") no.push("In a test, long hair stayed on its brush."); else if (pet === "yes" && m.dataset.hair === "none") { u = true; but.push("We found no hair test. Ask."); }
      const p = m.querySelector(".why-not"); m.classList.toggle("no", !!no.length); m.classList.toggle("but", !no.length && !!but.length); p.hidden = !no.length && !but.length; p.textContent = no.length ? "Not this one. " + no.join(" ") : but.join(" ");
      if (!no.length) t ? tight++ : u ? untested++ : fit++; }
    f.querySelector("button").hidden = !(gap || pet);
    const picks = [...document.querySelectorAll("#picks .mow")];      // a pick whose own card drops out is no pick for this house
    for (const x of picks) x.hidden = document.querySelector(x.querySelector("a.go").hash).classList.contains("no");
    const box = document.querySelector("#picks"); if (box) { const left = picks.filter((x) => !x.hidden).length; box.hidden = picks.length > 0 && !left; box.querySelector("h2").textContent = left === 1 ? "The one we\u2019d look at first" : "Two we\u2019d look at first"; }
    f.querySelector(".left").textContent = !(gap || pet) ? "" : !fit && !tight ? "None of the eight fits. A low couch and a pet: we found none that does both." : `${fit === 8 ? "All eight fit." : fit ? fit + (fit === 1 ? " of 8 fits." : " of 8 fit.") : "None of the eight fits for sure."}${tight ? ` ${tight} more ${tight === 1 ? "is" : "are"} tight.` : ""}${untested ? " For one more, we found no hair test." : ""}`;
  };
  f.addEventListener("change", look); f.addEventListener("reset", () => setTimeout(look)); look();
})();
