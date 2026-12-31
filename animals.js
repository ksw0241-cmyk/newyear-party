import * as T from './vendor/three.module.min.js';

export const KINDS = {
  sheep:   { name: '양', c: '#fff3dc', b: '#fff9ec', face: '#6b4a3f', ear: 'side', snout: 'muzzle', wool: 1, horn: 1 },
  horse:   { name: '말', c: '#a9653a', b: '#c98a5b', ear: 'point', snout: 'long', mane: '#3b2320', tail: 'hair' },
  rabbit:  { name: '토끼', c: '#fbe3ea', b: '#ffffff', ear: 'long', snout: 'small', tail: 'puff' },
  bear:    { name: '곰', c: '#8a5a3c', b: '#d6a877', ear: 'round', snout: 'muzzle', tail: 'puff' },
  pig:     { name: '돼지', c: '#ff9fb0', b: '#ffc4cd', ear: 'flop', snout: 'pig', tail: 'curl' },
  cat:     { name: '고양이', c: '#7f8da3', b: '#a4b0c2', ear: 'point', snout: 'cat', tail: 'long', bow: '#e3242b', iris: '#b5dc6a' },
  frog:    { name: '개구리', c: '#6fc04a', b: '#e4f3b4', ear: 'none', snout: 'mouth', eyesUp: 1 },
  penguin: { name: '펭귄', c: '#33405e', b: '#ffffff', ear: 'none', snout: 'beak', mask: '#ffffff' },
  tiger:   { name: '호랑이', c: '#ff8a2b', b: '#fff1da', ear: 'round', snout: 'muzzle', tail: 'long', stripe: '#3a2418' },
  capy:    { name: '카피바라', c: '#b08050', b: '#c99b69', ear: 'tiny', snout: 'block' },
  otter:   { name: '수달', c: '#80563a', b: '#ecd3ae', ear: 'tiny', snout: 'otter', tail: 'otter' },
  redsheep:{ name: '붉은 양', c: '#e8322f', b: '#ff6a55', face: '#ffd9b0', ear: 'side', snout: 'muzzle', wool: 1, horn: 1 },
};
// 표정: t 혀 [좌우, 길이, 기울기], g 두 눈이 보는 곳(왼x,왼y,오x,오y), e 두 눈 크기, lid 눈꺼풀, tuft 머리털
const FACE = {
  sheep:   { t: [.03, .17, .3], g: [-.055, .02, .055, -.03], e: [1.18, .95] },
  horse:   { t: [.07, .2, .4], g: [-.055, .035, .055, .035], e: [1.05, 1.2] },
  rabbit:  { g: [.045, -.02, -.045, -.02], e: [1.12, 1.12] },
  bear:    { t: [-.04, .16, -.25], g: [.05, .035, .02, -.045], e: [.95, 1.2] },
  pig:     { t: [.05, .15, .35], g: [-.055, .035, .055, -.035], e: [1.2, .98], tuft: 1 },
  cat:     { t: [.01, .14, .25], g: [.05, .0, -.05, .015], e: [1.12, 1.12] },
  frog:    { t: [.12, .25, .25], g: [-.055, .03, .055, -.04], e: [1.2, 1.02] },
  penguin: { g: [-.05, .04, .05, .04], e: [1.12, 1.12], tuft: 1 },
  tiger:   { t: [.04, .16, .3], g: [.045, -.025, -.045, .035], e: [1.2, 1.0] },
  capy:    { t: [-.06, .13, -.2], g: [-.045, .01, .045, .01], e: [1.05, 1.05], lid: .62, tuft: 1 },
  otter:   { t: [-.02, .16, -.25], g: [-.055, -.02, .055, .035], e: [1.05, 1.22], tuft: 1 },
  redsheep:{ t: [.03, .2, .3], g: [-.055, .02, .055, -.03], e: [1.2, 1.0] },
};
// 입 선을 그려 넣을 겉면: 타원체 중심과 크기, 입 높이, 입 너비, 그림 반폭
const LIPS = { muzzle: [[0, .17, .34], [.2, .15, .14], .095, .085, .16], long: [[0, .1, .4], [.21, .2, .3], .01, .11, .18], block: [[0, .15, .3], [.24, .18, .24], .065, .075, .16], small: [[0, .16, .34], [.15, .115, .1], .15, .055, .14], pig: [[0, .28, 0], [.43, .4, .4], .035, .075, .16], mouth: [[0, .28, 0], [.43, .4, .4], .12, .235, .3] };
export const PLAYABLE = Object.keys(KINDS).filter(k => k !== 'redsheep');

const sph = new T.SphereGeometry(1, 18, 14), hi = new T.SphereGeometry(1, 36, 26), low = new T.IcosahedronGeometry(1, 1), hiFront = new T.SphereGeometry(1, 18, 26, 0, Math.PI);
const cone = new T.ConeGeometry(1, 1, 14), cyl = new T.CylinderGeometry(1, 1, 1, 14), box = new T.BoxGeometry(1, 1, 1);
const ring = new T.TorusGeometry(1, .13, 8, 24);
const tor = new T.TorusGeometry(1, .32, 8, 16, 4.6);
// 높낮이 그림(회색조)을 노멀맵으로 바꾼다
export function normalMap(canvas, strength) {
  const w = canvas.width, h = canvas.height, s = canvas.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4), H = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = 1 / Math.hypot(dx, dy, 1), i = ((h - 1 - y) * w + x) * 4; o[i] = (dx * l * .5 + .5) * 255; o[i + 1] = (dy * l * .5 + .5) * 255; o[i + 2] = (l * .5 + .5) * 255; o[i + 3] = 255; }
  const t = new T.DataTexture(o, w, h); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// 손가락으로 눌러 빚은 점토 결
