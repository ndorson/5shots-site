(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  document.documentElement.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { threshold: .12 });
  $$('.up').forEach((e) => io.observe(e));

  window.RANGE = { calm, get stopped() { return stopped; } };                /* shared with sound.js and scene.js */
  if (!calm) document.documentElement.classList.add('move');

  /* The film is one file. website/film.json (made with it) says which second shows whom and when a shot lands. */
  const film = $('#film'), hold = $('#hold'), tag = $('#tag'), a = $('.side.a'), b = $('.side.b'), F = window.FILM;
  let stopped = calm, seen = true;
  const src = () => { if (!film.src) film.src = `/assets/film${matchMedia('(max-width: 720px)').matches ? '-m' : ''}.mp4`; };
  const go = () => { if (stopped || !seen || $('#hero').classList.contains('fire')) return; src(); const p = film.play(); if (p) p.catch(() => {}); };
  const side = (el, n, on, score) => { el.classList.toggle('on', on); [...el.querySelectorAll('.dots i')].forEach((d, i) => d.classList.toggle('hit', i < n)); el.querySelector('output').textContent = score; };
  const paint = () => {
    const t = film.currentTime, s = F.scenes.findLast((x) => t >= x.at) || F.scenes[0], n = (l) => l.filter((x) => t >= x).length, end = t >= F.score.at;
    side(a, n(F.you), s.who !== 'rival', end ? F.score.you : ''); tag.classList.toggle('r', s.who === 'rival'); side(b, n(F.rival), s.who !== 'you', end ? F.score.rival : '');
  };
  const button = () => { hold.classList.toggle('off', stopped); hold.setAttribute('aria-label', stopped ? hold.dataset.play : hold.dataset.pause); };
  film.addEventListener('playing', () => film.classList.add('on'));
  const tick = () => { requestAnimationFrame(tick); if (!film.paused) paint(); };
  requestAnimationFrame(tick); paint(); button(); go();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else film.pause(); }).observe($('#hero'));

  /* DUEL: the slide is racked (click, click), one shot (flash, bullet, hole in the paper), then down to the duels. Without motion it is a plain link. */
  const hero = $('#hero'), shot = $('#shot'), fire = $('#fire');
  const load = () => { if (calm || shot.src) return; shot.preload = 'auto'; shot.src = `/assets/shot${matchMedia('(max-width: 720px)').matches ? '-m' : ''}.mp4`; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* click, click: a round goes into the chamber. When the page opens and whenever the sound comes on. */
  let busy = false;
  window.RANGE.rack = () => {
    if (calm || stopped || busy || hero.classList.contains('fire')) return; if (window.RANGE.sfx) window.RANGE.sfx.play('rack', { vol: .8 });
    if (scrollY > 5 || fire.classList.contains('live')) return; hero.classList.remove('rack'); void hero.offsetWidth; hero.classList.add('rack');
  };
  fire.addEventListener('animationend', (e) => { if (e.animationName === 'rack') hero.classList.remove('rack'); });
  if (!calm) Promise.all([wait(1050), ...[...fire.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))]).then(() => requestAnimationFrame(() => { if (scrollY <= 5) window.RANGE.rack(); }));
  const over = (down) => {
    if (!hero.classList.contains('fire')) return;
    if (down && seen) { if (window.RANGE.glide) window.RANGE.glide(); else $('#duels').scrollIntoView(); if (location.hash !== '#duels') history.pushState(null, '', '#duels'); }
    setTimeout(() => { shot.pause(); shot.classList.remove('on'); hero.classList.remove('fire'); go(); }, down ? 700 : 0);
  };
  film.addEventListener('playing', () => setTimeout(load, 1200), { once: true });
  for (const e of ['pointerenter', 'focus']) fire.addEventListener(e, load);
  fire.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && window.RANGE.sfx && !hero.matches('.fire, .rack')) window.RANGE.sfx.play('back', { vol: .16, rate: 1.25 }); });
  fire.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || stopped || shot.readyState < 3) return;
    e.preventDefault(); if (busy || hero.classList.contains('fire')) return; busy = true;
    if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' });
    const S = window.RANGE.sfx; hero.classList.remove('rack');
    Promise.race([S ? S.wake() : 0, wait(400)]).catch(() => {}).then(() => { hero.classList.add('rack'); if (S) S.play('rack'); return wait(430); }).then(() => {
      hero.classList.remove('rack'); busy = false; if (stopped) return; hero.classList.add('fire'); film.pause(); shot.currentTime = 0; shot.muted = true;
      return shot.play().then(() => { shot.classList.add('on'); if (S) { S.play('shot', { wait: .06 }); S.play('whiz', { wait: .5, vol: .7 }); S.play('paper', { wait: 1.38 }); } }, () => over(true));   /* the times are those of film/shot.py */
    });
  });
  shot.addEventListener('ended', () => over(true));

  /* the phone on top leans towards the mouse, its reflection moves along */
  const phone = $('.pop .phone');
  if (!calm && phone && matchMedia('(hover: hover) and (min-width: 721px)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false;
    const lean = () => { x += (tx - x) * .09; y += (ty - y) * .09; phone.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); phone.style.setProperty('--rx', (y * -6).toFixed(2) + 'deg'); phone.style.setProperty('--g', (30 + x * 34).toFixed(1) + '%'); on = seen && Math.abs(tx - x) + Math.abs(ty - y) > .003; if (on) requestAnimationFrame(lean); };
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !seen) return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!on) { on = true; requestAnimationFrame(lean); } }, { passive: true });
  }

  const cease = $('#cease');
  const stop = (on) => {
    stopped = on; button(); cease.setAttribute('aria-pressed', on); cease.firstElementChild.textContent = on ? cease.dataset.go : cease.dataset.stop;
    if (on) { film.pause(); over(false); if (window.RANGE.sfx) window.RANGE.sfx.hush(); } else go();
  };
  hold.addEventListener('click', () => stop(!stopped));
  cease.addEventListener('click', () => stop(!stopped));
  $$('.side').forEach((e) => e.addEventListener('click', () => {
    const at = F.scenes.find((x) => x.who === e.dataset.scene).at + .05;
    const jump = () => { film.currentTime = at; stop(false); };
    src(); if (film.readyState) jump(); else film.addEventListener('loadedmetadata', jump, { once: true });
  }));
})();
