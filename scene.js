/* The shot between the film and the duels. Scrolling fires the steel DUEL slide: it snaps back, brass comes out, hangs in
   the middle of the screen and falls with the page until it lands on the VS plate. Also what happens further down the page.
   Only transform and opacity, one canvas, and nothing at all with "reduce motion". */
(() => {
  'use strict';
  const R = window.RANGE, $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], S = $('#scene');
  if (!R || R.calm || !S) return;
  const cv = $('#fx'), g = cv.getContext('2d'), block = $('.block'), mv = $('.block .mv'), wall = $('.wall'), t1 = $('.t1'), t2 = $('.t2'), flash = $('.flash'), vSm = $('.v-smoke'), vSp = $('.v-spark');
  const split = $('.split'), vs = $('.split .vs'), duels = $('#duels'), one = $('.one'), holes = $$('.group i'), tour = $('.tour'), phone = $('.tour .phone'), shields = $$('.shields img');
  const FIRE = .27, SHUT = .60, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = 6.2832, TILT = .75, N = 40;
  let W, H, NAV, SH, dpr, small, cell;
  const size = () => { W = document.documentElement.clientWidth; H = innerHeight; small = W <= 720; NAV = small ? 62 : 72; SH = $('.stage').clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; };

  /* pictures and clips come when the visitor gets near */
  let shell = null; const wisp = new Image(); let asked = false;
  const load = () => {
    if (asked) return; asked = true; const m = W * dpr <= 1100; cell = m ? 400 : 640; const pic = new Image(); pic.src = `/assets/shell${m ? '-m' : ''}.webp`; pic.decode().then(() => createImageBitmap(pic)).then((b) => { shell = b; g.globalAlpha = .01; g.drawImage(b, 0, 0, cell, cell, 0, 0, 2, 2); g.globalAlpha = 1; run(); }).catch(() => {});   /* unpacked and on the graphics card before it is needed */
     wisp.src = '/assets/wisp.webp';
    for (const [v, f] of [[vSm, 'smoke'], [vSp, 'spark']]) { v.preload = 'auto'; v.src = `/assets/${f}.mp4`; v.addEventListener('ended', () => v.classList.remove('on')); }
    $$('.block img').forEach((i) => { i.loading = 'eager'; });
  };

  /* steel sounds, only after the visitor has pressed DUEL once */
  let ac, steel;
  const sound = (at, len, vol = .5) => {
    if (!R.sound || R.stopped) return;
    if (!ac) { try { ac = new AudioContext(); } catch { return; } fetch('/assets/steel.m4a').then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { steel = b; }).catch(() => {}); return; }
    if (!steel) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = steel; v.gain.value = vol; s.connect(v).connect(ac.destination); s.start(0, at, len);
  };

  /* sparks, dust, smoke */
  let bits = [], puffs = [], streaks = [];
  const sparks = (x, y, n, o = {}) => { if (R.stopped) return; const { dir = -1.57, spread = 1.5, v = 900, life = .6, page = 0 } = o; for (let i = 0; i < n; i++) { const a = dir + rnd(-spread, spread) * rnd(.3, 1), s = v * rnd(.25, 1); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: life * rnd(.5, 1.3), w: rnd(1, 2.4), page }); } };
  const dust = (x, y, n = 14) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(60, 420); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, l: 1, d: rnd(.3, .7), w: rnd(1.5, 4), paper: true, page: 1 }); } };
  const puff = (x, y, o = {}) => { if (puffs.length < 40) puffs.push({ x, y, vx: rnd(-16, 16) + (o.vx || 0), vy: rnd(-46, -18) + (o.vy || 0), r: o.r || 60, g: o.g || 60, a: o.a || .3, l: 1, d: o.d || 1.9, t: rnd(0, TAU), w: rnd(-.4, .4), k: Math.random() < .5 ? 0 : 1, page: o.page || 0 }); };
  const streak = (y, col) => { if (!R.stopped) streaks.push({ y, l: 0, col }); };

  const Z = { c: 0, open: 0, ov: 0, pan: 0, kick: 0, kv: 0, fired: false, shut: true, turn: 0, slam: false, hits: 0 };
  let fly = null, landed = false, bumped = 0, wispT = 0, lastY = scrollY, last = 0, on = false;

  const face = (f) => Math.atan2(Math.sin(f) * Math.cos(TILT), Math.cos(f));
  const drawShell = (x, y, s, f, a = 1) => {
    if (!shell || a <= 0) return; f = ((f % TAU) + TAU) % TAU; const i = Math.round(f / TAU * N) % N; let d = face(f) - face(i / N * TAU); if (d > 3) d -= TAU; if (d < -3) d += TAU;
    g.globalAlpha = a; g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); g.rotate(-d); g.drawImage(shell, (i % 8) * cell, (i >> 3) * cell, cell, cell, -s / 2, -s / 2, s, s); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
  };
  const mouth = (x, y, s, f) => [x + Math.cos(f) * s * .4, y - Math.sin(f) * Math.cos(TILT) * s * .4];

  const play = (v, x, y, w) => { if (!v.src || v.readyState < 2) return; const b = v.parentElement.getBoundingClientRect(); v.style.width = w + 'px'; v.style.transform = `translate(${x - b.left - w / 2}px,${y - b.top - w * .5625 * .97}px)`; v.currentTime = 0; v.classList.add('on'); const p = v.play(); if (p) p.catch(() => v.classList.remove('on')); };
  const port = () => { const b = block.getBoundingClientRect(); return [b.left + b.width * .775, b.top + b.height * .20, b.width]; };
  const shoot = () => {
    if (R.stopped) return; const [x, y, w] = port(); Z.kv = 26; play(vSm, x, y + w * .02, w * (small ? 1.15 : .80)); play(vSp, x, y + w * .04, w * (small ? 1.5 : .95));
    flash.animate([{ opacity: 1 }, { opacity: .85, offset: .25 }, { opacity: 0 }], { duration: 190, easing: 'ease-out' }); wall.animate([{ filter: 'brightness(3.2) sepia(.5)' }, { filter: 'none' }], { duration: 260, easing: 'ease-out' });
    sparks(x, y, small ? 34 : 70, { v: w * 1.15, spread: 1.1, dir: -1.35, life: .7 }); for (let i = 0; i < 5; i++) puff(x + rnd(-20, 20), y, { r: w * .06, g: w * .10, a: .30, vy: -60 }); for (let i = 0; i < 3; i++) puff(x - w * .76, y + w * .04, { r: w * .05, g: w * .09, a: .3, vx: -110 });
    sound(0, .25, .55);
  };
  const clack = () => { Z.kv = -9; const [x, y, w] = port(); sparks(x - w * .24, y + w * .02, small ? 10 : 22, { v: w * .5, spread: 1.2, life: .4 }); sound(.3, .3, .6); };

  const frame = (now) => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const sy = scrollY, dy = sy - lastY; lastY = sy;
    const r = S.getBoundingClientRect(), len = r.height - SH, p = (NAV - r.top) / len, near = r.top < H && r.bottom > -H * 1.6; let busy = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);

    /* ---------- the slide ---------- */
    if (near) {
      busy = true;
      if (!Z.fired && p >= FIRE) { Z.fired = true; Z.shut = false; if (p < .95) shoot(); }
      if (Z.fired && p < FIRE - .03) { Z.fired = false; landed = false; fly = null; }
      const want = Z.fired && p < SHUT ? 1 : 0; if (want) { Z.ov = 0; Z.open = Math.min(1, Z.open + dt / .055); } else { Z.ov += 70 * dt; Z.open = Math.max(0, Z.open - Z.ov * dt); } Z.pan += (want - Z.pan) * (1 - Math.exp(-dt * 5));
      if (Z.fired && !want && !Z.shut && Z.open < .05) { Z.shut = true; if (p < 1.1) clack(); }
      Z.kv += (-Z.kick * 420 - Z.kv * 17) * dt; Z.kick += Z.kv * dt;
      const inn = ss(-.55, .12, p), pull = ss(FIRE - .08, FIRE, p) * (Z.fired ? 0 : 1), away = ss(SHUT + .02, 1, p), w = block.offsetWidth, sh = Math.abs(Z.kick) > .02 ? Z.kick : 0;
      mv.style.transform = `translate3d(${(Z.open * 25.5 - pull * .5).toFixed(3)}%,${(pull * .5).toFixed(3)}%,0)`;
      block.style.transform = `translate3d(${(sh * w * .010 - Z.pan * w * (small ? .13 : .10)).toFixed(2)}px,${(mix(SH * .22, 0, inn) - away * SH * .40 - sh * w * .004).toFixed(2)}px,0) scale(${(mix(1.32, 1, inn) - pull * .012 - ss(FIRE, .5, p) * .10 - away * .1).toFixed(4)}) rotate(${(sh * .85).toFixed(3)}deg)`;
      block.style.opacity = (mix(.15, 1, ss(-.5, -.05, p)) * (1 - ss(.80, 1, p) * .75)).toFixed(3); wall.style.transform = `translate3d(0,${(-clamp(p, -.2, 1.2) * 11).toFixed(2)}%,0)`;
      const a = ss(-.10, .02, p) * (1 - ss(FIRE - .01, FIRE + .07, p)); t1.style.opacity = a.toFixed(3); t1.style.transform = `translate3d(0,${((1 - ss(-.1, .02, p)) * 40 - ss(FIRE - .01, FIRE + .07, p) * 60).toFixed(1)}px,0)`;
      const b = ss(.40, .47, p) * (1 - ss(.70, .78, p)); t2.style.opacity = b.toFixed(3); t2.style.transform = `translate3d(0,${((1 - ss(.40, .47, p)) * 40 - ss(.70, .78, p) * 60).toFixed(1)}px,0)`;

      /* ---------- the brass ---------- */
      const v = vs.getBoundingClientRect(), vx = v.left + v.width / 2, vy = v.top + v.height / 2 - v.height * .5, c = Z.fired && (Z.open > .75 || Z.c > .02 || p > SHUT) ? Math.max(.20, clamp((p - FIRE) / (1 - FIRE))) : 0; Z.c += (c - Z.c) * (1 - Math.exp(-dt * (Z.fired ? 7.5 : 14)));
      const small_ = Math.min(W * .30, SH * .24), big = Math.min(W * .80, SH * .74), rest = NAV + SH * .55; land = Math.min(Math.max(rest, restVS + 26), NAV + SH * .80);
      if (landed && vy > land + 80) { landed = false; fly = null; }
      if (Z.c > .004 && !landed) {
        const [px, py, bw] = port(), q = Z.c, k = ss(0, .42, q), X = W / 2, Y = NAV + SH * .47, e = 1 - (1 - clamp(q / .42)) ** 2, cx = mix(px, X, .25), cyy = py - SH * .34; let x = mix(mix(px, cx, e), mix(cx, X, e), e), y = mix(mix(py, cyy, e), mix(cyy, Y, e), e), s = mix(bw * .222, big, k ** 1.3);
        const down = ss(.60, 1, q); y = mix(y, land - small_ * .28, down); s = mix(s, small_, ss(.62, 1.0, q)); const past = Math.max(0, (p - 1) * len), room = Math.max(1, (vy - land) + past), kk = clamp(past / room); if (p > 1) x = mix(X, vx, kk) + Math.sin(kk * 3.1416) * W * (small ? .30 : .31);
        const f = Math.PI + e * 7.4 + q * 5.2 + down * 5 + past / 190 + Math.sin(now / 1900) * .16;
        if (q < .05) { g.save(); g.beginPath(); g.rect(0, 0, W, py + bw * .03); g.clip(); }
        const sp = Math.abs(f - Z.turn) / dt; Z.turn = f; for (let i = Math.min(3, Math.floor(sp / 9)); i > 0; i--) drawShell(x, y, s, f - Math.sign(dy || 1) * i * sp * dt * .22, .16); drawShell(x, y, s, f, 1); if (q < .05) g.restore();
        wispT -= dt; if (wispT < 0 && !R.stopped && q < .97) { const [mx, my] = mouth(x, y, s, f); wispT = .10; puff(mx, my, { r: s * .10, g: s * .22, a: .30 * (1 - q * .6), d: 1.7 }); }
        if (p > 1 && vy <= land) { landed = true; const first = !fly; fly = { x, y, vx: (small ? .5 : .75) * W * .5, vy: -640, f, w: 11, s, a: 1 }; if (first && v.top < H) { vs.classList.remove('tick'); void vs.offsetWidth; vs.classList.add('tick'); sparks(vx, v.top, small ? 26 : 46, { v: 760, spread: 1.4, life: .55, page: 1 }); sound(.6, 1.1, .5); } }
      }
      if (fly) { fly.vy += 2300 * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt - dy; fly.f += fly.w * dt; if (fly.y < H + fly.s) drawShell(fly.x, fly.y, fly.s, fly.f); }
    }

    /* ---------- further down ---------- */
    const sp = split.getBoundingClientRect();
    if (!Z.slam && sp.top < H * .74) { Z.slam = true; split.classList.add('slam'); setTimeout(() => { split.classList.add('jolt'); const v = split.getBoundingClientRect(), m = v.left + v.width / 2; for (let i = 0; i < 5; i++) { const k = i / 4 - .5; small ? sparks(v.left + v.width * (i / 4), v.top + v.height / 2, 6, { v: 420, spread: 3.1, life: .45, page: 1 }) : sparks(m - k * v.width * .14, v.top + v.height * (k + .5), 9, { v: 560, spread: 3.1, life: .5, page: 1 }); } sound(.3, .3, .5); }, 235); }
    if (Z.hits < 5) { const o = one.getBoundingClientRect(), k = (H * .72 - o.top) / (o.height * .75); while (Z.hits < 5 && k > .28 + Z.hits * .15) { const h = holes[Z.hits++]; if (Z.hits && o.bottom > 0) { h.classList.add('hit'); const b = h.getBoundingClientRect(); dust(b.left + b.width / 2, b.top + b.height / 2); } else h.classList.add('hit'); } busy = busy || k > -.5; }
    { const b = tour.getBoundingClientRect(); if (b.top < H * 1.3 && b.bottom > -200) { const k = clamp((b.top - H * .16) / (H * .72)); phone.style.setProperty('--k', k.toFixed(3)); if (k < .42) tour.classList.add('lit'); } }
    if (!bumped && shields[0] && shields[0].getBoundingClientRect().top < H * .86) { bumped = 1; shields.forEach((e, i) => setTimeout(() => { e.classList.add('set'); setTimeout(() => { const b = e.parentElement.getBoundingClientRect(), x = b.left + e.offsetLeft + e.offsetWidth / 2, y = b.top + e.offsetTop + e.offsetHeight / 2; sparks(x, y, 9, { v: 330, spread: 3.1, life: .4, page: 1 }); }, 160); }, i * 110)); }

    /* ---------- particles ---------- */
    if (puffs.length && wisp.naturalWidth) { g.globalCompositeOperation = 'screen'; for (const o of puffs) { o.l -= dt / o.d; if (o.l <= 0) continue; o.x += o.vx * dt; o.y += o.vy * dt - (p > 1 ? dy : 0); o.r += o.g * dt; o.t += o.w * dt; g.globalAlpha = o.a * Math.min(1, (1 - o.l) * 7) * o.l; g.save(); g.translate(o.x, o.y); g.rotate(o.t); g.drawImage(wisp, o.k * 256, 0, 256, 300, -o.r, -o.r * 1.17, o.r * 2, o.r * 2.34); g.restore(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; puffs = puffs.filter((o) => o.l > 0); }
    if (bits.length) {
      g.lineCap = 'round';
      for (const o of bits) { o.l -= dt / o.d; if (o.l <= 0) continue; o.vy += (o.paper ? 900 : 1500) * dt; const dr = Math.exp(-dt * (o.paper ? 4 : 1.1)); o.vx *= dr; o.vy *= dr; o.x += o.vx * dt; o.y += o.vy * dt - (o.page ? dy : 0); if (o.paper) { g.globalAlpha = Math.min(1, o.l * 2); g.fillStyle = '#b9ab96'; g.fillRect(o.x, o.y, o.w, o.w * .7); } else { g.globalAlpha = Math.min(1, o.l * 1.6); g.strokeStyle = o.l > .72 ? '#fff6d8' : o.l > .4 ? '#ffc35a' : '#ff7d28'; g.lineWidth = o.w; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x - o.vx * .022, o.y - o.vy * .022); g.stroke(); } }
      g.globalAlpha = 1; bits = bits.filter((o) => o.l > 0);
    }
    for (const o of streaks) { o.l += dt / .24; o.y -= dy; const x = mix(-.3, 1.5, o.l) * W, q = g.createLinearGradient(x - W * .4, 0, x, 0); q.addColorStop(0, o.col + '00'); q.addColorStop(.85, o.col + 'cc'); q.addColorStop(1, '#ffffff'); g.strokeStyle = q; g.lineWidth = 3; g.beginPath(); g.moveTo(x - W * .4, o.y); g.lineTo(x, o.y); g.stroke(); } streaks = streaks.filter((o) => o.l < 1);

    if (busy || bits.length || puffs.length || streaks.length || fly && fly.y < H + 200 || now - moved < 400) requestAnimationFrame(frame); else on = false;
  };
  let moved = 0, land = 0, restVS = 0;
  const run = () => { moved = performance.now(); if (!on) { on = true; last = moved; lastY = scrollY; requestAnimationFrame(frame); } };
  const measure = () => { size(); restVS = NAV + vs.getBoundingClientRect().top - duels.getBoundingClientRect().top; run(); };
  addEventListener('scroll', run, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure); document.fonts && document.fonts.ready.then(measure);
  size(); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '900px' }).observe(S);
  { const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const b = e.target.getBoundingClientRect(); streak(b.top + b.height * .55, e.target.closest('.paper') ? '#df2529' : '#d5ef5a'); run(); } }, { threshold: .4 }); $$('.up h2, h2.up').forEach((e) => io.observe(e)); }

  /* after the DUEL button: cut to the open slide and ride down with the shell. Any touch, wheel or key takes over. */
  R.glide = () => {
    measure(); load(); if (R.sound && !ac) sound(0, 0); const top = S.getBoundingClientRect().top + scrollY - NAV, len = S.offsetHeight - SH, a = top + len * (FIRE - .015), d = duels.getBoundingClientRect().top + scrollY - NAV, z = Math.max(d, d + restVS - H * .62), t0 = performance.now(); let live = true;
    const ev = ['wheel', 'touchstart', 'keydown', 'mousedown'], quit = () => { live = false; ev.forEach((e) => removeEventListener(e, quit)); }; ev.forEach((e) => addEventListener(e, quit, { passive: true }));
    const go = (t) => { if (!live) return; const k = clamp((t - t0) / 4600); scrollTo({ top: mix(a, z, k < .06 ? 0 : (() => { const q = (k - .06) / .94; return q * q * (3 - 2 * q) * .55 + q * .45; })()), behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); else quit(); }; go(t0);
  };
  measure();
})();
