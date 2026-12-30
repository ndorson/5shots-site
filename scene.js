/* The first bit of scrolling fires the DUEL button in the top picture: the slide snaps back, brass flies out of it to the middle of
   the screen, hangs there and falls with the page until it lands on the VS plate. Also what happens further down the page.
   Only transform and opacity, one canvas, and nothing at all with "reduce motion". */
(() => {
  'use strict';
  const R = window.RANGE, $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], S = $('#pin');
  if (!R || R.calm || !S) return;
  const cv = $('#fx'), g = cv.getContext('2d'), stage = $('.stage'), hero = $('#hero'), plate = $('#fire'), mv = $('#fire .mv'), veil = $('.veil'), pop = $('.pop'), flash = $('.flash'), vSm = $('.v-smoke'), vSp = $('.v-spark');
  const split = $('.split'), vs = $('.split .vs'), duels = $('#duels'), one = $('.one'), holes = $$('.group i'), tour = $('.tour'), phone = $('.tour .phone'), shields = $$('.shields img');
  const OUT = .42, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = 6.2832, TILT = .75, N = 40;
  let W, H, NAV, SH, E, TOP, dpr, small, cell;   /* E: how far the page scrolls while the top stays put */
  const size = () => { W = document.documentElement.clientWidth; H = innerHeight; small = W <= 720; NAV = small ? 62 : 72; { const st = stage.offsetHeight, v = (S.offsetHeight - st) / 1.5, top = Math.min(NAV, v - st); SH = v - NAV; TOP = top; S.style.setProperty('--top', Math.round(top) + 'px'); E = S.offsetTop + S.offsetHeight - st - top; } dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; };

  /* pictures and clips come when the visitor gets near */
  let shell = null; const wisp = new Image(); let asked = false;
  const load = () => {
    if (asked) return; asked = true; const m = W * dpr <= 1100; cell = m ? 400 : 640; const pic = new Image(); pic.src = `/assets/shell${m ? '-m' : ''}.webp`; pic.decode().then(() => createImageBitmap(pic)).then((b) => Promise.all(Array.from({ length: N }, (_, i) => createImageBitmap(b, (i % 8) * cell, (i >> 3) * cell, cell, cell))).then((l) => { b.close(); shell = l; run(); let i = 0; const warm = () => { if (!on) { g.globalAlpha = .01; g.drawImage(l[i++], 0, 0, 40, 40); g.globalAlpha = 1; g.clearRect(0, 0, 40, 40); } if (i < N) requestAnimationFrame(warm); }; warm(); })).catch(() => {});   /* cut into its 40 turns beforehand: as one big picture it made the shot stutter */
     wisp.src = '/assets/wisp.webp';
    for (const [v, f] of [[vSm, 'smoke'], [vSp, 'spark']]) { v.preload = 'auto'; v.src = `/assets/${f}.mp4`; v.addEventListener('ended', () => v.classList.remove('on'));
      v.addEventListener('canplaythrough', () => { if (v.classList.contains('on')) return; v.style.width = '640px'; v.style.opacity = '.01'; flash.animate([{ opacity: .01 }, { opacity: .01 }], 300); v.play().then(() => new Promise((r) => setTimeout(r, 200))).then(() => { v.style.opacity = ''; if (!v.classList.contains('on')) { v.pause(); v.currentTime = 0; } }).catch(() => { v.style.opacity = ''; }); }, { once: true }); }   /* a silent, unseen start, so the first shot does not wait for the decoder */
  };

  const sfx = (name, o) => { if (R.sfx) R.sfx.play(name, o); }, side = (x) => clamp((x / W) * 2 - 1, -1, 1) * .7;   /* sound.js: silent when the visitor turned it off, and before the first click */

  /* sparks, dust, smoke */
  let bits = [], puffs = [], streaks = [];
  const sparks = (x, y, n, o = {}) => { if (R.stopped) return; const { dir = -1.57, spread = 1.5, v = 900, life = .6, page = 0 } = o; for (let i = 0; i < n; i++) { const a = dir + rnd(-spread, spread) * rnd(.3, 1), s = v * rnd(.25, 1); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: life * rnd(.5, 1.3), w: rnd(1, 2.4), page }); } };
  const dust = (x, y, n = 14) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(60, 420); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, l: 1, d: rnd(.3, .7), w: rnd(1.5, 4), paper: true, page: 1 }); } };
  const puff = (x, y, o = {}) => { if (puffs.length < 40) puffs.push({ x, y, vx: rnd(-16, 16) + (o.vx || 0), vy: rnd(-46, -18) + (o.vy || 0), r: o.r || 60, g: o.g || 60, a: o.a || .3, l: 1, d: o.d || 1.9, t: rnd(0, TAU), w: rnd(-.4, .4), k: Math.random() < .5 ? 0 : 1, page: o.page || 0 }); };
  const streak = (y, col) => { if (!R.stopped) streaks.push({ y, l: 0, col }); };

  const Z = { c: 0, open: 0, ov: 0, kick: 0, kv: 0, fired: false, shut: true, turn: 0, v: 0, slam: false, hits: 0 };
  let fly = null, landed = false, bumped = 0, wispT = 0, lastY = scrollY, last = 0, on = false;

  const face = (f) => Math.atan2(Math.sin(f) * Math.cos(TILT), Math.cos(f));
  const drawShell = (x, y, s, f, a = 1) => {
    if (!shell || a <= 0) return; f = ((f % TAU) + TAU) % TAU; const i = Math.round(f / TAU * N) % N; let d = face(f) - face(i / N * TAU); if (d > 3) d -= TAU; if (d < -3) d += TAU;
    g.globalAlpha = a; g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); g.rotate(-d); g.drawImage(shell[i], -s / 2, -s / 2, s, s); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
  };
  const mouth = (x, y, s, f) => [x + Math.cos(f) * s * .4, y - Math.sin(f) * Math.cos(TILT) * s * .4];

  const play = (v, x, y, w) => { if (!v.src || v.readyState < 2) return; const b = v.parentElement.getBoundingClientRect(); v.style.opacity = ''; v.style.width = w + 'px'; v.style.transform = `translate(${x - b.left - w / 2}px,${y - b.top - w * .5625 * .97}px)`; if (v.currentTime) v.currentTime = 0; v.classList.add('on'); const p = v.play(); if (p) p.catch(() => v.classList.remove('on')); };
  const port = () => { const b = hero.getBoundingClientRect(); let x = plate.offsetLeft, y = plate.offsetTop, e = plate.offsetParent; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [b.left + x + plate.offsetWidth * .775, b.top + y + plate.offsetHeight * .20, plate.offsetWidth]; };   /* where the brass leaves the open slide */
  const shoot = () => {
    if (R.stopped) return; const [x, y, w] = port(), hb = hero.getBoundingClientRect(); Z.kv = 26; play(vSm, x, y + w * .06, w * 2.2); play(vSp, x, y + w * .10, w * 2.6);
    flash.style.transform = `translate(${x - hb.left}px,${y - hb.top}px) scale(${small ? .7 : 1})`; flash.animate([{ opacity: 1 }, { opacity: .85, offset: .25 }, { opacity: 0 }], { duration: 190, easing: 'ease-out' });
    sparks(x, y, small ? 34 : 70, { v: small ? 620 : 1050, spread: 1.1, dir: -1.25, life: .7 }); for (let i = 0; i < 5; i++) puff(x + rnd(-14, 14), y, { r: w * .12, g: w * .24, a: .30, vy: -60 }); for (let i = 0; i < 3; i++) puff(x - w * .76, y + w * .06, { r: w * .08, g: w * .16, a: .3, vx: -70 });
    if (!hero.classList.contains('fire')) { sfx('shot'); sfx('back', { wait: .05, vol: .5 }); } sfx('eject', { wait: .10, vol: .6 });   /* after a click on DUEL the bang is already over */
  };
  const clack = () => { Z.kv = -9; const [x, y, w] = port(); sparks(x - w * .24, y + w * .02, small ? 8 : 16, { v: 300, spread: 1.2, life: .4 }); sfx('home', { vol: .75, pan: side(x) }); };

  const frame = (now) => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const sy = scrollY, dy = sy - lastY; lastY = sy;
    const r = S.getBoundingClientRect(), p = sy / E, near = r.bottom > -H * 1.6; let busy = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);

    /* ---------- the slide: opens for the brass, on the way out and on the way back in ---------- */
    if (near) {
      busy = p > 0 || Z.c > .004 || Z.open > 0 || Z.v > .004 || Math.abs(Z.kick) > .01 || Math.abs(Z.kv) > .1;
      if (!Z.fired && sy > 5 && (p > .9 || shell && port()[1] < H - 40)) { Z.fired = true; if (p < .8) { Z.shut = false; hero.classList.remove('rack'); shoot(); } }
      if (Z.fired && sy <= 3) { Z.fired = false; landed = false; fly = null; }
      const held = hero.classList.contains('fire'), want = held || (Z.fired ? !Z.shut && Z.c < OUT * .9 : Z.c > .012 && Z.c < OUT * .75) ? 1 : 0;
      if (want) { Z.ov = 0; Z.open = Math.min(1, Z.open + dt / .055); } else { Z.ov += 70 * dt; Z.open = Math.max(0, Z.open - Z.ov * dt); }
      if (Z.fired && !want && !Z.shut && Z.open < .05) { Z.shut = true; if (p < .9) clack(); }
      Z.kv += (-Z.kick * 420 - Z.kv * 17) * dt; Z.kick += Z.kv * dt;
      const w = plate.offsetWidth, sh = Math.abs(Z.kick) > .02 ? Z.kick : 0;
      plate.classList.toggle('live', Z.open > 0 || !Z.shut); plate.classList.toggle('open', Z.open > .3); mv.style.transform = Z.open > 0 ? `translate3d(${(Z.open * 25.5).toFixed(3)}%,0,0)` : '';
      plate.style.transform = sh ? `translate3d(${(sh * w * .022).toFixed(2)}px,${(-sh * w * .010).toFixed(2)}px,0) rotate(${(sh * 1.5).toFixed(3)}deg)` : '';
      Z.v += ((Z.c > OUT * .6 ? 1 - ss(.70, 1, Z.c) : 0) * .8 - Z.v) * (1 - Math.exp(-dt * 3.5)); veil.style.opacity = Z.v.toFixed(3); if (!small) { const k = Math.max(ss(.40, .86, p), clamp(Math.min(sy, NAV - TOP) / 50)); pop.style.setProperty('--k', k.toFixed(3)); pop.style.zIndex = k > .97 ? 1 : 21; pop.style.filter = Z.v > .01 ? `brightness(${(1 - Z.v * .82).toFixed(3)})` : ''; }   /* the picture steps back behind the brass */

      /* ---------- the brass ---------- */
      const v = vs.getBoundingClientRect(), vx = v.left + v.width / 2, vy = v.top + v.height / 2 - v.height * .5, c = Z.fired && (Z.open > .75 || Z.c > .02 || Z.shut) ? OUT + (1 - OUT) * clamp((p - .10) / .90) : 0; Z.c += (c - Z.c) * (1 - Math.exp(-dt * (!Z.fired ? 9 : Z.c < OUT ? 5 : 7.5)));   /* one nudge of the wheel brings it all the way to the middle, the rest follows the hand */
      const small_ = Math.min(W * .30, SH * .24), big = Math.min(W * .80, SH * .74), rest = NAV + SH * .55; land = Math.min(Math.max(rest, restVS + 26), NAV + SH * .80);
      if (landed && vy > land + 80) { landed = false; fly = null; }
      if (Z.c > .004 && !landed) {
        const [px, py, bw] = port(), q = Z.c, k = ss(0, OUT, q), X = W / 2, Y = NAV + SH * .47, e = 1 - (1 - clamp(q / OUT)) ** 2, cx = mix(px, X, .25), cyy = py - SH * .34; let x = mix(mix(px, cx, e), mix(cx, X, e), e), y = mix(mix(py, cyy, e), mix(cyy, Y, e), e), s = mix(bw * .222, big, k ** 1.3);
        const down = ss(.60, 1, q); y = mix(y, land - small_ * .28, down); s = mix(s, small_, ss(.62, 1.0, q)); const past = Math.max(0, (p - 1) * E), room = Math.max(1, (vy - land) + past), kk = clamp(past / room); if (p > 1) x = mix(X, vx, kk) + Math.sin(kk * 3.1416) * W * (small ? .30 : .31);
        const f = Math.PI + e * 7.4 + q * 5.2 + down * 5 + past / 190 + Math.sin(now / 1900) * .16;
        if (q < .05) { g.save(); g.beginPath(); g.rect(0, 0, W, py + bw * .03); g.clip(); }
        const sp = Math.abs(f - Z.turn) / dt; Z.turn = f; for (let i = Math.min(3, Math.floor(sp / 9)); i > 0; i--) drawShell(x, y, s, f - Math.sign(dy || 1) * i * sp * dt * .22, .16); drawShell(x, y, s, f, 1); if (q < .05) g.restore();
        wispT -= dt; if (wispT < 0 && !R.stopped && q < .97) { const [mx, my] = mouth(x, y, s, f); wispT = .10; puff(mx, my, { r: s * .10, g: s * .22, a: .30 * (1 - q * .6), d: 1.7 }); }
        if (p > 1 && vy <= land) { landed = true; const first = !fly; fly = { x, y, vx: (small ? .5 : .75) * W * .5, vy: -640, f, w: 11, s, a: 1 }; if (first && v.top < H) { vs.classList.remove('tick'); void vs.offsetWidth; vs.classList.add('tick'); sparks(vx, v.top, small ? 26 : 46, { v: 760, spread: 1.4, life: .55, page: 1 }); sfx('brass', { vol: .8 }); } }
      }
      if (fly) { fly.vy += 2300 * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt - dy; fly.f += fly.w * dt; if (fly.y < H + fly.s) drawShell(fly.x, fly.y, fly.s, fly.f); }
    }

    /* ---------- further down ---------- */
    const sp = split.getBoundingClientRect();
    if (!Z.slam && sp.top < H * .74) { Z.slam = true; split.classList.add('slam'); setTimeout(() => { split.classList.add('jolt'); const v = split.getBoundingClientRect(), m = v.left + v.width / 2; for (let i = 0; i < 5; i++) { const k = i / 4 - .5; small ? sparks(v.left + v.width * (i / 4), v.top + v.height / 2, 6, { v: 420, spread: 3.1, life: .45, page: 1 }) : sparks(m - k * v.width * .14, v.top + v.height * (k + .5), 9, { v: 560, spread: 3.1, life: .5, page: 1 }); } sfx('slam'); }, 235); }
    /* the two of them really shoot, once they are in the middle of the screen: you first, then the rival. Again after every return, or with a tap on one of them. */
    { const mid = (sp.top + sp.height / 2) / H, out = sp.bottom < 0 || sp.top > H, act = sp.top < H * 2.6 && sp.bottom > -H; if (act) duo.forEach((d) => { if (!d.v.src) { d.v.preload = 'auto'; d.v.src = d.v.dataset.src; } });
      if (out && (duel || duo.some((d) => d.on))) { duel = 0; duo.forEach(rest); }
      if (!duel && Z.slam && !R.stopped && mid < .66 && mid > .12 && (wait_ += dt) > .3 && duo.every((d) => d.v.readyState >= 3)) { duel = 1; pull(duo[0]); } else if (mid >= .66 || mid <= .12) wait_ = 0;
      for (const d of duo) if (d.on && !d.shot && d.v.currentTime >= .32) { d.shot = true; if (!out) { sfx('shot', { vol: d.pan < 0 ? 1 : .9, rate: d.pan < 0 ? 1 : .93, pan: small ? 0 : d.pan }); sfx('eject', { vol: .4, wait: .08, pan: small ? 0 : d.pan }); } if (d.pan < 0 && duel === 1) { duel = 2; next = now + 620; } }
      if (duel === 2 && now > next) { duel = 3; if (!out && !R.stopped) pull(duo[1]); }
      busy = busy || duel === 2 || duo.some((d) => d.on) || (!duel && mid < .66 && mid > .12 && !R.stopped); }
    if (Z.hits < 5) { const o = one.getBoundingClientRect(), k = (H * .72 - o.top) / (o.height * .75); while (Z.hits < 5 && k > .28 + Z.hits * .15) { const h = holes[Z.hits++]; if (Z.hits && o.bottom > 0) { h.classList.add('hit'); const b = h.getBoundingClientRect(); dust(b.left + b.width / 2, b.top + b.height / 2); const pan = side(b.left); sfx('paper', { vol: .8, pan }); } else h.classList.add('hit'); } busy = busy || k > -.5; }
    { const b = tour.getBoundingClientRect(); if (b.top < H * 1.3 && b.bottom > -200) { const k = clamp((b.top - H * .16) / (H * .72)); phone.style.setProperty('--k', k.toFixed(3)); if (k < .42) tour.classList.add('lit'); } }
    if (!bumped && shields[0] && shields[0].getBoundingClientRect().top < H * .86) { bumped = 1; shields.forEach((e, i) => setTimeout(() => { e.classList.add('set'); setTimeout(() => { const b = e.parentElement.getBoundingClientRect(), x = b.left + e.offsetLeft + e.offsetWidth / 2, y = b.top + e.offsetTop + e.offsetHeight / 2; sparks(x, y, 9, { v: 330, spread: 3.1, life: .4, page: 1 }); sfx('stamp', { vol: .55, rate: .92 + i * .025, pan: side(x) }); }, 160); }, i * 110)); }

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
  const duo = ['.l', '.r'].map((q, i) => ({ v: $('.split ' + q + ' video'), pan: i ? .5 : -.5, on: false, shot: false })); let duel = 0, wait_ = 0, next = 0;
  const rest = (d) => { d.v.pause(); d.on = d.shot = false; d.v.classList.remove('on'); if (d.v.readyState) d.v.currentTime = 0; };
  const pull = (d) => { if (d.v.readyState < 2) return; d.shot = false; d.on = true; if (d.v.currentTime) d.v.currentTime = 0; d.v.play().then(() => { d.v.classList.add('on'); run(); }, () => { d.on = false; }); };
  duo.forEach((d) => { d.v.addEventListener('ended', () => { d.on = false; }); d.v.closest('figure').addEventListener('click', () => { if (duel === 1 || duel === 2 || d.on && d.v.currentTime < .9 || R.stopped) return; duel = 3; pull(d); }); });
  let moved = 0, land = 0, restVS = 0;
  const run = () => { moved = performance.now(); if (!on) { on = true; last = moved; lastY = scrollY; requestAnimationFrame(frame); } };
  const measure = () => { size(); restVS = NAV + vs.getBoundingClientRect().top - duels.getBoundingClientRect().top; run(); };
  addEventListener('scroll', run, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure); document.fonts && document.fonts.ready.then(measure);
  size(); load();
  { const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const b = e.target.getBoundingClientRect(); streak(b.top + b.height * .55, e.target.closest('.paper') ? '#df2529' : '#d5ef5a'); run(); } }, { threshold: .4 }); $$('.up h2, h2.up').forEach((e) => io.observe(e)); }

  /* after the DUEL button: the slide is still open, the brass comes out and the page rides down with it. Any touch, wheel or key takes over. */
  R.glide = () => {
    measure(); load(); const q = split.getBoundingClientRect(), d = duels.getBoundingClientRect().top + scrollY - NAV, a = 8, z = Math.max(d, q.top + q.height / 2 + scrollY - H * .60), t0 = performance.now(); let live = true;
    const ev = ['wheel', 'touchstart', 'keydown', 'mousedown'], quit = () => { live = false; ev.forEach((e) => removeEventListener(e, quit)); }; ev.forEach((e) => addEventListener(e, quit, { passive: true }));
    const go = (t) => { if (!live) return; const k = clamp((t - t0) / 4600); scrollTo({ top: mix(a, z, k < .06 ? 0 : (() => { const q = (k - .06) / .94; return q * q * (3 - 2 * q) * .55 + q * .45; })()), behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); else quit(); }; go(t0);
  };
  measure();
})();
