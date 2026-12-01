/* ─────────────────────────────────────────────────────────────────────────
   Bowen Ye — shared project interface (behaviour)
   Used by every case study so they behave like one site:
   reveals · scroll-paced heads · chapter indicator · progress rail · nav state
   one cached scroll loop (Lenis) · image warm-up · menu ⇄ project hand-off
   Page config:  window.PROJECT = { id, thumb, shapes:[...], intro(){} }
   Page scenes:  UI.onMeasure(fn) · UI.onScroll((y, vh) => …) · UI.track(el)
   ───────────────────────────────────────────────────────────────────────── */
(() => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp01 = v => Math.min(Math.max(v, 0), 1), smooth = t => t * t * (3 - 2 * t);
  const ric = window.requestIdleCallback ? (f, o) => requestIdleCallback(f, o) : f => setTimeout(() => f({ timeRemaining: () => 8 }), 16);   // Safari has no rIC
  const cfg = window.PROJECT || {};
  const last = new Map();
  const set = (el, k, v) => { let m = last.get(el); if (!m) last.set(el, m = {}); if (m[k] !== v){ m[k] = v; el.style.setProperty(k, v); } };
  const tracked = [];
  const UI = window.UI = {
    reduce, $, $$, clamp01, smooth, ric, set,
    scrollFns: [], measureFns: [],
    onScroll(f){ this.scrollFns.push(f); }, onMeasure(f){ this.measureFns.push(f); },
    track(el){ const o = { el, t: 0, h: 0 }; tracked.push(o); return o; },
    req: () => req(), vh: innerHeight, y: 0,
  };

  /* counters */
  function count(el){
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1600;
    if (reduce){ el.textContent = to.toFixed(dec); return; }
    (function f(t){ const p = Math.min((t - t0) / dur, 1), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p); el.textContent = (to * e).toFixed(dec); if (p < 1) requestAnimationFrame(f); })(t0);
  }

  /* reveals */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target); req();
  }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  $$('.rv,.mask,[data-reveal]').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  setTimeout(() => $$('[data-reveal]').forEach(el => el.classList.add('in')), 6000);   // content never stays hidden

  /* section titles assemble word by word as they scroll in */
  $$('.head .title').forEach(t => { const host = t.querySelector('span') || t; host.innerHTML = host.textContent.trim().split(/\s+/).map((w, i) => `<span class="wd" style="--i:${i}">${w}</span>`).join(' '); });

  /* chapter indicator + nav */
  const chapters = $$('main > section[data-chapter]').map(sec => ({ sec, n: (sec.querySelector('.head .num') || {}).textContent || '', t: sec.dataset.chapter }));
  const chEl = $('#chapter'), chN = $('#chN'), chT = $('#chT'), secbar = $('#secbar'), rail = $('#railFill');
  const total = String(chapters.filter(c => c.n).length).padStart(2, '0');
  let curCh = -1;
  function setChapter(i){
    if (i === curCh || !chEl) return; curCh = i; const c = chapters[i];
    chEl.classList.toggle('off', !c || !c.n); if (!c || !c.n) return;
    chN.textContent = c.n + ' / ' + total;
    chT.style.transform = 'translateY(-60%)'; chT.style.opacity = '0';
    clearTimeout(chT._t); chT._t = setTimeout(() => { chT.textContent = c.t; chT.style.transition = 'none'; chT.style.transform = 'translateY(60%)';
      requestAnimationFrame(() => requestAnimationFrame(() => { chT.style.transition = ''; chT.style.transform = ''; chT.style.opacity = ''; })); }, reduce ? 0 : 380);
  }
  const navL = $$('nav.site .links a'), navT = navL.map(a => $(a.getAttribute('href')));
  let navOn = -2;

  /* nav mark morphs per section (each project supplies its own shape family) */
  const SH = cfg.shapes || [{ r: '0' }, { r: '0 0 0 50%' }, { r: '50% 0 50% 0' }, { r: '50%' }];
  const mark = $('#mark');
  if (mark){
    const secs = $$('header, main > section, footer');
    const sio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; const i = secs.indexOf(e.target), s = SH[i % SH.length];
      mark.style.borderRadius = s.r; mark.style.width = (s.w || 14) + 'px'; mark.style.height = (s.h || 14) + 'px'; mark.style.transform = `rotate(${(s.rot || 0) + i * 90}deg)`;
    }), { rootMargin: '-45% 0px -45% 0px' });
    secs.forEach(s => sio.observe(s));
  }
  /* pause decorative loops off-screen */
  const pio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('idle', !e.isIntersecting)));
  $$('[data-loop]').forEach(el => pio.observe(el));

  /* ── one cached scroll loop ── */
  const top = el => el.getBoundingClientRect().top + scrollY;
  let M = null, vh = innerHeight, maxY = 1;
  const heads = $$('.head'), clips = $$('.clip');
  function measure(){
    vh = UI.vh = innerHeight; maxY = Math.max(1, document.documentElement.scrollHeight - vh);
    M = { ch: chapters.map(c => ({ t: top(c.sec), h: c.sec.offsetHeight })), heads: heads.map(el => ({ el, t: top(el) })),
          clips: clips.map(el => ({ el, t: top(el) })), nav: navT.map(el => el ? top(el) : 1e9) };
    tracked.forEach(o => { o.t = top(o.el); o.h = o.el.offsetHeight; });
    UI.measureFns.forEach(f => f());
  }
  let ticking = false;
  function onScroll(){
    ticking = false; if (!M) measure();
    const y = UI.y = scrollY, mid = y + vh * .5;
    if (rail) set(rail, 'transform', `scaleY(${(.06 + .94 * (y / maxY)).toFixed(4)})`);
    let ci = -1; M.ch.forEach((c, i) => { if (c.t < mid && c.t + c.h > mid) ci = i; });
    if (ci < 0){ if (curCh !== -1 && chEl){ chEl.classList.add('off'); curCh = -1; } if (secbar) set(secbar, 'transform', 'scaleX(0)'); }
    else { setChapter(ci); if (secbar) set(secbar, 'transform', `scaleX(${clamp01((mid - M.ch[ci].t) / M.ch[ci].h).toFixed(3)})`); }
    let k = -1; M.nav.forEach((t, i) => { if (y + vh * .4 >= t) k = i; });
    if (k !== navOn){ navOn = k; navL.forEach((a, i) => a.classList.toggle('on', i === k)); }
    M.heads.forEach(({ el, t }) => { const rt = t - y; if (rt > vh * 1.2 || rt < -vh * .6) return;
      const hp = reduce ? 1 : clamp01((vh * .95 - rt) / (vh * .4)); set(el, '--hp', smooth(hp).toFixed(3)); set(el, '--hl', smooth(clamp01((hp - .35) / .65)).toFixed(3)); });
    if (!reduce) M.clips.forEach(({ el, t }) => { const rt = t - y; if (rt > vh * 1.1 || rt < -vh * 1.5) return; set(el, '--p', smooth(clamp01((vh - rt) / (vh * .55))).toFixed(3)); });
    UI.scrollFns.forEach(f => f(y, vh));
  }
  const req = () => { if (!ticking){ ticking = true; requestAnimationFrame(onScroll); } };
  UI.measure = () => { measure(); req(); };
  let rz; const remeasure = () => { clearTimeout(rz); rz = setTimeout(() => { measure(); req(); }, 100); };
  addEventListener('resize', remeasure); addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  new ResizeObserver(remeasure).observe(document.body);
  addEventListener('scroll', () => { if (!UI.lenis) req(); }, { passive: true });

  /* smooth scroll — Lenis is injected, so a slow CDN never holds up first paint or the hand-off */
  function startLenis(){
    if (!window.Lenis || reduce) return;
    const lenis = UI.lenis = window.lenis = new Lenis({ lerp: .1, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', onScroll);
    (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    lenis.scrollTo(0, { immediate: true });
  }
  if (!reduce){ const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js'; s.onload = startLenis; document.head.appendChild(s); }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'), t = id.length > 1 && $(id); if (!t) return; e.preventDefault();
    UI.lenis ? UI.lenis.scrollTo(t, { offset: -56, duration: 1.4 }) : t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* warm every lazy image (fetch + decode) in idle time, top to bottom */
  addEventListener('load', () => setTimeout(function warm(){
    if (UI.handing) return setTimeout(warm, 300);   // never compete with the hand-off for the main thread
    const q = $$('img[loading="lazy"]');
    const next = () => { const im = q.shift(); if (!im) return; im.loading = 'eager'; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => ric(next, { timeout: 600 })); };
    ric(next, { timeout: 600 });
  }, 600));

  /* always open on the hero */
  if (location.hash && location.hash !== '#edit') history.replaceState(null, '', location.pathname + location.search);
  const toTop = () => scrollTo({ top: 0, behavior: 'instant' });
  toTop(); addEventListener('load', () => { toTop(); setTimeout(toTop, 0); }); addEventListener('pageshow', toTop);

  /* geometry helper: where an image sits inside a box with object-fit:cover */
  function cover(W, H, iw, ih){ const s = Math.max(W / iw, H / ih), rw = iw * s, rh = ih * s; return { rw, rh, x: (W - rw) / 2, y: (H - rh) / 2, d: Math.min(rw, rh) }; }

  /* ── arriving from the selection menu: the menu's circle opens into this hero ──
     The real hero element does the morph (not a copy), so its scale, overlay and the type above it are already
     in place when it lands: nothing swaps or pops at the end. The headline rises in as the circle settles. */
  const intro = () => { $$('.hero .rv, .hero .mask').forEach(m => m.classList.add('in')); cfg.intro && cfg.intro(); };
  // entry opens with a long, soft settle; exit closes a little quicker and more evenly — related but not mirrored
  const EASE = 'cubic-bezier(.76,0,.24,1)', OPEN = 'cubic-bezier(.45,0,.12,1)', CLOSE = 'cubic-bezier(.55,0,.4,1)';
  const quiet = f => { const run = () => requestAnimationFrame(() => requestAnimationFrame(() => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 280 }) : setTimeout(f, 60)))); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run(); };   // start once the page has parsed and settled, so nothing stalls mid-morph
  function circleOf(wrap){   // the centred circle of the hero that matches the menu thumbnail (centre-square crop)
    const r = wrap.getBoundingClientRect(), hi = wrap.querySelector('img'), W = r.width, H = r.height;
    const C = hi && hi.naturalWidth ? cover(W, H, hi.naturalWidth, hi.naturalHeight) : { d: Math.min(W, H) };
    const d = Math.min(C.d, W, H);
    return { r, W, H, d, clip: `inset(${(H - d) / 2}px ${(W - d) / 2}px round ${d / 2}px)` };
  }
  if (window.__hand && $('#handoff') && $('#heroWrap')){
    const c = window.__hand, o = $('#handoff'), wrap = $('#heroWrap'), hi = wrap.querySelector('img'), html = document.documentElement;
    html.classList.add('hand-grad', 'hand-bg');
    let done = false;
    const go = () => requestAnimationFrame(() => {
      if (done) return; done = true; window.__handT = performance.now();
      const k = circleOf(wrap), dx = c.cx - (k.r.left + k.W / 2), dy = c.cy - (k.r.top + k.H / 2);
      const DUR = 1300;
      const a = wrap.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${c.d / k.d})`, clipPath: k.clip },
        { transform: 'translate(0px,0px) scale(1)', clipPath: `inset(0px 0px round 0px)` }
      ], { duration: DUR, easing: OPEN, fill: 'both' });
      UI.handing = true; setTimeout(() => { UI.handing = false; }, DUR + 100);
      // same frame: real hero visible at the circle, placeholder gone
      html.classList.remove('hand');
      // keep the placeholder circle over the first frames: the big hero image may need a frame to rasterise
      const fo = o.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); fo.finished.then(() => o.remove());
      setTimeout(() => html.classList.remove('hand-grad'), DUR * .45);       // overlay gradient breathes in
      setTimeout(intro, DUR * .85);   // type arrives once the window has (almost) filled the screen, never on the bare background                                          // type rises as the image decelerates
      setTimeout(() => html.classList.remove('hand-chrome'), DUR * .8);      // nav last
      a.finished.then(() => { a.cancel(); wrap.style.transform = ''; html.style.background = ''; html.classList.remove('hand-bg'); });
    });
    UI.handing = true;
    if (hi.complete && hi.naturalWidth) (hi.decode ? hi.decode() : Promise.resolve()).catch(() => {}).then(() => quiet(go));
    else { hi.addEventListener('load', () => (hi.decode ? hi.decode() : Promise.resolve()).catch(() => {}).then(() => quiet(go)), { once: true }); setTimeout(go, 1600); }
  } else setTimeout(intro, 80);

  { const w = new Image(); w.src = cfg.thumb || ''; }
  /* ── back to the selection menu: hero folds into a circle and flies to its bubble ── */
  function menuTarget(){   // mirrors index.html (field size, gutters, landing offset, bubble scale 1.12 + focus pop .05)
    const vw = innerWidth, vh = innerHeight, mob = vw <= 760, gr = Math.min(Math.max(vw * .04, 20), 64);
    const fW = mob ? vw : vw - 2 * gr, fH = mob ? Math.max(vh * .6, 380) : Math.max(Math.min(vh * .7, 680), 440);
    const t = Math.max(56, (vh - fH - 150) / 2), D = Math.min(Math.max(Math.min(fW, fH) * .2, 88), 160);
    return { cx: vw / 2, cy: t + fH / 2, d: D * 1.17 };
  }
  const back = $('#back');
  if (back) back.addEventListener('click', e => {
    e.preventDefault(); sessionStorage.setItem('toGrid', '1');
    document.documentElement.classList.add('exiting', 'hand-chrome');
    if (reduce){ location.href = 'index.html'; return; }
    UI.lenis && UI.lenis.stop();
    // reverse of the way in: the hero closes back into the same circle it opened from, the page fades to black,
    // then the menu flies that circle back to its bubble
    const T = UI.heroTarget('full');
    sessionStorage.setItem('gridBack', JSON.stringify({ cx: T.cx, cy: T.cy, d: T.d, img: cfg.thumb, id: cfg.id, rev: 1 }));
    const dark = document.createElement('div'); dark.className = 'exit-dark'; document.body.appendChild(dark);
    const wrap = $('#heroWrap'), hi = wrap && wrap.querySelector('img'), hr = wrap && wrap.getBoundingClientRect();
    const heroOn = hr && hr.bottom > innerHeight * .5 && hr.top < innerHeight * .5 && hi && hi.naturalWidth;
    let anim;
    if (heroOn){
      $$('.hero .rv, .hero .mask').forEach(m => m.classList.remove('in'));
      $$('.hero .rv, .hero .mask>span').forEach(m => m.style.transitionDelay = '0ms');
      document.documentElement.classList.add('hand-grad');
      const hero = wrap.closest('header') || wrap.parentElement;
      Object.assign(hero.style, { position: hero.style.position || 'relative', zIndex: 250, overflow: 'visible' });
      dark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      const k = circleOf(wrap);
      anim = wrap.animate([
        { transform: 'translate(0px,0px) scale(1)', clipPath: 'inset(0px 0px round 0px)' },
        { transform: `translate(${T.cx - (k.r.left + k.W / 2)}px,${T.cy - (k.r.top + k.H / 2)}px) scale(${T.d / k.d})`, clipPath: k.clip }
      ], { duration: 1100, easing: CLOSE, fill: 'forwards', delay: 120 });
    } else {
      // scrolled away: the page fades to black and the project's circle surfaces where it once opened
      dark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      const o = document.createElement('div'); o.className = 'exit-img';
      Object.assign(o.style, { left: (T.cx - T.d / 2) + 'px', top: (T.cy - T.d / 2) + 'px', width: T.d + 'px', height: T.d + 'px', borderRadius: '50%', overflow: 'hidden', background: `#111 url(${cfg.thumb}) center/cover` });
      document.body.appendChild(o);
      anim = o.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, delay: 250, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'both' });
    }
    anim.finished.then(() => { location.href = 'index.html'; });
  });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

  /* ── next up: the thumbnail flies to where the next project's hero will open, then that page picks it up ── */
  const ORDER = [
    { id: 'bc', title: 'B.C', sub: 'Modular clock', href: 'bc.html', thumb: 'img/thumbs/bc.jpg', hero: 'bc', bg: '#F6F5F1' },
    { id: 'guardian', title: 'The Guardian', sub: 'Plant pot', href: 'guardian.html', thumb: 'img/thumbs/guardian.jpg', hero: 'full', bg: '#070708' },
    { id: 'cobi', title: 'Cobi', sub: 'Coffee bike', href: 'cobi.html', thumb: 'img/thumbs/cobi.jpg', hero: 'full', bg: '#070708' },
    { id: 'chess', title: 'Chess Stool', sub: 'Gallery stool', href: 'chess.html', thumb: 'img/thumbs/chess.jpg', hero: 'full', bg: '#070708' },
  ];
  UI.heroTarget = kind => {   // mirrors each page's hero geometry (same maths as the menu)
    const vw = innerWidth, vh = innerHeight, cl = (v, a, b) => Math.min(Math.max(v, a), b);
    if (kind === 'full') return { cx: vw / 2, cy: vh / 2, d: Math.min(vw, vh) * .56 };
    if (vw > 900){ const gr = cl(vw * .045, 24, 72), gl = gr + 10, gap = cl(vw * .018, 16, 28), col = (vw - gl - gr - 11 * gap) / 12;
      const W = 7 * col + 6 * gap, H = Math.min(vh * .8, 860), left = gl + 5 * (col + gap), top = 112 + Math.max(0, (vh - 176 - H) / 2);
      return { cx: left + W / 2, cy: top + H / 2, d: Math.min(W, H) }; }
    return { cx: vw / 2, cy: vh * .62, d: Math.min(vw * .8, vh * .42) };
  };
  UI.goNext = (n, th) => {
    if (reduce){ location.href = n.href; return; }
    const T = UI.heroTarget(n.hero), r = th.getBoundingClientRect();
    sessionStorage.setItem('fromGrid', '1');
    sessionStorage.setItem('gridCircle', JSON.stringify(Object.assign({}, T, { img: n.thumb, bg: n.bg })));
    const pre = new Image(); pre.src = n.thumb;
    UI.lenis && UI.lenis.stop(); document.documentElement.classList.add('exiting', 'hand-chrome');
    const v = document.createElement('div'); v.className = 'exit-dark'; v.style.background = n.bg; document.body.appendChild(v);
    v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 100, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    const L = document.createElement('div'); L.className = 'exit-img';
    Object.assign(L.style, { left: (T.cx - T.d / 2) + 'px', top: (T.cy - T.d / 2) + 'px', width: T.d + 'px', height: T.d + 'px', borderRadius: '50%', overflow: 'hidden', background: `#111 url(${n.thumb}) center/cover` });
    document.body.appendChild(L); th.style.visibility = 'hidden';
    const s0 = r.width / T.d;
    L.animate([{ transform: `translate(${r.left + r.width / 2 - T.cx}px,${r.top + r.height / 2 - T.cy}px) scale(${s0})` }, { transform: 'translate(0px,0px) scale(1)' }],
      { duration: 950, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).finished.then(() => { location.href = n.href; });
  };
  const meIx = ORDER.findIndex(o => o.id === cfg.id), foot = $('footer.sign-off .meta');
  if (meIx >= 0 && foot){
    const n = ORDER[(meIx + 1) % ORDER.length], a = document.createElement('a');
    a.className = 'next'; a.href = n.href;
    a.innerHTML = `<span class="th"><img src="${n.thumb}" alt="" decoding="async"></span><span class="tx"><span>Next up · ${n.sub}</span><b>${n.title}</b></span><span class="ar" aria-hidden="true"><svg viewBox="0 0 14 14"><path d="M2 7h10M7.5 2.5 12 7l-4.5 4.5"/></svg></span>`;
    foot.parentNode.insertBefore(a, foot);
    a.addEventListener('click', e => { e.preventDefault(); UI.goNext(n, a.querySelector('.th')); });
  }
  if (sessionStorage.getItem('pageIn')){ sessionStorage.removeItem('pageIn'); document.documentElement.classList.add('page-in'); }

  /* nav floats clear over a full-bleed photo hero, and becomes a solid bar once the page moves on */
  const navEl = $('nav.site'), hw = $('#heroWrap'); let heroEnd = 0, heroFull = false;
  UI.onMeasure(() => { if (!hw) return; let t = 0, n = hw; while (n){ t += n.offsetTop; n = n.offsetParent; }   // layout box: ignores the hand-off transform
    heroFull = hw.offsetHeight >= innerHeight * .9 && hw.offsetWidth >= innerWidth * .9; heroEnd = t + hw.offsetHeight; });
  UI.onScroll(y => { const c = heroFull && y < heroEnd - 72; if (navEl.classList.contains('clear') !== c){ navEl.classList.toggle('clear', c); navEl.classList.toggle('photo', c); } });
  measure();
  onScroll();
})();

/* frame budget: looping animations only run while their section is on screen */
(() => { if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('offscreen', !e.isIntersecting)), { rootMargin: '25% 0px' });
  const go = () => document.querySelectorAll('main > section, main > div, section.sec, footer, .sign, .hero').forEach(s => io.observe(s));
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go(); })();
