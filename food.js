// 먹자골목: 알전구 달린 포장마차 여섯 곳과 점원 동물
import * as T from './vendor/three.module.min.js';
import { wet, probe, festoon } from './post.js';
import { bake, G, bakedMat, plainMat, Animal } from './animals.js?v=12';
const { sph, low, cone, cyl, box } = G, PI = Math.PI;
export const PLAZA = { z: 13, r: 35 }, SH = 20; // 광장 중심과 반지름, 먹자골목을 뒤로 민 거리
export const FOODS = [
  { id: 'yaki', name: '야끼소바', use: '야끼소바 먹기', s: -1, z: 43, clerk: 'tiger', c: '#e2402f', hi: ['어서옵쇼! 방금 볶았습니다', '어서옵쇼! 면발이 살아있어요'], give: ['마요네즈 듬뿍 드렸어요', '새해니까 공짜예요'], yum: ['후루룩', '면치기 한다', '존맛'] },
  { id: 'soju', name: '소주 한 잔', use: '소주 받기', s: 1, z: 43, clerk: 'bear', c: '#2f8f5b', hi: ['어서옵쇼! 한 잔 받으세요', '어서옵쇼! 오늘은 외상 됩니다'], give: ['첫 잔은 원샷이에요', '안주는 눈물입니다'], yum: ['크으', '쓰다 써', '한 잔 더'] },
  { id: 'odeng', name: '어묵', use: '어묵 먹기', s: -1, z: 56, clerk: 'otter', c: '#3f78b8', hi: ['어서옵쇼! 국물은 무한리필', '어서옵쇼! 제가 직접 잡았어요'], give: ['꼬치는 양심껏 세주세요', '국물도 드세요'], yum: ['앗 뜨거', '국물 끝내준다', '호호'] },
  { id: 'bung', name: '붕어빵', use: '붕어빵 먹기', s: 1, z: 56, clerk: 'cat', c: '#e9a32a', hi: ['어서옵쇼! 팥이냥 슈크림이냥', '어서옵쇼! 생선은 제가 먹었어요'], give: ['머리부터 드세요', '꼬리까지 팥 찼어요'], yum: ['바삭', '머리부터 먹는 편', '팥이다'] },
  { id: 'tteok', name: '떡볶이', use: '떡볶이 먹기', s: -1, z: 69, clerk: 'pig', c: '#f0567a', hi: ['어서옵쇼! 순대는 없어요', '어서옵쇼! 맵찔이 환영'], give: ['많이 매워요', '떡 하나 더 드렸어요'], yum: ['쓰읍 하', '맵다 매워', '쿨피스 어딨어'] },
  { id: 'hotteok', name: '호떡', use: '호떡 먹기', s: 1, z: 69, clerk: 'rabbit', c: '#8a5fc0', hi: ['어서옵쇼! 꿀 조심하세요', '어서옵쇼! 떡은 제가 쳤어요'], give: ['입천장 조심하세요', '꿀 흘러요 빨리'], yum: ['꿀 흐른다', '입천장 까졌다', '쫀득'] },
].map(f => ({ ...f, z: f.z + 13 + SH, x: f.s * 9.2, food: 1 }));
export const FOOD_IDS = FOODS.map(f => f.id);

