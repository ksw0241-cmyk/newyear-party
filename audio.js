// 소리는 전부 코드로 합성한다. 음원 파일 없음.
let ctx, master, mus, fx, out, level = { mus: 1, fx: 1 }, noiseBuf, muted = false, nextStep = 0, lastWhistle = 0;
export const BPM = 152, BEAT = 60000 / BPM;
export function start() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(comp);
  mus = ctx.createGain(); fx = ctx.createGain(); mus.gain.value = level.mus; fx.gain.value = level.fx; mus.connect(master); fx.connect(master); out = fx; // 음악과 효과음은 따로 줄인다
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// 여럿이 외치는 소리. 한 파일에 텐~원(1.1초씩), 해피 뉴 이어, 와아 순서로 들어 있다
let crowd = null; const yell = (from, dur, vol) => { if (!crowd) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = crowd; g.gain.value = vol; s.connect(g).connect(fx); s.start(ctx.currentTime, from, dur); return true; };
export async function loadCrowd() { try { const b = await (await fetch('crowd.m4a?v=17')).arrayBuffer(); await new Promise((ok, no) => { const p = ctx.decodeAudioData(b, d => { crowd = d; ok(); }, no); p?.catch?.(no); }); } catch { crowd = null; } }
export function resume() { ctx?.resume(); }
export function setLevel(k, v) { level[k] = v; if (ctx) (k === 'mus' ? mus : fx).gain.setTargetAtTime(v, ctx.currentTime, .03); }
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .03); }
function tone(f, at, dur, vol, type = 'sine', to = null, vib = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6.5; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + dur); }
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur + .02);
}
function noise(at, dur, vol, freq, type = 'lowpass', to = null) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, at);
  if (to) f.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  s.connect(f).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + dur + .02);
}
const now = () => ctx.currentTime + .005, on = f => (...a) => { if (ctx && ctx.state === 'running' && !muted) f(...a); };
export const sfx = {
  tick: on(n => tone(n <= 3 ? 880 : 587, now(), .22, .3, 'square')),
  // 제야의 종: 나무로 치는 둔한 소리 뒤에, 살짝 어긋난 두 음이 웅웅 맥놀이하며 길게 남는다
  bell: on((v = 1) => { const t = now(), long = v > .8 ? 9 : 5; for (const [f, a, d] of [[82, .34, 1], [164, .34, .85], [247, .2, .6], [331, .15, .5], [437, .1, .35], [586, .07, .25], [742, .045, .16]]) { tone(f, t, long * d, a * v); tone(f * 1.0045 + .35, t, long * d, a * v * .75); } noise(t, .16, .5 * v, 420); noise(t, .05, .16 * v, 1800, 'bandpass'); }),
  // 삐융: 떨면서 치솟았다가 뚝 떨어지는 휘파람 소리. 가끔 두 번 연달아
  whistle: on((v = 1, pan = 0) => {
    const t0 = now(); if (t0 - lastWhistle < (v >= 1 ? .05 : .16)) return; lastWhistle = t0;
    const kind = Math.random(), n = v < 1 && kind < .3 ? 2 : 1, dur = v >= 1 ? .95 : n > 1 ? .3 : .45 + Math.random() * .3, top = 2100 + Math.random() * 1100, p = ctx.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); p.connect(fx);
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
  step: on((g, k) => { const t = now(); tone([523, 587, 784, 880][k], t, .12, g > 1 ? .16 : .09, 'square'); if (g > 1) tone([1047, 1175, 1568, 1760][k], t, .16, .06); }),
  dart: on(() => { const t = now(); noise(t, .12, .12, 2500, 'bandpass', 600); tone(170, t + .15, .1, .3, 'triangle', 70); noise(t + .15, .05, .25, 1400); }),
  punch: on(v => { const t = now(); noise(t, .16, .7 * v, 900); tone(130, t, .3, .7 * v, 'sine', 36); for (let i = 0; i < 12; i++) tone(500 + i * 70, t + .1 + i * .095, .05, .05, 'square'); }),
  coin: on(() => { const t = now(); tone(988, t, .1, .14, 'square'); tone(1319, t + .09, .35, .14, 'square'); }),
  clack: on(() => noise(now(), .025, .3, 2600, 'bandpass')),
  gavel: on(() => { const t = now(); for (const d of [0, .22, .44]) { tone(310, t + d, .09, .35, 'triangle', 160); noise(t + d, .05, .35, 1200); } }),
  count: on(n => { sfx.tick(n); if (n >= 1 && n <= 10) yell((10 - n) * 1.1, 1.08, .95); }),
  newYear: on(() => yell(11, 2.15, 1)),
  win: on(() => { const t = now(); [[0, 523], [.13, 523], [.26, 523], [.39, 784], [.62, 659], [.78, 1047]].forEach(([d, f], i) => { const l = i === 5 ? .9 : .16; for (const [k, v] of [[1, .13], [1.26, .08], [1.5, .08], [.5, .1]]) tone(f * k, t + d, l, v, 'square'); }); noise(t + .78, 1.1, .2, 5200, 'highpass'); yell(13.2, 2.35, .7); }),
  shutter: on(() => { const t = now(); noise(t, .035, .5, 2600, 'highpass'); noise(t + .09, .05, .4, 1500, 'bandpass'); tone(1900, t, .03, .12, 'square'); }),
  pop: on(() => tone(620, now(), .08, .12, 'sine', 980)),
  lantern: on(() => { const t = now(); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .11, .6, .12, 'triangle')); }),
  baa: on(() => { const t = now(); tone(330, t, .85, .16, 'sawtooth', 262, .07); tone(660, t, .7, .05, 'square', 500, .08); }),
  rocket: on((v = 1) => { const t = now(); noise(t, 2.2, .35 * v, 400, 'bandpass', 3000); tone(180, t + .8, 1.6, .06 * v, 'sawtooth', 1400, .04); tone(700, t + .85, 1.1, .14 * v, 'sine', 3000, .03); tone(3000, t + 1.95, .5, .1 * v, 'sine', 500, .03); }),
  thud: on(() => { const t = now(); tone(140, t, .22, .35, 'sine', 40); tone(700, t + .05, .25, .08, 'square', 180); }),
};
const hz = m => 440 * 2 ** ((m - 69) / 12);
// 직접 만든 힙합 비트. 밝은 G장조, 8마디 반복, 한 칸은 16분음표. 광장은 가볍게, 클럽과 자정 파티는 같은 곡을 크게 튼다
const ROOT = [31, 31, 36, 36, 31, 31, 36, 38];                             // 마디별 으뜸음: G G C C G G C D
const KICK = ['x..x..x...x..x..', 'x.....x..xx...x.'];                    // 킥 자리
const BASS = [0, -1, -1, 0, -1, -1, 12, -1, -1, 0, -1, 7, -1, 9, -1, 12];  // 으뜸음에서 몇 음 위인지. -1은 쉼
const HORN = [[0, -1, -1, 0, -1, -1, 4, -1, 7, -1, -1, 4, -1, 0, -1, -1], [7, -1, 7, -1, -1, 9, -1, 7, -1, -1, 4, -1, 0, -1, -1, -1]]; // 으스대는 금관
const HA = [79, 0, 79, 0, 83, 0, 0, 81, 0, 79, 0, 76, 0, 0, 74, 0], HB = [76, 0, 79, 0, 0, 79, 0, 0, 83, 0, 81, 0, 79, 0, 0, 0], HC = [79, 0, 79, 0, 84, 0, 0, 83, 0, 79, 0, 76, 0, 0, 79, 0], HD = [81, 0, 79, 0, 0, 76, 0, 0, 79, 0, 0, 0, 0, 0, 0, 0], HE = [81, 0, 81, 0, 86, 0, 0, 83, 0, 81, 0, 78, 0, 81, 0, 0];
const HOOK = [HA, HB, HC, HD, HA, HB, HC, HE];                             // 흥얼거리는 멜로디
let drive, shoutBus;
function bus() {
  drive = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 512 - 1) * 3.2) * .8; drive.curve = c; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; drive.connect(lp).connect(mus);
  shoutBus = ctx.createGain(); for (const [f, q, v] of [[620, 5, 1], [1150, 7, .8], [2500, 8, .35]]) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; shoutBus.connect(b).connect(g).connect(mus); }
}
function sub808(m, at, dur, vol) { const o = ctx.createOscillator(), g = ctx.createGain(), f = hz(m); o.frequency.setValueAtTime(f * 3.4, at); o.frequency.exponentialRampToValueAtTime(f, at + .07); g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(drive); o.start(at); o.stop(at + dur + .02); }
function horn(m, at, dur, vol) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, at); f.frequency.linearRampToValueAtTime(2600, at + .04); f.frequency.exponentialRampToValueAtTime(500, at + dur); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + dur); f.connect(g).connect(mus); for (const [k, d] of [[0, -7], [0, 8], [-12, 0], [7, 4]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m + k); o.detune.value = d; o.connect(f); o.start(at); o.stop(at + dur + .02); } }
function shout(at, vol, up) { for (const f of [123.5, 147, 196]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (up ? .84 : 1.1), at); o.frequency.exponentialRampToValueAtTime(f * (up ? 1 : .8), at + (up ? .05 : .2)); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .22); o.connect(g).connect(shoutBus); o.start(at); o.stop(at + .25); } } // 떼창 "헤이"
export function music(ms, party, off) { // ms: 모두가 공유하는 시각 → 음악도 같은 박자
  if (!ctx || ctx.state !== 'running' || muted || off) { nextStep = 0; return; }
  if (!drive) bus();
  const q = BEAT / 4, cur = Math.floor(ms / q);
  if (nextStep < cur || nextStep > cur + 10) nextStep = cur + 1; out = mus;
  while (nextStep * q < ms + 160) {
    const s = nextStep % 16, bar = Math.floor(nextStep / 16) % 8, part = Math.floor(nextStep / 128) % 4, sec = q / 1000, root = ROOT[bar];
    const at = ctx.currentTime + Math.max(0, nextStep * q - ms) / 1000 + (s % 2 ? sec * .2 : 0), v = party ? 1 : .5; // 홀수 칸을 살짝 늦춰 그루브를 준다
    if (KICK[bar % 2][s] === 'x') tone(150, at, .13, .4 * v, 'sine', 45);
    if (s === 4 || s === 12) { noise(at, .15, .34 * v, 1700, 'bandpass'); noise(at + .012, .1, .22 * v, 3000, 'highpass'); } // 박수
    const roll = bar % 2 && s === 14 ? 3 : 1; if (s % 2 === 0) for (let i = 0; i < roll; i++) noise(at + i * sec / roll, .03, .08 * v, 8500, 'highpass'); if (s % 4 === 2) noise(at, .11, .06 * v, 7000, 'highpass');
    const b = BASS[s], n = HOOK[bar][s];
    if (s === 3 || s === 6 || s === 14) for (const k of [24, 28, 31]) tone(hz(root + k + (root < 34 ? 12 : 0)), at, .13, .035 * (party ? 1.9 : 1), 'square'); // 엇박 건반
    if (party) {
      if (b >= 0) sub808(root + b, at, s === 0 ? .4 : .2, .42);
      const h = HORN[bar % 2][s]; if (h >= 0) horn(root + 24 + h, at, s === 0 ? .28 : .18, .085);
      if (n) { tone(hz(n), at, .3, .13, 'triangle'); tone(hz(n + 12), at, .18, .045); }
      if (s === 4 || s === 12) shout(at, .2, true); if (bar % 4 === 3 && (s === 10 || s === 14)) shout(at, .26, true);
      if (bar % 4 === 3 && s >= 12) noise(at, .08, .12 + (s - 12) * .06, 1900, 'bandpass');
      if (bar === 0 && s === 0) noise(at, 1.3, .16, 5000, 'highpass');
    } else {
      if (b >= 0) { tone(hz(root + b), at, .2, .17, 'triangle'); tone(hz(root + b + 12), at, .12, .05, 'square'); }
      if (n && part !== 3 && (part !== 1 || bar % 4 < 2)) { tone(hz(n), at, .26, .085, 'triangle'); tone(hz(n + 24), at, .07, .02); }
      if (part === 1 && bar % 4 === 2 && (s === 0 || s === 3 || s === 6)) tone(hz([91, 88, 86][s / 3]), at, .2, .045, 'sine', null, .012); // 휘파람 대답
      if (part === 2 && s % 4 === 1) noise(at, .04, .05, 5200, 'bandpass');
    }
    nextStep++;
  }
  out = fx;
}
