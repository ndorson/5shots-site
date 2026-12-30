/* All sounds of the page. Sound is on unless the visitor turned it off (remembered). Browsers keep a page silent until the
   first click, tap or key, though: until then the button says so, and that first click, wherever it lands, wakes the sound. Coming on, it racks the DUEL slide. The sounds are one file, made by film/sound.py. */
(() => {
  'use strict';
  const R = window.RANGE, b = document.querySelector('#snd'); if (!R || R.calm || !b) return;
  const CUTS = /*cuts*/{shot: [[0.1, 1.7], [1.92, 1.3], [3.34, 1.6]], rack: [[5.06, 0.62], [5.8, 0.62]], back: [[6.54, 0.2], [6.86, 0.2]], home: [[7.18, 0.22], [7.52, 0.3], [7.94, 0.3]], eject: [[8.36, 1.0], [9.48, 0.6]], brass: [[10.2, 1.9], [12.22, 1.25]], slam: [[13.59, 1.3], [15.01, 1.2]], stamp: [[16.33, 0.32], [16.77, 0.4]], paper: [[17.29, 0.22], [17.63, 0.3], [18.05, 0.25]], whiz: [[18.42, 0.4]]}/*cuts*/;                                                           /* name: [[start, length], ...] in seconds */
  let on = true, ac, out, tape, met = false; const last = {}, live = new Set();
  try { on = localStorage.getItem('sound') !== 'off'; } catch { /* private window */ }
  const get = () => tape || (tape = fetch('/assets/sounds.m4a', { priority: 'low' }).then((r) => r.arrayBuffer()).then((x) => new OfflineAudioContext(1, 1, 48000).decodeAudioData(x)).then((x) => (tape.is = x)).catch(() => { tape = null; }));   /* unpacked before it is needed */
  const awake = () => !!ac && ac.state === 'running', paint = () => { const a = awake(); b.classList.toggle('on', on && a); b.classList.toggle('wait', on && !a); b.setAttribute('aria-pressed', on && a); };
  const wake = () => {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 8; c.attack.value = .002; c.release.value = .12; out = ac.createGain(); out.gain.value = .85; out.connect(c).connect(ac.destination); ac.addEventListener('statechange', paint); }
    return awake() ? Promise.resolve() : ac.resume();
  };
  const set = (v) => { on = v; if (v) { get(); wake(); } else hush(); try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* private window */ } paint(); return v ? Promise.all([wake(), get()]) : Promise.resolve(); };
  const hush = () => { for (const s of live) try { s.stop(); } catch { /* already over */ } live.clear(); };

  /* play('shot', { vol, rate, wait, pan }): takes another recording each time, never the same twice in a row */
  const play = (name, { vol = 1, rate = 1, wait = 0, pan = 0, take } = {}) => {
    const cut = CUTS[name], buf = tape && tape.is; if (!on || R.stopped || !cut || !buf || !ac || ac.state !== 'running' || document.hidden) return;
    let i = take ?? Math.floor(Math.random() * cut.length); if (take === undefined && cut.length > 1 && i === last[name]) i = (i + 1) % cut.length; last[name] = i;
    const [at, len] = cut[i % cut.length], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    let n = s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(out);
    s.start(ac.currentTime + wait, at, len); live.add(s); s.onended = () => live.delete(s);
  };
  R.sfx = { play, hush, set, wake: () => (on ? Promise.all([wake(), get()]) : Promise.resolve()), get on() { return on; }, get awake() { return on && awake(); } };
  const greet = () => { if (!on || met) return; met = true; if (R.rack) R.rack(); };
  let sleepy = false; b.addEventListener('pointerdown', () => { sleepy = on && !awake(); });   /* on, but still silenced by the browser: this click starts it instead of turning it off */
  b.addEventListener('click', () => { const v = !on || sleepy || !awake(); sleepy = false; met = !v; const p = set(v); if (v) p.then(greet, () => {}); });
  const up = (e) => {
    if (!on || awake()) return; const t = e.target.closest ? e.target : document.body; if (t.closest('#snd')) return;
    if (t.closest('#fire, #hold, #cease, .lang')) met = true;                        /* these do something of their own */
    Promise.all([wake(), get()]).then(greet, () => {});
  };
  for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, up, { passive: true });
  if (on) { get(); wake().catch(() => {}); }                                         /* some browsers allow sound at once */
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  paint();
})();