const tube = (pts, r = .02) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 18, r, 6);
const noodles = (n, w, y) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, q = k => [Math.cos(a + k) * w * (.35 + (i * k * .37 % .6)), y + Math.sin(k * 2.1 + i) * .025 + i % 4 * .014, Math.sin(a + k) * w * (.35 + (i * k * .53 % .55)) * .75]; return [tube([q(0), q(1), q(2), q(3)], .016), ['#a8602a', '#bd7434', '#8f4d20'][i % 3], [0, 0, 0], 1]; });
const PARTS = {
  yaki: () => [[box, '#fffaf0', [0, .03, 0], [.52, .05, .38]], [box, '#fffaf0', [0, .07, .19], [.54, .1, .02], [.2, 0, 0]], [box, '#fffaf0', [0, .07, -.19], [.54, .1, .02], [-.2, 0, 0]], [box, '#fffaf0', [.26, .07, 0], [.02, .1, .38], [0, 0, -.2]], [box, '#fffaf0', [-.26, .07, 0], [.02, .1, .38], [0, 0, .2]], [sph, '#96521f', [0, .08, 0], [.22, .07, .15]], ...noodles(22, .27, .13), [box, '#ff3e6c', [.06, .2, .02], [.09, .03, .03], [0, .6, 0]], [box, '#ff3e6c', [.1, .2, -.02], [.09, .03, .03], [0, -.4, 0]], ...[[-.1, .04], [-.02, -.07], [-.14, -.05], [.02, .09]].map(([x, z]) => [box, '#4d9a3c', [x, .185, z], [.05, .012, .03], [0, x * 20, 0]]), [tube([[-.2, .19, -.05], [-.08, .2, .06], [.02, .2, -.06], [.12, .2, .07], [.2, .18, -.03]], .012), '#fff6d8', [0, 0, 0], 1], [cyl, '#c98d52', [.12, .2, 0], [.01, .6, .01], [1.35, 0, .5]], [cyl, '#c98d52', [.17, .2, 0], [.01, .6, .01], [1.35, 0, .42]]],
  soju: () => [[cyl, '#2fae62', [0, .17, 0], [.1, .34, .1]], [sph, '#2fae62', [0, .34, 0], [.1, .09, .1]], [cyl, '#2fae62', [0, .45, 0], [.04, .16, .04]], [cyl, '#e8edf0', [0, .54, 0], [.046, .05, .046]], [cyl, '#fbfff6', [0, .19, 0], [.103, .16, .103]], [box, '#e3342b', [0, .2, .1], [.09, .06, .012]]],
  odeng: () => [[cyl, '#d9a86a', [0, .28, 0], [.013, .72, .013]], ...[0, 1, 2, 3].map(i => [sph, i % 2 ? '#e0ad66' : '#edc27f', [i % 2 ? .035 : -.035, .26 + i * .115, 0], [.13, .06, .055], [0, 0, i % 2 ? .35 : -.35]])],
  bung: () => [[sph, '#d08a3a', [0, .22, 0], [.2, .13, .075]], [cone, '#c67c2e', [-.23, .22, 0], [.12, .16, .05], [0, 0, -1.57]], [cone, '#c67c2e', [.02, .35, 0], [.09, .1, .035]], [sph, '#3a2015', [.12, .25, .062], .02], [sph, '#3a2015', [.12, .25, -.062], .02], ...[-.08, -.01].flatMap(x => [.07, -.07].map(z => [sph, '#a9651f', [x, .21, z * .95], [.012, .07, .014]])), [box, '#fff8ea', [-.02, .08, 0], [.26, .16, .16]]],
  tteok: () => [[cyl, '#fff8ea', [0, .09, 0], [.19, .18, .19]], [cyl, '#e23a22', [0, .185, 0], [.18, .02, .18]], ...Array.from({ length: 7 }, (_, i) => [sph, i % 3 ? '#f0502e' : '#ff7a4a', [Math.cos(i * 2.2) * .09, .21 + i % 2 * .03, Math.sin(i * 2.2) * .09], [.095, .032, .032], [0, i * 1.3, .1]]), [box, '#e8b266', [.03, .25, .05], [.11, .015, .09], [.2, .5, 0]], [sph, '#fffdf2', [-.08, .25, -.04], [.05, .055, .05]], [cyl, '#c98d52', [.08, .33, 0], [.009, .34, .009], [0, 0, -.35]]],
  hotteok: () => [[cone, '#fff8ea', [0, .13, 0], [.15, .26, .15], [PI, 0, 0]], [cyl, '#d9943f', [0, .3, 0], [.2, .06, .2], [.35, 0, 0]], [sph, '#c47a28', [0, .33, .01], [.16, .025, .16], [.35, 0, 0]], [sph, '#7a3a14', [.05, .345, .06], [.05, .015, .04], [.35, 0, 0]]],
};
const geo = {}; export const foodGeo = id => geo[id] ||= bake(PARTS[id]());

// 갈 수 있는 곳: 둥근 광장 + 골목. 바깥이면 가장 가까운 안쪽으로 되돌린다
export function confine(p, R, hw, z1, side = 8.5, x1 = 53) {
  const C = PLAZA.z, d = Math.hypot(p.x, p.z - C); if (d <= R) return; let bx = p.x * R / d, bz = C + (p.z - C) * R / d;
  for (const [x0, xe, z0, ze] of [[-hw, hw, C + 22, z1], [28, x1, C - side, C + side]]) {
    const cx = Math.max(x0, Math.min(xe, p.x)), cz = Math.max(z0, Math.min(ze, p.z)); if (cx === p.x && cz === p.z) return;
    if (Math.hypot(cx - p.x, cz - p.z) < Math.hypot(bx - p.x, bz - p.z)) { bx = cx; bz = cz; }
  }
  p.x = bx; p.z = bz;
}