const clay = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const px = Math.random() * 256, py = Math.random() * 256, r = i < 150 ? 14 + Math.random() * 22 : 2 + Math.random() * 5, up = Math.random() < .5, a = i < 150 ? .22 : .3, rot = Math.random() * 3; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (px + ox < -40 || px + ox > 296 || py + oy < -40 || py + oy > 296) continue; x.save(); x.translate(px + ox, py + oy); x.rotate(rot); x.scale(1, .45); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, up ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); } }
  return normalMap(c, 5);
})();
const mat = new T.MeshPhongMaterial({ vertexColors: true, normalMap: clay, normalScale: new T.Vector2(.75, .75), specular: '#3d2c30', shininess: 14 });
export const plainMat = new T.MeshPhongMaterial({ vertexColors: true, specular: '#3d3034', shininess: 18 }); // 매끈한 재질. 점토 결은 양과 무대 소품에만
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _c = new T.Color();

// 부품 여러 개를 색 입힌 도형 하나로 굽는다 (그리기 횟수 절약)
export function bake(parts) {
  const P = [], N = [], C = [], I = [], U = [];
  for (const [geo, color, pos, scale, rot] of parts) {
    const g = geo.clone();
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    g.applyMatrix4(_m.compose(new T.Vector3(...pos), _q.setFromEuler(_e.set(...(rot || [0, 0, 0]))), new T.Vector3(...s)));
    const uv = g.attributes.uv, ru = Math.max(1, Math.round(Math.max(s[0], s[2]) * 2.5)), rv = Math.max(.6, s[1] * 1.6), o = P.length / 3, p = g.attributes.position, n = g.attributes.normal;
    _c.set(color);
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(_c.r, _c.g, _c.b); U.push(uv.getX(i) * ru, uv.getY(i) * rv); }
    if (g.index) for (const i of g.index.array) I.push(o + i); else for (let i = 0; i < p.count; i++) I.push(o + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
export const G = { sph, low, cone, cyl, box }, bakedMat = mat;

// 혀: 뿌리는 얼굴 속에 묻혀 있고, 입술을 넘어 아래로 말리는 도톰한 U자 한 덩어리
function tongueGeo(L, W) {
  const nu = 16, nv = 18, P = [], I = [], B = (u, a, b, c) => (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c, D = (u, a, b, c) => 2 * (1 - u) * (b - a) + 2 * u * (c - b);
  for (let i = 0; i <= nu; i++) { const u = 1 - (1 - i / nu) ** 1.6, y = B(u, .004, .012, -L), z = B(u, -.09, .05, .012), dy = D(u, .004, .012, -L), dz = D(u, -.09, .05, .012), l = Math.hypot(dy, dz), ny = dz / l, nz = -dy / l, r = u < .6 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - .6) / .4) ** 2));
    for (let j = 0; j <= nv; j++) { const a = j / nv * Math.PI * 2, x = Math.cos(a), h = Math.sin(a) * .026 * Math.sqrt(r) * (r > 0 ? 1 : 0) - (Math.sin(a) > 0 ? .011 * r * Math.exp(-x * x * 14) : 0); P.push(x * W * r, y + ny * h, z + nz * h); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 팔과 손은 동물마다 다르다. 손바닥은 뒤(-z)를 봐서, 팔을 들면 앞에서 젤리가 보인다
const PI2 = Math.PI, PINK = '#ff8fa8', PAWS = {
  cat: { w: .125, n: 4, r: .042, bean: PINK }, tiger: { w: .145, n: 4, r: .05, bean: '#5a3426' }, bear: { w: .155, n: 4, r: .046, bean: '#4a2c20', claw: '#fff0d8' },
  rabbit: { w: .105, n: 3, r: .04, long: 1, bean: PINK }, otter: { w: .12, n: 4, r: .038, bean: '#4a3026', web: 1 }, capy: { w: .115, n: 4, r: .034, claw: '#5a3a26' },
};
function armParts(limb, paw, kind) {
  if (kind === 'penguin') return [[sph, limb, [0, -.22, 0], [.075, .28, .15]], [sph, limb, [0, -.42, -.02], [.05, .13, .095]]]; // 날개
  const out = [[sph, limb, [0, -.13, 0], [.118, .17, .118]], [sph, limb, [0, -.27, .005], [.098, .16, .098]]];
  if (kind === 'horse') return [...out, [sph, '#f3dcc0', [0, -.35, 0], [.118, .05, .118]], [new T.CylinderGeometry(.098, .135, .14, 18), paw, [0, -.43, 0], 1], [sph, paw, [0, -.5, 0], [.135, .025, .135]]]; // 통굽
  if (kind === 'sheep' || kind === 'redsheep' || kind === 'pig') { const c = kind === 'pig' ? '#c65a72' : paw; for (const q of [-1, 1]) out.push([sph, c, [q * .052, -.42, .012], [.062, .105, .1], [.12, 0, q * .1]]); return [...out, [sph, c, [0, -.36, 0], [.1, .05, .095]]]; } // 두 갈래 굽
  if (kind === 'frog') { out.push([sph, paw, [0, -.38, 0], [.09, .08, .06]]); for (const q of [-1, 0, 1]) out.push([sph, paw, [q * .085, -.46, .01], [.027, .09, .027], [0, 0, q * .5]], [sph, '#ffd84a', [q * .128, -.54 - (q ? 0 : .02), .015], [.056, .05, .05]]); return out; } // 동글동글한 빨판
  const { w, n, r, bean, claw, long, web } = PAWS[kind], z = .088, tip = long ? -.5 : -.46; out.push([sph, paw, [0, -.395, 0], [w, long ? .13 : .105, z]]); if (web) out.push([sph, paw, [0, -.45, 0], [w * 1.12, .065, .034]]);
  for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / ((n - 1) / 2), x = q * (w - r * .55), y = tip + q * q * .035; out.push([sph, paw, [x, y, .006], [r, r * (long ? 1.35 : 1.1), r * 1.25]]);
    if (bean) out.push([sph, bean, [x, y - .004, -r * 1.02], [r * .62, r * .72, r * .4]]); if (claw) out.push([cone, claw, [x, y - r * 1.25, .018], [r * .32, r * 1.1, r * .32], [PI2, 0, 0]]); }
  if (bean) out.push([sph, bean, [0, -.385, -z * .84], [w * .46, .042, .026]], [sph, bean, [-w * .24, -.362, -z * .84], [w * .26, .032, .024]], [sph, bean, [w * .24, -.362, -z * .84], [w * .26, .032, .024]]);
  return out;
}

const cache = {};
function geos(kind) {
  if (cache[kind]) return cache[kind];
  const k = KINDS[kind], f = FACE[kind], skin = k.face || k.c, dark = '#2a1a1c', limb = k.face || k.c;
  const torso = [[hi, k.c, [0, .36, 0], [.46, .48, .41]], [hi, k.b, [0, .3, .15], [.31, .34, .285]]];
  if (k.wool) for (let i = 0; i < 16; i++) {
    const a = i * 2.4, y = .04 + (i / 16) * .66, r = .4 * Math.sin(Math.PI * (.2 + .65 * i / 16));
    torso.push([low, k.c, [Math.cos(a) * r, y, Math.sin(a) * r * .9], .2]);
  }
  if (k.stripe) for (const y of [.14, .34, .54]) { const r = Math.sqrt(1 - ((y - .36) / .48) ** 2); torso.push([hi, k.stripe, [0, y, -.035], [.46 * r + .008, .034, .41 * r]]); } // 몸에 붙는 줄무늬
  if (k.bow) { torso.push([ring, k.bow, [0, .57, 0], [.42, .38, .36], [1.5, 0, 0]], [sph, k.bow, [0, .54, .45], [.075, .075, .06]]); for (const q of [-1, 1]) torso.push([sph, k.bow, [q * .17, .56, .44], [.15, .115, .055], [0, 0, q * .35]], [box, k.bow, [q * .08, .39, .46], [.07, .2, .025], [-.1, 0, q * .3]]); }
  if (k.mane) for (let i = 0; i < 4; i++) torso.push([sph, k.mane, [0, .62 + i * .09, -.3], [.09, .1, .1]]);

  const y = .28, head = [[hi, skin, [0, y, 0], [.43, .4, .4]]];
  const both = f => { for (const s of [-1, 1]) head.push(...f(s)); };
  if (k.ear === 'long') both(s => [[sph, k.c, [s * .17, .95, -.03], [.1, .38, .07], [0, 0, -s * .14]], [sph, '#ff9db4', [s * .17, .95, .03], [.055, .29, .04], [0, 0, -s * .14]]]);
  if (k.ear === 'round') both(s => [[sph, k.c, [s * .32, .62, 0], [.15, .15, .09]], [sph, k.b, [s * .32, .62, .06], [.09, .09, .05]]]);
  if (k.ear === 'tiny') both(s => [[sph, '#7d5635', [s * .27, .64, -.06], [.08, .09, .06]]]);
  if (k.ear === 'point') both(s => [[cone, k.c, [s * .25, .7, 0], [.13, .3, .09], [0, 0, -s * .2]], [cone, '#ffb7a8', [s * .25, .68, .05], [.07, .2, .05], [0, 0, -s * .2]]]);
  if (k.ear === 'flop') both(s => [[cone, '#f07f95', [s * .28, .62, .1], [.14, .26, .06], [.9, 0, -s * .5]]]);
  if (k.ear === 'side') both(s => [[sph, skin, [s * .5, .32, -.02], [.18, .08, .1], [0, 0, -s * .35]]]);
  if (k.horn) both(s => [[tor, '#e8bd6a', [s * .4, .45, -.02], .13, [0, s * 1.2, s * .4]]]);
  if (k.wool) for (const [x, yy, z] of [[0, .66, 0], [.2, .62, .02], [-.2, .62, .02], [0, .6, .2], [.14, .6, -.2], [-.14, .6, -.2], [0, .45, -.32]]) head.push([low, k.c, [x, yy, z], .18]);
  if (k.mane) for (let i = 0; i < 6; i++) head.push([sph, k.mane, [0, .72 - i * .12, -.12 - Math.sin(i / 5 * 2) * .26], [.09, .12, .13]]);
  if (k.stripe) for (const x of [-.12, 0, .12]) head.push([sph, k.stripe, [x, .645 - Math.abs(x) * .12, .13], [.022, .03, .1], [.55, 0, 0]]);
  const sn = k.snout;
  if (sn === 'muzzle') head.push([hi, k.face ? skin : k.b, [0, .17, .34], [.2, .15, .14]], [sph, dark, [0, .24, .47], [.07, .05, .04]]);
  if (sn === 'small') head.push([hi, k.b, [0, .16, .34], [.15, .115, .1]], [sph, '#f0637f', [0, .22, .44], [.045, .035, .03]]);
  if (sn === 'cat') { head.push([sph, k.b, [-.07, .15, .36], [.1, .08, .08]], [sph, k.b, [.07, .15, .36], [.1, .08, .08]], [sph, '#5b6170', [0, .21, .43], [.04, .03, .03]]); both(s => [-.12, .1].map(a => [box, '#e9edf4', [s * .27, .15 + a * .25, .39], [.2, .008, .008], [0, s * .35, s * a * 2]])); }
  if (sn === 'otter') { head.push([sph, k.b, [-.1, .14, .32], [.17, .13, .14]], [sph, k.b, [.1, .14, .32], [.17, .13, .14]], [sph, k.b, [0, .05, .28], [.2, .11, .14]], [sph, dark, [0, .22, .45], [.085, .055, .045]]); both(s => [-.14, 0, .14].map(a => [box, '#fff6e6', [s * .3, .13 + a * .3, .37], [.2, .008, .008], [0, s * .4, s * a * 2]])); }
  if (sn === 'pig') head.push([cyl, '#f07f95', [0, .2, .4], [.16, .12, .13], [1.57, 0, 0]], [sph, '#a03850', [-.06, .2, .46], [.032, .05, .008]], [sph, '#a03850', [.06, .2, .46], [.032, .05, .008]]);
  if (sn === 'long') head.push([hi, k.b, [0, .1, .4], [.21, .2, .3]], [sph, dark, [-.08, .15, .663], [.032, .038, .01]], [sph, dark, [.08, .15, .663], [.032, .038, .01]]);
  if (sn === 'block') head.push([hi, k.b, [0, .15, .3], [.24, .18, .24]], [sph, dark, [-.09, .22, .5], [.032, .034, .01]], [sph, dark, [.09, .22, .5], [.032, .034, .01]]);
  if (sn === 'beak') head.push([cone, '#ffa928', [0, .19, .48], [.11, .24, .07], [1.57, 0, 0]]);
  if (f.tuft) for (const [x, r, l] of [[-.05, .5, .2], [.02, -.1, .27], [.08, -.65, .18]]) head.push([cone, k.c, [x - Math.sin(r) * l * .4, .66 + Math.cos(r) * l * .4, .02], [.035, l, .035], [.15, 0, r]]); // 자다 깬 머리털
  if (k.eyesUp) both(s => [[sph, k.c, [s * .2, .62, .1], .16]]);

  const foot = sn === 'beak' ? '#ffa928' : k.wool || k.mane ? dark : k.b;
  const arm = armParts(limb, k.wool || k.mane ? dark : k.b, kind);
  const leg = [[sph, limb, [0, -.17, 0], [.16, .25, .16]], [sph, foot, [0, -.355, .07], [.17, .08, .23]]];
  const tail = [];
  if (k.tail === 'puff' || k.wool) tail.push([low, k.b, [0, .12, -.38], .17]);
  if (k.tail === 'long') { // 끊김 없이 매끈하게 휘는 꼬리
    const cv = new T.CatmullRomCurve3([[0, .22, -.05], [0, .08, -.45], [0, .2, -.74], [0, .44, -.82], [.03, .64, -.74], [.05, .74, -.62]].map(p => new T.Vector3(...p))), n = k.stripe ? 7 : 1;
    for (let i = 0; i < n; i++) tail.push([new T.TubeGeometry(new T.CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6].map(q => cv.getPoint((i + q / 6) / n))), n > 1 ? 5 : 26, .062, 10), i % 2 ? k.stripe : k.c, [0, 0, 0], 1]); tail.push([sph, k.c, [.05, .74, -.62], .062]);
  }
  if (k.tail === 'otter') tail.push([sph, k.c, [0, .04, -.42], [.14, .11, .4], [-.18, 0, 0]]);
  if (k.tail === 'hair') for (let i = 0; i < 4; i++) tail.push([sph, k.mane, [0, .15 - i * .1, -.42 - Math.sin(i) * .08], [.09, .13, .09]]);
  if (k.tail === 'curl') tail.push([tor, k.c, [0, .14, -.41], .09]);
  const ex = k.eyesUp ? .22 : .185, ey = k.eyesUp ? .66 : .36, ez = k.eyesUp ? .2 : .33;
  const eyes = bake([-1, 1].map((s, i) => [hi, k.iris || '#fff', [s * ex, 0, 0], [.162 * f.e[i], .17 * f.e[i], .125]])), hp = hi.attributes.position, ep = []; for (const s of [0, 1]) for (let q = 0; q < hp.count; q++) ep.push(hp.getX(q), hp.getY(q), hp.getZ(q), s); eyes.setAttribute('ep', new T.Float32BufferAttribute(ep, 4));
  let lips = null, at = sn === 'cat' ? [0, .1, .375] : [0, .085, .405]; const L = LIPS[sn];
  if (L) { const [o, r, y, , w] = L; lips = hiFront.clone(); const p = lips.attributes.position; for (let q = 0; q < p.count; q++) lips.attributes.uv.setXY(q, (p.getX(q) * r[0]) / (2 * w) + .5, (o[1] + p.getY(q) * r[1] - y) / (2 * w) + .5); lips.scale(...r).translate(...o); const u = f.t ? f.t[0] : 0; at = [0, y, o[2] + r[2] * Math.sqrt(Math.max(0, 1 - (u / r[0]) ** 2 - ((y - o[1]) / r[1]) ** 2)) - .012]; }
  const tg = f.t && [[tongueGeo(f.t[1] * .66, .05 + f.t[1] * .06), '#ff7391', [0, 0, 0], 1]];
  return cache[kind] = { torso: bake(torso), head: bake(head), arm: bake(arm), leg: bake(leg), tail: tail.length ? bake(tail) : null, eyes, lips, at, lipsMat: lips && new T.MeshPhongMaterial({ map: lipsTex(sn, L), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, specular: '#000' }), tongue: tg && bake(tg), ex, ey, ez };
}

