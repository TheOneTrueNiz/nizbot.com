// One question above the e-bikes: how much must it carry. Nothing is sent, nothing is kept.
(() => {
  const f = document.querySelector(".ask3"), all = [...document.querySelectorAll(".mow[data-max]")]; if (!f || !all.length) return; f.hidden = false;
  const look = () => {
    const want = +new FormData(f).get("all"); let left = 0;
    for (const m of all) { const no = want > +m.dataset.max, rider = !no && !!m.dataset.rider && want > +m.dataset.rider, p = m.querySelector(".why-not");
      m.classList.toggle("no", no); p.hidden = !no && !rider; p.textContent = no ? (m.dataset.two ? `Not this one. The maker gives two limits, and we go by the lower one: ${m.dataset.max} pounds.` : `Not this one. Its limit is ${m.dataset.max} pounds.`) : rider ? `Only if the rider weighs ${m.dataset.rider} pounds or less.` : ""; left += !no; }
    document.querySelector(".askfirst.out").hidden = left === all.length; f.querySelector("button").hidden = !want;
    f.querySelector(".left").textContent = want ? `${left} of ${all.length} can carry it, by the companies\u2019 own numbers.` : "";
  };
  f.addEventListener("change", look); f.addEventListener("reset", () => setTimeout(look)); look();
})();
