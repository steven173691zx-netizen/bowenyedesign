/* ─────────────────────────────────────────────────────────────────────────
   Hero — a form, rendered in the dot matrix.
   A real 3D product form (knob · soft block · ring · bottle) is ray-marched on the GPU at one pixel per dot, lit like a studio
   shot on a turntable, and then drawn as a grid of square dots whose size follows the light. Forms melt into each other
   (continuous distance-field blend, no particles). Scroll dollies in and turns the product; the same dot grid stays behind the
   whole page, calming itself behind text.
   Interaction: drag turns the product · move changes the light · click / Space / → next form.
   API: Sculpt.scroll(p)  Sculpt.go()  Sculpt.force(name)  Sculpt.ping()
   ───────────────────────────────────────────────────────────────────────── */
(() => {
  const cvs = document.getElementById('sculpt'); if (!cvs) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cvs.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl){ cvs.remove(); return; }
  let MB = 1, MD = 1; const setMX = m => { MB = (m && m.brightness) || 1; MD = (m && m.dot) || 1; }; setMX(window.SITE && SITE.matrix); addEventListener('site:matrix', e => setMX(e.detail));   // your dials, from site.config.js
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

  /* ───────── shaders ───────── */
  const VSQ = `attribute vec2 aQ; void main(){ gl_Position = vec4(aQ, 0., 1.); }`;
  const HP = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
  /* pass 1: the studio. One pixel per dot (x2 for antialiasing). R = light, G = the red LED. */
  const FS1 = HP + `
uniform vec2 uRes, uL; uniform float uAsp, uYaw, uPitch, uDist, uSh; uniform vec4 uM; uniform vec3 uLed;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdRB(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdCapY(vec3 p, float h, float r){ p.y -= clamp(p.y, -h, h); return length(p) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*k*.25; }
float knob(vec3 p){
  vec2 q = vec2(length(p.xz), p.y), w = abs(q) - vec2(.7, .2);
  float d = length(max(w, 0.)) + min(max(w.x, w.y), 0.) - .27;                    // a turned, filleted disc
  d = max(d, -(length(p - vec3(0., 1.02, 0.)) - .8));                              // the shallow dish on top
  d = max(d, -sdRB(p - vec3(0., .3, .56), vec3(.028, .12, .3), .012));             // the indicator groove
  return d;
}
float block(vec3 p){
  float d = sdRB(p, vec3(.66, .4, .4), .36);                                       // a soft block, like a speaker or a mouse
  d = max(d, -sdRB(p - vec3(0., .78, 0.), vec3(.34, .018, .05), .01));             // a slot
  return d;
}
float ring(vec3 p){
  p.yz = rot(.55) * p.yz;
  vec2 q = vec2(length(p.xz) - .74, p.y); return length(q) - .3;                   // a torus: a handle, a bangle
}
float bottle(vec3 p){
  float b = sdCapY(p + vec3(0., .28, 0.), .34, .56), n = sdCapY(p - vec3(0., .72, 0.), .24, .19);
  return smin(b, n, .5);                                                           // body + neck, melted together
}
float map(vec3 p){
  p.xz = rot(uYaw) * p.xz; p.yz = rot(uPitch) * p.yz;
  float d = 0.;
  if (uM.x > .001) d += uM.x * knob(p);
  if (uM.y > .001) d += uM.y * block(p);
  if (uM.z > .001) d += uM.z * ring(p);
  if (uM.w > .001) d += uM.w * bottle(p);
  return d;
}
vec3 nrm(vec3 p){ vec2 e = vec2(.004, -.004); return normalize(e.xyy*map(p + e.xyy) + e.yyx*map(p + e.yyx) + e.yxy*map(p + e.yxy) + e.xxx*map(p + e.xxx)); }
void main(){
  vec2 uv = (gl_FragCoord.xy / uRes * 2. - 1.) * vec2(uAsp, 1.);
  vec3 ro = vec3(0., 0., -uDist), rd = normalize(vec3(uv.x, uv.y - uSh, 1.9));
  vec3 L = normalize(vec3(-.55 + uL.x*.9, .75 + uL.y*.6, -.65));
  float lum = 0., led = 0.;
  // bounding sphere
  float b = dot(ro, rd), c = dot(ro, ro) - 2.1, disc = b*b - c, t = 0., hit = 0.;
  if (disc > 0.){
    t = max(0., -b - sqrt(disc)); float tmax = -b + sqrt(disc);
    for (int i = 0; i < 56; i++){ vec3 p = ro + rd*t; float d = map(p); if (d < .002){ hit = 1.; break; } t += d*.85; if (t > tmax) break; }
  }
  // the red LED: a small sphere that stays put while the product turns
  vec3 lc = uLed; float lr = .085, lb = dot(ro - lc, rd), lq = lb*lb - (dot(ro - lc, ro - lc) - lr*lr), lt = lq > 0. ? -lb - sqrt(lq) : -1.;
  if (hit > .5){
    vec3 p = ro + rd*t, n = nrm(p);
    float diff = max(dot(n, L), 0.), wrap = diff*.82 + .18*(n.y*.5 + .5);
    float ao = clamp(map(p + n*.16) / .16, 0., 1.)*.55 + .45;
    float fr = pow(1. - max(dot(n, -rd), 0.), 3.);
    float sp = pow(max(dot(reflect(rd, n), L), 0.), 28.);
    float rim = pow(1. - max(dot(n, -rd), 0.), 2.2) * (.35 + .65*max(dot(n, normalize(vec3(.8, .3, .6))), 0.));   // a back light draws the silhouette
    lum = (.1 + .8*pow(wrap, 1.5))*ao + rim*.55 + sp*.55;
    lum = .27 + .73*clamp(lum, 0., 1.);                                            // even the shadow side stays a visible body of dots
  } else if (rd.y < -.02){                                                         // a soft pool of shadow on the floor under the form
    float tp = (-1.02 - ro.y) / rd.y; if (tp > 0.){ vec3 pp = ro + rd*tp; float d0 = map(pp); lum = (1. - smoothstep(0., 1.15, d0)) * .22 * (1. - smoothstep(.9, 2.4, length(pp.xz))); }
  }
  if (lt > 0. && (hit < .5 || lt < t)){ led = 1.; lum = .9; }
  gl_FragColor = vec4(clamp(lum, 0., 1.), led, 0., 1.);
}`;
  /* pass 2: the matrix. Every dot's size and brightness come from the light under it; calm lanes keep text clean. */
  const FS2 = HP + `
uniform sampler2D uTex, uP0, uP1; uniform vec2 uDim, uRes, uPan; uniform float uA, uGain, uBase, uCap, uCapP, uSz, uRed, uIn, uPv, uPt, uAspS, uT, uRipS, uLedP; uniform vec4 uFr; uniform vec3 uInk, uAcc, uRip;
uniform vec4 uLn[8]; uniform float uLs[8];
float lane(vec2 n, vec4 L, float s){ vec2 q = (n - L.xy) / L.zw; q *= q; float d = sqrt(sqrt(q.x*q.x + q.y*q.y)); return s * (1. - smoothstep(.85, 1.55, d)); }
float wipe(float p, float key){ float x = clamp((p*1.5 - key) / .85, 0., 1.); return x*x*(3. - 2.*x); }   // a wide, soft dissolve that opens from the centre: no per-dot noise
float lumImg(sampler2D s, vec2 uv, vec2 e, float z){
  vec2 k = vec2(min(1., uAspS / 1.7778), min(1., 1.7778 / uAspS)) * .92 * z * (1. + .07*(1. - uPv));   // it settles in as it appears; the outgoing picture eases in while the next eases out                          // 'cover' the screen with the 16:9 preview, 8 % in so panning never shows an edge
  vec2 c = (uv - .5) * k * (1. + .018*sin(uT*.11)) + .5 + uPan + vec2(sin(uT*.07) * .012, cos(uT*.053) * .009);   // the picture drifts and breathes, like a slow camera
  float l = (texture2D(s, c + e*vec2(.25, .25)).r + texture2D(s, c + e*vec2(-.25, .25)).r + texture2D(s, c + e*vec2(.25, -.25)).r + texture2D(s, c + e*vec2(-.25, -.25)).r) * .25;
  l = smoothstep(.08, .92, l); return l * l * (1.6 - .6*l);                       // a firmer curve: shadows fall back to the bare grid, lights stand out like a halftone print
}
void main(){
  vec2 g = uRes / uDim, cell = floor(gl_FragCoord.xy / g), ctr = (cell + .5) * g, uvs = (cell + .5) / uDim;
  vec4 t = texture2D(uTex, uvs);
  vec2 n = gl_FragCoord.xy / uRes * 2. - 1.; float ln = 0.; for (int i = 0; i < 8; i++) ln = max(ln, lane(n, uLn[i], uLs[i]));
  float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(sin(dot(cell, vec2(39.346, 11.135))) * 24634.6345);
  float vis = clamp((uIn*1.3 - h) / .15, 0., 1.);                                  // boot-up: dots switch on one by one
  float dist = length((uvs - .5) * vec2(uAspS, 1.)) / (.5 * sqrt(uAspS*uAspS + 1.));
  float wv = wipe(uPv, dist*.6), wp = wipe(uPt, dist*.5);        // wv: the form becomes the preview; wp: one project's preview becomes the next
  vec2 e = 1. / uDim;
  vec2 fq = (n - uFr.xy) / uFr.zw; fq *= fq; float reg = 1. - smoothstep(.72, 1.2, sqrt(sqrt(fq.x*fq.x + fq.y*fq.y)));   // the cover: a soft-edged window behind the picker
  wv *= reg;
  float prev = (uPv > .002) ? mix(lumImg(uP0, uvs, e, 1. - .05*uPt), lumImg(uP1, uvs, e, .95 + .05*uPt), wp) : 0.;
  // always moving: a light sweep crosses the cover, and every dot shimmers a little
  float sweep = exp(-pow((uvs.x*.8 + uvs.y*.55 - fract(uT*.055)*2.4 + .45) * 6., 2.));
  prev = clamp(prev * (1. + .22*sweep), 0., 1.);
  float L = mix(t.r * (1. - uPv), prev, wv);                                       // in the menu the product form is gone completely
  float pop = 0.;
  // the easter-egg ripple: two rings run out from the LED across the whole matrix
  float age = uRip.z, ring = 0.;
  if (age >= 0. && age < 3.4){ vec2 pc = (n - uRip.xy) * vec2(uAspS, 1.); float rdist = length(pc), f1 = age*uRipS, f2 = max(age - .22, 0.)*uRipS;
    ring = (exp(-pow((rdist - f1) / .075, 2.)) + .5*exp(-pow((rdist - f2) / .05, 2.))*step(.22, age)) * exp(-age*.75); }
  float d = clamp(L * uGain, 0., 1.) * (1. - .45*ln) * vis, lit = min(pow(d, .85) * (1. + .55*pop), mix(uCap, uCapP, wv));
  lit = max(lit, min(ring * .95 * (1. - .4*ln), 1.));
  // the grid itself is alive: two slow crossing waves make patches of dots bloom and dissolve
  float wa = sin(cell.x*.1 + cell.y*.062 + uT*.33), wb = sin(-cell.x*.043 + cell.y*.11 - uT*.27 + 1.7), wc = sin((cell.x + cell.y)*.03 + uT*.12);
  float bloom = 0.;
  float r = g.x * (uBase + .1*bloom + uSz*lit + .14*pop*step(.04, d) + .2*ring) * .92;
  vec2 q = abs(gl_FragCoord.xy - ctr); float a = 1. - smoothstep(r - .6, r + .6, max(q.x, q.y));
  float red = smoothstep(.3, .6, t.g) * uRed * vis * (1. - wv) * uLedP;
  vec3 c = mix(mix(uInk, uAcc, red), uAcc, clamp(ring * .85, 0., 1.));
  float al = a * mix(.1 * uBase / .08 + .2*bloom, 1., max(max(lit, red), ring)) * uA * (1. - .5*ln*step(.02, lit));
  gl_FragColor = vec4(c * al, al);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('hero shader:', gl.getShaderInfoLog(o)); return o; };
  const mk = fs => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VSQ)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aQ'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)){ console.error('hero link:', gl.getProgramInfoLog(p)); return null; } return p; };
  const p1 = mk(FS1), p2 = mk(FS2); if (!p1 || !p2){ cvs.remove(); return; }
  const UL = (p, names) => { const o = {}; names.forEach(n => o[n] = gl.getUniformLocation(p, n)); return o; };
  const u1 = UL(p1, ['uRes', 'uL', 'uAsp', 'uYaw', 'uPitch', 'uDist', 'uSh', 'uM', 'uLed']);
  const u2 = UL(p2, ['uTex', 'uP0', 'uP1', 'uDim', 'uRes', 'uPan', 'uA', 'uGain', 'uBase', 'uCap', 'uCapP', 'uSz', 'uRed', 'uIn', 'uPv', 'uPt', 'uAspS', 'uT', 'uFr', 'uInk', 'uAcc', 'uRip', 'uRipS', 'uLedP']), uLn = gl.getUniformLocation(p2, 'uLn[0]'), uLs = gl.getUniformLocation(p2, 'uLs[0]');
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(); let cols = 1, rows = 1;
  const resizeDens = (cssW, cssH, cpx) => {
    cols = Math.max(8, Math.round(cssW / cpx)); rows = Math.max(8, Math.round(cssH / cpx));
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols * 2, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // the four project previews (inline data URIs, so WebGL may read them even from file://)
  const prevTex = [], setTexParams = () => [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  let prevReady = 0;
  (window.__PREV || []).forEach((src, i) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); setTexParams(); prevTex[i] = t;
    const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); prevReady++; }; im.src = src;
  });
  let pA = 0, pB = 0, pWant = 0, ptT0 = 0, ptOn = false, pvS = 0;
  const THEMES = { default: { ink: [.93, .93, .92], acc: [.9, .22, .31] }, phosphor: { ink: [.84, 1, .89], acc: [.17, 1, .53] }, amber: { ink: [1, .89, .72], acc: [1, .69, 0] }, paper: { ink: [.12, .11, .1], acc: [.72, 0, .16], k: .62 } };   // k: dark dots on light paper read much stronger, so scale the whole matrix down
  let ripT0 = -1, ripX = 0, ripY = 0, led = { x: -1e4, y: -1e4, r: 0, nx: 0, ny: 0 }, eggDown = null;
  addEventListener('sculpt:preview', e => { pWant = e.detail.i; });
  const fieldEl = document.getElementById('field');
  gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 0);

  /* ───────── state ───────── */
  const FORMS = ['knob', 'block', 'ring', 'bottle'];
  let W = 1, H = 1, dpr = 1, asp = 1, mobile = false;
  const size = () => { const r = cvs.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); mobile = W < 760; dpr = Math.min(devicePixelRatio || 1, 2);
    cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr); asp = W / H; resizeDens(W, H, mobile ? 6 : 8); };
  size(); addEventListener('resize', size);
  let cur = 0, nxt = 1, mT0 = 0, morphing = false, restT0 = performance.now(); const MORPH = 2000, REST = 9500;
  const W4 = [1, 0, 0, 0];
  const setW = e => { W4.fill(0); W4[cur] = 1 - e; W4[nxt] = e; };
  const announce = i => dispatchEvent(new CustomEvent('sculpt:form', { detail: { i } }));
  const go = () => { if (morphing) return; if (reduce){ cur = nxt; nxt = (cur + 1) % 4; setW(0); announce(cur); return; } morphing = true; mT0 = performance.now(); announce(nxt); };
  let prog = 0, introT0 = 0;
  let mx = 0, my = 0, mxs = 0, mys = 0, yawU = 0, yawV = 0, pitU = 0, drag = false, lastX = 0, lastY = 0, downX = 0, downY = 0, downT = 0, downOk = false;

  /* ───────── pointer ───────── */
  const stage = document.getElementById('stage');
  const toNdc = e => { const r = cvs.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]; };
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && !drag) return;
    [mx, my] = toNdc(e);
    if (drag){ const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; yawV = dx * .006; yawU += yawV; pitU = clamp(pitU + dy * .004, -.5, .5); }
  });
  const ledHit = (cx, cy, k) => { const r = cvs.getBoundingClientRect(); return prog < .12 && Math.hypot(cx - r.left - led.x, cy - r.top - led.y) < led.r * (k || 1.9) + 14; };
  stage.addEventListener('pointermove', e => { document.documentElement.classList.toggle('egg-hover', ledHit(e.clientX, e.clientY)); });
  addEventListener('pointerup', e => { if (!eggDown) return; const ok = Math.hypot(e.clientX - eggDown.x, e.clientY - eggDown.y) < 7 && performance.now() - eggDown.t < 450 && ledHit(e.clientX, e.clientY); eggDown = null;
    if (ok){ ripT0 = performance.now(); ripX = led.nx; ripY = led.ny; const r = cvs.getBoundingClientRect(); dispatchEvent(new CustomEvent('egg', { detail: { x: r.left + led.x, y: r.top + led.y } })); } });
  stage.addEventListener('pointerdown', e => {
    if (!e.target.closest('a,button') && ledHit(e.clientX, e.clientY)){ eggDown = { x: e.clientX, y: e.clientY, t: performance.now() }; return; }
    if (e.target.closest('a,button') || prog > .3) return;
    drag = true; downOk = true; downX = lastX = e.clientX; downY = lastY = e.clientY; downT = performance.now(); document.documentElement.classList.add('orbiting');
  });
  const release = e => {
    if (!drag) return; drag = false; document.documentElement.classList.remove('orbiting');
    if (downOk && Math.hypot(e.clientX - downX, e.clientY - downY) < 7 && performance.now() - downT < 450) go();
    downOk = false;
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', () => { drag = false; document.documentElement.classList.remove('orbiting'); });
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowRight') && !/INPUT|TEXTAREA/.test(e.target.tagName) && scrollY < innerHeight * .6){ e.preventDefault(); go(); } });

  /* ───────── calm lanes: soft zones where the dots shrink and dim behind text and icons ───────── */
  const LN = new Float32Array(32), LS = new Float32Array(8), LT = new Float32Array(8);
  const $e = s => document.querySelector(s), copyEl = document.getElementById('heroCopy');
  const LE = [null, copyEl, $e('.about-in'), $e('#workHead'), $e('#field'), $e('.caption'), $e('#index'), $e('footer .big')];
  const aboutEl = $e('#about'), headEl = $e('#workHead'), workEl = $e('#work'), heroEl = $e('#top');
  let heroEnd = 1e9; const measureHero = () => { heroEnd = heroEl ? heroEl.offsetTop + heroEl.offsetHeight - innerHeight : 1e9; };
  measureHero(); addEventListener('resize', measureHero); setTimeout(measureHero, 1500);
  const cssv = (el, k) => el ? parseFloat(el.style.getPropertyValue(k)) || 0 : 0;
  function updateLanes(){
    LN[0] = 0; LN[1] = 1 - 40 / H * 2; LN[2] = 1.1; LN[3] = 56 / H; LT[0] = .4;
    const st = [0, (1 - smooth(clamp(prog / .26, 0, 1))) * (mobile ? .55 : .34), smooth(clamp((prog - .1) / .12, 0, 1)) * (mobile ? .6 : .7) * (1 - cssv(aboutEl, '--ex')), .5 * Math.max(cssv(headEl, '--hv'), 0), .12, .6, .5, .5];
    const pad = [[0, 0], mobile ? [.02, .03] : [.1, .12], mobile ? [.03, .05] : [.1, .16], [.06, .1], [.02, .02], [.08, .1], [.03, .03], [.05, .08]];
    for (let i = 1; i < 8; i++){
      const el = LE[i]; let v = 0;
      if (el && st[i] > .001){ const r = el.getBoundingClientRect();
        if (r.width){ LN[i * 4] = ((r.left + r.right) / 2 / W) * 2 - 1; LN[i * 4 + 1] = -(((r.top + r.bottom) / 2 / H) * 2 - 1); LN[i * 4 + 2] = (r.right - r.left) / W + pad[i][0]; LN[i * 4 + 3] = (r.bottom - r.top) / H + pad[i][1];
          v = st[i] * smooth(clamp((H - r.top) / (H * .15), 0, 1)) * smooth(clamp(r.bottom / (H * .15), 0, 1)); } }
      LS[i] = v;
    }
    LS[0] = LT[0];
  }

  /* ───────── loop ───────── */
  const t0 = performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const T = (now - t0) / 1000; if (!introT0) introT0 = now;
    // morph schedule
    if (morphing){ const k = clamp((now - mT0) / MORPH, 0, 1); setW(k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2); if (k >= 1){ cur = nxt; nxt = (cur + 1) % 4; setW(0); morphing = false; restT0 = now; } }
    else if (!reduce && now - restT0 > (drag ? REST * 1.8 : REST)) go();
    mxs += (mx - mxs) * .06; mys += (my - mys) * .06;
    if (!drag){ yawV *= .95; yawU += yawV; }
    const ii = reduce ? 1 : clamp((now - introT0) / 2600, 0, 1), ie = 1 - Math.pow(1 - ii, 3);
    const s = smooth(clamp(prog / .26, 0, 1)), sw = smooth(clamp(prog / .55, 0, 1));
    const wkTop = workEl ? workEl.getBoundingClientRect().top : 1e9, wk = smooth(clamp((H - wkTop) / (H * .9), 0, 1));
    // the selection menu: the matrix turns into the preview of the focused project
    if (!ptOn && pWant !== pB && prevTex[pWant]){ pA = pB; pB = pWant; ptT0 = now; ptOn = true; }
    let ptv = 0; if (ptOn){ const k = clamp((now - ptT0) / 1700, 0, 1); ptv = k * k * (3 - 2 * k); if (k >= 1){ ptOn = false; pA = pB; ptv = 0; } }
    let pvT = 0; if (fieldEl && prevReady >= prevTex.length && prevTex.length){ const fr = fieldEl.getBoundingClientRect(), below = ((fr.top + fr.bottom) / 2 - H / 2) / H; pvT = below > 0 ? 1 - smooth(clamp((below - .1) / .5, 0, 1)) : 1; }   // arrives with the menu and stays: after the menu the background never turns into something else
    pvS += (pvT - pvS) * .07; if (Math.abs(pvT - pvS) < .0005) pvS = pvT;
    // pass 1: the studio
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols * 2, rows * 2); gl.disable(gl.BLEND); gl.useProgram(p1);
    gl.uniform2f(u1.uRes, cols * 2, rows * 2); gl.uniform1f(u1.uAsp, asp);
    const dbg = window.__cam;
    gl.uniform1f(u1.uYaw, dbg ? dbg[0] : (reduce ? .6 : T * .16) + yawU + s * 1.5 + mxs * .25 * (1 - s));
    gl.uniform1f(u1.uPitch, dbg ? dbg[1] : .42 + Math.sin(T * .21) * .05 + pitU + mys * .1 * (1 - s));
    const distV = (mobile ? lerp(5.6, 3.2, s) : lerp(3.9, 2.3, s)) + (1 - ie) * 1.2, shV = (mobile ? .3 : .13) * (1 - s) + Math.max(0, scrollY - heroEnd) / H * .6;
    gl.uniform1f(u1.uDist, distV); gl.uniform1f(u1.uSh, shV);
    { const dz = distV - .42, lx = mobile ? .7 * asp * dz / 1.9 : 1.3, ly = mobile ? -2 : -.98; gl.uniform3f(u1.uLed, lx, ly, -.42);   // on a narrow screen the LED moves in and down so it stays on screen, clear of the name
      led.nx = 1.9 * lx / dz / asp; led.ny = shV + 1.9 * ly / dz; led.x = (led.nx * .5 + .5) * W; led.y = (.5 - led.ny * .5) * H; led.r = 1.9 * .085 / dz * H / 2; }
    gl.uniform2f(u1.uL, mxs * (1 - s), mys * (1 - s)); gl.uniform4f(u1.uM, W4[0], W4[1], W4[2], W4[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // pass 2: the matrix
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cvs.width, cvs.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u2.uTex, 0);
    if (prevTex.length){ gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, prevTex[pA]); gl.uniform1i(u2.uP0, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, prevTex[pB]); gl.uniform1i(u2.uP1, 2); gl.activeTexture(gl.TEXTURE0); }
    const pan = window.__pan || { x: 0, y: 0 }; gl.uniform2f(u2.uPan, -pan.x * .12 / W, pan.y * .12 / H); gl.uniform1f(u2.uT, T); gl.uniform1f(u2.uPv, pvS);
    { const th = THEMES[document.documentElement.dataset.theme] || THEMES.default; gl.uniform3f(u2.uInk, th.ink[0], th.ink[1], th.ink[2]); gl.uniform3f(u2.uAcc, th.acc[0], th.acc[1], th.acc[2]); }
    gl.uniform3f(u2.uRip, ripX, ripY, ripT0 < 0 ? -1 : (now - ripT0) / 1000); gl.uniform1f(u2.uRipS, 2.3); gl.uniform1f(u2.uLedP, .7 + .3 * Math.sin(T * 2.6));
    { let fx = 0, fy = 0, hx = 1, hy = 1; if (fieldEl){ const fr = fieldEl.getBoundingClientRect(); fx = ((fr.left + fr.right) / 2 / W) * 2 - 1; fy = -(((fr.top + fr.bottom) / 2 / H) * 2 - 1); hx = (fr.right - fr.left) / W * .86; hy = (fr.bottom - fr.top) / H * .92; } gl.uniform4f(u2.uFr, fx, fy, hx, hy); } gl.uniform1f(u2.uPt, ptv); gl.uniform1f(u2.uAspS, asp); gl.uniform2f(u2.uDim, cols, rows); gl.uniform2f(u2.uRes, cvs.width, cvs.height);
    const thK = (THEMES[document.documentElement.dataset.theme] || THEMES.default).k || 1;
    gl.uniform1f(u2.uA, MB * thK * lerp(mobile ? .8 : .95, mobile ? .4 : .5, sw) * lerp(lerp(1, .5, wk), .95, pvS)); gl.uniform1f(u2.uGain, 1); gl.uniform1f(u2.uCapP, .58);
    gl.uniform1f(u2.uCap, lerp(.86, .5, sw)); gl.uniform1f(u2.uSz, MD * lerp(lerp(.4, .26, sw), .32, pvS)); gl.uniform1f(u2.uRed, 1 - sw); gl.uniform1f(u2.uBase, .075); gl.uniform1f(u2.uIn, ie);
    updateLanes(); gl.uniform4fv(uLn, LN); gl.uniform1fv(uLs, LS);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);

  window.Sculpt = { force(k){ const i = typeof k === 'number' ? k : FORMS.indexOf(k); if (i < 0) return; cur = i; nxt = (i + 1) % 4; morphing = false; setW(0); restT0 = performance.now(); announce(i); },
    ping(){}, scroll(p){ prog = p; }, go };
})();