// 눈동자와 반짝이를 눈알 겉면에 칠하는 재질. gz: 두 눈의 시선, gl: 반짝임
function eyeMat() {
  const u = { gz: { value: new T.Vector4() }, gl: { value: 0 } }, m = new T.MeshPhongMaterial({ vertexColors: true, specular: '#555', shininess: 60 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 ep;varying vec4 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=ep;');
    s.fragmentShader = 'uniform vec4 gz;uniform float gl;varying vec4 vE;float star(vec2 q,float r){vec2 a=sqrt(abs(q));float k=sqrt(r);return smoothstep(k,k*.86,a.x+a.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 eN=normalize(vE.xyz);vec2 eG=vE.w<.5?gz.xy:gz.zw;vec3 eD=vec3(eG,sqrt(max(.05,1.-dot(eG,eG))));float eC=dot(eN,eD),eK=smoothstep(.70,.66,acos(clamp(eC,-1.,1.)));vec2 eQ=(eN-eD*eC).xy;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.006,.009),eK);totalEmissiveRadiance+=vec3(gl*eK*smoothstep(.45,.8,dot(normalize(vNormal),normalize(vViewPosition)))*max(star(eQ-vec2(.16,.17),.3),star(eQ-vec2(-.2,-.2),.16)));');
  };
  m.customProgramCacheKey = () => 'eye'; m.userData.u = u; return m;
}
// 입은 벌리지 않는다: 얼굴 겉면에 그린 선 하나. 토끼만 앞니를 같이 그린다
function lipsTex(sn, [, , , w, half]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), k = 128 / half, W = w * k; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#33181c'; x.lineWidth = .017 * k;
  if (sn === 'small') { x.fillStyle = '#fffdf2'; x.lineWidth = .009 * k; for (const a of [-1, 1]) { x.beginPath(); x.roundRect(128 + (a < 0 ? -.036 : .001) * k, 128, .035 * k, .062 * k, [0, 0, .012 * k, .012 * k]); x.fill(); x.stroke(); } x.lineWidth = .014 * k; x.beginPath(); x.moveTo(128, 128 - .035 * k); x.lineTo(128, 128); x.stroke(); }
  x.beginPath(); if (sn === 'small') { x.moveTo(128 - W, 128 - .012 * k); x.quadraticCurveTo(128 - W * .5, 128 + .018 * k, 128, 128); x.quadraticCurveTo(128 + W * .5, 128 + .018 * k, 128 + W, 128 - .012 * k); } else { x.moveTo(128 - W, 128 - W * .28); x.quadraticCurveTo(128, 128 + W * .3, 128 + W, 128 - W * .28); } x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// 볼터치도 얼굴 겉면에 스며들게 그린다
