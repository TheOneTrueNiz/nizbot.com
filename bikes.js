// Two questions above the eleven e-bikes. Nothing is sent, nothing is kept.
(() => {
  const f = document.querySelector(".ask3"), all = [...document.querySelectorAll(".mow")]; if (!f || !all.length) return; f.hidden = false;
  const look = () => {
    const d = new FormData(f), lift = d.get("lift"), fold = d.get("fold"); let left = 0;
    for (const m of all) { const no = []; if (+lift && +m.dataset.lb > +lift) no.push(`It weighs ${m.dataset.lb} pounds.`); if (fold === "yes" && m.dataset.folds !== "yes") no.push("It doesn\u2019t fold.");
      const p = m.querySelector(".why-not"); m.classList.toggle("no", !!no.length); p.hidden = !no.length; p.textContent = no.length ? "Not this one. " + no.join(" ") : ""; left += !no.length; }
    f.querySelector("button").hidden = !(lift || fold); f.querySelector(".left").textContent = lift || fold ? (left === 1 ? "Only one is left." : `${left} of 11 are left.`) : "";
  };
  f.addEventListener("change", look); f.addEventListener("reset", () => setTimeout(look)); look();
})();
