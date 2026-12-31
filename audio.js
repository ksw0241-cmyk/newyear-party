// 소리는 전부 코드로 합성한다. 음원 파일 없음.
let ctx, master, noiseBuf, muted = false, nextStep = 0, lastWhistle = 0;
export const BPM = 152, BEAT = 60000 / BPM;
export function start() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(comp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function resume() { ctx?.resume(); }
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .03); }
function tone(f, at, dur, vol, type = 'sine', to = null, vib = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6.5; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + dur); }
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(g).connect(master); o.start(at); o.stop(at + dur + .02);
}
function noise(at, dur, vol, freq, type = 'lowpass', to = null) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, at);
  if (to) f.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + dur + .02);
}
const now = () => ctx.currentTime + .005, on = f => (...a) => { if (ctx && ctx.state === 'running' && !muted) f(...a); };
export const sfx = {
  tick: on(n => tone(n <= 3 ? 880 : 587, now(), .22, .3, 'square')),
  bell: on(() => { const t = now(); for (const [r, v] of [[1, .5], [1.51, .22], [2.02, .2], [2.74, .12], [3.9, .06]]) tone(110 * r, t, 5.5, v); noise(t, .1, .3, 900); }),
  // 삐융: 떨면서 치솟았다가 뚝 떨어지는 휘파람 소리. 가끔 두 번 연달아
  whistle: on((v = 1, pan = 0) => {
    const t0 = now(); if (t0 - lastWhistle < (v >= 1 ? .05 : .16)) return; lastWhistle = t0;
    const kind = Math.random(), n = v < 1 && kind < .3 ? 2 : 1, dur = v >= 1 ? .95 : n > 1 ? .3 : .45 + Math.random() * .3, top = 2100 + Math.random() * 1100, p = ctx.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); p.connect(master);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (dur + .05), o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), g2 = ctx.createGain();
      for (const [x, m] of [[o, 1], [o2, 2.01]]) { x.frequency.setValueAtTime(top * .42 * m, t); x.frequency.exponentialRampToValueAtTime(top * m, t + dur * .45); x.frequency.exponentialRampToValueAtTime(top * .22 * m, t + dur); lg.connect(x.frequency); x.start(t); x.stop(t + dur + .03); }
      l.frequency.value = 24; lg.gain.value = 55; l.connect(lg); l.start(t); l.stop(t + dur + .03); g2.gain.value = .18; o2.type = 'triangle';
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.13 * v, t + .03); g.gain.setValueAtTime(.13 * v, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); o2.connect(g2).connect(g); g.connect(p);
    }
  }),
  sizzle: on(() => { const t = now(); for (let i = 0; i < 26; i++) noise(t + .5 + Math.random() * 1.8, .03 + Math.random() * .04, .07, 4200 + Math.random() * 3000, 'highpass'); }),
  boom: on((v = 1) => { const t = now(); noise(t, .9, .5 * v, 700, 'lowpass', 70); tone(95, t, .5, .4 * v, 'sine', 34); for (let i = 0; i < 6; i++) noise(t + .35 + Math.random() * .8, .05, .08 * v, 5000, 'highpass'); }),
  crackle: on(() => noise(now(), .035, .05, 4500, 'highpass')),
  light: on(() => noise(now(), .5, .2, 1200, 'bandpass', 6000)),
  cork: on(() => { const t = now(); tone(260, t, .1, .5, 'sine', 900); noise(t + .05, .5, .08, 5000, 'highpass'); }),
  clink: on(() => { const t = now(); for (const [f, d] of [[2637, 0], [3951, .01], [5274, .05], [3136, .09]]) tone(f, t + d, .8, .12); }),
  munch: on(() => { const t = now(); for (let i = 0; i < 3; i++) { noise(t + i * .17, .07, .22, 1500 + i * 200, 'bandpass'); tone(190 - i * 15, t + i * .17, .06, .12, 'sine', 90); } }),
  bellhop: on(() => { const t = now(); tone(1568, t, .5, .12); tone(2093, t + .13, .7, .12); }),
  pop: on(() => tone(620, now(), .08, .12, 'sine', 980)),
  lantern: on(() => { const t = now(); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .11, .6, .12, 'triangle')); }),
  baa: on(() => { const t = now(); tone(330, t, .85, .16, 'sawtooth', 262, .07); tone(660, t, .7, .05, 'square', 500, .08); }),
  rocket: on((v = 1) => { const t = now(); noise(t, 2.2, .35 * v, 400, 'bandpass', 3000); tone(180, t + .8, 1.6, .06 * v, 'sawtooth', 1400, .04); tone(700, t + .85, 1.1, .14 * v, 'sine', 3000, .03); tone(3000, t + 1.95, .5, .1 * v, 'sine', 500, .03); }),
  thud: on(() => { const t = now(); tone(140, t, .22, .35, 'sine', 40); tone(700, t + .05, .25, .08, 'square', 180); }),
};
const hz = m => 440 * 2 ** ((m - 69) / 12);
// 직접 만든 힙합 비트. E단조, 8마디 반복, 한 칸은 16분음표. 두 배 느리게 고개를 끄덕이는 박자라 춤 박자와 맞는다
const SUB = [28, 28, 29, 28, 28, 31, 29, 27];                              // 마디별 808 베이스
const KICK = ['x..x..x...x..x..', 'x.....x..xx...x.'];                    // 킥 자리
const HORN = [[52, 0, 0, 52, 0, 0, 55, 0, 0, 0, 53, 0, 52, 0, 47, 0], [52, 0, 0, 52, 0, 0, 58, 0, 57, 0, 55, 0, 53, 0, 0, 0]]; // 깡패 같은 금관
const BELL = [76, 0, 0, 77, 0, 0, 76, 0, 71, 0, 0, 72, 0, 0, 71, 0];
const CALM = [72,76,79,83,81,79,76,74, 72,74,76,79,76,74,71,67];
let drive, shoutBus;
function bus() {
  drive = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 512 - 1) * 3.2) * .8; drive.curve = c; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; drive.connect(lp).connect(master);
  shoutBus = ctx.createGain(); for (const [f, q, v] of [[620, 5, 1], [1150, 7, .8], [2500, 8, .35]]) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; shoutBus.connect(b).connect(g).connect(master); }
}
function sub808(m, at, dur, vol) { const o = ctx.createOscillator(), g = ctx.createGain(), f = hz(m); o.frequency.setValueAtTime(f * 3.4, at); o.frequency.exponentialRampToValueAtTime(f, at + .07); g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(drive); o.start(at); o.stop(at + dur + .02); }
function horn(m, at, dur, vol) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, at); f.frequency.linearRampToValueAtTime(2600, at + .04); f.frequency.exponentialRampToValueAtTime(500, at + dur); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + dur); f.connect(g).connect(master); for (const [k, d] of [[0, -7], [0, 8], [-12, 0], [7, 4]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m + k); o.detune.value = d; o.connect(f); o.start(at); o.stop(at + dur + .02); } }
function shout(at, vol, up) { for (const f of [118, 149, 187]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (up ? 1.25 : 1.1), at); o.frequency.exponentialRampToValueAtTime(f * (up ? 1.5 : .8), at + .2); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .22); o.connect(g).connect(shoutBus); o.start(at); o.stop(at + .25); } } // 떼창 "헤이"
export function music(ms, party, off) { // ms: 모두가 공유하는 시각 → 음악도 같은 박자
  if (!ctx || ctx.state !== 'running' || muted || off) { nextStep = 0; return; }
  if (!drive) bus();
  const q = BEAT / 4, cur = Math.floor(ms / q);
  if (nextStep < cur || nextStep > cur + 10) nextStep = cur + 1;
  while (nextStep * q < ms + 160) {
    const at = ctx.currentTime + Math.max(0, nextStep * q - ms) / 1000, s = nextStep % 16, bar = Math.floor(nextStep / 16) % 8, sec = q / 1000;
    if (party) {
      if (KICK[bar % 2][s] === 'x') { tone(150, at, .13, .4, 'sine', 42); sub808(SUB[bar], at, s === 0 ? .5 : .26, .5); }
      if (s === 8) { noise(at, .2, .4, 1500, 'bandpass'); noise(at + .012, .13, .3, 2600, 'highpass'); tone(210, at, .1, .2, 'triangle', 120); } // 박수
      if (bar % 4 === 3 && s >= 12) noise(at, .08, .12 + (s - 12) * .06, 1900, 'bandpass');
      const roll = bar % 2 && (s === 6 || s === 14) ? 3 : 1; if (s % 2 === 0 || roll > 1) for (let i = 0; i < roll; i++) noise(at + i * sec / roll, .03, .085, 8500, 'highpass'); if (s === 10) noise(at, .16, .07, 7000, 'highpass');
      const h = HORN[bar % 4 === 3 ? 1 : 0][s]; if (h) horn(h, at, s === 0 ? .3 : .2, .1);
      if (bar >= 4 && BELL[s]) tone(hz(BELL[s]), at, .4, .05, 'triangle'), tone(hz(BELL[s] + 12), at, .22, .02);
      if (s === 4 || s === 12) shout(at, .3, false); if (bar % 4 === 3 && (s === 14 || s === 10)) shout(at, .34, true);
      if (bar === 0 && s === 0) noise(at, 1.3, .16, 5000, 'highpass');
    } else if (nextStep % 8 === 0) { const n = CALM[(nextStep / 8) % 16]; tone(hz(n), at, 1.4, .035, 'triangle'); if (nextStep % 32 === 0) tone(hz(n - 24), at, 2.6, .05, 'sine'); }
    nextStep++;
  }
}
