// 오락: 클럽의 디디알·다트, 먹자골목의 펀치 기계·돌림판 경매. 점수를 내면 엽전을 벌고, 엽전으로 경매에 입찰한다
import * as T from './vendor/three.module.min.js';
import { bake, G, plainMat } from './animals.js?v=13';
const { sph, cyl, box, cone } = G, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const INK = '#2b1226', RED = '#d9261c', SUN = '#ffd21f', TEAL = '#0c7d74', CREAM = '#fff3d6';
export const GLYPHS = '냥0123456789디알다트펀치돌림판경매금붕어빵허리칼퇴로또풍선터뜨리기붉은양()소화기면제권부적해장때려등';
export const ITEMS = ['황금 붕어빵', '작년에 두고 온 허리', '엽전 10냥', '칼퇴 이용권', '로또 번호 다섯 개', '엽전 30냥', '엉덩이 소화기', '잔소리 면제권', '엽전 20냥', '전 애인 방지 부적', '평생 해장국', '엽전 50냥'];
export const COIN = { 2: 10, 5: 30, 8: 20, 11: 50 }; // 엽전 칸은 경매 없이 돌린 사람이 바로 받는다
const SHORT = ['붕어빵', '허리', '10냥', '칼퇴', '로또', '30냥', '소화기', '면제권', '20냥', '부적', '해장국', '50냥'], SLICE = PI / 6;
// 서는 자리(stand)와 카메라 자리(cam)는 모두 월드 좌표
export const GAMES = [
  { id: 'ddr', name: '디디알', use: '디디알 하기', x: 31.3, z: -1.5, r: 2, turn: 0, at: [31.3, -3.1], stand: [31.3, -1.45, PI], cam: [33.4, 2.9, 2.4], look: [31.3, 1.45, -2.2], tag: 3.6 },
  { id: 'dart', name: '다트', use: '다트 던지기', x: 35.7, z: -.9, r: 1.9, turn: 0, at: [35.7, -3.2], stand: [36.3, -.35, PI], cam: [34.1, 2.8, 2.7], look: [35.7, 1.6, -2.6], tag: 3.7 },
  { id: 'punch', name: '펀치 기계', use: '펀치 치기', x: -5.9, z: 29.7, r: 2.6, turn: 1, at: [-7.4, 28.9], stand: [-6.05, 29.75, -2.14], cam: [-4.2, 2.7, 35], look: [-7, 1.75, 28.9], tag: 4.1 },
  { id: 'wheel', name: '돌림판', use: '돌림판 돌리기', x: 5.8, z: 29.8, r: 2.8, turn: -1, at: [7.4, 28.9], tag: 4.8 },
  { id: 'balloon', name: '풍선 다트', use: '풍선 터뜨리기', x: 9.2, z: 89, r: 2.8, turn: -PI / 2, at: [13.9, 89], stand: [9.7, 89.6, PI / 2], cam: [6.2, 3.1, 92.4], look: [13.4, 2.1, 88.7], tag: 4.9 },
].map(g => { const [dx, dz] = { ddr: [9, 6.8], dart: [13, 6.8], punch: [-2.9, 34.1], wheel: [3.3, 34.1], balloon: [0, 0] }[g.id], mv = (p, k) => p && p.map((v, i) => i === 0 ? v + dx : i === k ? v + dz : v); return { ...g, x: g.x + dx, z: g.z + dz, at: mv(g.at, 1), stand: mv(g.stand, 1), cam: mv(g.cam, 2), look: mv(g.look, 2) }; }); // 넓어진 클럽과 뒤로 밀린 골목 자리로
export const BOARD = ['ddr', 'dart', 'punch', 'balloon'];
const ROWS = [[46, 17, 60, 100], [106, 20, -46, 70], [168, 23, 35, 50], [235, 27, -26, 30]], GAP = 76, SPAN = GAP * 5, DARTS = 8, SKIN = [RED, '#16a597', '#ff7eb0', '#4a8fe0']; // 풍선 줄: 높이, 크기, 속도, 점수
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const font = s => `${s}px "Black Han Sans","Do Hyeon",sans-serif`;
const NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], RING = [.045, .1, .54, .62, .9, 1]; // 불스아이, 바깥 불, 트리플 안팎, 더블 안팎
function drawBoard(x, cx, cy, R) {
  x.fillStyle = INK; x.beginPath(); x.arc(cx, cy, R * 1.17, 0, 7); x.fill();
  for (let i = 0; i < 20; i++) { const a = (i - .5) / 20 * PI * 2 - PI / 2, b = a + PI / 10; for (const [r, c] of [[1, i % 2 ? TEAL : RED], [.9, i % 2 ? CREAM : '#33182d'], [.62, i % 2 ? TEAL : RED], [.54, i % 2 ? CREAM : '#33182d']]) { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R * r, a, b); x.fill(); } x.fillStyle = CREAM; x.font = font(R * .13); x.textAlign = 'center'; x.textBaseline = 'middle'; const m = (a + b) / 2; x.fillText(NUM[i], cx + Math.cos(m) * R * 1.085, cy + Math.sin(m) * R * 1.085); }
  x.fillStyle = TEAL; x.beginPath(); x.arc(cx, cy, R * .1, 0, 7); x.fill(); x.fillStyle = RED; x.beginPath(); x.arc(cx, cy, R * .045, 0, 7); x.fill();
}
export function dartScore(dx, dy) { // 반지름 1인 판 위의 좌표
  const r = Math.hypot(dx, dy); if (r <= RING[0]) return [50, '정중앙']; if (r <= RING[1]) return [25, '아깝다']; if (r > 1) return [0, '벽에 맞음'];
  const n = NUM[Math.round(((Math.atan2(dy, dx) + PI / 2) / (PI * 2) * 20 + 20)) % 20]; return r > RING[2] && r <= RING[3] ? [n * 3, '세 배'] : r > RING[4] ? [n * 2, '두 배'] : [n, ''];
}
const ARROW = [PI / 2, 0, PI, -PI / 2], LC = [RED, '#16a597', SUN, '#ff7eb0']; // ← ↓ ↑ →
function arrow(x, cx, cy, s, k, fill, line) { x.save(); x.translate(cx, cy); x.rotate(ARROW[k]); x.beginPath(); for (const [i, p] of [[0, 1], [-1, .05], [-.45, .05], [-.45, -.9], [.45, -.9], [.45, .05], [1, .05]].entries()) x[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = line; x.stroke(); x.restore(); }

export class Arcade {
  constructor(scene, o) { // o: sfx, now, BEAT, onScore, onOpen, onClose, onAct
    Object.assign(this, o); this.on = null; this.bagV = this.bagA = 0; this.board = Object.fromEntries(BOARD.map(g => [g, new Map()])); this.mine = ''; document.getElementById('gList').onclick = () => this.list(!this.el.classList.contains('rank')); this.el = document.getElementById('game'); this.cv = document.getElementById('gCv'); this.x = this.cv.getContext('2d');
    const $ = id => document.getElementById(id); this.ui = { title: $('gTitle'), top: $('gTop'), msg: $('gMsg'), rank: $('gRank'), list: $('gList'), pad: $('gPad'), hit: $('gHit') };
    $('gClose').onclick = () => this.close(); this.ui.hit.onclick = () => this.press();
    for (const [k, b] of [...this.ui.pad.children].entries()) b.addEventListener('pointerdown', e => { e.preventDefault(); this.step(k); });
    this.cv.addEventListener('pointerdown', e => { e.preventDefault(); this.point(e); if (this.on !== 'ddr') this.press(); }); this.cv.addEventListener('pointermove', e => this.point(e));
    addEventListener('keydown', e => { if (!this.on) return; if (e.code === 'Escape') { this.close(); e.stopImmediatePropagation(); return; } const k = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 }[e.code]; if (k !== undefined || e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.id === 'gClose' && k === undefined) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) k !== undefined ? this.step(k) : this.press(); } }, true);
    this.build(scene);
  }
  build(scene) {
    const grp = id => { const g = GAMES.find(g => g.id === id), o = new T.Group(); o.position.set(g.at[0], g.id === 'ddr' || g.id === 'dart' ? .26 : 0, g.at[1]); o.rotation.y = g.turn; scene.add(o); return o; };
    const put = (o, parts) => { const m = new T.Mesh(bake(parts), plainMat); m.castShadow = m.receiveShadow = true; o.add(m); return m; }, face = (o, w, h, t, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); o.add(m); return m; };
    // 디디알
    const d = grp('ddr'); put(d, [[box, '#241036', [0, 1.35, 0], [2, 2.7, .7]], [box, RED, [0, 2.8, .05], [2.2, .5, .9]], [cyl, '#1a0c26', [-.72, .62, .37], [.27, .06, .27], [PI / 2, 0, 0]], [cyl, '#1a0c26', [.72, .62, .37], [.27, .06, .27], [PI / 2, 0, 0]], [box, '#30184a', [0, .06, 1.6], [2.1, .12, 1.9]], [cyl, '#d8dce8', [-.95, .62, .75], [.04, 1.1, .04]], [cyl, '#d8dce8', [.95, .62, .75], [.04, 1.1, .04]], [cyl, '#d8dce8', [0, 1.15, .75], [.04, 1.94, .04], [0, 0, PI / 2]]]);
    face(d, 2, .42, tex(512, 108, x => { x.fillStyle = RED; x.fillRect(0, 0, 512, 108); x.fillStyle = SUN; x.font = font(88); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('디디알', 256, 60); }), 0, 2.8, .51);
    this.ddrTex = tex(256, 192, () => { }); this.ddrX = this.ddrTex.image.getContext('2d'); face(d, 1.7, 1.27, this.ddrTex, 0, 1.75, .36);
    face(d, 1.9, 1.8, tex(384, 384, x => { x.fillStyle = '#1b0d2c'; x.fillRect(0, 0, 384, 384); [[0, 1], [1, 2], [1, 0], [2, 1]].forEach(([c, r], k) => { x.fillStyle = '#3a2260'; x.fillRect(c * 128 + 5, r * 128 + 5, 118, 118); arrow(x, c * 128 + 64, r * 128 + 64, 40, k, LC[k], '#fff'); }); }), 0, .125, 1.6).rotation.x = -PI / 2;
    // 다트판
    const a = grp('dart'); put(a, [[box, '#4a2438', [0, 1.5, -.12], [2.3, 3, .12]], [box, '#6b3350', [0, 3.02, -.1], [2.5, .14, .24]], [cyl, INK, [0, 1.9, 0], [1, .12, 1], [PI / 2, 0, 0]], [box, '#6b3350', [0, .5, .12], [1.4, .08, .4]], ...[-.4, 0, .4].map(x => [cone, x ? SUN : RED, [x, .7, .12], [.05, .34, .05]])]);
    face(a, 2.05, 2.05, tex(512, 512, x => drawBoard(x, 256, 256, 215)), 0, 1.9, .075).material.transparent = true;
    this.dartG = a; this.stuck = [];
    // 펀치 기계
    const p = grp('punch'); put(p, [[box, '#c92a20', [0, .3, 0], [1.7, .6, 1.5]], [box, '#a81e17', [0, 1.7, -.55], [1.5, 3.2, .4]], [box, '#c92a20', [0, 3.3, -.1], [1.8, 1, 1.2]], [box, SUN, [0, 2.76, .52], [1.8, .1, .06]], [box, SUN, [0, .62, .76], [1.7, .06, .06]], [box, '#2a1530', [0, 1.7, -.33], [1.2, 2, .06]]]);
    this.ledTex = tex(256, 112, () => { }); this.ledX = this.ledTex.image.getContext('2d'); face(p, 1.55, .68, this.ledTex, 0, 3.32, .515); this.led('000');
    face(p, 1.4, .36, tex(420, 108, x => { x.fillStyle = SUN; x.fillRect(0, 0, 420, 108); x.fillStyle = RED; x.font = font(84); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('때려', 210, 60); }), 0, .3, .765);
    this.bag = new T.Group(); this.bag.position.set(0, 2.75, .15); p.add(this.bag); put(this.bag, [[cyl, '#d8dce8', [0, -.2, 0], [.035, .4, .035]], [sph, '#e8322a', [0, -.88, 0], [.36, .52, .36]], [cyl, INK, [0, -.44, 0], [.2, .1, .2]], [cyl, CREAM, [0, -.88, 0], [.365, .1, .365]]]);
    // 풍선 다트: 뒷판에 줄지어 흐르는 풍선, 앞에는 계산대와 인형
    const b = grp('balloon'), plush = (x, c) => [[sph, c, [x, 1.32, 2.75], [.2, .22, .18]], [sph, c, [x, 1.66, 2.78], .17], [sph, c, [x - .13, 1.81, 2.76], .065], [sph, c, [x + .13, 1.81, 2.76], .065], [sph, CREAM, [x, 1.62, 2.93], [.08, .06, .05]], [sph, INK, [x - .06, 1.7, 2.93], .022], [sph, INK, [x + .06, 1.7, 2.93], .022]];
    put(b, [[box, '#5a2340', [0, 2.2, -.12], [6, 3.4, .1]], ...[0, 1, 2, 3].map(i => [box, SUN, [0, 3.86 - ROWS[i][0] * .0104 - ROWS[i][1] * .0135, -.04], [5.8, .035, .05]]), [box, SUN, [0, 3.95, -.05], [6.1, .14, .16]], [box, SUN, [0, .5, -.05], [6.1, .14, .16]], [box, RED, [0, .5, 2.75], [6.4, 1, .7]], [box, CREAM, [0, 1.05, 2.75], [6.6, .1, .86]], ...plush(-2.7, '#ff7eb0'), ...plush(-2.2, '#8ec7ff'), ...plush(2.6, '#ffd21f')]);
    this.bal = ROWS.flatMap((_, r) => [0, 1, 2, 3, 4].map(i => ({ r, i, c: (r + i) % 4, x: 0, y: 0, gone: 0, gold: 0 }))); this.bt = 0; this.at = [160, 140];
    this.balM = new T.InstancedMesh(new T.SphereGeometry(1, 18, 14).scale(1, 1.18, .9), new T.MeshPhongMaterial({ shininess: 90, specular: '#ffffff' }), 20); this.balM.frustumCulled = false; b.add(this.balM); this.balSkin();
    // 돌림판
    const w = grp('wheel'); put(w, [[box, '#8a4a2c', [0, .1, -.2], [2.4, .2, 1.3]], [box, '#9c5836', [-.75, 1.1, -.25], [.2, 2.2, .2], [0, 0, -.18]], [box, '#9c5836', [.75, 1.1, -.25], [.2, 2.2, .2], [0, 0, .18]], [cyl, '#7a3d24', [0, 2.2, -.1], [1.75, .14, 1.75], [PI / 2, 0, 0]]]);
    this.disc = new T.Mesh(new T.CircleGeometry(1.64, 48), new T.MeshBasicMaterial({ map: tex(640, 640, x => { const C = [RED, CREAM, SUN, TEAL, CREAM, SUN]; for (let i = 0; i < 12; i++) { const m = i * SLICE - PI / 2; x.fillStyle = C[i % 6]; x.beginPath(); x.moveTo(320, 320); x.arc(320, 320, 320, m - SLICE / 2, m + SLICE / 2); x.fill(); x.save(); x.translate(320, 320); x.rotate(m + PI / 2); x.fillStyle = i % 3 ? INK : '#fff'; x.font = font(COIN[i] ? 50 : SHORT[i].length > 2 ? 42 : 52); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHORT[i], 0, -258); x.restore(); } x.fillStyle = INK; x.beginPath(); x.arc(320, 320, 44, 0, 7); x.fill(); x.fillStyle = SUN; x.beginPath(); x.arc(320, 320, 24, 0, 7); x.fill(); }) })); this.disc.position.set(0, 2.2, 0); w.add(this.disc);
    put(w, [[cone, INK, [0, 3.95, .1], [.17, .42, .17], [PI, 0, 0]]]); this.spinFrom = 0; this.tickN = 0;
  }
  balSkin() { this.bal.forEach((q, i) => this.balM.setColorAt(i, new T.Color(q.gold ? '#ffc21a' : SKIN[q.c]))); this.balM.instanceColor.needsUpdate = true; }
  balMove(dt) { // 화면 속 풍선과 가게 벽의 풍선이 같이 움직인다
    this.bt += dt; const m = new T.Matrix4(); this.bal.forEach((q, i) => { const [y, r, v] = ROWS[q.r], x = (((q.i * GAP + q.r * 19 + v * this.bt) % SPAN) + SPAN) % SPAN - 30; if (Math.abs(x - q.x) > SPAN / 2) q.gone = 0; q.x = x; q.y = y + Math.sin(this.bt * 2 + q.i * 1.7 + q.r) * 3; const k = q.gone ? 0 : r * .0104 * clamp(Math.min(x + 6, 326 - x) / 22, 0, 1); m.makeScale(k, k, k).setPosition((x - 160) * .0178, 3.86 - q.y * .0104, .16); this.balM.setMatrixAt(i, m); }); this.balM.instanceMatrix.needsUpdate = true;
  }
  point(e) { if (this.on !== 'balloon') return; const r = this.cv.getBoundingClientRect(); this.at = [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; }
  led(s) { const x = this.ledX; x.fillStyle = '#1a0812'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#ff5038'; x.font = font(96); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 128, 62); this.ledTex.needsUpdate = true; }
  spot() { return GAMES.find(g => g.id === this.on); }
  open(id) {
    this.on = id; const g = this.spot(), size = { ddr: [320, 330], dart: [320, 320], punch: [320, 190], balloon: [320, 280] }[id]; this.el.hidden = false; this.el.className = id; document.body.classList.add('playing'); document.activeElement?.blur();
    const r = Math.min(2, devicePixelRatio || 1); this.cv.width = size[0] * r; this.cv.height = size[1] * r; this.x.setTransform(r, 0, 0, r, 0, 0); this.W = size[0]; this.H = size[1]; this.cv.style.aspectRatio = size.join('/');
    this.ui.title.textContent = g.name; this.ui.pad.hidden = id !== 'ddr'; this.onOpen(g); this.reset();
  }
  close() { if (!this.on) return; const id = this.on; this.on = null; this.el.hidden = true; document.body.classList.remove('playing'); this.clearDarts(); this.onClose(id); }
  clearDarts() { for (const m of this.stuck) this.dartG.remove(m); this.stuck = []; }
  // 순위표: 이름 하나에 한 줄. 같은 사람이 더 높은 점수를 내면 그 줄을 덮어쓴다
  rank(id) { return [...this.board[id]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
  best() {
    const r = this.rank(this.on), at = r.findIndex(q => q[0] === this.mine), row = (i, q) => { const l = document.createElement('li'), a = document.createElement('i'), n = document.createElement('b'), v = document.createElement('span'); a.textContent = i + 1; n.textContent = q ? q[0] : ''; v.textContent = q ? q[1] + '점' : ''; l.append(a, n, v); if (!q) l.className = 'none'; else if (i === at) l.className = 'mine'; return l; };
    this.ui.top.textContent = r[0] ? `1등 ${r[0][0]} ${r[0][1]}점` : '아직 1등이 없어요'; this.ui.rank.replaceChildren(...Array.from({ length: 10 }, (_, i) => row(i, r[i])), ...(at > 9 ? [row(at, r[at])] : []));
  }
  record(id, n, v) { const b = this.board[id]; if (!n || !(v > (b.get(n) || 0)) || !b.has(n) && b.size >= 60) return false; b.set(n, v); if (this.on === id) this.best(); this.onRecord?.(); return true; }
  dump(k = 60) { return BOARD.map(g => this.rank(g).slice(0, k)); }
  list(on) { this.el.classList.toggle('rank', on); this.ui.list.textContent = on ? '게임' : '순위'; }
  hint(s) { this.ui.msg.textContent = s; }
  reset() {
    this.round = (this.round || 0) + 1; this.list(false); this.best(); this.over = false; const fine = matchMedia('(pointer:fine)').matches, h = this.ui.hit;
    if (this.on === 'ddr') {
      h.hidden = true; this.ui.pad.hidden = false; const B = this.BEAT, t0 = Math.ceil((this.now() + 2400) / (B * 4)) * B * 4; this.notes = []; let last = -1; this.combo = this.maxCombo = 0; this.sum = 0; this.flash = [0, 0, 0, 0]; this.word = ''; this.wordAt = 0;
      const add = b => { let k; do k = Math.floor(Math.random() * 4); while (k === last && Math.random() < .7); last = k; this.notes.push({ t: t0 + b * B, k, s: 0 }); return k; };
      for (let b = 0; b < 44; b++) { if (b % 8 === 7) continue; const k = add(b); if (b > 23 && b % 4 === 0) this.notes.push({ t: t0 + b * B, k: (k + 1 + Math.floor(Math.random() * 3)) % 4, s: 0 }); else if (b > 11 && b % 4 === 2) add(b + .5); }
      this.end = t0 + 45 * B; this.hint(fine ? '화살표가 위쪽 칸에 닿을 때 방향키를 누르세요' : '화살표가 위쪽 칸에 닿을 때 아래 버튼을 누르세요');
    }
    if (this.on === 'dart') { h.hidden = false; h.textContent = '던지기'; this.thrown = []; this.total = 0; this.phase = Math.random() * 9; this.clearDarts(); this.busy = 0; this.hint(fine ? '스페이스를 눌러도 던져요. 세 번 던질 수 있어요' : '세 번 던질 수 있어요'); }
    if (this.on === 'punch') { h.hidden = false; h.textContent = '때리기'; this.phase = Math.random() * 6; this.speed = 3.4 + Math.random() * 1.6; this.hitAt = 0; this.led('000'); this.hint('바늘이 빨간 칸 한가운데 올 때 때리세요'); }
    if (this.on === 'balloon') this.resetBalloon();
  }
  resetBalloon() { this.ui.hit.hidden = true; this.darts = []; this.left = DARTS; this.total = 0; this.busy = performance.now() + 350; this.pops = []; for (const q of this.bal) q.gone = q.gold = 0; this.bal[Math.floor(Math.random() * 20)].gold = 1; this.balSkin(); this.hint(`풍선을 콕 누르면 다트가 날아가요. ${DARTS}개 던질 수 있어요`); }
  later(f, ms) { const r = this.round, id = this.on; setTimeout(() => this.on === id && this.round === r && f(), ms); }
  press() {
    if (!this.on) return; if (this.over) { if (performance.now() - this.overAt > 700) this.reset(); return; }
    if (this.on === 'dart' && this.thrown.length < 3 && performance.now() > this.busy) {
      const [ax, ay] = this.aim, n = () => (Math.random() - .5) * .05, dx = ax + n(), dy = ay + n(), [v, w] = dartScore(dx, dy); this.busy = performance.now() + 650; this.thrown.push({ dx, dy, at: performance.now(), v }); this.total += v; this.sfx.dart(); this.onAct('throw');
      const m = new T.Mesh(this.dartGeo ||= bake([[cone, SUN, [0, 0, .2], [.035, .3, .035], [PI / 2, 0, 0]], [box, RED, [0, 0, .36], [.14, .02, .12]], [box, RED, [0, 0, .36], [.02, .14, .12]]]), plainMat); m.position.set(clamp(dx, -1.1, 1.1) * .86, 1.9 - clamp(dy, -1.1, 1.1) * .86, .08); this.dartG.add(m); this.stuck.push(m);
      this.hint(`${w ? w + '! ' : ''}${v}점, 합계 ${this.total}점`); if (this.thrown.length === 3) this.later(() => this.finish(this.total, Math.round(this.total / 2.5)), 900);
    } else if (this.on === 'balloon' && this.left > 0 && performance.now() > this.busy) {
      const [px, py] = this.at; this.busy = performance.now() + 260; this.left--; this.darts.push({ x: px, y: py, at: performance.now() }); this.sfx.dart(); this.onAct('throw');
      this.later(() => { // 날아가는 동안 풍선도 움직이니 조금 앞을 노려야 한다
        const hit = this.bal.filter(q => !q.gone && Math.hypot(q.x - px, (q.y - py) / 1.18) < ROWS[q.r][1] + 3).sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0]; let v = 0;
        if (hit) { v = hit.gold ? 150 : ROWS[hit.r][3]; hit.gone = 1; this.total += v; this.pops.push({ x: hit.x, y: hit.y, v, c: hit.gold ? SUN : SKIN[hit.c], at: performance.now() }); if (hit.gold) { hit.gold = 0; this.balSkin(); } this.sfx.cork(); }
        this.hint(`${hit ? `팡! ${v}점` : '빗나갔어요'}. 합계 ${this.total}점, 다트 ${this.left}개 남았어요`);
        if (!this.left && !this.over) { this.over = true; this.overAt = Infinity; this.later(() => this.finish(this.total, Math.round(this.total / 20), this.total > 600 ? '풍선 가게 문 닫겠다' : this.total > 350 ? '손맛 좋다' : this.total > 100 ? '몇 개는 터졌다' : '풍선이 무사하다'), 800); }
      }, 170);
    } else if (this.on === 'punch' && !this.hitAt) {
      const off = Math.abs(this.needle), v = Math.round(999 * Math.max(.03, 1 - off * 1.25) ** 1.5); this.hitAt = performance.now(); this.power = v; this.bagV = -4 - v / 70; this.sfx.punch(.4 + v / 1400); this.onAct('punch', v); this.over = true; this.overAt = Infinity; this.ui.hit.hidden = true;
      this.later(() => this.finish(v, Math.round(v / 20), v > 940 ? '기계 부서지겠다' : v > 750 ? '올해 허리 튼튼하다' : v > 450 ? '나쁘지 않은데' : v > 200 ? '밥은 먹고 다니냐' : '모기 잡았냐'), 1500);
    }
  }
  step(k) {
    if (this.on === 'balloon') { this.at = [clamp(this.at[0] + [-22, 0, 0, 22][k], 0, 320), clamp(this.at[1] + [0, 22, -22, 0][k], 0, 280)]; return; }
    if (this.on !== 'ddr' || this.over) return; this.flash[k] = 1; const t = this.now(); let n = null; for (const q of this.notes) if (!q.s && q.k === k && Math.abs(q.t - t) < 150 && (!n || Math.abs(q.t - t) < Math.abs(n.t - t))) n = q;
    if (!n) return; const d = Math.abs(n.t - t); n.s = d < 75 ? 2 : 1; this.sum += n.s === 2 ? 1 : .6; this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); this.say(n.s === 2 ? '완벽' : '좋아'); this.sfx.step(n.s, k);
  }
  say(w) { this.word = w; this.wordAt = performance.now(); }
  finish(v, coins, w = '') { this.over = true; this.overAt = performance.now(); this.ui.pad.hidden = true; this.ui.hit.hidden = false; this.ui.hit.textContent = '한 판 더'; this.sfx.coin(); const old = this.board[this.on].get(this.mine) || 0; const bonus = this.onScore(this.on, v, coins) || 0; const at = this.rank(this.on).findIndex(q => q[0] === this.mine) + 1;
    this.hint(`${w ? w + '. ' : ''}${v}점${v > old && at ? `으로 ${at}위!` : old ? `, 내 최고는 ${old}점.` : '.'} ${bonus ? '1등 보상까지 ' : ''}엽전 ${coins + bonus}냥 벌었어요`); this.list(true); }
  // 돌림판: 시작 시각만 같으면 모두에게 같은 칸에서 멈춘다. 칸이 넘어갈 때 true
  wheel(a, ms) {
    if (a.id !== this.spinId) { this.spinId = a.id; this.spinFrom = this.disc.rotation.z % (PI * 2); }
    const u = clamp((ms - a.t) / 4200, 0, 1), to = a.k * SLICE + PI * 12, z = this.spinFrom + (to - this.spinFrom) * (1 - (1 - u) ** 3), n = Math.floor(z / SLICE); this.disc.rotation.z = z; if (n === this.tickN) return false; this.tickN = n; return u < 1;
  }
  update(dt, t) {
    this.bagV += (-this.bagA * 60 - this.bagV * 2.2) * dt; this.bagA += this.bagV * dt; if (this.bagA < -1.5) { this.bagA = -1.5; this.bagV *= -.5; } this.bag.rotation.x = this.bagA;
    if (this.on !== 'ddr') { const q = Math.floor(t * 2); if (q !== this.idle) { this.idle = q; const x = this.ddrX; x.fillStyle = '#160a26'; x.fillRect(0, 0, 256, 192); for (let k = 0; k < 4; k++) arrow(x, 40 + k * 59, 96 + (k === q % 4 ? -18 : 0), 24, k, k === q % 4 ? LC[k] : null, k === q % 4 ? '#fff' : '#6a5a90'); this.ddrTex.needsUpdate = true; } }
    if (this.hitAt) { const u = clamp((performance.now() - this.hitAt) / 1300, 0, 1), s = String(Math.round(this.power * (1 - (1 - u) ** 2))).padStart(3, '0'); if (s !== this.ledS) this.led(this.ledS = s); }
    if (this.near?.() || this.on === 'balloon') this.balMove(dt);
    if (!this.on) return; const x = this.x, W = this.W, H = this.H; x.clearRect(0, 0, W, H); this[this.on](x, W, H, dt, t);
  }
  ddr(x, W, H, dt) {
    const ms = this.now(), L = k => 40 + k * 80, y0 = 44; x.fillStyle = 'rgba(22,10,38,.9)'; x.fillRect(0, 0, W, H); for (let k = 0; k < 4; k++) { if (k % 2) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(k * 80, 0, 80, H); } this.flash[k] = Math.max(0, this.flash[k] - dt * 6); arrow(x, L(k), y0, 25 + this.flash[k] * 5, k, this.flash[k] > .05 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.1)', '#fff'); }
    for (const n of this.notes) { if (n.s > 0) continue; const y = y0 + (n.t - ms) * .19; if (!n.s && ms - n.t > 150) { n.s = -1; this.combo = 0; this.say('놓침'); } if (y < -40 || y > H + 40) continue; x.globalAlpha = n.s < 0 ? .25 : 1; arrow(x, L(n.k), y, 26, n.k, LC[n.k], INK); x.globalAlpha = 1; }
    const a = 1 - (performance.now() - this.wordAt) / 600; x.textAlign = 'center'; x.textBaseline = 'middle'; if (a > 0) { x.globalAlpha = a; x.font = font(40); x.lineWidth = 7; x.strokeStyle = INK; x.fillStyle = this.word === '완벽' ? SUN : this.word === '놓침' ? '#ff8b7e' : '#fff'; x.strokeText(this.word, W / 2, 150); x.fillText(this.word, W / 2, 150); x.globalAlpha = 1; }
    if (this.combo > 2) { x.font = font(26); x.fillStyle = '#fff'; x.lineWidth = 5; x.strokeStyle = INK; x.strokeText(`${this.combo} 연속`, W / 2, 188); x.fillText(`${this.combo} 연속`, W / 2, 188); }
    if (!this.over && ms < this.notes[0].t - 300) { x.font = font(70); x.lineWidth = 9; x.strokeStyle = INK; x.fillStyle = SUN; const c = String(Math.max(1, Math.ceil((this.notes[0].t - ms) / 1000))); x.strokeText(c, W / 2, H / 2); x.fillText(c, W / 2, H / 2); }
    if (!this.over && ms > this.end) { const v = Math.round(1000 * (this.sum / this.notes.length * .9 + this.maxCombo / this.notes.length * .1)); this.finish(v, Math.round(v / 20), v > 900 ? '댄스 신동' : v > 600 ? '좀 추는데' : v > 300 ? '허리는 살아있다' : '발이 꼬였다'); }
  }
  balloon(x, W, H) {
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff3d6' : '#f7c9b8'; x.fillRect(i * 40, 0, 40, H); } x.fillStyle = '#8a4a2c'; for (const [y, r] of ROWS) x.fillRect(0, y + r * 1.18 + 7, W, 4);
    for (const q of this.bal) { if (q.gone) continue; const r = ROWS[q.r][1], c = q.gold ? SUN : SKIN[q.c]; x.fillStyle = c; x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(q.x - 5, q.y + r * 1.18 + 7); x.lineTo(q.x + 5, q.y + r * 1.18 + 7); x.lineTo(q.x, q.y + r); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.ellipse(q.x, q.y, r, r * 1.18, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(q.x - r * .42, q.y - r * .56, r * .17, r * .28, .6, 0, 7); x.fill(); x.fillStyle = q.gold ? INK : '#fff'; x.font = font(q.r ? 19 : 16); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.gold ? 150 : ROWS[q.r][3], q.x, q.y + 3); }
    const t = performance.now(); for (const p of this.pops) { const u = (t - p.at) / 650; if (u > 1) continue; x.globalAlpha = 1 - u * u; if (u < .5) { x.strokeStyle = p.c; x.lineWidth = 6; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r0 = 12 + u * 50, r1 = r0 + 13; x.beginPath(); x.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); x.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); x.stroke(); } } x.font = font(32); x.lineWidth = 6; x.strokeStyle = INK; x.fillStyle = '#fff'; x.strokeText('+' + p.v, p.x, p.y - u * 26); x.fillText('+' + p.v, p.x, p.y - u * 26); x.globalAlpha = 1; }
    for (const d of this.darts) { const u = (t - d.at) / 170; if (u > 2.4) continue; const k = clamp(u, 0, 1), px = d.x, py = d.y + (1 - k) * 120, s = 1 + (1 - k) * 1.6; x.lineWidth = 5 * s; x.strokeStyle = INK; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 7 * s, py + 26 * s); x.stroke(); x.fillStyle = RED; x.beginPath(); x.moveTo(px + 5 * s, py + 18 * s); x.lineTo(px + 18 * s, py + 30 * s); x.lineTo(px + 7 * s, py + 38 * s); x.lineTo(px - 5 * s, py + 30 * s); x.fill(); }
    if (this.left > 0) { const [px, py] = this.at; for (const [c, w] of [['#fff', 7], [INK, 3.5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(px, py, 13, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(px + i * 7, py + j * 7); x.lineTo(px + i * 21, py + j * 21); } x.stroke(); } }
  }
  dart(x, W, H, dt) {
    const R = 128, cx = W / 2, cy = H / 2, n = this.thrown.length; drawBoard(x, cx, cy, R); if (!this.over && performance.now() > this.busy) this.phase += dt * (1.15 + n * .3); const q = this.phase; this.aim = [Math.sin(q * 1.9) * .62 + Math.sin(q * 4.3) * .1, Math.sin(q * 2.63 + 1) * .62 + Math.cos(q * 3.7) * .1];
    for (const d of this.thrown) { const u = clamp((performance.now() - d.at) / 160, 0, 1), px = cx + d.dx * R, py = cy + d.dy * R + (1 - u) * 90, s = 1 + (1 - u) * 2; x.lineWidth = 5 * s; x.strokeStyle = INK; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 13 * s, py + 24 * s); x.stroke(); x.fillStyle = SUN; x.beginPath(); x.moveTo(px + 9 * s, py + 17 * s); x.lineTo(px + 26 * s, py + 27 * s); x.lineTo(px + 13 * s, py + 36 * s); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); }
    if (n < 3 && performance.now() > this.busy) { const px = cx + this.aim[0] * R, py = cy + this.aim[1] * R; for (const [c, w] of [[INK, 7], [SUN, 3.5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(px, py, 14, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(px + i * 7, py + j * 7); x.lineTo(px + i * 23, py + j * 23); } x.stroke(); } }
  }
  punch(x, W, H, dt) {
    if (!this.hitAt) { this.phase += dt * this.speed; this.needle = Math.sin(this.phase); } const cx = W / 2, cy = 168, R = 140, A = v => -PI / 2 + v * 1.25;
    for (const [r, c] of [[1, '#5a2a4c'], [.62, TEAL], [.34, '#fff'], [.1, RED]]) { x.lineCap = 'butt'; x.strokeStyle = c; x.lineWidth = 40; x.beginPath(); x.arc(cx, cy, R - 20, A(-r), A(r)); x.stroke(); }
    const a = A(this.needle); x.strokeStyle = INK; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6)); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(cx, cy, 17, 0, 7); x.fill();
    if (this.hitAt) { x.font = font(54); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = INK; x.fillStyle = SUN; x.strokeText(this.ledS || '', cx, 96); x.fillText(this.ledS || '', cx, 96); }
  }
}