export const board = (text, w, h, bg, fg, size) => { const c = document.createElement('canvas'); c.width = 128 * w / h | 0; c.height = 128; if (h > w) { c.width = 128; c.height = 128 * h / w | 0; } const x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (h > w) { const ch = [...text.replace(/ /g, '')], s = Math.min(92, (H - 30) / ch.length); x.font = `${s}px "Black Han Sans","IBM Plex Sans KR",sans-serif`; ch.forEach((q, i) => x.fillText(q, W / 2, H / 2 + (i - (ch.length - 1) / 2) * s * 1.02 + 4)); } else { x.font = `${size || 84}px "Black Han Sans","IBM Plex Sans KR",sans-serif`; x.fillText(text, W / 2, H / 2 + 6); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, side: T.FrontSide, transparent: true, fog: false })); };

export function buildAlley(root, collide, phone) {
  const scene = new T.Group(); scene.position.z = SH; root.add(scene); // 안쪽 좌표는 예전 그대로 두고 통째로 옮긴다
  const P = [], add = (...p) => P.push(p), bulbs = [], glow = [], tents = [], staff = [];
  const pr = probe([0, 3, 64 + SH], [-15, -1, 30 + SH], [15, 14, 107 + SH]);
  // 바닥: 보도블록
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8f6a68'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let q = 0; q < 5; q++) { x.fillStyle = ['#b98c80', '#c49a8a', '#ad8078', '#bd9286'][(r * 3 + q * 5) % 4]; x.fillRect(q * 64 - (r % 2) * 32 + 2, r * 32 + 2, 60, 28); }
  const ft = new T.CanvasTexture(c); ft.colorSpace = T.SRGBColorSpace; ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(8, 19.15); ft.anisotropy = 8;
  const floor = new T.Mesh(new T.PlaneGeometry(33, 79).rotateX(-PI / 2), wet(new T.MeshLambertMaterial({ map: ft }), pr, 1.1)); floor.position.set(0, -.005, 66.5); floor.receiveShadow = true; scene.add(floor);
  // 입구: 전구 줄만 세 겹으로 늘어뜨린다
  for (const s of [-1, 1]) add(cyl, '#8a5a55', [s * 8.4, 3.4, 33.5], [.11, 6.8, .11]);
  for (let k = 0; k < 3; k++) for (let i = 0; i <= 20; i++) { const u = i / 20; bulbs.push([-8.4 + u * 16.8, 6.7 - k * .12 - Math.sin(u * PI) * (.7 + k * .75), 33.5]); }
  // 머리 위를 지그재그로 가로지르는 전구 줄
  for (let j = 0; j < 12; j++) { const z0 = 36 + j * 5, a = j % 2 ? 1 : -1; for (let i = 0; i <= 14; i++) { const u = i / 14; bulbs.push([a * (7 - u * 14), 5.6 - Math.sin(u * PI) * .9, z0 + u * 5]); } }

  // 게임 가게: 음식 가게와 같은 줄무늬 천막에 키만 높다. 기계는 games.js가 안에 놓는다
  for (const f of [{ s: -1, name: '펀치', c: '#e2402f', id: 'punch', clerk: 'bear', hi: ['한 대 치고 가세요!', '올해 쌓인 거 여기다 푸세요', '1등 하면 30냥 드려요'], give: ['와 기계 살려', '손목 괜찮으세요?', '작년보다 세지셨네'] }, { s: 1, name: '돌림판', c: '#0c7d74', id: 'wheel', clerk: 'frog', hi: ['돌려 돌려 돌림판!', '10냥에 한 번이요. 50냥도 나와요', '꽝은 없어요. 필요 없는 건 있어요'], give: ['돌아갑니다!', '손 떼세요, 돌아가요'] }]) {
    const s = f.s, z = 43, X = v => s * v, roof = [], tent = { f: { s, z: z + SH }, mats: [], a: 1 };
    for (const dz of [-4.4, 4.4]) for (const px of [7.1, 14.3]) add(cyl, '#c9b7a6', [X(px), 2.4, z + dz], [.07, 4.8, .07]);
    for (let i = 0; i < 9; i++) { const zz = z - 4.4 + (i + .5) * .978, col = i % 2 ? '#fff1da' : f.c; for (const k of [-1, 1]) roof.push([box, col, [X(10.7) + k * 1.95, 5.25, zz], [4.1, .07, .98], [0, 0, -k * .26]]); roof.push([box, col, [X(6.76), 4.6, zz], [.06, .4, .98]], [cyl, col, [X(6.76), 4.4, zz], [.49, .06, .26], [0, 0, 1.57]]); add(box, i % 2 ? '#ffe6c4' : f.c, [X(14.4), 2.35, zz], [.08, 4.6, .98]); }
    const rm = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ff9040', emissiveIntensity: .3, transparent: true, side: T.DoubleSide }); scene.add(new T.Mesh(bake(roof), rm)); tent.mats.push(rm);
    const front = board(f.name, 4.6, 1.05, f.c, '#fffdf0', 82); front.position.set(X(6.66), 5.55, z); front.rotation.y = -s * PI / 2; scene.add(front); tent.mats.push(front.material);
    for (let i = 0; i < 15; i++) bulbs.push([X(6.72), 4.92, z - 4.2 + i * .6]); for (let i = 0; i < 12; i++) bulbs.push([X(14.1), 4.5, z - 4 + i * .73]);
    { const a = new Animal(f.clerk, { seed: s > 0 ? .4 : .7 }), x = X(9.5), cz = z - 2.5; a.root.position.set(x, 0, cz); a.root.rotation.y = -s * (PI / 2 + .5); scene.add(a.root); collide.push([x, cz + SH, .6]); // 기계 옆에서 손님을 부르는 점원
      const band = new T.Mesh(new T.TorusGeometry(.395, .05, 8, 24).rotateX(PI / 2 - .15), new T.MeshLambertMaterial({ color: f.c })); band.position.set(0, .53, -.02); band.scale.set(1, 1.1, .97); a.head.add(band);
      staff.push({ a, f: { ...f, x: X(8.6), z: z + SH }, x, z: cz + SH, wave: 0, inside: false }); }
    tents.push(tent);
  }
  for (const f of FOODS) {
    const s = f.s, z = f.z - SH, X = v => s * v, roof = [], tent = { f, mats: [], a: 1 };
    for (const dz of [-4.4, 4.4]) for (const px of [7.1, 14.3]) add(cyl, '#c9b7a6', [X(px), 1.75, z + dz], [.07, 3.5, .07]);
    for (let i = 0; i < 9; i++) { const zz = z - 4.4 + (i + .5) * .978, col = i % 2 ? '#fff1da' : f.c; for (const k of [-1, 1]) roof.push([box, col, [X(10.7) + k * 1.95, 3.95, zz], [4.1, .07, .98], [0, 0, -k * .26]]); roof.push([box, col, [X(6.76), 3.25, zz], [.06, .5, .98]], [cyl, col, [X(6.76), 3.0, zz], [.49, .06, .3], [0, 0, 1.57]]); add(box, i % 2 ? '#ffe6c4' : f.c, [X(14.4), 1.75, zz], [.08, 3.3, .98]); add(box, i % 2 ? '#fff1da' : f.c, [X(10.86), .5, z - 3.2 + (i + .5) * .711], [.1, .95, .711]); }
    add(box, '#7a4a35', [X(11.6), .5, z], [1.5, .96, 6.3]); add(box, '#e8c295', [X(11.5), 1.02, z], [1.9, .1, 6.6]);
    const rm = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ff9040', emissiveIntensity: .3, transparent: true, side: T.DoubleSide }), rq = new T.Mesh(bake(roof), rm); scene.add(rq); tent.mats.push(rm);
    const front = board(f.name, 4.6, 1.05, f.c, '#fffdf0', 82); front.position.set(X(6.66), 4.35, z); front.rotation.y = -s * PI / 2; scene.add(front); tent.mats.push(front.material);
    for (const k of [-1, 1]) { const v = board(f.name, .95, 2.3, '#fff3d6', f.c); v.position.set(X(6.1), 2.95, z - 4.5 + k * .03); v.rotation.y = k < 0 ? PI : 0; scene.add(v); tent.mats.push(v.material); }
    for (let i = 0; i < 15; i++) bulbs.push([X(6.72), 3.62, z - 4.2 + i * .6]); for (let i = 0; i < 8; i++) bulbs.push([X(10.7), 3.75 - Math.sin(i / 7 * PI) * .25, z - 3.6 + i * 1.03]);
    // 진열대: 큼직한 조리 도구와 음식
    const it = (dx, y, dz, k, r = 0, id = f.id) => { const m = new T.Mesh(foodGeo(id), plainMat); m.position.set(X(dx), y, z + dz); m.scale.setScalar(k); m.rotation.y = -s * PI / 2 + r; scene.add(m); };
    if (f.id === 'yaki') { add(box, '#3a3038', [X(11.7), 1.15, z], [1.2, .16, 3]); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .1 + (i * .37 % 1) * .5; add(tube([[-.2, 0, 0], [-.05, .08, .1], [.1, .02, -.06], [.24, .06, .05]], .035), ['#a8602a', '#c07a38', '#8f4d20'][i % 3], [X(11.7) + Math.cos(a) * r * .7, 1.28 + (.6 - r) * .3, z + Math.sin(a) * r * 1.9], 1, [0, a, 0]); } it(11, 1.08, -2.4, 1.7); it(11, 1.08, 2.4, 1.7, .3); }
    if (f.id === 'soju') { for (let i = 0; i < 9; i++) it(11.1 + i % 3 * .33, 1.07, -2.7 + (i / 3 | 0) * .36, 1.35); add(box, '#3a3038', [X(11.6), 1.15, z + 1], [1, .2, 2.4]); add(box, '#ff6a2a', [X(11.6), 1.255, z + 1], [.8, .02, 2.2]); for (let i = 0; i < 6; i++) { add(cyl, '#d9a86a', [X(11.5), 1.36, z + .1 + i * .36], [.02, 1.3, .02], [0, 0, 1.57]); for (let k = 0; k < 3; k++) add(low, ['#b5562a', '#c96a35', '#7fa84a'][k], [X(11.2 + k * .27), 1.38, z + .1 + i * .36], [.14, .1, .12]); } }
    if (f.id === 'odeng') { add(box, '#c8ced6', [X(11.6), 1.25, z], [1.3, .4, 3.4]); add(box, '#d9a653', [X(11.6), 1.452, z], [1.14, .02, 3.2]); for (let i = 0; i < 12; i++) it(11.35 + i % 2 * .5, 1.1, -1.4 + i * .25, 1.35, i % 3 * .3); it(11.1, 1.07, 2.5, 1.5); }
    if (f.id === 'bung') { add(box, '#2f2a33', [X(11.7), 1.16, z + .4], [1.2, .2, 3]); for (let i = 0; i < 8; i++) { add(box, '#46404c', [X(11.45 + i % 2 * .55), 1.28, z - .8 + (i >> 1) * .75], [.48, .05, .6]); add(sph, '#d08a3a', [X(11.45 + i % 2 * .55), 1.32, z - .8 + (i >> 1) * .75], [.12, .06, .22]); } for (let i = 0; i < 5; i++) it(11.05, 1.02, -2.7 + i * .3, 1.6, 1.3); }
    if (f.id === 'tteok') { add(cyl, '#c8ced6', [X(11.6), 1.17, z], [1, .24, 1]); add(cyl, '#d8321c', [X(11.6), 1.3, z], [.93, .03, .93]); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * .8; add(sph, i % 4 ? '#f0502e' : '#ff8a5a', [X(11.6) + Math.cos(a) * r, 1.34 + i % 3 * .02, z + Math.sin(a) * r], [.2, .06, .06], [0, a * 1.7, 0]); } it(11, 1.07, -2.2, 1.7); it(11, 1.07, 2.2, 1.7, .4); }
    if (f.id === 'hotteok') { add(box, '#3a3038', [X(11.7), 1.15, z], [1.2, .16, 3.2]); for (let i = 0; i < 8; i++) { add(cyl, i % 3 ? '#d9943f' : '#f3dca8', [X(11.42 + i % 2 * .56), 1.26, z - 1.15 + (i >> 1) * .75], [.24, .06, .24]); } it(11, 1.02, -2.4, 1.6); it(11, 1.02, 2.4, 1.6, .5); }
    // 점원: 흰 머리띠
    const a = new Animal(f.clerk, { seed: (z * .13 + s * .2 + 1) % 1 }); a.root.position.set(X(13), 0, z + .2); a.root.rotation.y = -s * PI / 2; a.shades.visible = false; scene.add(a.root);
    const band = new T.Mesh(new T.TorusGeometry(.395, .05, 8, 24).rotateX(PI / 2 - .15), new T.MeshLambertMaterial({ color: '#fffdf5' })); band.position.set(0, .53, -.02); band.scale.set(1, 1.1, .97); a.head.add(band);
    staff.push({ a, f, x: X(13), z: z + .2 + SH, wave: 0, inside: false }); tents.push(tent);
  }
  // 플라스틱 테이블과 단골손님
  for (const [tx, tz, kind, r] of [[-8.6, 62.5, 'capy', 1.2], [8.6, 62.5, 'horse', -1.3], [-8.6, 75.5, 'frog', 1.4], [8.6, 75.5, 'penguin', -1.2]]) {
    add(cyl, '#e2402f', [tx, .82, tz], [.8, .08, .8]); add(cyl, '#d23a2a', [tx, .42, tz], [.12, .8, .12]); add(cyl, '#d23a2a', [tx, .04, tz], [.5, .08, .5]); collide.push([tx, tz + SH, .85]);
    for (const k of [-1, 1]) { add(cyl, '#3f78c8', [tx + k * .2, .27, tz + k * 1.3], [.34, .54, .34]); add(cyl, '#5a90dc', [tx + k * .2, .55, tz + k * 1.3], [.38, .06, .38]); }
    for (const [dx, dz, id] of [[.2, .2, 'soju'], [-.25, .3, 'soju'], [.1, -.35, tz < 70 ? 'odeng' : 'tteok']]) { const m = new T.Mesh(foodGeo(id), plainMat); m.position.set(tx + dx, .86, tz + dz); m.scale.setScalar(1.15); if (id === 'odeng') { m.rotation.z = 1.4; m.position.y = .95; } scene.add(m); }
    const a = new Animal(kind, { seed: (tz * .17 + tx) % 1 + 1 }), gx = tx + Math.sign(tx) * 1.45; a.root.position.set(gx, 0, tz); a.root.rotation.y = r; a.shades.visible = false; scene.add(a.root); collide.push([gx, tz + SH, .6]); staff.push({ a, x: gx, z: tz + SH, guest: 1 });
  }
  // 음식에서 오르는 김: 옅은 구름 그림
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'), sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32); sg.addColorStop(0, 'rgba(255,246,236,.9)'); sg.addColorStop(1, 'rgba(255,246,236,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
  const st = new T.CanvasTexture(sc), steam = FOODS.filter(f => f.id !== 'soju').flatMap(f => [0, 1, 2, 3].map(i => { const q = new T.Sprite(new T.SpriteMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false })); scene.add(q); return { q, f, i }; }));
  staff.filter(q => q.a.tongue).forEach((q, i) => { q.a.out = i % 2 === 0; }); // 혀는 절반만 내민다
  const mesh = new T.Mesh(bake(P), bakedMat); mesh.receiveShadow = true; scene.add(mesh);
  const bm = new T.InstancedMesh(new T.SphereGeometry(.1, 10, 8), (() => { const q = new T.MeshBasicMaterial({ color: new T.Color('#ffcf80').multiplyScalar(2.4), fog: false }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed *= smoothstep(1.5,6.,-(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z);\n#include <project_vertex>'); }; return q; })(), bulbs.length), m4 = new T.Matrix4(); bulbs.forEach((b, i) => { m4.makeTranslation(...b); bm.setMatrixAt(i, m4); }); bm.frustumCulled = false; scene.add(bm);
  for (const z of phone ? [60] : [48, 77]) { const l = new T.PointLight('#ffd0a0', phone ? 95 : 70, phone ? 58 : 40, 1.35); l.position.set(0, 4.6, z); scene.add(l); }
  festoon(scene, bulbs, '#ffa94e', 1.25);
  return { probe: pr, staff, tents, steam(t) { for (const { q, f, i } of steam) { const u = (t * .32 + i / 4 + f.z * .13) % 1; q.position.set(f.s * (11.7 + Math.sin(t + i * 2) * .12), 1.45 + u * 1.5, f.z - SH + (i - 1.5) * .55 + Math.sin(t * .8 + i) * .15); q.scale.setScalar(.45 + u * .8); q.material.opacity = Math.sin(u * PI) * .2; } }, fade(me, cam, dt) { // 카메라와 나 사이를 가리는 천막은 비치게
    for (const q of tents) { let hit = false; for (let i = 0; i <= 6 && !hit; i++) { const u = i / 6, px = me.x + (cam.x - me.x) * u, pz = me.z + (cam.z - me.z) * u; hit = Math.abs(px - q.f.s * 10.4) < 5.8 && Math.abs(pz - q.f.z) < 6.6; } q.a += ((hit ? .1 : 1) - q.a) * Math.min(1, dt * 9); for (const m of q.mats) { m.opacity = q.a; m.depthWrite = q.a > .9; } } } };
}
