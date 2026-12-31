// The e-bike road (NizBot). Reads the table that stands on this page and draws each maker's range claim as a wet tire track.
// The table is the page; this is an addition: without WebGL2 or without script nothing is missing. No library, no request.
import { bikes as read, rolling } from './ebikes-list.js';
(() => {
  const box = document.getElementById('road'), body = document.querySelector('.guide table tbody');
  if (!box || !body) return;

  // ---- the one source: the page's own table, read by ebikes-list.js. A cell it cannot read = the table alone, never a road with a wrong number
  let bikes;
  try {
    bikes = read(body.closest('table')).map(b => ({ id: b.id, maker: b.maker, model: b.model, lo: b.low, hi: b.high, claim: `${b.upTo ? 'up to ' : b.low + ' to '}${b.high} mi${b.rangeNote ? ' ' + b.rangeNote : ''}`,
      weight: b.pounds ? b.pounds + ' lb' : 'weight not stated' }));
  } catch (e) { console.warn('road:', e.message); return; }
  const N = bikes.length;
  if (N < 2 || N > 16) return;                                 // 16 lanes is what the shader holds
  const FAR = Math.max(...bikes.map(b => b.hi)), STEP = 5;
  if (FAR > 120) return;                                       // the drawing ends at 120 miles; a longer claim must not run off it
  let mile = Math.min(55, FAR);

  const gl0 = document.createElement('canvas'), gl = gl0.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  // ---- words and handles
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  gl0.className = 'road-view'; gl0.setAttribute('aria-hidden', 'true');
  const stage = el('div', 'road-stage'), lamp = el('div', 'road-lamp'), at = el('p', 'road-at'), say = el('span', 'road-say'), list = el('ul', 'road-names');
  const num = el('b'), keys = el('span', 'road-keys'), less = el('button', '', 'Nearer'), more = el('button', '', 'Farther');
  for (const b of [less, more]) b.type = 'button';
  lamp.tabIndex = 0; for (const [k, v] of Object.entries({ role: 'slider', 'aria-label': 'The light on the road, in miles', 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': FAR })) lamp.setAttribute(k, v);
  keys.append(less, more); at.append(num, say); stage.append(gl0, lamp, at);
  const items = bikes.map(b => {
    const li = el('li'), a = el('a'), sw = el('canvas', 'road-tread'), t = el('span', 'road-text');
    a.href = '#m-' + b.id; sw.width = 56; sw.height = 60; sw.setAttribute('aria-hidden', 'true');
    t.append(el('span', 'road-maker', b.maker + ' '), el('span', 'road-model', b.model + ' '), el('span', 'road-claim', b.claim), el('span', 'road-price', b.weight)); a.append(sw, t); li.append(a); list.append(li); return li;
  });
  const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];

  // ---- shaders
  const HEAD = `#version 300 es
precision highp float;precision highp int;
#define N ${N}
uniform vec2 uSize;uniform float uYB,uYT,uK,uXC,uPitch,uLen,uTex,uTread,uTw;uniform vec3 uB[N];
float saw(float t){return abs(fract(t)-.5)*2.;}
float ed(float lo,float x,float g){return clamp((x-lo)*g+.5,0.,1.);}
// ten treads, all invented; u runs along the road, v across the tire from -1 to 1; 1 = the rubber touches
float tread(int k,float u,float v){float a=abs(v);
 if(k==0)return ed(.26,saw(u/21.+a*.9),9.)*ed(.07,a,20.);
 if(k==1)return max(a<.42?ed(.30,saw(u/19.),9.):0.,a>.50?ed(.30,saw(u/19.+.5),9.):0.);
 if(k==10)return ed(.12,abs(a-.52)*2.8,9.)*ed(.12,saw(u/22.+a*.9)*step(.52,a)+step(a,.52),9.)*ed(.08,a,20.);
 if(k==2)return ed(.10,abs(a-.33)*2.6,9.)*ed(.10,abs(a-.70)*3.,9.);
 if(k==3)return min(ed(.26,saw(u/15.+v*1.2),9.),ed(.26,saw(u/15.-v*1.2),9.));
 if(k==4)return max(a<.28?ed(.12,saw(u/30.),9.):0.,a>.38?ed(.28,saw(u/24.+a*.7),9.):0.);
 if(k==5)return ed(.34,saw(u/28.+sign(v)*.25),9.)*ed(.10,a,20.);
 if(k==6)return ed(.20,saw(u/17.+a*1.7),9.);
 if(k==7)return ed(.10,abs(a-.20)*3.,9.)*ed(.16,saw(u/36.+a*.45),9.);
 if(k==8)return max(a<.34?ed(.36,saw(u/22.+.5),9.):0.,a>.44?ed(.34,saw(u/22.),9.):0.);
 return ed(.26,saw(u/27.-a*1.1),9.)*ed(.07,a,20.);}
float width(int k){float w[11]=float[11](19.,22.,15.,16.5,22.,25.,20.,19.,24.,23.,21.);return w[k%11]*uTw;}
`;
  const VS = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`;
  // drawn once per size: R water thrown by its ripples, G grit, B water, A thickness of the oil film
  const FS_GROUND = HEAD + `uniform sampler2D uNoise;out vec4 o;
void main(){vec4 s=vec4(0.);
 for(int j=0;j<4;j++){vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)+vec2(float(j&1)-.5,float(j>>1)-.5)*.5;p*=uSize.xy/uSize.xy;
  vec2 q0=p/uTex;float q=(uYB-q0.y)/(uYB-uYT),den=1.+uK-uK*q;if(den<.02)continue;float t=q/den,mi=t*120.,sc=1./max(1.+uK*t,.25);
  float gx=(q0.x-uXC)/sc,gy=t*uLen;vec2 g=vec2(gx,gy)*uTread/512.;
  vec4 n=(texture(uNoise,g)-.5)/.18;float fi=n.r,st=max(n.g+.55,0.),rip=n.b,sl=(texture(uNoise,g*.5+.37).a-.5)/.18;
  int k=int(floor(gx/uPitch+float(N)*.5));float wet=0.;
  for(int e=-1;e<=1;e++){int i=k+e;if(i<0||i>=N)continue;float lo=uB[i].x,hi=uB[i].y;if(hi<=0.)continue;
   float fk=float(i),c=(fk-float(N-1)*.5)*uPitch+uTw*(5.*sin(t*7.+fk*1.9)+2.2*sin(t*17.+fk*4.1)),hw=width(i),v=(gx-c)/hw;
   if(abs(v)>1.15||mi<0.||mi>hi)continue;
   // how wet: "up to" dries from the first mile, a span is wet to its low figure and dries toward the high one
   float moist=lo<=0.?1.25-1.02*pow(clamp(mi/hi,0.,1.),1.3):1.5-1.27*clamp((mi-lo)/(hi-lo),0.,1.);
   wet=max(wet,clamp((moist-.12+.30*(.34*sl+.75*fi-.25*st))*1.9,0.,1.)*clamp(mi/1.6,0.,1.)*clamp((hi-mi)/1.2,0.,1.)*tread(i%11,gy*uTread,v)*clamp((1.-abs(v))*hw*sc/1.3+.5,0.,1.));}
  float gl=.10+.55*pow(clamp(.55+.45*fi+.25*sl,0.,3.),1.6)+1.5*clamp(rip-.95,0.,3.);
  s+=vec4(wet*gl/4.,st/4.,wet,.5-.5*cos(6.2832*(sl*.20+gx*uTread/1400.)));}
 o=s*.25;}`;
  // drawn at every pull: one look into the ground, then only the light
  const FS_LIGHT = HEAD + `uniform sampler2D uG;uniform float uMile,uHalf,uSide,uLy;out vec4 o;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=gl_FragCoord.xy/uSize,p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uTex;vec4 g=texture(uG,uv);
 float q=(uYB-p.y)/(uYB-uYT),den=1.+uK-uK*q,t=den<.02?9.:q/den,mi=t*120.,sc=1./clamp(1.+uK*t,.25,9.),d=(uMile-mi)*12.5;
 float near=mi>200.?0.:d>0.?.80*exp(-d/75.)+.20*exp(-d/290.):exp(d/30.),sx=(p.x-uXC)/uSide,side=exp(-sx*sx*sx*sx),st=g.g*4.,wet=g.b;
 vec3 c=.0017*(1.+.4*min(st,3.))*clamp(sc*1.25-.25,0.,1.)*(1.-.35*wet)*vec3(.93,.97,1.);
 c+=near*side*(.010+.045*clamp(st-.5,0.,3.))*(1.-wet)*vec3(1.,.82,.58);
 vec3 W=vec3(1.,.93,.82);c+=near*side*g.r*8.4*W;c+=wet*.013*vec3(.90,.96,1.);
 c+=near*side*(textureLod(uG,uv,3.).r*.9+textureLod(uG,uv,5.).r*.7)*W;                                  // the wet shine reaches a little into the air
 // a trace of oil: cyan and violet lead, magenta is only the short crossing
 float a=g.a,r=(d-250.)/120.;vec3 V=vec3(.38,.20,1.),f=a<.45?mix(vec3(.10,.72,.95),V,a/.45):mix(V,vec3(.95,.12,.62),.8*pow(clamp((a-.8)/.2,0.,1.),2.));
 c+=wet*exp(-r*r)*side*.10*f;
 float y=p.y-uLy,x=clamp((uHalf-abs(p.x-uXC))/14.,0.,1.);x=x*x*(3.-2.*x);float px=1./uTex,cw=max(.8,px*.8);
 float e=max(abs(p.x-uXC)-uHalf+50.,0.),air=exp(-e*e/9800.);                                             // the line ends, its glow in the air fades
 c+=(exp(-y*y/(cw*cw))*2.6*x+(exp(-abs(y)/8.)*.05+exp(-abs(y)/46.)*.012)*air)*vec3(1.,.90,.72);
 float top=clamp(p.y/120.,0.,1.),foot=clamp((uSize.y/uTex-p.y)/34.,0.,1.);c*=pow(top,1.3)*foot;
 c=pow(1.-exp(-c*1.7),vec3(1./2.2));o=vec4(c+(h1(gl_FragCoord.xy)-.5)/255.,1.);}`;
  const FS_SWATCH = HEAD + `out vec4 o;void main(){vec2 p=gl_FragCoord.xy;int k=int(p.y/60.);vec2 u=vec2(p.x/28.-1.,fract(p.y/60.));float e=u.y*2.-1.;
 o=vec4(vec3(.925,.905,.878)*tread(k%11,u.y*63.,u.x)*clamp((1.-abs(u.x))*14.,0.,1.)*clamp((1.-abs(e))*14.,0.,1.)*mix(.8,.5,u.y),1.);}`;

  let P = null, noiseTex, groundTex, fbo, G = null;
  const program = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link'); const u = {}; return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; };

  // four kinds of noise on one 512 tile, the same at every visit
  function noise() {
    const n = 512, out = new Uint8Array(n * n * 4); let s = 20261229;
    const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const field = sigma => {                                                    // white noise, three box blurs each way, wrapped, brought to spread 1
      let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd() + rnd() + rnd() - 1.5;
      const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
      for (let pass = 0; pass < 6; pass++) { for (let y = 0; y < n; y++) { let m = 0; for (let k = -r; k <= r; k++) m += a[y * n + (k + n & n - 1)]; for (let x = 0; x < n; x++) { b[x * n + y] = m; m += a[y * n + (x + r + 1 & n - 1)] - a[y * n + (x - r + n & n - 1)]; } } [a, b] = [b, a]; if (pass & 1) { const f = 1 / (2 * r + 1) ** 2; for (let i = 0; i < a.length; i++) a[i] *= f; } }
      return spread(a); };
    const spread = a => { let m = 0, q = 0; for (const v of a) { m += v; q += v * v; } m /= a.length; const d = Math.sqrt(q / a.length - m * m) || 1; for (let i = 0; i < a.length; i++) a[i] = (a[i] - m) / d; return a; };
    const fine = field(4), small = field(1.1), mid = field(2.3), rip = field(2), slow = field(13), grit = new Float32Array(n * n);
    for (let i = 0; i < grit.length; i++) grit[i] = Math.max(small[i], 0) ** 1.6 + .55 * Math.max(mid[i] - .35, 0) ** 1.3; spread(grit);
    const put = v => Math.max(0, Math.min(255, Math.round((v * .18 + .5) * 255)));
    for (let i = 0; i < n * n; i++) { out[i * 4] = put(fine[i]); out[i * 4 + 1] = put(grit[i]); out[i * 4 + 2] = put(rip[i]); out[i * 4 + 3] = put(slow[i]); }
    return out;
  }
  const texture = (w, h, data, wrap, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; };

  function build() {
    P = { ground: program(FS_GROUND), light: program(FS_LIGHT), swatch: program(FS_SWATCH) };
    gl.bindVertexArray(gl.createVertexArray()); noiseTex = texture(512, 512, noise(), gl.REPEAT, true); gl.generateMipmap(gl.TEXTURE_2D); fbo = gl.createFramebuffer(); groundTex = null; G = null;
    // a piece of its own tread beside each name
    const t = texture(56, 60 * N, null, gl.CLAMP_TO_EDGE), px = new Uint8Array(56 * 60 * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, 56, 60 * N); gl.useProgram(P.swatch.p); gl.drawArrays(gl.TRIANGLES, 0, 3);
    items.forEach((li, k) => { gl.readPixels(0, 60 * k, 56, 60, gl.RGBA, gl.UNSIGNED_BYTE, px); li.querySelector('canvas').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), 56, 60), 0, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t);
  }

  // ---- the shape of the road for this window; numbers are CSS dots
  function shape() {
    const w = stage.clientWidth, wide = matchMedia('(min-width:1000px)').matches;
    return wide ? { wide, w, h: 590, yb: 552, yt: 72, k: 1.05, pitch: Math.min(141, (w - 150) / N), len: 1500, tread: 1, base: 141, side: .475 }
                : { wide, w, h: 420, yb: 392, yt: 26, k: .62, pitch: (w - 20) / N, len: 560, tread: 2.1, base: 311, side: .59 };
  }
  const rowOf = m => { const t = m / 120; return G.yb - (G.yb - G.yt) * (1 + G.k) * t / (1 + G.k * t); }, narrow = m => 1 / (1 + G.k * m / 120);
  const mileAt = y => { const q = (G.yb - y) / (G.yb - G.yt), t = q / (1 + G.k - G.k * q); return Math.max(0, Math.min(FAR, t * 120)); };
  function common(p) {
    gl.useProgram(p.p); gl.uniform2f(p.u('uSize'), gl0.width, gl0.height); const f = { uYB: G.yb, uYT: G.yt, uK: G.k, uXC: G.w / 2, uPitch: G.pitch, uLen: G.len, uTex: gl0.width / G.w, uTread: G.tread, uTw: G.pitch / G.base * (G.wide ? 1 : 3.87) };
    for (const n in f) gl.uniform1f(p.u(n), f[n]); gl.uniform3fv(p.u('uB'), bikes.flatMap(b => [b.lo || 0, b.hi || 0, 0]));
  }
  function ground() {
    G = shape(); stage.style.height = G.h + 'px'; const f = Math.min(devicePixelRatio || 1, G.wide ? 1.5 : 2), W = Math.round(G.w * f), H = Math.round(G.h * f); if (!W) return false;
    gl0.width = W; gl0.height = H; if (groundTex) gl.deleteTexture(groundTex); groundTex = texture(W, H, null, gl.CLAMP_TO_EDGE, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, groundTex, 0); gl.viewport(0, 0, W, H); common(P.ground); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(P.ground.u('uNoise'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, groundTex); gl.generateMipmap(gl.TEXTURE_2D);
    list.style.setProperty('--pitch', G.pitch + 'px'); return true;
  }
  let told = -1;
  function draw() {
    if (!G || gl.isContextLost()) return; const y = rowOf(mile), half = G.wide ? (N / 2 * G.pitch + G.pitch * .18) * narrow(mile) : G.w / 2;
    gl.viewport(0, 0, gl0.width, gl0.height); common(P.light); gl.bindTexture(gl.TEXTURE_2D, groundTex); const p = P.light; gl.uniform1i(p.u('uG'), 0); gl.uniform1f(p.u('uMile'), mile); gl.uniform1f(p.u('uLy'), y); gl.uniform1f(p.u('uHalf'), half); gl.uniform1f(p.u('uSide'), G.w * G.side); gl.drawArrays(gl.TRIANGLES, 0, 3);
    lamp.style.transform = `translateY(${y.toFixed(1)}px)`; at.style.transform = G.wide ? `translate(${Math.min(G.w - 190, G.w / 2 + half + 18).toFixed(1)}px,${(y - 14).toFixed(1)}px)` : `translate(20px,${(y < 64 ? y + 16 : y - 60).toFixed(1)}px)`;
    const m = Math.round(mile); if (m === told) return; told = m;                 // words change with the whole mile only
    const n = rolling(bikes.map(b => ({ high: b.hi })), m).length, line = `${WORD[n] || n} still rolling, if the makers are right.`;
    num.textContent = m === 1 ? '1 mile' : m + ' miles'; say.textContent = line; lamp.setAttribute('aria-valuenow', m); lamp.setAttribute('aria-valuetext', `${num.textContent}. ${line}`);
    items.forEach((li, k) => li.classList.toggle('stopped', !(bikes[k].hi >= m))); less.disabled = m <= 0; more.disabled = m >= FAR;
  }
  let wait = 0, run = 0; const ask = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; draw(); }); };
  const set = m => { cancelAnimationFrame(run); mile = Math.max(0, Math.min(FAR, m)); ask(); };
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function glide(to) { to = Math.max(0, Math.min(FAR, to)); cancelAnimationFrame(run); if (still()) return set(to); const from = mile, t0 = performance.now(), T = 260 + 9 * Math.abs(to - from); const step = t => { const x = Math.min(1, Math.max(0, (t - t0) / T)); mile = from + (to - from) * (1 - (1 - x) ** 3); draw(); if (x < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step); }

  // ---- the pull. Only the light itself takes the finger; everywhere else the page scrolls as always
  let grip = null;
  lamp.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); lamp.classList.add('byhand'); lamp.focus({ preventScroll: true }); lamp.setPointerCapture(e.pointerId); grip = e.clientY - stage.getBoundingClientRect().top - rowOf(mile); lamp.classList.add('held'); });
  lamp.addEventListener('pointermove', e => { if (grip !== null) set(mileAt(e.clientY - stage.getBoundingClientRect().top - grip)); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lamp.addEventListener(t, () => { if (grip === null) return; grip = null; lamp.classList.remove('held'); set(Math.round(mile)); });
  gl0.addEventListener('click', e => glide(Math.round(mileAt(e.clientY - stage.getBoundingClientRect().top))));
  lamp.addEventListener('keydown', e => { lamp.classList.remove('byhand'); const m = Math.round(mile), to = { ArrowUp: m + 1, ArrowRight: m + 1, ArrowDown: m - 1, ArrowLeft: m - 1, PageUp: m + 10, PageDown: m - 10, Home: 0, End: FAR }[e.key]; if (to === undefined) return; e.preventDefault(); set(to); });
  less.addEventListener('click', () => glide(Math.ceil(Math.round(mile) / STEP) * STEP - STEP)); more.addEventListener('click', () => glide(Math.floor(Math.round(mile) / STEP) * STEP + STEP));
  gl0.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(run); G = null; });
  gl0.addEventListener('webglcontextrestored', () => { build(); if (ground()) draw(); });

  try { box.prepend(stage, keys, list); box.classList.add('ready'); build(); if (!ground()) throw Error('no width'); } catch (e) { box.classList.remove('ready'); for (const x of [stage, keys, list]) x.remove(); console.warn('road:', e.message); return; }
  let last = innerWidth; addEventListener('resize', () => { if (innerWidth === last || !P) return; last = innerWidth; if (ground()) draw(); });   // a phone's own bars change only the height: nothing to redraw
  draw();
})();
