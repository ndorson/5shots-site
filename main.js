(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  document.documentElement.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  let stopped = false; // the cease-fire button stops every film on the page

  const nav = $('#nav'), bar = () => nav.classList.toggle('on', scrollY > 30);
  addEventListener('scroll', bar, { passive: true }); bar();

  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { threshold: .12 });
  $$('.up').forEach((e) => io.observe(e));

  const go = (v) => { const p = v.play(); if (p) p.catch(() => {}); };

  /* ---------- the film: five scenes that fade into each other, one mark each ---------- */
  const FADE = 1;
  const small = matchMedia('(max-width: 720px)').matches ? '-m' : '';
  const marks = $$('.five button');
  let clips = $$('.film video'), cur = null, z = 1, seen = true, wanted = null;
  const mark = (v) => marks.find((m) => m.dataset.n === v.dataset.n);
  const load = (v) => { if (!v.src) { v.preload = 'auto'; v.src = `/assets/hero-${v.dataset.n}${small}.mp4`; } };
  const after = (v) => clips[(clips.indexOf(v) + 1) % clips.length];
  const paint = () => {
    const at = cur ? clips.indexOf(cur) : -1;
    marks.forEach((m) => {
      const i = clips.findIndex((c) => c.dataset.n === m.dataset.n);
      m.classList.toggle('on', i === at && at >= 0);
      m.style.setProperty('--p', i < 0 || i > at ? 0 : i < at ? 1 : cur.duration ? Math.min(1, cur.currentTime / (cur.duration - FADE)) : 0);
    });
  };
  const show = (v) => {
    const old = cur;
    if (old === v) return;
    wanted = null; cur = v; v.style.zIndex = ++z;
    try { v.currentTime = 0; } catch { /* not ready */ }
    v.classList.add('on');
    if (!stopped && seen) go(v);
    if (old) setTimeout(() => { if (cur !== old) { old.classList.remove('on'); old.pause(); } }, FADE * 1000 + 100);
    if (clips.length > 1) load(after(v));
    paint();
  };
  const ask = (v) => { load(v); if (v.readyState >= 3) show(v); else wanted = v; };
  clips.forEach((v) => {
    v.addEventListener('canplay', () => { if ((!cur && v === clips[0]) || wanted === v) show(v); });
    v.addEventListener('error', () => { const next = after(v); clips = clips.filter((c) => c !== v); const m = mark(v); if (m) m.disabled = true; if (!cur && clips.length) ask(next); });
    v.addEventListener('ended', () => { if (cur === v && !stopped) { v.currentTime = 0; go(v); } });
  });
  marks.forEach((m) => m.addEventListener('click', () => { const v = clips.find((c) => c.dataset.n === m.dataset.n); if (v) ask(v); }));
  const tick = () => {
    requestAnimationFrame(tick);
    if (!cur || !seen || stopped) return;
    paint();
    if (cur.duration && cur.currentTime > cur.duration - FADE && clips.length > 1) { const n = after(cur); load(n); if (n.readyState >= 3) show(n); }
  };
  if (!calm) { ask(clips[0]); requestAnimationFrame(tick); }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!cur) return; if (seen && !stopped) go(cur); else cur.pause(); }).observe($('.hero'));

  /* ---------- the match from the app ---------- */
  const duel = $('#duel'); let near = false;
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && !duel.src) { duel.src = duel.dataset.src; if (calm) duel.controls = true; }
    if (calm || stopped) return;
    if (near) { if (!duel.ended) go(duel); } else duel.pause();
  }, { threshold: .45 }).observe(duel);
  $('#again').addEventListener('click', () => { if (!duel.src) duel.src = duel.dataset.src; if (stopped) fire(false); duel.currentTime = 0; go(duel); });

  /* ---------- cease fire ---------- */
  const btn = $('#cease');
  const fire = (stop) => {
    stopped = stop; btn.setAttribute('aria-pressed', stop); btn.firstElementChild.textContent = stop ? btn.dataset.go : btn.dataset.stop;
    $$('video').forEach((v) => v.pause());
    if (!stop) { if (cur && seen) go(cur); if (near && !duel.ended && !calm) go(duel); }
  };
  btn.addEventListener('click', () => fire(!stopped));
})();
