(() => {
  'use strict';
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
  document.documentElement.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { threshold: .12 });
  $$('.up').forEach((e) => io.observe(e));

  window.RANGE = { calm, sound: false, get stopped() { return stopped; } };                /* shared with scene.js */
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

  /* DUEL: one shot (flash, bullet, hole in the paper, with sound), then down to the duels. Without motion it is a plain link. */
  const hero = $('#hero'), shot = $('#shot'), fire = $('#fire');
  const load = () => { if (calm || shot.src) return; shot.preload = 'auto'; shot.src = `/assets/shot${matchMedia('(max-width: 720px)').matches ? '-m' : ''}.mp4`; };
  const over = (down) => {
    if (!hero.classList.contains('fire')) return;
    if (down && seen) { if (window.RANGE.glide) window.RANGE.glide(); else $('#duels').scrollIntoView(); if (location.hash !== '#duels') history.pushState(null, '', '#duels'); }
    setTimeout(() => { shot.pause(); shot.classList.remove('on'); hero.classList.remove('fire'); go(); }, down ? 700 : 0);
  };
  film.addEventListener('playing', () => setTimeout(load, 1200), { once: true });
  for (const e of ['pointerenter', 'focus']) fire.addEventListener(e, load);
  fire.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || stopped || shot.readyState < 3) return;
    e.preventDefault(); if (hero.classList.contains('fire')) return;
    if (hero.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: 'instant' });
    hero.classList.add('fire'); window.RANGE.sound = true; film.pause(); shot.currentTime = 0; shot.volume = .7;
    shot.play().then(() => shot.classList.add('on'), () => over(true));
  });
  shot.addEventListener('ended', () => over(true));

  const cease = $('#cease');
  const stop = (on) => {
    stopped = on; button(); cease.setAttribute('aria-pressed', on); cease.firstElementChild.textContent = on ? cease.dataset.go : cease.dataset.stop;
    if (on) { film.pause(); over(false); } else go();
  };
  hold.addEventListener('click', () => stop(!stopped));
  cease.addEventListener('click', () => stop(!stopped));
  $$('.side').forEach((e) => e.addEventListener('click', () => {
    const at = F.scenes.find((x) => x.who === e.dataset.scene).at + .05;
    const jump = () => { film.currentTime = at; stop(false); };
    src(); if (film.readyState) jump(); else film.addEventListener('loadedmetadata', jump, { once: true });
  }));
})();