const cheekGeo = hi.clone().scale(.43, .4, .4), cheekMat = [0, 1].map(mask => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  if (mask) { x.fillStyle = '#fff'; for (const u of [98, 158]) { x.beginPath(); x.ellipse(u, 134, 44, 50, 0, 0, 7); x.fill(); } }
  for (const u of [55, 201]) { const g = x.createRadialGradient(u, 158, 0, u, 158, 27); g.addColorStop(0, 'rgba(255,92,125,.85)'); g.addColorStop(.45, 'rgba(255,92,125,.6)'); g.addColorStop(1, 'rgba(255,92,125,0)'); x.fillStyle = g; x.fillRect(u - 28, 128, 56, 60); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshPhongMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, specular: '#000' }); });
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(70,20,40,.35)'); g.addColorStop(1, 'rgba(20,10,50,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
})();
const shadowGeo = new T.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2);
const shadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

const shadesGeo = bake([[box, '#07060d', [-.17, 0, 0], [.3, .19, .06]], [box, '#07060d', [.17, 0, 0], [.3, .19, .06]], [box, '#07060d', [0, .07, 0], [.8, .05, .06]], [box, '#8fe9ff', [-.22, .04, .035], [.09, .03, .01], [0, 0, .5]], [box, '#8fe9ff', [.12, .04, .035], [.09, .03, .01], [0, 0, .5]], [box, '#07060d', [-.4, .07, -.2], [.04, .05, .42]], [box, '#07060d', [.4, .07, -.2], [.04, .05, .42]]]);
const FIELDS = ['y', 'px', 'pz', 'prz', 'pry', 'prx', 'tx', 'ty', 'tz', 'hx', 'hy', 'hz', 'alx', 'alz', 'arx', 'arz', 'llx', 'llz', 'lrx', 'lrz', 'hip', 'spin'];
const LEG = .42, S = Math.sin, C = Math.cos, PI = Math.PI;

