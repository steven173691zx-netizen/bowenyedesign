/* ─────────────────────────────────────────────────────────────────────────
   Visual editor (Figma / Framer style). Local, or on any page whose address ends in #edit.
   Hover anything → blue outline. Click → select. Drag → move. Corner → resize. Double-click text → type.
   Right panel: size, weight, colour, spacing, position, scale, opacity, hide.  ⌘Z / ⇧⌘Z undo/redo.  Esc deselects.  E toggles.
   ───────────────────────────────────────────────────────────────────────── */
(() => {
  if (window.__edit) return; window.__edit = true;
  const AP = window.__siteEdits || { PAGE: 'index', apply() {} };
  const S = JSON.parse(JSON.stringify(window.SITE || {}));
  S.text = S.text || {}; S.matrix = S.matrix || {}; S.narrator = S.narrator || {}; S.edits = S.edits || {};
  window.SITE = S;
  const PAGE = AP.PAGE, KEY = () => PAGE + (innerWidth <= 720 ? '@m' : '');
  const REPO = (/\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] + '/' + location.pathname.split('/')[1] : 'steven173691zx-netizen/bowenyedesign'), TK = 'edit.token';
  const PAGES = [['index', 'Home'], ['bc', 'B.C'], ['guardian', 'Guardian'], ['cobi', 'Cobi'], ['chess', 'Chess']];
  const FIELDS = [['name', 'Name', 'input'], ['start', 'Under the name', 'input'], ['narrator', 'Narrator line', 'textarea'], ['kicker', 'About: small line', 'input'], ['bio', 'About: sentence', 'textarea'], ['workHeading', 'Menu: heading', 'input'], ['workHint', 'Menu: hint', 'input']];
  const INLINE = 'span,em,strong,b,i,br,small,a,sup,sub,u';

  /* ── styles ── */
  const css = document.createElement('style');
  css.textContent = `
  [data-edui]{box-sizing:border-box;font:12px/1.4 "Geist",-apple-system,system-ui,sans-serif;color:#e8e8e8;letter-spacing:0;text-transform:none;-webkit-font-smoothing:antialiased}
  [data-edui] *{box-sizing:border-box}
  #ed-hover,#ed-sel{position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000;display:none;border:1.5px solid #0D99FF}
  #ed-hover{background:rgba(13,153,255,.07)}
  #ed-sel{border-width:2px}
  #ed-sel i{position:absolute;width:9px;height:9px;background:#fff;border:1.5px solid #0D99FF;pointer-events:auto;cursor:nwse-resize}
  #ed-sel i[data-h=tl]{left:-6px;top:-6px}#ed-sel i[data-h=tr]{right:-6px;top:-6px;cursor:nesw-resize}#ed-sel i[data-h=bl]{left:-6px;bottom:-6px;cursor:nesw-resize}#ed-sel i[data-h=br]{right:-6px;bottom:-6px}
  #ed-chip{position:fixed;left:0;top:0;z-index:2147483001;display:none;pointer-events:none;background:#0D99FF;color:#fff;padding:2px 7px;border-radius:4px;font:600 11px/1.5 "Geist Mono",ui-monospace,monospace;white-space:nowrap}
  #ed-bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483002;display:none;align-items:center;gap:4px;background:#1e1e1e;border:1px solid #333;border-radius:12px;padding:5px;box-shadow:0 8px 30px rgba(0,0,0,.45)}
  html.ed-on #ed-bar{display:flex}
  #ed-bar button,#ed-bar select,#ed-pill{background:transparent;color:#e8e8e8;border:0;border-radius:8px;padding:7px 10px;font:500 12px "Geist",system-ui,sans-serif;cursor:pointer}
  #ed-bar button:hover,#ed-bar select:hover{background:#2e2e2e}
  #ed-bar button:disabled{opacity:.35;pointer-events:none}
  #ed-bar .e-go{background:#0D99FF;color:#fff}#ed-bar .e-go:hover{background:#2ba8ff}
  #ed-bar .e-sep{width:1px;height:20px;background:#333;margin:0 3px}
  #ed-bar .e-tag{color:#8a8a8a;padding:0 8px;font:11px "Geist Mono",monospace}
  #ed-pill{position:fixed;left:16px;bottom:16px;z-index:2147483002;background:#1e1e1e;border:1px solid #333;box-shadow:0 6px 20px rgba(0,0,0,.4);display:none}
  html:not(.ed-on) #ed-pill{display:block}
  #ed-toast{position:fixed;left:50%;bottom:72px;transform:translateX(-50%);z-index:2147483002;background:#1e1e1e;border:1px solid #333;border-radius:10px;padding:8px 14px;display:none;max-width:min(560px,90vw)}
  #ed-panel{position:fixed;right:12px;top:12px;bottom:84px;width:268px;z-index:2147483002;display:none;flex-direction:column;background:#1e1e1e;border:1px solid #333;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.45);overflow:hidden}
  html.ed-on #ed-panel{display:flex}
  #ed-panel .e-tabs{display:flex;border-bottom:1px solid #333}
  #ed-panel .e-tabs button{flex:1;background:transparent;border:0;color:#8a8a8a;padding:10px;font:600 12px "Geist",system-ui;cursor:pointer;border-bottom:2px solid transparent}
  #ed-panel .e-tabs button.e-on{color:#fff;border-bottom-color:#0D99FF}
  #ed-body{overflow:auto;padding:12px 12px 16px;flex:1}
  #ed-body h5{margin:14px 0 8px;font:600 10.5px "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#7d7d7d}
  #ed-body h5:first-child{margin-top:0}
  #ed-body .e-hint{color:#9a9a9a;line-height:1.6}#ed-body .e-hint b{color:#e8e8e8;font-weight:500}
  #ed-body .e-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #ed-body label{display:block;color:#8a8a8a;font-size:10.5px;margin:0 0 3px}
  #ed-body input[type=text],#ed-body input[type=number],#ed-body input[type=password],#ed-body textarea,#ed-body select{width:100%;background:#2a2a2a;color:#e8e8e8;border:1px solid transparent;border-radius:6px;padding:6px 8px;font:12px "Geist",system-ui;outline:none}
  #ed-body input:focus,#ed-body textarea:focus,#ed-body select:focus{border-color:#0D99FF}
  #ed-body textarea{min-height:70px;resize:vertical;line-height:1.45}
  #ed-body input[type=range]{width:100%;accent-color:#0D99FF}
  #ed-body input[type=color]{width:30px;height:30px;padding:0;border:0;background:none;cursor:pointer;border-radius:6px}
  #ed-body .e-row{display:flex;gap:8px;align-items:center}
  #ed-body .e-seg{display:flex;background:#2a2a2a;border-radius:6px;padding:2px}#ed-body .e-seg button{flex:1;background:transparent;border:0;color:#aaa;padding:5px;border-radius:5px;cursor:pointer;font:12px "Geist"}#ed-body .e-seg button.e-on{background:#444;color:#fff}
  #ed-body .e-btn{background:#2a2a2a;border:1px solid #3a3a3a;color:#e8e8e8;border-radius:7px;padding:7px 10px;font:12px "Geist";cursor:pointer}#ed-body .e-btn:hover{border-color:#777}
  #ed-body .e-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
  #ed-body a{color:#4fb4ff}
  #ed-body small{display:block;color:#7d7d7d;line-height:1.5;margin-top:5px}
  #ed-body .e-name{font:600 12px "Geist Mono",monospace;color:#fff;margin-bottom:10px;word-break:break-all}
  html.ed-on,html.ed-on *{cursor:default!important}
  html.ed-on [data-edui] button,html.ed-on [data-edui] select,html.ed-on [data-edui] input[type=range],html.ed-on [data-edui] input[type=color]{cursor:pointer!important}
  html.ed-on [data-edui] input[type=text],html.ed-on [data-edui] input[type=number],html.ed-on [data-edui] input[type=password],html.ed-on [data-edui] textarea{cursor:text!important}
  html.ed-on #ed-sel i{cursor:nwse-resize!important}html.ed-on #ed-sel i[data-h=tr],html.ed-on #ed-sel i[data-h=bl]{cursor:nesw-resize!important}
  html.ed-on .cur{display:none!important}
  html.ed-on [contenteditable]{cursor:text!important;outline:none}`;
  document.head.appendChild(css);

  /* ── UI shell ── */
  const mk = (tag, id, html) => { const n = document.createElement(tag); n.id = id; n.setAttribute('data-edui', ''); if (html != null) n.innerHTML = html; document.body.appendChild(n); return n; };
  const hover = mk('div', 'ed-hover'), selBox = mk('div', 'ed-sel', '<i data-h="tl"></i><i data-h="tr"></i><i data-h="bl"></i><i data-h="br"></i>'), chip = mk('div', 'ed-chip');
  const pill = mk('button', 'ed-pill', '✎ Edit'), toastEl = mk('div', 'ed-toast');
  const bar = mk('div', 'ed-bar', `<button id="edUndo" title="Undo ⌘Z">↶</button><button id="edRedo" title="Redo ⇧⌘Z">↷</button><span class="e-sep"></span>
    <select id="edPage" title="Page">${PAGES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><span class="e-tag" id="edBp"></span><span class="e-sep"></span>
    <button class="e-go" id="edPub">Publish live</button><button id="edExit">Exit</button>`);
  const panel = mk('div', 'ed-panel', `<div class="e-tabs"><button data-t="sel" class="e-on">Selection</button><button data-t="site">Site</button></div><div id="ed-body"></div>`);
  const body = panel.querySelector('#ed-body'), $b = s => bar.querySelector(s);
  $b('#edPage').value = PAGE;
  const bp = () => { $b('#edBp').textContent = innerWidth <= 720 ? 'Phone layout' : 'Desktop layout'; }; bp(); addEventListener('resize', bp);
  let toastT; const toast = (t, ms = 3500) => { toastEl.textContent = t; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => toastEl.style.display = 'none', ms); };

  /* ── state ── */
  let ON = false, sel = null, selKey = '', tab = 'sel', editing = null, drag = null, mx = -1, my = -1, hovEl = null, tickQ = false;
  const hist = [], snap = () => JSON.stringify({ e: S.edits, t: S.text }); let hi = -1;
  const pushH = () => { const s = snap(); if (hist[hi] === s) return; hist.length = hi + 1; hist.push(s); hi = hist.length - 1; if (hist.length > 100) { hist.shift(); hi--; } btnState(); };
  const btnState = () => { $b('#edUndo').disabled = hi <= 0; $b('#edRedo').disabled = hi >= hist.length - 1; };
  const restore = () => { const o = JSON.parse(hist[hi]); S.edits = o.e; S.text = o.t; syncTexts(); AP.apply(S.edits); if (sel && !document.contains(sel)) deselect(); else render(); btnState(); };
  pushH();
  const syncTexts = () => document.querySelectorAll('[data-edit]').forEach(el => { const k = el.dataset.edit, v = S.text[k]; if (v != null && k !== 'name' && el !== editing) el.textContent = v; });

  /* ── finding things under the pointer (works even where the page says pointer-events:none) ── */
  const UI = el => el.closest && el.closest('[data-edui]');
  const atomic = el => el.hasAttribute('aria-label') && /^(H[1-6]|P|DIV|SPAN)$/.test(el.tagName) && !el.matches('.bub,.bub *');
  const SKIPT = /^(SCRIPT|STYLE|CANVAS|HEAD|META|LINK|NOSCRIPT|BR|PATH|G|DEFS|USE|CIRCLE|RECT|LINE|POLYGON|POLYLINE|ELLIPSE|TITLE)$/i;
  const hasText = el => { for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; };
  const visible = el => { let n = el, i = 0; while (n && n !== document.documentElement && i++ < 9) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .05) return false; if (n === el && hasText(el)) { const m = c.color.match(/rgba?\(([^)]*)\)/); const p = m && m[1].split(/[ ,\/]+/); if (p && p.length > 3 && parseFloat(p[3]) < .05) return false; } n = n.parentElement; } return true; };
  const cand = el => {
    if (SKIPT.test(el.tagName) || el.closest('[data-edui],.field,.cur') || (el.closest('svg') && el.tagName.toLowerCase() !== 'svg')) return false;
    const a = el.parentElement && el.parentElement.closest('[aria-label]'); if (a && a !== el && atomic(a)) return false;
    if (/^(IMG|SVG|VIDEO|BUTTON|INPUT|PICTURE)$/i.test(el.tagName) || atomic(el) || hasText(el)) return true;
    return getComputedStyle(el).backgroundImage !== 'none';
  };
  const lift = el => { let p = el; while (!p.hasAttribute('data-edit') && p.parentElement && p.parentElement !== document.body && p.matches(INLINE) && [...p.parentElement.children].every(c => c.matches(INLINE))) p = p.parentElement; return p; };
  const hit = (x, y) => {
    const found = [];
    for (const el of document.body.getElementsByTagName('*')) {
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      if (!cand(el)) continue; const ar = r.width * r.height; if (ar > .8 * innerWidth * innerHeight && !hasText(el) && !/^(IMG|VIDEO|PICTURE)$/i.test(el.tagName)) continue; found.push([el, ar]);
    }
    found.sort((a, b) => a[1] - b[1]);
    for (const [el] of found) if (visible(el)) return lift(el);
    return null;
  };

  /* ── a stable address for an element, so the edit finds it again on the live site ── */
  const STATE = /^(on|in|big|live|drag|open|vis|visible|active|show|hover|is-|has-|lenis|ed-|rv$|dim|lock|go|play|ready|hot|cur|sel)/;
  const keyOf = el => {
    if (el.id) return '#' + CSS.escape(el.id);
    if (el.dataset.edit) return `[data-edit="${el.dataset.edit}"]`;
    const seg = n => { const cl = [...n.classList].filter(c => !STATE.test(c)).slice(0, 2).map(c => '.' + CSS.escape(c)).join(''); return n.tagName.toLowerCase() + cl + `:nth-child(${[...n.parentElement.children].indexOf(n) + 1})`; };
    let path = [], n = el;
    while (n && n !== document.body) { path.unshift(seg(n)); const q = path.join(' > '); try { const m = document.querySelectorAll(q); if (m.length === 1 && m[0] === el) return q; } catch (e) {} if (n.parentElement && n.parentElement.id) { path.unshift('#' + CSS.escape(n.parentElement.id)); return path.join(' > '); } n = n.parentElement; }
    return 'body > ' + path.join(' > ');
  };
  const label = el => el.tagName.toLowerCase() + (el.dataset.edit ? ' · ' + el.dataset.edit : [...el.classList].filter(c => !STATE.test(c))[0] ? '.' + [...el.classList].filter(c => !STATE.test(c))[0] : '');

  /* ── boxes ── */
  const place = (box, el) => { const r = el.getBoundingClientRect(); box.style.display = 'block'; box.style.transform = `translate(${r.left}px,${r.top}px)`; box.style.width = r.width + 'px'; box.style.height = r.height + 'px'; return r; };
  const placeChip = (el, r, txt) => { chip.textContent = txt + '  ' + Math.round(r.width) + ' × ' + Math.round(r.height); chip.style.display = 'block'; const w = chip.offsetWidth; chip.style.transform = `translate(${Math.max(4, Math.min(r.left, innerWidth - w - 4))}px,${r.top > 28 ? r.top - 24 : r.bottom + 4}px)`; };
  const frame = () => {
    if (ON) {
      if (sel && document.contains(sel)) { const r = place(selBox, sel); if (!drag) placeChip(sel, r, label(sel)); }
      else if (sel) deselect();
      if (hovEl && hovEl !== sel && document.contains(hovEl) && !drag && !editing) { const r = place(hover, hovEl); if (!sel) placeChip(hovEl, r, label(hovEl)); }
      else hover.style.display = 'none';
      if (!sel && !hovEl) chip.style.display = 'none';
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const hoverTick = () => { tickQ = false; if (!ON || drag) return; const u = document.elementFromPoint(mx, my); hovEl = (u && UI(u)) ? null : hit(mx, my); };

  /* ── edits ── */
  const map = create => { const m = S.edits[KEY()] || (create ? (S.edits[KEY()] = {}) : null); return m; };
  const getE = create => { const m = map(create); if (!m) return null; return m[selKey] || (create ? (m[selKey] = {}) : null); };
  const clean = () => { for (const k of Object.keys(S.edits)) { for (const s of Object.keys(S.edits[k])) if (!Object.keys(S.edits[k][s]).length) delete S.edits[k][s]; if (!Object.keys(S.edits[k]).length) delete S.edits[k]; } };
  const setP = (k, v) => { const e = getE(true); if (v === '' || v == null || v === false) delete e[k]; else e[k] = v; clean(); AP.apply(S.edits); };
  const tr = () => { const e = getE(false); const m = e && e.translate ? e.translate.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/) : null; return m ? [+m[1], +m[2]] : [0, 0]; };
  const textual = el => !!el && (el.dataset.edit ? true : hasText(el) && ![...el.children].some(c => !c.matches(INLINE)));
  const hex = c => { const m = (c || '').match(/[\d.]+/g); if (!m) return '#ffffff'; if ((c || '')[0] === '#') return c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c.slice(0, 7); return '#' + m.slice(0, 3).map(v => (+v | 0).toString(16).padStart(2, '0')).join(''); };

  /* ── selection + inspector ── */
  const deselect = () => { sel = null; selKey = ''; selBox.style.display = 'none'; chip.style.display = 'none'; render(); };
  const select = el => { if (sel === el) return; finishText(); sel = el; selKey = keyOf(el); setTab('sel'); };
  const setTab = t => { tab = t; panel.querySelectorAll('.e-tabs button').forEach(b => b.classList.toggle('e-on', b.dataset.t === t)); render(); };
  panel.querySelector('.e-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.t); });
  const num = (id, lab, val, step, min, max) => `<div><label>${lab}</label><input type="number" id="${id}" value="${val}" step="${step}"${min != null ? ` min="${min}"` : ''}${max != null ? ` max="${max}"` : ''}></div>`;
  const render = () => {
    if (tab === 'site') return renderSite();
    if (!sel) { body.innerHTML = `<h5>Selection</h5><div class="e-hint"><b>Hover</b> anything on the page and it gets a blue outline.<br><b>Click</b> to select it.<br><b>Drag</b> to move it. <b>Corner handles</b> resize it.<br><b>Double-click</b> text to type.<br><b>Arrow keys</b> nudge (⇧ = 10px).<br><b>⌘Z</b> undo. <b>Esc</b> deselect.<br><br>Edits are saved per layout: widen or narrow the window to edit Desktop or Phone separately.<br><br>Use <b>Site</b> for the name, narrator, matrix and saving to your Mac.</div>`; return; }
    const cs = getComputedStyle(sel), t = textual(sel), e = getE(false) || {}, fs = parseFloat(cs.fontSize), [x, y] = tr();
    const ls = cs.letterSpacing === 'normal' ? 0 : +(parseFloat(cs.letterSpacing) / fs).toFixed(2), lh = cs.lineHeight === 'normal' ? 1.2 : +(parseFloat(cs.lineHeight) / fs).toFixed(2);
    const al = e.textAlign || cs.textAlign, wt = String(Math.round(parseInt(cs.fontWeight) / 100) * 100);
    body.innerHTML = `<div class="e-name">${label(sel)}</div><div class="e-btns" style="margin:-4px 0 10px"><button class="e-btn" id="iUp">↑ Parent</button><button class="e-btn" id="iReset">Reset</button></div>
      ${t ? `<h5>Text</h5><textarea id="iText"></textarea>${sel.dataset.edit === 'name' ? '<small>The name rebuilds on reload.</small>' : ''}
      <h5>Typography</h5><div class="e-grid">${num('iFs', 'Size px', Math.round(fs), 1, 6, 400)}<div><label>Weight</label><select id="iWt">${[100, 200, 300, 400, 500, 600, 700, 800, 900].map(w => `<option ${String(w) === wt ? 'selected' : ''}>${w}</option>`).join('')}</select></div>${num('iLs', 'Spacing em', ls, .01, -.5, 2)}${num('iLh', 'Line height', lh, .05, .6, 3)}</div>
      <div class="e-seg" style="margin-top:8px">${['left', 'center', 'right'].map(a => `<button data-a="${a}" class="${al === a || (a === 'left' && al === 'start') ? 'e-on' : ''}">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')}</div>
      <h5>Colour</h5><div class="e-row"><input type="color" id="iCol" value="${hex(e.color || cs.color)}"><input type="text" id="iColT" value="${hex(e.color || cs.color)}"></div>` : ''}
      <h5>Position</h5><div class="e-grid">${num('iX', 'X', Math.round(x), 1)}${num('iY', 'Y', Math.round(y), 1)}</div>
      <h5>Scale</h5><input type="range" id="iSc" min=".3" max="3" step=".01" value="${e.scale || 1}">
      <h5>Opacity</h5><input type="range" id="iOp" min="0" max="1" step=".01" value="${e.opacity != null ? e.opacity : 1}">
      <h5>Visibility</h5><div class="e-btns" style="margin:0"><button class="e-btn" id="iHide">${e.hidden ? 'Show element' : 'Hide element'}</button></div>`;
    const q = s => body.querySelector(s);
    if (t) { q('#iText').value = sel.dataset.edit ? (S.text[sel.dataset.edit] != null ? S.text[sel.dataset.edit] : sel.textContent) : sel.textContent; }
    const live = (k, v) => { setP(k, v); }, com = () => pushH();
    const bindNum = (id, fn) => { const i = q(id); if (!i) return; i.addEventListener('input', () => { if (i.value !== '') fn(+i.value); }); i.addEventListener('change', com); };
    q('#iUp').onclick = () => { const p = sel.parentElement; if (p && p !== document.body) { const el = p; sel = null; select(el); } };
    q('#iReset').onclick = () => { const m = map(false); if (m && m[selKey]) { delete m[selKey]; clean(); AP.apply(S.edits); pushH(); render(); toast('Reset.'); } };
    q('#iHide').onclick = () => { const e2 = getE(true); if (e2.hidden) delete e2.hidden; else e2.hidden = true; clean(); AP.apply(S.edits); pushH(); render(); };
    if (t) {
      q('#iText').addEventListener('input', ev => { const v = ev.target.value; if (sel.dataset.edit) { S.text[sel.dataset.edit] = v; if (sel.dataset.edit !== 'name') sel.textContent = v; } else { getE(true).text = v; sel.textContent = v; AP.apply(S.edits); } });
      q('#iText').addEventListener('change', com);
      bindNum('#iFs', v => live('fontSize', v + 'px')); bindNum('#iLs', v => live('letterSpacing', v + 'em')); bindNum('#iLh', v => live('lineHeight', String(v)));
      q('#iWt').addEventListener('change', ev => { live('fontWeight', ev.target.value); com(); });
      body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { live('textAlign', b.dataset.a); com(); render(); });
      q('#iCol').addEventListener('input', ev => { live('color', ev.target.value); q('#iColT').value = ev.target.value; }); q('#iCol').addEventListener('change', com);
      q('#iColT').addEventListener('change', ev => { const v = ev.target.value.trim(); if (/^#[0-9a-f]{3,8}$/i.test(v)) { live('color', v); q('#iCol').value = hex(v); com(); } });
    }
    bindNum('#iX', v => live('translate', `${v}px ${tr()[1]}px`)); bindNum('#iY', v => live('translate', `${tr()[0]}px ${v}px`));
    const sc = q('#iSc'); sc.addEventListener('input', () => live('scale', +sc.value === 1 ? '' : sc.value)); sc.addEventListener('change', com);
    const op = q('#iOp'); op.addEventListener('input', () => live('opacity', +op.value === 1 ? '' : op.value)); op.addEventListener('change', com);
  };

  /* ── Site tab: words, dials, saving ── */
  const get = (o, p) => p.split('.').reduce((a, k) => (a || {})[k], o), set = (o, p, v) => { const ks = p.split('.'), l = ks.pop(); ks.reduce((a, k) => a[k] = a[k] || {}, o)[l] = v; };
  const renderSite = () => {
    const tk = localStorage.getItem(TK);
    body.innerHTML = `<h5>Words</h5>${FIELDS.map(([k, l, t]) => `<label style="margin-top:8px">${l}</label>${t === 'input' ? `<input type="text" data-k="${k}">` : `<textarea data-k="${k}"></textarea>`}`).join('')}
      <h5>Dials</h5><label>Matrix brightness</label><input type="range" min=".2" max="1.8" step=".05" data-n="matrix.brightness"><label style="margin-top:8px">Dot size</label><input type="range" min=".5" max="1.6" step=".05" data-n="matrix.dot">
      <label style="margin-top:8px">Narrator seconds</label><input type="range" min="1" max="8" step=".5" data-n="narrator.seconds">
      <label style="margin-top:10px;display:flex;gap:8px;align-items:center"><input type="checkbox" data-c="narrator.everyVisit" style="width:auto">Narrator on every visit</label>
      <h5>Save</h5><div class="e-btns" style="margin-top:0"><button class="e-btn" id="sMac">Save on this Mac</button><button class="e-btn" id="sCopy">Copy settings</button><button class="e-btn" id="sIntro">Replay intro</button><button class="e-btn" id="sAll">Reset this layout</button></div>
      <h5>Publishing</h5><div id="sTok">${tk ? 'GitHub connected ✓ <a href="#" id="sForget">disconnect</a>' : `<b style="color:#fff">One-time setup (1 min)</b><small>1. <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=Portfolio+editor&description=Edit+portfolio&expires_in=366&contents=write">Open this link</a>, choose <i>Only select repositories → bowenyedesign</i>, generate.<br>2. Paste the token here:</small><input type="password" id="sTokIn" placeholder="github_pat_…" style="margin-top:6px"><small>Stays in this browser. It can only edit this one repository.</small>`}</div>`;
    body.querySelectorAll('[data-k]').forEach(i => i.value = S.text[i.dataset.k] || '');
    body.querySelectorAll('[data-n]').forEach(i => { const v = get(S, i.dataset.n); if (v != null) i.value = v; });
    body.querySelectorAll('[data-c]').forEach(i => i.checked = !!get(S, i.dataset.c));
    body.oninput = e => { const t = e.target;
      if (t.dataset.k) { S.text[t.dataset.k] = t.value; const n = document.querySelector(`[data-edit="${t.dataset.k}"]`); if (n && t.dataset.k !== 'name') n.textContent = t.value; }
      if (t.dataset.n) { set(S, t.dataset.n, +t.value); if (t.dataset.n.startsWith('matrix')) dispatchEvent(new CustomEvent('site:matrix', { detail: S.matrix })); }
      if (t.dataset.c) set(S, t.dataset.c, t.checked); };
    body.onchange = e => { if (e.target.dataset.k || e.target.dataset.n || e.target.dataset.c) pushH(); };
    const q = s => body.querySelector(s);
    q('#sCopy').onclick = () => navigator.clipboard.writeText(out()).then(() => toast('Copied. Paste into site.config.js, or send it to Claude.'));
    q('#sIntro').onclick = () => { try { sessionStorage.removeItem('narr'); } catch (e) {} location.reload(); };
    q('#sAll').onclick = () => { const m = S.edits[KEY()]; if (m) { delete S.edits[KEY()]; AP.apply(S.edits); pushH(); toast('This layout is back to the original.'); } };
    q('#sMac').onclick = saveMac;
    const f = q('#sForget'); if (f) f.onclick = ev => { ev.preventDefault(); localStorage.removeItem(TK); renderSite(); };
    const ti = q('#sTokIn'); if (ti) ti.onchange = () => { const v = ti.value.trim(); if (v) { localStorage.setItem(TK, v); renderSite(); toast('Connected. Press Publish live.'); } };
  };
  const out = () => `window.SITE = ${JSON.stringify(S, null, 2)};\n`;
  const saveMac = () => { if (location.protocol === 'file:') return toast('This page was opened as a file, so it cannot save here. Use Publish live, or open Edit Portfolio on the Desktop.');
    toast('Saving…'); fetch('/__save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) }).then(r => r.json()).then(j => toast(j.ok ? 'Saved to site.config.js ✓' : 'Could not save: ' + (j.error || 'unknown'))).catch(() => toast('No helper running here. Use Publish live, or open Edit Portfolio on the Desktop.')); };
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const publish = async () => { const tok = localStorage.getItem(TK); if (!tok) { setTab('site'); return toast('Connect GitHub first (setup in Site tab).'); }
    toast('Publishing…', 8000); const api = `https://api.github.com/repos/${REPO}/contents/site.config.js`, H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' };
    try { const cur = await fetch(api + '?ref=main', { headers: H }); if ([401, 403, 404].includes(cur.status)) throw new Error(cur.status === 404 ? 'token cannot see the repo (choose bowenyedesign)' : 'token rejected or expired, make a new one');
      const j = await cur.json(), old = decodeURIComponent(escape(atob(j.content.replace(/\n/g, '')))), head = old.split('window.SITE')[0];
      const put = await fetch(api, { method: 'PUT', headers: H, body: JSON.stringify({ message: 'Visual editor: update site.config.js', content: b64(head + 'window.SITE = ' + JSON.stringify(S, null, 2) + ';\n'), sha: j.sha, branch: 'main' }) });
      if (!put.ok) throw new Error('GitHub said ' + put.status); toast('Published ✓ Live in about a minute.', 6000);
    } catch (err) { toast('Could not publish: ' + err.message, 6000); } };

  /* ── typing in place ── */
  const startText = el => { if (!el || !textual(el)) return false; if (el.dataset.edit === 'name') { setTab('site'); return true; }
    finishText(); editing = el; el.__before = el.textContent; try { el.contentEditable = 'plaintext-only'; } catch (e) {} if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.focus(); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); hover.style.display = 'none'; return true; };
  const finishText = () => { if (!editing) return; const el = editing; editing = null; el.removeAttribute('contenteditable'); const v = el.textContent; if (v === el.__before) return;
    if (el.dataset.edit) S.text[el.dataset.edit] = v; else { const m = map(true); const k = keyOf(el); (m[k] = m[k] || {}).text = v; if (el.__o === undefined) el.__o = el.__before; AP.apply(S.edits); } pushH(); render(); };

  /* ── pointer: select, move, resize ── */
  const block = e => { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); };
  const mine = e => ON && !UI(e.target) && !(editing && editing.contains(e.target));
  addEventListener('pointermove', e => { if (!ON) return; mx = e.clientX; my = e.clientY;
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return; drag.moved = true;
      if (drag.kind === 'move') { setP('translate', `${Math.round(drag.t[0] + dx)}px ${Math.round(drag.t[1] + dy)}px`); }
      else { const c = drag.c, r = Math.hypot(e.clientX - c[0], e.clientY - c[1]) / Math.max(1, drag.d0); if (drag.text) setP('fontSize', Math.max(6, Math.round(drag.fs * r)) + 'px'); else setP('scale', Math.max(.2, +(drag.sc * r).toFixed(2))); }
      return; }
    if (!tickQ) { tickQ = true; requestAnimationFrame(hoverTick); } }, true);
  addEventListener('pointerdown', e => { if (ON && e.target.closest && e.target.closest('#ed-sel i')) { block(e); const r = sel.getBoundingClientRect(), cs = getComputedStyle(sel), ed = getE(false) || {};
      drag = { kind: 'size', x: e.clientX, y: e.clientY, c: [r.left + r.width / 2, r.top + r.height / 2], d0: Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)), text: textual(sel), fs: parseFloat(cs.fontSize), sc: +(ed.scale || 1) }; return; }
    if (!mine(e)) return; if (e.button !== 0) return; block(e);
    const el = hit(e.clientX, e.clientY); if (!el) { finishText(); deselect(); return; }
    if (editing && editing !== el) finishText(); select(el); drag = { kind: 'move', x: e.clientX, y: e.clientY, t: tr() }; }, true);
  addEventListener('pointerup', e => { if (!ON) return; if (drag) { const d = drag; drag = null; if (d.moved) { pushH(); render(); } } }, true);
  for (const t of ['click', 'auxclick', 'mousedown', 'mouseup', 'contextmenu', 'touchstart']) addEventListener(t, e => { if (mine(e) && !(e.target.closest && e.target.closest('#ed-sel i'))) block(e); }, { capture: true, passive: false });
  addEventListener('dblclick', e => { if (!mine(e)) return; block(e); const el = hit(e.clientX, e.clientY); if (el) { if (sel !== el) select(el); if (!startText(el)) toast('This one has no plain text to type into.'); } }, true);
  addEventListener('dragstart', e => { if (ON) e.preventDefault(); }, true);
  document.addEventListener('focusout', e => { if (editing && e.target === editing) setTimeout(finishText, 0); });

  /* ── keyboard ── */
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
    if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'e' || e.key === 'E')) { toggle(!ON); e.preventDefault(); return; }
    if (!ON) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) { if (hi < hist.length - 1) { hi++; restore(); } } else if (hi > 0) { hi--; restore(); } return; }
    if (e.key === 'Escape') { if (editing) { editing.textContent = editing.__before; finishText(); } else if (typing) e.target.blur(); else if (sel) deselect(); else toggle(false); return; }
    if (typing) return;
    if (sel && /^Arrow/.test(e.key)) { e.preventDefault(); const st = e.shiftKey ? 10 : 1, [x, y] = tr(); setP('translate', `${x + (e.key === 'ArrowRight' ? st : e.key === 'ArrowLeft' ? -st : 0)}px ${y + (e.key === 'ArrowDown' ? st : e.key === 'ArrowUp' ? -st : 0)}px`); clearTimeout(window.__nt); window.__nt = setTimeout(() => { pushH(); render(); }, 300); }
    if (sel && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); getE(true).hidden = true; AP.apply(S.edits); pushH(); render(); toast('Hidden. Press ⌘Z to bring it back.'); }
    if (sel && e.key === 'Enter') { e.preventDefault(); startText(sel); }
  }, true);

  /* ── toolbar ── */
  const toggle = v => { ON = v; document.documentElement.classList.toggle('ed-on', v); if (v) { history.replaceState(null, '', '#edit'); render(); } else { finishText(); sel = null; hovEl = null; hover.style.display = selBox.style.display = chip.style.display = 'none'; history.replaceState(null, '', location.pathname + location.search); } };
  pill.onclick = () => toggle(true);
  $b('#edExit').onclick = () => toggle(false); $b('#edPub').onclick = publish;
  $b('#edUndo').onclick = () => { if (hi > 0) { hi--; restore(); } }; $b('#edRedo').onclick = () => { if (hi < hist.length - 1) { hi++; restore(); } };
  $b('#edPage').onchange = e => { location.href = e.target.value + '.html#edit'; };
  btnState();
  window.__ed = { S, select, keyOf, hit, toggle };
  if (location.hash === '#edit' || window.__editWanted) toggle(true);
})();
