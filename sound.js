/* All sounds of the page. Browsers keep a page silent until the visitor clicks something, so: the Sound button or DUEL turns it on,
   the choice is remembered, and on the next visit the first click anywhere wakes it up again. The sounds are one file, made by film/sound.py. */
(() => {
  'use strict';
  const R = window.RANGE, b = document.querySelector('#snd'); if (!R || R.calm || !b) return;
  const CUTS = /*cuts*/{shot: [[0.1, 1.7], [1.92, 1.3], [3.34, 1.6]], rack: [[5.06, 0.62], [5.8, 0.62]], back: [[6.54, 0.2], [6.86, 0.2]], home: [[7.18, 0.22], [7.52, 0.3], [7.94, 0.3]], eject: [[8.36, 1.0], [9.48, 0.6]], brass: [[10.2, 1.9], [12.22, 1.25]], slam: [[13.59, 1.3], [15.01, 1.2]], stamp: [[16.33, 0.32], [16.77, 0.4]], paper: [[17.29, 0.22], [17.63, 0.3], [18.05, 0.25]], whiz: [[18.42, 0.4]]}/*cuts*/;                                                           /* name: [[start, length], ...] in seconds */
  let on = false, ac, out, tape, want = false; const last = {}, live = new Set();
  try { want = localStorage.getItem('sound') === 'on'; } catch { /* private window */ }
  const get = () => tape || (tape = fetch('/assets/sounds.m4a').then((r) => r.arrayBuffer()).then((x) => new OfflineAudioContext(1, 1, 48000).decodeAudioData(x)).then((x) => (tape.is = x)).catch(() => { tape = null; }));   /* unpacked before it is needed */
  const paint = () => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  const wake = () => {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 8; c.attack.value = .002; c.release.value = .12; out = ac.createGain(); out.gain.value = .85; out.connect(c).connect(ac.destination); }
    return ac.state === 'suspended' ? ac.resume() : Promise.resolve();
  };
  const set = (v, keep = true) => { on = v; if (v) { get(); wake(); } else hush(); if (keep) try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* private window */ } paint(); return v ? Promise.all([wake(), get()]) : Promise.resolve(); };
  const hush = () => { for (const s of live) try { s.stop(); } catch { /* already over */ } live.clear(); };

  /* play('shot', { vol, rate, wait, pan }): takes another recording each time, never the same twice in a row */
  const play = (name, { vol = 1, rate = 1, wait = 0, pan = 0, take } = {}) => {
    const cut = CUTS[name], buf = tape && tape.is; if (!on || R.stopped || !cut || !buf || !ac || ac.state !== 'running' || document.hidden) return;
    let i = take ?? Math.floor(Math.random() * cut.length); if (take === undefined && cut.length > 1 && i === last[name]) i = (i + 1) % cut.length; last[name] = i;
    const [at, len] = cut[i % cut.length], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    let n = s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(out);
    s.start(ac.currentTime + wait, at, len); live.add(s); s.onended = () => live.delete(s);
  };
  R.sfx = { play, hush, set, get on() { return on; } };
  b.addEventListener('click', () => { const v = !on; const p = set(v); if (v) p.then(() => play('rack', { vol: .8 })); });
  addEventListener('load', () => setTimeout(get, 600));
  if (want) { on = true; paint(); wake().catch(() => {}); const up = () => { if (on) wake(); if (ac.state === 'running') ev.forEach((e) => removeEventListener(e, up)); }, ev = ['pointerup', 'touchend', 'keydown', 'click']; ev.forEach((e) => addEventListener(e, up, { passive: true })); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  paint();
})();