export class Animal {
  constructor(kind, { scarf = null, seed = Math.random() } = {}) {
    if (!KINDS[kind]) kind = 'rabbit';
    this.kind = kind; this.seed = seed; this.f = FACE[kind];
    const g = geos(kind), skin = KINDS[kind].wool ? mat : plainMat, mesh = (geo, par) => { const m = new T.Mesh(geo, skin); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
    const grp = (par, x = 0, y = 0, z = 0) => { const o = new T.Group(); o.position.set(x, y, z); par.add(o); return o; };
    this.root = new T.Group();
    this.shadow = new T.Mesh(shadowGeo, shadowMat); this.shadow.position.y = .03; this.root.add(this.shadow);
    this.body = grp(this.root);
    this.pelvis = grp(this.body, 0, LEG, 0);
    this.torso = grp(this.pelvis); mesh(g.torso, this.torso);
    this.head = grp(this.torso, 0, .7, 0); this.head.scale.set(1.36, 1.27, 1.3); mesh(g.head, this.head); { const c = new T.Mesh(cheekGeo, cheekMat[KINDS[kind].mask ? 1 : 0]); c.position.y = .28; this.head.add(c); }
    this.eyes = mesh(g.eyes, this.head); this.eyes.position.set(0, g.ey, g.ez); this.eyes.material = eyeMat(); this.eu = this.eyes.material.userData.u;
    if (g.lips) { const l = new T.Mesh(g.lips, g.lipsMat); l.renderOrder = 1; this.head.add(l); }
    if (g.tongue) { this.tongue = grp(this.head, g.at[0] + this.f.t[0], g.at[1], g.at[2]); mesh(g.tongue, this.tongue).castShadow = false; } this.out = false; this.tg = 0; // out: 평소에도 혀를 내미는 아이인지
    this.ey = g.ey; this.ex = g.ex; this.shades = new T.Mesh(shadesGeo, plainMat); this.shades.position.set(0, g.ey, g.ez + .24); this.shades.visible = false; this.head.add(this.shades);
    this.armL = grp(this.torso, .42, .5, 0); mesh(g.arm, this.armL);
    this.armR = grp(this.torso, -.42, .5, 0); mesh(g.arm, this.armR);
    this.hand = grp(this.armR, 0, -.43, .05);
    this.legL = grp(this.pelvis, .18, 0, 0); mesh(g.leg, this.legL);
    this.legR = grp(this.pelvis, -.18, 0, 0); mesh(g.leg, this.legR);
    if (g.tail) { this.tail = grp(/long|otter/.test(KINDS[kind].tail) ? this.pelvis : this.torso); // 짧은 꼬리는 엉덩이를 따라 움직인다
      mesh(g.tail, this.tail); }
    if (scarf !== null && !KINDS[kind].bow) {
      const sm = new T.MeshLambertMaterial({ color: new T.Color().setHSL(scarf / 360, .85, .55) });
      const a = new T.Mesh(new T.TorusGeometry(.39, .1, 8, 22).rotateX(PI / 2), sm); a.position.y = .59; this.torso.add(a);
      const b = new T.Mesh(new T.BoxGeometry(.15, .38, .06), sm); b.position.set(.18, .37, .47); b.rotation.x = -.15; this.torso.add(b);
    }
    this.p = Object.fromEntries(FIELDS.map(f => [f, 0]));
    this.blink = 0; this.lid = 1;
  }
  // mode: four(네발) sleep stand walk dance bow jump tremble. raise: 오른손 들기 0~1
  update(dt, t, beat, { mode = 'stand', speed = 0, raise = 0, drunk = 0, since = 0, wild = 1, style = 0, crazy = false } = {}) {
    const q = Object.fromEntries(FIELDS.map(f => [f, 0])), s = this.seed * 10;
    let k = 12, lid = 1, pop = 1, still = false;
    if (mode === 'four' || mode === 'tremble') {
      q.tx = 1.4; q.hx = -1.35 + S(t * .9 + s) * .06; q.hy = S(t * .5 + s * 3) * .5;
      q.alx = q.arx = -1.4; q.tz = S(t * 1.3 + s) * .03;
      if (mode === 'tremble') { q.px = S(t * 47 + s) * .035; q.hz = S(t * 39 + s) * .09; q.y = Math.abs(S(t * 9 + s)) * .05; pop = 1.35; k = 40; }
    } else if (mode === 'sleep') {
      q.tx = 1.5; q.hip = -.2; q.hx = -.95 + S(t * 1.4 + s) * .05; q.hz = .25; q.alx = q.arx = -2.5; q.alz = .5; q.arz = -.5; q.llx = q.lrx = -1.3; q.llz = .5; q.lrz = -.5; lid = .1; k = 5;
    } else if (mode === 'walk') {
      const a = t * 13; q.llx = S(a) * .95; q.lrx = -S(a) * .95; q.alx = -S(a) * .9; q.arx = S(a) * .9; q.y = Math.abs(C(a)) * .11; q.prz = S(a) * .1; q.tx = .16; q.hz = -S(a) * .08; k = 25;
    } else if (mode === 'tired') { // 축 처져서 서 있기
      q.tx = .42 + S(t * 1.1 + s) * .05; q.hx = .42 + S(t * .9 + s) * .08; q.hz = S(t * .7 + s) * .16; q.alx = q.arx = -.5; q.hip = -.06; q.prz = S(t * .8 + s) * .05; lid = .34; k = 5;
    } else if (mode === 'trudge') { // 터덜터덜 퇴근
      const a = t * 6.5 + s; q.llx = S(a) * .55; q.lrx = -S(a) * .55; q.tx = .46; q.hx = .34 + Math.abs(C(a)) * .12; q.alx = -.5 + S(a) * .12; q.arx = -.5 - S(a) * .12; q.tz = S(a) * .16; q.hz = -S(a) * .1; q.y = Math.abs(C(a)) * .04; q.hip = -.05; lid = .32; k = 12;
    } else if (mode === 'bow') {
      const d = since < .5 ? since / .5 : since < 1.7 ? 1 : Math.max(0, 1 - (since - 1.7) / .5);
      q.hip = -.3 * d; q.tx = 1.45 * d; q.hx = .1 * d; q.alx = q.arx = -2.5 * d; q.alz = -.35 * d; q.arz = .35 * d; q.llx = q.lrx = 1.4 * d; k = 20; lid = d > .8 ? .1 : 1;
    } else if (mode === 'jump') {
      const u = Math.min(1, since / .6); q.y = S(u * PI) * 1.15; q.alx = q.arx = -2.7; q.llx = .5; q.lrx = -.5; k = 30; pop = 1.25;
    } else if (mode === 'dance') {
      // 허리춤: 박자마다 골반을 크게, 상체는 반대로
      const b = beat * PI, move = Math.floor(beat / 8 + this.seed * 5) % 7, w = wild, a = S(b), c = C(b);
      k = 26; pop = 1.18;
      q.llz = .22; q.lrz = -.22; q.y = Math.abs(c) * .1 * w;
      if (Math.floor(beat / 8) % 3 === 2) { // 다 같이 허리만: 머리·어깨·발은 제자리, 골반만 큰 원
        const v = b * (beat % 8 >= 6 ? 2 : 1), x = S(v) * .34, z = C(v) * .26, tilt = Math.asin(x / .7), lean = -Math.asin(z / .7); still = true; pop = 1; k = 40;
        q.y = 0; q.hip = -.07; q.px = x; q.pz = z; q.prz = S(v) * .3; q.prx = -C(v) * .28; q.tz = tilt - q.prz; q.tx = lean - q.prx; q.hz = -tilt; q.hx = -lean;
        q.alz = .95 - tilt; q.arz = -.95 - tilt; q.alx = q.arx = .25 - lean;
        const fx = Math.asin(x / .46), fz = Math.asin(z / .46); q.llz = .14 - fx - q.prz * .3; q.lrz = -.14 - fx - q.prz * .3; q.llx = q.lrx = fz - q.prx;
      } else if (move === 0) { // 좌우 씰룩
        q.px = a * .46 * w; q.prz = a * .62 * w; q.tz = -a * 1.02 * w; q.hz = a * .5; q.alx = q.arx = -2.9; q.alz = .5 + a * .4; q.arz = -.5 + a * .4; q.llz += -a * .3; q.lrz += -a * .3;
      } else if (move === 1) { // 훌라후프
        const f = beat % 8 > 4 ? 2 : 1, A = S(b * f), B = C(b * f); q.px = A * .5 * w; q.pz = B * .42 * w; q.prz = A * .55; q.prx = B * .45; q.tz = -A * .85; q.tx = -B * .7; q.hip = -.08; q.alz = 1.6; q.arz = -1.6; q.alx = c * .5; q.arx = -c * .5; q.hz = a * .4;
      } else if (move === 2) { // 팔 풍차 + 트위스트
        q.pry = a * .85 * w; q.ty = -a * 1.4 * w; q.alx = beat * 5; q.arx = beat * 5 + PI; q.hip = -.1 - Math.abs(c) * .08; q.llx = a * .3; q.lrx = -a * .3; q.px = a * .14;
      } else if (move === 3) { // 디스코 찌르기
        q.px = a * .24 * w; q.prz = a * .36; q.tz = -a * .55; q.arx = a > 0 ? -2.7 : -.5; q.arz = a > 0 ? -.7 : .6; q.alz = 1; q.alx = -.4; q.hy = a * .7; q.y = Math.abs(a) * .22; q.lrz -= a > 0 ? .4 : 0;
      } else if (move === 4) { // 뒤돌아 엉덩이 털기
        const f = S(b * 4); q.turn = 1; q.tx = .85; q.hx = -.7; q.hy = a * .8; q.px = f * .2 * w; q.prz = f * .5 * w; q.pry = f * .35; q.tz = -f * .35; q.hip = -.12 + Math.abs(a) * .1; q.alx = q.arx = -.9; q.alz = 1.1; q.arz = -1.1; q.llz = .42; q.lrz = -.42; k = 45;
      } else if (move === 5) { // 고무 인간 꿈틀
        q.px = a * .42 * w; q.prz = S(b + .6) * .6; q.tz = -S(b + 1.3) * 1.05; q.hz = S(b + 2.2) * .9; q.hx = c * .3; q.alz = 1.3 + S(b * 2) * .9; q.arz = -1.3 + S(b * 2) * .9; q.hip = -.12 * Math.abs(a);
      } else { // 회오리
        q.spin = 1; q.px = S(b * 2) * .36 * w; q.prz = S(b * 2) * .55; q.tz = -S(b * 2) * .5; q.alz = 2.1; q.arz = -2.1; q.hx = S(b * 2) * .35; q.y = Math.abs(S(b)) * .3;
      }
    } else if (mode === 'club' && !style) { // 끈적한 춤: 반 박자 느리게, 골반부터 머리까지 물결
      const h = beat * PI / 2, a = S(h), c = C(h), flip = Math.floor(beat / 8) % 2, up = -2.45 + S(h - .8) * .45, dn = -.5 + S(h - .4) * .5; k = 12; lid = .5;
      q.px = a * .4; q.pz = c * .2; q.prz = a * .46; q.prx = -c * .2; q.pry = a * .4; q.hip = -.12 - Math.abs(c) * .1; q.tz = -S(h - .5) * .62; q.tx = .06 + S(h - 1.1) * .3; q.hz = S(h - 1.2) * .42; q.hx = S(h - 1.9) * .28; q.hy = S(h * .5) * .4;
      q.alx = flip ? up : dn; q.arx = flip ? dn : up; q.alz = flip ? .3 : .75 + a * .2; q.arz = flip ? -.75 + a * .2 : -.3; q.llz = .26 - a * .25; q.lrz = -.26 - a * .25; q.llx = a > 0 ? -.35 * a : 0; q.lrx = a < 0 ? .35 * a : 0;
    } else if (mode === 'club') { // 파워풀한 춤: 박자마다 끊어 친다
      const n = Math.floor(beat), f = beat - n, hit = Math.exp(-f * 4.5), sd = n % 2 ? 1 : -1, mv = Math.floor(beat / 4 + this.seed * 5) % 4; k = 34; pop = 1.15; q.llz = .3; q.lrz = -.3;
      if (mv === 0) { q.y = S(Math.min(1, f * 1.4) * PI) * .2; q.llx = sd > 0 ? -1.35 * (1 - hit) : .1; q.lrx = sd < 0 ? -1.35 * (1 - hit) : .1; q.tx = .5 * hit; q.hx = .5 * hit; q.alx = sd > 0 ? -1.7 : .7; q.arx = sd > 0 ? .7 : -1.7; q.tz = sd * .25; q.px = -sd * .12; } // 무릎 치켜올려 쿵쿵
      else if (mv === 1) { q.alx = q.arx = -2.9 + hit * 2.3; q.alz = .5; q.arz = -.5; q.tx = hit * .85; q.hx = hit * .55; q.hip = -.26 * hit; q.y = (1 - hit) * .08; } // 내리찍으며 헤드뱅잉
      else if (mv === 2) { q.px = sd * .36; q.llz = .62; q.lrz = -.62; q.hip = -.15 - hit * .1; q.tz = -sd * .5; q.hz = sd * .5; q.hy = sd * .6; q.alz = sd > 0 ? 1.7 : .5; q.arz = sd > 0 ? -.5 : -1.7; q.alx = sd > 0 ? 0 : -1.9; q.arx = sd > 0 ? -1.9 : 0; } // 옆으로 찢기
      else { q.ty = sd * .95 * (.4 + hit); q.pry = -sd * .4; q.tx = -.2 + hit * .3; q.alz = 1.5; q.arz = -1.5; q.alx = q.arx = -.5 - hit * .7; q.hip = -.1 * hit; q.hx = hit * .3; q.llx = sd * .3; q.lrx = -sd * .3; } // 가슴 튕기기
    } else {
      q.y = 0; q.tx = S(t * 2 + s) * .025; q.alz = .14 + S(t * 2 + s) * .03; q.arz = -q.alz; q.hz = S(t * .8 + s) * .06; k = 14;
    }
    if (raise && mode !== 'bow') { const f = raise; q.arx = q.arx * (1 - f) + (-2.35 + S(t * 6) * .22) * f; q.arz = q.arz * (1 - f) + (-.2 + S(t * 5) * .2) * f; }
    if (drunk && mode !== 'bow') { q.prz += S(t * 2.1 + s) * .09 * drunk; q.tz += S(t * 1.7) * .11 * drunk; q.hz += S(t * 1.3) * .15 * drunk; }
    const e = 1 - Math.exp(-k * dt), p = this.p;
    for (const f of FIELDS) p[f] += (q[f] - p[f]) * e;
    if (mode === 'dance' && !still && Math.floor(beat / 8 + this.seed * 5) % 7 === 2) { p.alx = q.alx % (2 * PI); if (!raise) p.arx = q.arx % (2 * PI); }
    this.body.position.y = p.y + (this.base = this.base || 0); this.shadow.position.y = .03 + this.base; this.body.rotation.y = q.spin ? beat * PI : q.turn ? this.body.rotation.y + (PI - this.body.rotation.y % (2 * PI)) * e : this.body.rotation.y % (2 * PI) * (1 - e);
    { const j = mode === 'dance' && !still ? S(beat * PI * 2) * .13 : 0, o = this.torso.scale; o.set(o.x + (1 + j - o.x) * e, o.y + (1 - j - o.y) * e, o.z + (1 + j - o.z) * e); } // 뱃살 출렁
    this.pelvis.position.set(p.px, LEG + p.hip, p.pz); this.pelvis.rotation.set(p.prx, p.pry, p.prz);
    this.torso.rotation.set(p.tx, p.ty, p.tz); this.head.rotation.set(p.hx, p.hy, p.hz);
    const up = v => Math.max(0, -C(v)) * .75; this.armL.rotation.set(p.alx, 0, p.alz + up(p.alx)); this.armR.rotation.set(p.arx, 0, p.arz - up(p.arx)); // 머리가 커서 팔을 들 땐 바깥으로
    this.legL.rotation.set(p.llx, 0, p.llz - p.prz * .7); this.legR.rotation.set(p.lrx, 0, p.lrz - p.prz * .7);
    if (this.tail) this.tail.rotation.y = S(t * (mode === 'dance' ? 16 : 3) + s) * (mode === 'dance' ? .7 : .25);
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 4;
    if (this.blink < 0 && lid === 1 && mode !== 'dance' && mode !== 'club') lid = .1;
    this.lid += (lid - this.lid) * Math.min(1, dt * 22);
    const party = mode === 'dance' || mode === 'club' && style || mode === 'jump' || mode === 'tremble', F = this.f;
    this.eyes.scale.set(pop, Math.max(.08, this.lid * (this.lid > .5 && !party ? this.f.lid || 1 : 1)) * pop, pop);
    const wild2 = (mode === 'dance' || mode === 'club' && style) && !still, j = wild2 ? .045 : .012;
    const tw = mode === 'dance' ? (beat + s * 3.7) % 12 : 99; this.eu.gl.value = tw < 3 ? Math.abs(S(tw * PI)) : 0; // 신날 때만 잠깐 반짝
    { const lk = S(t * .7 + s) * j, lv = C(t * .9 + s) * j, G = i => { const v = t * (13 + i * 2.5) * (i ? -1 : 1) + s; return wild2 ? [C(v) * .34, S(v) * .34] : [(F.g[i * 2] + lk) * 6, (F.g[i * 2 + 1] + lv) * 6]; }; this.eu.gz.value.set(...G(0), ...G(1)); } // 두 눈이 따로 논다. 춤출 땐 서로 반대로 빙글빙글
    if (this.tongue) { 
      const o = crazy || this.out; this.tg += ((o ? 1 : 0) - this.tg) * Math.min(1, dt * 9); this.tongue.visible = this.tg > .04;
      this.tongue.rotation.set(crazy ? -.1 - Math.abs(S(beat * PI)) * .55 : -.03, 0, crazy ? S(beat * PI + s) * .55 : F.t[2] * .4 + S(t * 2.2 + s) * .05); this.tongue.scale.set(.6 + this.tg * .4, this.tg * (crazy ? 1.3 : 1), .5 + this.tg * .5); }
    const sh = 1 - Math.min(.6, p.y * .5); this.shadow.scale.setScalar(sh);
  }
}
