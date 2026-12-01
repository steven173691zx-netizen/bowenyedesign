/* Applies the visual edits saved in site.config.js (SITE.edits) to the current page, and loads the editor when asked.
   Safe by design: only a whitelist of properties, values must look like plain CSS values. */
(function () {
  var PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  var P = { fontSize: 'font-size', fontWeight: 'font-weight', color: 'color', letterSpacing: 'letter-spacing', lineHeight: 'line-height', textAlign: 'text-align', opacity: 'opacity', translate: 'translate', scale: 'scale' };
  var OK = /^[#\w\s.,%()+\-]+$/;
  var st = document.createElement('style'); st.id = 'site-edits-style'; document.head.appendChild(st);
  var applied = {};
  function block(map) {
    var r = '';
    for (var sel in map) {
      if (/[{}<>;]/.test(sel)) continue;
      var o = map[sel], d = '';
      for (var k in P) { if (o[k] == null || o[k] === '') continue; var v = String(o[k]); if (OK.test(v)) d += P[k] + ':' + v + '!important;'; }
      if (o.hidden) d += 'display:none!important;';
      if (d) r += sel + '{' + d + '}';
    }
    return r;
  }
  function apply(edits) {
    edits = edits || {};
    var map = edits[PAGE] || {}, m = block(edits[PAGE + '@m'] || {});
    st.textContent = block(map) + (m ? '@media (max-width:720px){' + m + '}' : '');
    var now = {};
    for (var sel in map) {
      if (map[sel].text == null) continue;
      var el = null; try { el = document.querySelector(sel); } catch (e) {}
      if (!el) continue;
      if (el.__o === undefined) el.__o = el.textContent;
      if (el.textContent !== map[sel].text) el.textContent = map[sel].text;
      now[sel] = el;
    }
    for (var s2 in applied) if (!now[s2] && applied[s2].__o !== undefined) applied[s2].textContent = applied[s2].__o;
    applied = now;
  }
  window.__siteEdits = { PAGE: PAGE, apply: apply };
  apply((window.SITE || {}).edits);
  addEventListener('load', function () { setTimeout(function () { apply((window.SITE || {}).edits); }, 700); });
  function loadEditor() { if (window.__edit || window.__editLoading) return; window.__editLoading = true; var e = document.createElement('script'); e.src = 'shared/edit.js'; document.body.appendChild(e); }
  if (location.hash === '#edit') window.__editWanted = true;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:' || location.hash === '#edit') loadEditor();
  addEventListener('hashchange', function () { if (location.hash === '#edit') { window.__editWanted = true; if (window.__ed) window.__ed.toggle(true); else loadEditor(); } });
})();
