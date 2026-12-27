/* NizBot Pocket: three looks for the picture: Plain, Lines, CRT. SPDX-License-Identifier: GPL-3.0-or-later
   Drawn by Lens as plain sums, written for the graphics chip by Plex. It only paints: the game, its saves and its speed know nothing of it. */
"use strict";
window.NizbotLooks = (() => {
  const HEAD = `
#if defined(VERTEX)
attribute vec4 VertexCoord; attribute vec4 TexCoord; varying vec2 at; uniform mat4 MVPMatrix;
void main() { gl_Position = MVPMatrix * VertexCoord; at = TexCoord.xy; }
#elif defined(FRAGMENT)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 at; uniform sampler2D Texture; uniform vec2 TextureSize; uniform vec2 InputSize; uniform vec2 OutputSize;
vec3 light(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 paint(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 dot_(vec2 i) { return light(texture2D(Texture, (clamp(i, vec2(0.), InputSize - 1.) + .5) / TextureSize).rgb); }`;
  // every game dot flat, only the seam between two mixed over one dot of the screen
  const EVEN = `
vec3 even(vec2 p) {
  vec2 q = p - .5, i = floor(q), t = clamp((q - i - .5) * OutputSize / InputSize + .5, 0., 1.);
  return mix(mix(dot_(i), dot_(i + vec2(1., 0.)), t.x), mix(dot_(i + vec2(0., 1.)), dot_(i + 1.), t.x), t.y);
}`;
  const PLAIN = `${HEAD}${EVEN}
void main() { gl_FragColor = vec4(paint(even(at * TextureSize)), 1.); }
#endif
`;
  // 0.9177 is the mean of the line over one game line: what the line takes, the rest gives back
  const LINES = `${HEAD}${EVEN}
void main() {
  vec2 p = at * TextureSize; float f = clamp((abs(fract(p.y) - .5) * 2. - .35) / .65, 0., 1.);
  gl_FragColor = vec4(paint(even(p) * (1. - .38 * f * f) / .9177), 1.);
}
#endif
`;
  // soft sideways, a bright line fatter than a dark one, fine color stripes one screen dot wide
  const CRT = `${HEAD}
vec3 row(vec2 p, float y) {
  float x = floor(p.x), a = p.x - x - .5; vec3 w = exp(-pow((vec3(a) + vec3(1., 0., -1.)) / .42, vec3(2.)));
  return (dot_(vec2(x - 1., y)) * w.x + dot_(vec2(x, y)) * w.y + dot_(vec2(x + 1., y)) * w.z) / (w.x + w.y + w.z);
}
void main() {
  vec2 p = at * TextureSize; float y = floor(p.y); vec3 c = vec3(0.);
  for (int o = -1; o < 2; o++) {
    float r = y + float(o); vec3 h = row(p, r); float s = .30 + .16 * max(h.r, max(h.g, h.b)), d = (p.y - r - .5) / s;
    c += h * exp(-d * d) / (s * 1.6780);                 // every line gives back its own light: 1.7725 (the bell) times .9467 (the stripes)
  }
  float k = mod(floor(p.x / InputSize.x * OutputSize.x), 3.);
  c *= k < .5 ? vec3(1.12, .86, .86) : k < 1.5 ? vec3(.86, 1.12, .86) : vec3(.86, .86, 1.12);
  gl_FragColor = vec4(paint(c), 1.);
}
#endif
`;
  const one = (name, code) => ({ shader: { type: "text", value: `shaders = "1"\nshader0 = "${name}.glsl"\nfilter_linear0 = "false"\n` }, resources: [{ name: `${name}.glsl`, type: "text", value: code }] });
  return {
    ALL: { Plain: one("nizbot-plain", PLAIN), Lines: one("nizbot-lines", LINES), CRT: one("nizbot-crt", CRT) },      // the names stand in the menu
    // Lines and CRT need three screen dots for one line of the game, else they make patterns: then it is Plain.
    // A phone that cannot keep the game at speed with a look goes back to the simple picture by itself, and remembers it for this kind of game.
    use(emu, sys, want, tell) {
      const p = emu.elements.parent, key = "nizbot-slow-" + sys, slow = to => { try { if (to) localStorage.setItem(key, to); return (localStorage.getItem(key) || "").split(" "); } catch (x) { return to ? to.split(" ") : []; } };
      let now, given = slow(), low = 0;
      const go = () => {
        const n = parseFloat(getComputedStyle(p).getPropertyValue("--lines")) || 160, dots = devicePixelRatio || 1;
        let to = emu.canvas.getBoundingClientRect().height * dots / n >= 3 ? want : "Plain";
        if (given.includes(to)) to = given.includes("Plain") ? "Disabled" : "Plain";
        p.style.setProperty("--fine", Math.min(4, dots)); p.classList.toggle("nizbot-fine", dots > 1 && to !== "Disabled");
        if (now !== to) emu.changeSettingOption("shader", now = to);
      };
      go(); addEventListener("resize", () => setTimeout(go, 400));
      const g = emu.gameManager; let f = 0, t = 0;
      const look = setInterval(() => {
        const a = g.getFrameNum(), b = performance.now(), rate = (a - f) / (b - t) * 1000, still = document.hidden || emu.paused || emu.isSlowMotion || b - t > 1500; f = a; t = b;
        if (still || now === "Disabled") { low = 0; return; }
        low = rate < 47 ? low + 1 : 0;                                              // not 52: European games run at 50 by nature
        if (low < 4) return;                                                        // four seconds in a row, none of them paused, hidden or slowed by hand
        low = 0; given = slow([...given.filter(Boolean), now].join(" ")); if (now !== "Plain") tell("This look is too much for this phone here. The game keeps its speed with the plain picture."); go();
      }, 1000);
      return () => clearInterval(look);
    },
    again() { try { for (const k of Object.keys(localStorage)) if (k.startsWith("nizbot-slow-")) localStorage.removeItem(k); } catch (x) { } }      // chosen anew: try anew
  };
})();
