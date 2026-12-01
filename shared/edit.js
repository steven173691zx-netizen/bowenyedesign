/* ─────────────────────────────────────────────────────────────────────────
   Edit mode (local only; never published). Press E, or open the page with #edit.
   Click any outlined text to jump to its field; type; sliders change the look live; Save writes site.config.js
   (needs the local helper: double-click "Edit Portfolio" on the Desktop). Without it, "Copy" gives you the settings to paste.
   ───────────────────────────────────────────────────────────────────────── */
(() => {
  if (window.__edit) return; window.__edit = true;
  const S = JSON.parse(JSON.stringify(window.SITE || { text: {}, matrix: {}, narrator: {} }));
  S.text = S.text || {}; S.matrix = S.matrix || {}; S.narrator = S.narrator || {};
  const REPO = (/\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] + '/' + location.pathname.split('/')[1] : 'steven173691zx-netizen/bowenyedesign'), TK = 'edit.token';
  const FIELDS = [['name', 'Name', 'input'], ['start', 'Under the name', 'input'], ['narrator', 'Narrator line', 'textarea'], ['kicker', 'About: small line', 'input'], ['bio', 'About: sentence', 'textarea'], ['workHeading', 'Menu: heading', 'input'], ['workHint', 'Menu: hint', 'input']];
  const css = document.createElement('style');
  css.textContent = `
  #ed{position:fixed;left:16px;bottom:16px;z-index:100000;width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#101012;color:#ECEAE5;border:1px solid #2c2c30;border-radius:14px;font:12px/1.45 "Geist Mono",ui-monospace,Menlo,monospace;padding:14px 14px 12px;display:none;box-shadow:0 12px 40px rgba(0,0,0,.5)}
  html.ed-on #ed{display:block}
  #ed h4{margin:0 0 10px;font:600 11px "Geist Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a9a9a;display:flex;justify-content:space-between}
  #ed label{display:block;margin:9px 0 3px;color:#8a8a8a;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase}
  #ed input[type=text],#ed textarea{width:100%;box-sizing:border-box;background:#18181b;color:#ECEAE5;border:1px solid #2c2c30;border-radius:8px;padding:7px 9px;font:12px/1.4 "Geist",system-ui,sans-serif;outline:none}
  #ed textarea{min-height:64px;resize:vertical}
  #ed input:focus,#ed textarea:focus{border-color:#E5384F}
  #ed .row{display:flex;align-items:center;gap:10px}#ed .row span{min-width:34px;text-align:right;color:#9a9a9a}
  #ed input[type=range]{flex:1;accent-color:#E5384F}
  #ed .btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
  #ed button{background:#1d1d21;color:#ECEAE5;border:1px solid #34343a;border-radius:8px;padding:7px 10px;font:11px "Geist Mono",monospace;cursor:pointer}
  #ed button:hover{border-color:#8a8a8a}#ed button.go{background:#E5384F;border-color:#E5384F;color:#fff}
  #ed .tok{margin-top:12px;padding-top:10px;border-top:1px solid #2c2c30}#ed .tok a{color:#E5384F}#ed .tok small{display:block;color:#7a7a7a;line-height:1.5;margin-top:4px}
  #ed .msg{margin-top:9px;color:#8a8a8a;min-height:15px}
  html.ed-on [data-edit]{outline:1px dashed rgba(229,56,79,.7);outline-offset:4px;cursor:text;pointer-events:auto!important}
  html.ed-on [data-edit]:hover{outline-style:solid;background:rgba(229,56,79,.08)}
  html.ed-on .narr-in{opacity:1!important;transform:none!important}
  html.ed-on .narr{opacity:1!important}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'ed';
  el.innerHTML = `<h4><span>Edit mode</span><span>Esc to exit</span></h4>
    ${FIELDS.map(([k, l, t]) => `<label>${l}</label>${t === 'input' ? `<input type="text" data-k="${k}">` : `<textarea data-k="${k}"></textarea>`}`).join('')}
    <label>Matrix brightness</label><div class="row"><input type="range" min=".2" max="1.8" step=".05" data-n="matrix.brightness"><span></span></div>
    <label>Dot size</label><div class="row"><input type="range" min=".5" max="1.6" step=".05" data-n="matrix.dot"><span></span></div>
    <label>Narrator seconds</label><div class="row"><input type="range" min="1" max="8" step=".5" data-n="narrator.seconds"><span></span></div>
    <label style="display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-size:11.5px"><input type="checkbox" data-c="narrator.everyVisit">Narrator on every visit (not only the first)</label>
    <div class="btns"><button class="go" id="edPub">Save &amp; publish live</button><button id="edSave">Save on this Mac</button><button id="edCopy">Copy</button><button id="edIntro">Replay intro</button><button id="edReset">Undo changes</button></div>
    <div class="tok" id="edTok"></div>
    <div class="msg" id="edMsg">Changes are live. Words refresh when you save.</div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), msg = t => { $('#edMsg').textContent = t; };
  const get = (o, p) => p.split('.').reduce((a, k) => (a || {})[k], o), set = (o, p, v) => { const ks = p.split('.'); const l = ks.pop(); ks.reduce((a, k) => a[k] = a[k] || {}, o)[l] = v; };
  const fill = () => { el.querySelectorAll('[data-k]').forEach(i => i.value = S.text[i.dataset.k] || ''); el.querySelectorAll('[data-n]').forEach(i => { i.value = get(S, i.dataset.n) ?? i.value; i.nextElementSibling.textContent = i.value; }); el.querySelectorAll('[data-c]').forEach(i => i.checked = !!get(S, i.dataset.c)); };
  fill();
  el.addEventListener('input', e => { const t = e.target;
    if (t.dataset.k){ S.text[t.dataset.k] = t.value; const n = document.querySelector(`[data-edit="${t.dataset.k}"]`); if (n && t.dataset.k !== 'name' && !['bio', 'workHeading'].includes(t.dataset.k)) n.textContent = t.value; msg('Edited. Save to see it fully applied.'); }
    if (t.dataset.n){ set(S, t.dataset.n, +t.value); t.nextElementSibling.textContent = t.value; window.SITE = S; if (t.dataset.n.startsWith('matrix')) { window.dispatchEvent(new CustomEvent('site:matrix', { detail: S.matrix })); } }
    if (t.dataset.c){ set(S, t.dataset.c, t.checked); } });
  const body = () => `window.SITE = ${JSON.stringify(S, null, 2)};\n`;
  $('#edCopy').onclick = () => { navigator.clipboard.writeText(body()).then(() => msg('Copied. Paste it into site.config.js (or send it to Claude).')); };
  $('#edIntro').onclick = () => { try { sessionStorage.removeItem('narr'); } catch (e) {} location.hash = ''; location.reload(); };
  $('#edReset').onclick = () => location.reload();
  $('#edSave').onclick = () => { msg('Saving…'); if (location.protocol === 'file:') return msg('This page was opened as a file, so it cannot save. Use Save & publish live, or open Edit Portfolio.');
    fetch('/__save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) }).then(r => r.json()).then(j => { if (j.ok){ msg('Saved to site.config.js ✓ reloading…'); try { sessionStorage.removeItem('narr'); } catch (e) {} setTimeout(() => { location.hash = '#edit'; location.reload(); }, 500); } else msg('Could not save: ' + (j.error || 'unknown')); })
      .catch(() => msg('No helper running, so I can\'t write the file. Use Copy, or open "Edit Portfolio" from the Desktop.')); };
  /* Save & publish: commits site.config.js to GitHub from the browser (works in Safari, on any device, no Terminal) */
  const tokUI = () => { const t = localStorage.getItem(TK);
    $('#edTok').innerHTML = t ? `GitHub connected ✓ <a href="#" id="edForget">disconnect</a>` :
      `<b>One-time setup (1 min)</b><small>1. <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=Portfolio+editor&description=Edit+portfolio+text&expires_in=366&contents=write">Open this link</a> → under <i>Repository access</i> choose <i>Only select repositories</i> → <i>bowenyedesign</i> → Generate token.<br>2. Paste it here:</small><input type="password" id="edTokIn" placeholder="github_pat_…" style="margin-top:6px;width:100%;box-sizing:border-box;background:#18181b;color:#ECEAE5;border:1px solid #2c2c30;border-radius:8px;padding:7px 9px"><small>Stays in this browser only. It can only edit this one repository.</small>`;
    const f = $('#edForget'); if (f) f.onclick = ev => { ev.preventDefault(); localStorage.removeItem(TK); tokUI(); };
    const i = $('#edTokIn'); if (i) i.onchange = () => { const v = i.value.trim(); if (v){ localStorage.setItem(TK, v); tokUI(); msg('Connected. Now press Save & publish live.'); } }; };
  tokUI();
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  $('#edPub').onclick = async () => { const tok = localStorage.getItem(TK); if (!tok) return msg('Connect GitHub first (setup below).');
    msg('Publishing…'); const api = `https://api.github.com/repos/${REPO}/contents/site.config.js`, H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' };
    try { const cur = await fetch(api + '?ref=main', { headers: H }); if (cur.status === 401 || cur.status === 403 || cur.status === 404) throw new Error(cur.status === 404 ? 'token cannot see the repo (choose bowenyedesign when creating it)' : 'token rejected or expired, make a new one');
      const j = await cur.json(), old = decodeURIComponent(escape(atob(j.content.replace(/\n/g, '')))), head = old.split('window.SITE')[0];
      const out = head + 'window.SITE = ' + JSON.stringify(S, null, 2) + ';\n';
      const put = await fetch(api, { method: 'PUT', headers: H, body: JSON.stringify({ message: 'Edit mode: update site.config.js', content: b64(out), sha: j.sha, branch: 'main' }) });
      if (!put.ok) throw new Error('GitHub said ' + put.status); msg('Published ✓ Live in about 1 minute. (Next time you run Publish Portfolio on the Mac, these edits are pulled in first.)');
    } catch (err) { msg('Could not publish: ' + err.message); } };
  const on = v => { document.documentElement.classList.toggle('ed-on', v); if (v) history.replaceState(null, '', '#edit'); else history.replaceState(null, '', location.pathname + location.search); };
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) { if (e.key === 'Escape') { e.target.blur(); on(false); } return; }
    if (e.key === 'e' || e.key === 'E'){ if (e.metaKey || e.ctrlKey || e.altKey) return; on(!document.documentElement.classList.contains('ed-on')); } else if (e.key === 'Escape') on(false); });
  /* clicking an outlined text jumps to its field instead of doing what a click normally does */
  document.addEventListener('click', e => { if (!document.documentElement.classList.contains('ed-on')) return; const t = e.target.closest('[data-edit]'); if (!t) return;
    e.preventDefault(); e.stopPropagation(); const f = el.querySelector(`[data-k="${t.dataset.edit}"]`); if (f){ f.focus(); f.select && f.select(); f.scrollIntoView({ block: 'nearest' }); } }, true);
  if (location.hash === '#edit') on(true);
})();
