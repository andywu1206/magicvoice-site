/* Shared site chrome upgrade (2026-12-18 · Harry App Store):
 * 1. Dashboard-style right-edge vertically centered sidebar collapse arrow (#sbToggle.sbedge)
 * 2. Collapsed sidebar auto-height with internal scroll so all entries stay reachable
 * 3. Scrollable 22-language dropdown (#mnuLang) + fix capture-phase scroll listener so scrolling inside .mnu never closes it
 */
(function () {
  'use strict';
  if (window.__ARIA_SITE_CHROME_EDGE_READY__) return;
  window.__ARIA_SITE_CHROME_EDGE_READY__ = true;

  if (!document.getElementById('aria-sbedge-style')) {
    var st = document.createElement('style');
    st.id = 'aria-sbedge-style';
    st.textContent = [
      '#mnuLang{max-height:min(72vh,520px);overflow-y:auto;overscroll-behavior:contain;min-width:176px}',
      '.sbtoggle.sbedge{position:fixed!important;z-index:70;margin:0!important;bottom:auto!important;width:24px!important;height:24px!important;border-radius:50%!important;',
      '  display:grid!important;place-items:center;padding:0;font:600 15px/1 var(--font,-apple-system,sans-serif)!important;color:var(--ink2);',
      '  background:rgba(255,255,255,.88)!important;border:1px solid var(--line)!important;box-shadow:0 2px 8px rgba(0,0,0,.16);cursor:pointer;transition:background .15s,color .15s,box-shadow .15s}',
      '.sbtoggle.sbedge:hover{background:#fff!important;color:var(--ink);box-shadow:0 3px 12px rgba(0,0,0,.22)}',
      'body.dark .sbtoggle.sbedge{background:rgba(48,48,54,.92)!important;border-color:rgba(255,255,255,.18)!important;color:#ddd}',
      'body.dark .sbtoggle.sbedge:hover{background:rgba(70,70,78,.96)!important;color:#fff}',
      '.sbtoggle.sbedge:focus-visible{outline:2px solid #0A84FF;outline-offset:2px}',
      'body.dark .sbtoggle.sbedge:focus-visible{outline-color:#64D2FF}',
      '@media(max-width:520px){.sbtoggle.sbedge{width:22px!important;height:22px!important;font-size:14px!important}}',
      '@media(min-width:761px){[data-v="9"].sbmin .side{height:auto!important;min-height:456px!important;max-height:calc(100svh - 132px)!important;overflow-y:auto!important;scrollbar-width:none}[data-v="9"].sbmin .side::-webkit-scrollbar{display:none}}',
      '@media(min-width:761px) and (max-height:960px){[data-v="9"].sbmin .item,[data-v="9"].sbmin #betaNav.item.beta{width:42px!important;height:42px!important;margin:0 auto 4px!important}[data-v="9"].sbmin .item img{width:36px;height:36px}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  /* Fix capture-phase scroll listener on window so scrolling inside .mnu never closes the dropdown */
  if (typeof window.closeMenus === 'function' && !window.__ariaMnuScrollFixed) {
    window.__ariaMnuScrollFixed = true;
    removeEventListener('scroll', window.closeMenus, true);
    addEventListener('scroll', function (e) {
      if (e && e.target && e.target.closest && e.target.closest('.mnu')) return;
      window.closeMenus();
    }, true);
  }

  /* Upgrade #sbToggle to Dashboard-style right-edge vertically centered arrow (keep Tab order right after aside.side) */
  var btn = document.getElementById('sbToggle');
  var side = document.querySelector('aside.side');
  if (btn && side && !btn.classList.contains('sbedge')) {
    function place() {
      var r = side.getBoundingClientRect();
      var bw = btn.offsetWidth || 24;
      var bh = btn.offsetHeight || 24;
      btn.style.left = Math.round(r.right - bw / 2) + 'px';
      btn.style.top = Math.round(r.top + r.height / 2 - bh / 2) + 'px';
    }
    function burst() {
      var t0 = Date.now();
      (function f() { place(); if (Date.now() - t0 < 600) requestAnimationFrame(f); })();
    }
    side.insertAdjacentElement('afterend', btn);
    btn.classList.add('sbedge');
    place();
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    if (window.ResizeObserver) new ResizeObserver(place).observe(side);
    btn.addEventListener('click', burst);
    side.addEventListener('transitionend', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    setTimeout(place, 300);
    setTimeout(place, 1200);
  }
})();
