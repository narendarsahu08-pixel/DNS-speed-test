/* Visual effects only. Reads the DOM produced by script.js; never changes test logic. */
(() => {
  'use strict';
  const d = document, root = d.documentElement, $ = id => d.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = reduce || (navigator.connection && navigator.connection.saveData) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  root.classList.add('fx');
  if (reduce) root.classList.add('fx-reduce');
  if (lite) root.classList.add('fx-lite');

  // Cards: hover spotlight and animated border
  ['topResults', 'chartSection', 'tableSection'].forEach(id => {
    const c = $(id) && $(id).firstElementChild; if (c) c.classList.add('fx-card');
  });
  d.querySelectorAll('main details').forEach(e => e.classList.add('fx-card'));
  if ($('topResults')) $('topResults').firstElementChild.classList.add('fx-glow');

  // Hero headline: per-letter reveal (aria-label keeps it readable)
  const t = $('heroTitle');
  if (t && !reduce) {
    const txt = t.textContent.trim(); let i = 0;
    t.setAttribute('aria-label', txt); t.textContent = '';
    txt.split(' ').forEach((w, k, a) => {
      const word = d.createElement('span'); word.className = 'w'; word.setAttribute('aria-hidden', 'true');
      [...w].forEach(ch => { const s = d.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = ch; word.appendChild(s); });
      t.appendChild(word); if (k < a.length - 1) t.appendChild(d.createTextNode(' '));
    });
  }

  // Scroll reveal
  const io = ('IntersectionObserver' in window && !reduce)
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 })
    : null;
  d.querySelectorAll('[data-reveal]').forEach(e => io ? io.observe(e) : e.classList.add('in'));

  // Mouse-follow glow and card spotlight (fine pointers only, rAF-throttled, passive)
  if (!lite && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let raf = 0, ev = null; const cur = $('fxCursor');
    addEventListener('pointermove', e => {
      ev = e; if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (cur) { cur.style.transform = `translate3d(${ev.clientX - 210}px,${ev.clientY - 210}px,0)`; cur.classList.add('on'); }
        const c = ev.target.closest && ev.target.closest('.fx-card');
        if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', ev.clientX - r.left + 'px'); c.style.setProperty('--my', ev.clientY - r.top + 'px'); }
      });
    }, { passive: true });
  }

  // Running state drives the radar rings
  const pc = $('progressContainer');
  if (pc) new MutationObserver(() => root.classList.toggle('fx-running', !pc.classList.contains('hidden')))
    .observe(pc, { attributes: true, attributeFilter: ['class'] });

  // Ranking: count-up of the real averages
  const rl = $('rankingList');
  if (rl && !reduce) new MutationObserver(() => {
    rl.querySelectorAll('li').forEach((li, i) => {
      li.style.setProperty('--d', i * 120 + 'ms');
      const n = li.querySelector('.font-semibold.tabnum');
      if (!n || n.dataset.done) return; n.dataset.done = '1';
      const to = parseFloat(n.textContent); if (!isFinite(to)) return;
      const t0 = performance.now();
      (function f(now) { const p = Math.min(1, (now - t0) / 700); n.textContent = (to * (1 - Math.pow(1 - p, 3))).toFixed(1); if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }).observe(rl, { childList: true });

  // Chart.js: smoother, theme-matched, motion-aware defaults
  if (window.Chart) {
    Chart.defaults.font.family = getComputedStyle(d.body).fontFamily;
    Chart.defaults.animation = { duration: reduce ? 0 : lite ? 250 : 650, easing: 'easeOutQuart' };
  }

  // Live resolver / hostname counts from the real lists
  const meta = $('fxMeta');
  const upd = () => { try { if (meta) meta.textContent = `${dnsServers.length} resolvers · ${topWebsites.length} hostnames`; } catch (e) {} };
  upd();
  if ($('settingsDrawer')) $('settingsDrawer').addEventListener('close', upd);
  if ($('toastContainer')) new MutationObserver(upd).observe($('toastContainer'), { childList: true });
})();
