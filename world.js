import { Streaks } from './streaks.js';
import * as T from './vendor/three.module.min.js';
import { buildAlley, PLAZA, SH } from './food.js?v=11';
import { wet, probe, streetLit, festoon, mirrorBall } from './post.js';
import { champagne, rocket, clock, lantern } from './props.js?v=11';
import { bake, G, bakedMat, normalMap } from './animals.js?v=11';
const { sph, cone, cyl, box, low } = G, PI = Math.PI;
export const CLUB = { x: 44.5, z: PLAZA.z, r: 9, h: .26 }; // 광장 오른쪽 클럽 자리
export const STALLS = [
  { id: 'spark', name: '스파클라', use: '스파클라 받기', x: -12, z: -.6, c: '#ff5b2e' },
  { id: 'champ', name: '샴페인', use: '샴페인 받기', x: 12, z: -.6, c: '#1fa38a' },
  { id: 'rocket', name: '폭죽', use: '폭죽 쏘기', x: -20, z: 9, c: '#d42a5b' },
  { id: 'lantern', name: '덕담 풍등', use: '덕담 풍등 날리기', x: 20, z: 9, c: '#f2a516' },
];
export const COLLIDE = [...STALLS.map(s => [s.x, s.z, 1.75]), [0, -12.6, 5], [-4.5, -12.4, 4.4], [4.5, -12.4, 4.4], [-8.6, -12, 3.6], [8.6, -12, 3.6]];
export const MONITOR = { x: 0, y: 4.45, z: -13, w: 8.6, h: 4.84 }; // 유튜브가 나오는 화면
const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return [c.getContext('2d'), t]; };

const tmp = new T.Vector3();
export function buildWorld(scene) {
  scene.fog = new T.Fog('#8a4a78', 55, 230);
  // 하늘
  const sky = new T.Mesh(new T.SphereGeometry(320, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float h;void main(){vec3 a=vec3(.98,.5,.38),b=vec3(.6,.22,.42),c=vec3(.2,.09,.32),d=vec3(.07,.04,.18);vec3 k=mix(a,b,smoothstep(-.02,.13,h));k=mix(k,c,smoothstep(.1,.38,h));k=mix(k,d,smoothstep(.35,.9,h));gl_FragColor=vec4(k,1.);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}' }));
  scene.add(sky);
  const st = []; for (let i = 0; i < 500; i++) { const a = Math.random() * PI * 2, h = .12 + Math.random() * .85, r = Math.sqrt(1 - h * h); st.push(Math.cos(a) * r * 310, h * 310, Math.sin(a) * r * 310); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(st, 3));
  scene.add(new T.Points(sg, new T.PointsMaterial({ color: '#fff2d0', size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })));

  // 모형에 스탠드를 비춘 듯한 따뜻한 빛과 그림자
  const phone = matchMedia('(pointer:coarse)').matches;
  scene.add(new T.HemisphereLight('#b9a8ea', '#7d6c96', 1.0));
  const key = new T.DirectionalLight('#fff0e2', 1.9); key.position.set(16, 46, 34); key.target.position.set(0, 0, -4); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 150 }); key.shadow.bias = -.0006; key.shadow.normalBias = .06; key.shadow.radius = 5;
  // 그림자는 내 주변만 따라다니며 비춘다. 한 칸씩 끊어 옮겨야 가장자리가 떨리지 않는다
  const kL = new T.Vector3(16, 46, 38), kD = kL.clone().normalize(), kR = new T.Vector3(0, 1, 0).cross(kD).normalize(), kU = kD.clone().cross(kR), kP = new T.Vector3(), texel = 100 / (phone ? 1024 : 2048);
  const follow = (x, z) => { kP.set(x, 0, z); const a = Math.round(kP.dot(kR) / texel) * texel, b = Math.round(kP.dot(kU) / texel) * texel, c = kP.dot(kD); key.target.position.set(0, 0, 0).addScaledVector(kR, a).addScaledVector(kU, b).addScaledVector(kD, c); key.position.copy(key.target.position).add(kL); };
  const rim = new T.DirectionalLight('#ff86a8', .8); rim.position.set(-12, 9, -12); scene.add(rim);
  const pop = new T.PointLight('#ffffff', 0, 90, .6); pop.position.set(0, 18, -16); scene.add(pop); // 불꽃이 터질 때 광장이 물든다

  // 눈밭과 광장 바닥
  const city = probe([0, 3.5, PLAZA.z], [-50, -1, -34], [50, 46, 66]);
  const parts = [], add = (...p) => parts.push(p);
  const ground = new T.Mesh(new T.CircleGeometry(130, 48).rotateX(-PI / 2), wet(new T.MeshLambertMaterial({ color: '#a98e98' }), city, .8)); ground.position.y = -.03; ground.receiveShadow = true; scene.add(ground);
  const [px, pt] = canvasTex(1024, 1024);
  px.fillStyle = '#f0c3a4'; px.beginPath(); px.arc(512, 512, 512, 0, 7); px.fill();
  for (let r = 11; r > 0; r--) { px.fillStyle = r % 2 ? '#cfae9f' : '#dbbdaa'; px.beginPath(); px.arc(512, 512, r * 45, 0, 7); px.fill(); }
  px.strokeStyle = 'rgba(120,60,70,.28)'; px.lineWidth = 3; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; px.beginPath(); px.moveTo(512 + Math.cos(a) * 90, 512 + Math.sin(a) * 90); px.lineTo(512 + Math.cos(a) * 495, 512 + Math.sin(a) * 495); px.stroke(); }
  px.fillStyle = '#c98f52'; px.beginPath(); px.arc(512, 512, 78, 0, 7); px.fill(); px.fillStyle = '#7d2f35'; px.beginPath(); px.arc(512, 512, 74, 0, 7); px.fill(); px.strokeStyle = '#c98f52'; px.lineWidth = 2; px.beginPath(); px.arc(512, 512, 67, 0, 7); px.stroke(); px.fillStyle = '#d9a05a'; px.font = '88px "Black Han Sans","IBM Plex Sans KR",sans-serif'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText('복', 512, 520);
  const plaza = new T.Mesh(new T.CircleGeometry(PLAZA.r + 4.5, 88).rotateX(-PI / 2), wet(new T.MeshPhongMaterial({ map: pt, transparent: true, specular: '#4a3a40', shininess: 30, normalScale: new T.Vector2(.42, .42), normalMap: (() => { // 돌바닥 틈과 울퉁불퉁함
    const h = document.createElement('canvas'); h.width = h.height = 1024; const x = h.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#a0a0a0'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5000; i++) { x.globalAlpha = .1; x.fillStyle = Math.random() < .5 ? '#fff' : '#000'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 3 + Math.random() * 13, 2 + Math.random() * 7, Math.random() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = '#202020'; x.lineWidth = 5;
    for (let r = 1; r < 22; r++) { x.beginPath(); x.arc(512, 512, 88 + r * 21, 0, 7); x.stroke(); const n = 20 + r * 4; for (let i = 0; i < n; i++) { const a = (i + r % 2 / 2) / n * PI * 2, q = 88 + r * 21; x.beginPath(); x.moveTo(512 + Math.cos(a) * q, 512 + Math.sin(a) * q); x.lineTo(512 + Math.cos(a) * (q + 21), 512 + Math.sin(a) * (q + 21)); x.stroke(); } }
    return normalMap(h, 2.2); })() }), city)); plaza.position.set(0, .01, PLAZA.z); plaza.receiveShadow = true; scene.add(plaza);

  // 콘서트 무대: 높은 단, 음악 모니터, 그 위에 카운트다운 전광판, 양쪽 조명탑
  add(box, '#d9654f', [0, .8, -12.4], [21, 1.6, 8]); add(box, '#ffe6c4', [0, 1.62, -12.4], [21.2, .12, 8.2]);
  for (let i = 0; i < 3; i++) add(box, '#f0a39a', [0, .2 + i * .2, -7.4 - i * .35], [7, .4 + i * .4, .8]);
  add(box, '#e9b04a', [0, MONITOR.y, -13.35], [MONITOR.w + .5, MONITOR.h + .5, .5]);
  add(box, '#e9b04a', [0, 10.95, -13.4], [15, 7.1, .6]);
  const truss = (x, z, h) => { for (const a of [-.45, .45]) for (const b of [-.45, .45]) add(cyl, '#f6dcc0', [x + a, h / 2, z + b], [.07, h, .07]); for (let y = 1; y < h; y += 1.1) { add(box, '#8fc0ae', [x, y, z + .45], [1.2, .07, .07], [0, 0, y % 2 > 1 ? .7 : -.7]); add(box, '#8fc0ae', [x + .45, y, z], [.07, .07, 1.2], [.7, 0, 0]); } };
  for (const x of [-9.4, 9.4]) { truss(x, -12.6, 17); truss(x * 1.02, -9.2, 11); for (let i = 0; i < 6; i++) add(box, i % 2 ? '#5a2d48' : '#6d3a55', [x * .93, 5.2 + i * 1.02, -9.8], [1.7, .95, 1.1], [.04 * i, 0, 0]); }
  for (const z of [-12.2, -13]) add(box, '#f6dcc0', [0, 16.4, z], [19.5, .14, .14]); add(box, '#f6dcc0', [0, 17, -12.6], [19.5, .14, .14]);
  for (let i = 0; i < 16; i++) add(box, '#8fc0ae', [-9 + i * 1.2, 16.7, -12.6], [.9, .07, .07], [0, 0, i % 2 ? .6 : -.6]);
  for (let i = 0; i < 9; i++) add(cyl, '#5a2d48', [-8 + i * 2, 16, -12.2], [.28, .55, .28], [.5, 0, 0]);
  // 가판대
  const hung = [];
  for (const s of STALLS) {
    const f = s.x < 0 ? 1 : -1, r = f * PI / 2 * .8, C = Math.cos(r), S = Math.sin(r);
    const L = (g, c, [x, y, z], sc, rot = [0, 0, 0]) => add(g, c, [s.x + x * C + z * S, y, s.z - x * S + z * C], sc, [rot[0], rot[1] + r, rot[2]]);
    L(box, '#c9705c', [0, .5, .3], [2.7, 1, 1]); L(box, '#ffe3c2', [0, 1.03, .3], [2.9, .1, 1.2]);
    for (let i = 0; i < 5; i++) L(box, i % 2 ? '#fff0dc' : s.c, [-1.08 + i * .54, .5, .82], [.5, .8, .05]);
    for (const x of [-1.35, 1.35]) for (const z of [-.7, .85]) L(cyl, '#8a5a55', [x, 1.35, z], [.05, 2.7, .05]);
    for (let i = 0; i < 8; i++) { const c = i % 2 ? '#fff0dc' : s.c, x = -1.4 + i * .4; add(box, c, [s.x + x * C + .15 * S, 2.8, s.z - x * S + .15 * C], [.4, .1, 2.2], [0, r, 0]); L(cyl, c, [x, 2.68, 1.25], [.2, .08, .16], [PI / 2, 0, 0]); }
    if (s.id === 'spark') for (let i = 0; i < 9; i++) { L(cyl, '#8d8aa5', [-1 + i * .25, 1.4, .3 + (i % 3) * .15], [.015, .7, .015], [.1, 0, (i % 3 - 1) * .15]); L(sph, '#ffd447', [-1 + i * .25, 1.75, .3 + (i % 3) * .15], .05); }
    const put = (o, x, y, z, k, rot = [0, 0, 0]) => { o.position.set(s.x + x * C + z * S, y, s.z - x * S + z * C); o.rotation.set(rot[0], r + rot[1], rot[2], 'YXZ'); o.scale.setScalar(k); scene.add(o); };
    if (s.id === 'champ') { // 얼음 버킷의 병 두 개와 샴페인 타워
      const bottle = new T.LatheGeometry([[0, 0], [.12, 0], [.13, .03], [.13, .36], [.1, .46], [.05, .56], [.045, .74], [0, .75]].map(p => new T.Vector2(...p)), 20);
      L(cyl, '#e8edf5', [-.85, 1.27, .3], [.32, .38, .32]); L(cyl, '#ffd98a', [-.85, 1.45, .3], [.34, .04, .34]); for (let i = 0; i < 9; i++) L(box, i % 2 ? '#dff3ff' : '#ffffff', [-.85 + Math.cos(i * 2.4) * .2, 1.48, .3 + Math.sin(i * 2.4) * .2], .11, [i, i * 2, i]);
      for (const [x, a] of [[-.98, .22], [-.72, -.2]]) { L(bottle, '#2f8f66', [x, 1.28, .3], 1, [0, 0, a]); L(cyl, '#ffd467', [x - Math.sin(a) * .66, 1.28 + Math.cos(a) * .66, .3], [.058, .2, .058], [0, 0, a]); L(sph, '#ffe6a0', [x - Math.sin(a) * .78, 1.28 + Math.cos(a) * .78, .3], .066); }
      for (const [x, y, z] of [[.05, 0, .3], [.45, 0, .3], [.85, 0, .3], [.25, .74, .3], [.65, .74, .3], [.45, 1.48, .3]]) if (y < 1) put(champagne(), x, 1.08 + y, z, .95);
      L(box, '#fff6e6', [.45, 1.815, .3], [.95, .03, .36]);
    }
    if (s.id === 'rocket') for (let i = 0; i < 5; i++) put(rocket(), -1 + i * .5, 1.92, .3 + (i % 2) * .1, .88, [0, 0, .12 - i * .06]);
    if (s.id === 'lantern') ['복', '대박', '건강'].forEach((w, i) => { const [c, tex] = canvasTex(256, 320); paper(c); c.fillStyle = '#a8321c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${w.length > 1 ? 104 : 150}px "Black Han Sans","IBM Plex Sans KR",sans-serif`; c.fillText(w, 128, 150); hung.push([lantern(tex, i * .37 + .1), 1.62, i]); put(hung.at(-1)[0], -.88 + i * .88, 1.62, .35, .31); });
  }
  // 전구 줄 기둥, 가로 안전 펜스
  const PZ = PLAZA.z;
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3; const x = Math.cos(a) * 40, z = PZ + Math.sin(a) * 40; if (z < -9 && Math.abs(x) < 12 || z > PZ + 24 && Math.abs(x) < 6) continue; add(cyl, '#8a5a55', [x, 2.5, z], [.09, 5, .09]); }
  for (let i = 0; i < 86; i++) { const a = i / 86 * PI * 2, x = Math.cos(a) * 40.8, z = PZ + Math.sin(a) * 40.8; if (z < -7 || z > PZ + 24 && Math.abs(x) < 13 || x > 20 && Math.abs(z - PZ) < 12) continue; add(box, i % 2 ? '#ffe6c4' : '#e2604c', [x, .85, z], [2.5, .22, .08], [0, PI / 2 - a, 0]); add(box, '#8a5a55', [x, .45, z], [.1, .9, .1]); }
  const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77);

  // 빌딩 숲: 손으로 칠한 석고 모형처럼. 아치창·발코니·차양·옥상 정원
  const CW = 3, CH = 3.6, roofs = [], PAL = [['#ee9d88', '#c26f5a'], ['#ecc06a', '#bd8a3c'], ['#f6e6d4', '#cfa996'], ['#f3b9b0', '#c98480'], ['#a4d2c2', '#669c8c'], ['#dd8570', '#a85845'], ['#c9b2d8', '#957aa6']];
  const styles = PAL.map(([wall, dark], k) => {
    const [c, tx] = canvasTex(512, 1024), [e, ex] = canvasTex(512, 1024), hc = document.createElement('canvas'); hc.width = 256; hc.height = 512; const q = hc.getContext('2d', { willReadFrequently: true }); q.scale(.5, .5); q.fillStyle = '#808080'; q.fillRect(0, 0, 512, 1024); for (let i = 0; i < 1800; i++) { q.globalAlpha = .12; q.fillStyle = Math.random() < .5 ? '#fff' : '#000'; q.beginPath(); q.ellipse(Math.random() * 512, Math.random() * 1024, 4 + Math.random() * 12, 2 + Math.random() * 5, Math.random() * 3, 0, 7); q.fill(); } q.globalAlpha = 1; c.fillStyle = wall; c.fillRect(0, 0, 512, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 2600; i++) { c.globalAlpha = .05; c.fillStyle = Math.random() < .5 ? '#fff' : dark; const r = 2 + Math.random() * 16; c.fillRect(Math.random() * 512, Math.random() * 1024, r, r * (.4 + Math.random() * 2)); } c.globalAlpha = 1; // 붓자국
    for (let y = 0; y < 8; y++) { const kind = (y * 3 + k) % 4; c.globalAlpha = .3; c.fillStyle = dark; c.fillRect(0, y * 128 + 124, 512, 4); c.globalAlpha = 1; q.fillStyle = '#d8d8d8'; q.fillRect(0, y * 128 + 118, 512, 8);
      for (let x = 0; x < 4; x++) { const lit = Math.random() < .42, X = x * 128 + 64, B = y * 128 + 104, win = (cx, w, h, arch) => {
        const path = (g, p) => { g.beginPath(); if (arch) { g.moveTo(cx - w / 2 - p, B + p); g.lineTo(cx - w / 2 - p, B - h + w / 2); g.arc(cx, B - h + w / 2, w / 2 + p, PI, 0); g.lineTo(cx + w / 2 + p, B + p); } else g.rect(cx - w / 2 - p, B - h - p, w + p * 2, h + p * 2); g.closePath(); };
        c.fillStyle = k === 2 ? '#fffaf0' : '#ffe9d2'; path(c, 7); c.fill(); q.fillStyle = '#f0f0f0'; path(q, 7); q.fill(); q.fillStyle = '#303030'; path(q, 0); q.fill(); q.fillStyle = '#e0e0e0'; q.fillRect(cx - w / 2 - 9, B + 5, w + 18, 9); c.fillStyle = lit ? '#ffcf7a' : '#5c4460'; path(c, 0); c.fill(); if (lit) { e.fillStyle = '#ffb45c'; path(e, 0); e.fill(); }
        for (const g of lit ? [c, e] : [c]) { g.strokeStyle = g === e ? '#000' : lit ? '#b9703a' : '#806382'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, B - h); g.lineTo(cx, B); g.moveTo(cx - w / 2, B - h * .5); g.lineTo(cx + w / 2, B - h * .5); g.stroke(); }
        c.fillStyle = dark; c.globalAlpha = .55; c.fillRect(cx - w / 2 - 9, B + 7, w + 18, 5); c.globalAlpha = 1; };
        kind === 0 ? win(X, 46, 78, true) : kind === 1 ? win(X, 50, 62, false) : kind === 2 ? (win(X - 25, 32, 72, true), win(X + 25, 32, 72, true)) : win(X, 42, 76, false); } }
    for (const q of [tx, ex]) { q.wrapT = T.RepeatWrapping; q.anisotropy = 8; } return { tx, ex, nm: normalMap(hc, 2.6), p: [], u: [], n: [], i: [] };
  });
  const block = (k, x, y0, z, w, h, d) => {
    const o = styles[k], hw = w / 2, hd = d / 2, off = Math.floor(rnd() * 8) / 8;
    for (const [ax, az, bx, bz, len, nx, nz] of [[-hw, hd, hw, hd, w, 0, 1], [hw, hd, hw, -hd, d, 1, 0], [hw, -hd, -hw, -hd, w, 0, -1], [-hw, -hd, -hw, hd, d, -1, 0]]) {
      const n = o.p.length / 3, u = len / CW / 4, v = h / CH / 8; o.p.push(x + ax, y0, z + az, x + bx, y0, z + bz, x + bx, y0 + h, z + bz, x + ax, y0 + h, z + az); o.u.push(0, off, u, off, u, off + v, 0, off + v); for (let q = 0; q < 4; q++) o.n.push(nx, 0, nz); o.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  };
  const deco = []; let pi = 0; const D = (...p) => deco.push(p);
  const roof = (k, x, y, z, w, d, near) => { // 난간, 덤불, 물탱크
    const [wall, dark] = PAL[k]; D(box, '#ffe3c2', [x, y + .05, z], [w, .1, d]); for (const s of [-1, 1]) { D(box, wall, [x, y + .4, z + s * d / 2], [w + .6, 1, .5]); D(box, wall, [x + s * w / 2, y + .4, z], [.5, 1, d + .6]); D(box, '#ffeedb', [x, y + .95, z + s * d / 2], [w + .8, .16, .66]); D(box, '#ffeedb', [x + s * w / 2, y + .95, z], [.66, .16, d + .8]); }
    if (!near) return; for (let i = 0; i < 5; i++) D(low, ['#b98a3e', '#cfa04c', '#8f7a3c'][i % 3], [x + (rnd() - .5) * w * .85, y + .9, z + (rnd() < .5 ? -1 : 1) * d * .38], .6 + rnd() * .6);
    if (rnd() < .6) { const q = x + (rnd() - .5) * w * .4; D(cyl, '#fff0dc', [q, y + 1.6, z], [1.1, 2.2, 1.1]); D(cone, PAL[(k + 3) % 7][1], [q, y + 3.2, z], [1.3, 1, 1.3]); } else D(box, PAL[(k + 2) % 7][0], [x, y + 1.3, z], [w * .4, 2.4, d * .4]);
  };
  const tower = (x, z, wc, hc, dc, nx, nz) => { // nx,nz: 광장을 보는 면. 없으면 먼 건물
    const near = nx || nz, k = (pi = (pi + 1 + Math.floor(rnd() * 3)) % 7); let w = wc * CW, d = dc * CW, h = hc * CH, y = 0; const [wall, dark] = PAL[k];
    const parts2 = rnd() < .5 && wc > 2 ? [Math.round(hc * .65), hc - Math.round(hc * .65)] : [hc];
    parts2.forEach((n, pI) => {
      const hh = n * CH; block(k, x, y, z, w, hh, d);
      if (near) { const fw = nx ? d : w, out = nx ? w / 2 : d / 2, F = (u, yy, o, sw, sh, sd, c) => D(box, c, [x + (nx ? nx * (out + o) : u), yy, z + (nx ? u : nz * (out + o))], nx ? [sd, sh, sw] : [sw, sh, sd]);
        for (let r = pI ? 0 : 2; r < n; r++) for (let q = 0; q < fw / CW; q++) if (rnd() < .3) { const u = (q + .5) * CW - fw / 2, yy = y + r * CH; F(u, yy + .5, .45, 2.3, .18, .95, wall); F(u, yy + .95, .88, 2.3, .75, .1, dark); F(u - 1.1, yy + .95, .45, .1, .75, .9, dark); F(u + 1.1, yy + .95, .45, .1, .75, .9, dark); if (rnd() < .4) D(low, '#b98a3e', [x + (nx ? nx * (out + .5) : u), yy + 1.2, z + (nx ? u : nz * (out + .5))], [.5, .4, .5]); }
        if (!pI) { for (let q = 0; q < fw / CW; q++) { const u = (q + .5) * CW - fw / 2, c = ['#e2604c', '#7d8fc4', '#ffe3c2', '#e9b04a', '#6fae9d'][(q + k) % 5]; F(u, 1.5, .02, 2.5, 2.9, .1, q % 2 ? '#5c4460' : '#7a4a58'); F(u, 3.3, .75, 2.8, .16, 1.5, c); F(u, 3.02, 1.46, 2.8, .45, .1, c); } F(0, 4.1, .14, fw, .8, .28, dark); }
        F(0, y + hh - .4, .2, fw + .5, .35, .5, '#ffeedb'); }
      y += hh; roof(k, x, y, z, w, d, near); if (pI < parts2.length - 1) { w -= CW; d = Math.max(CW, d - CW); }
    });
    roofs.push([x, y + 1, z]); if (rnd() < .3) { D(cyl, '#8a5a55', [x, y + 4, z], [.14, 7, .14]); D(low, '#ff5a48', [x, y + 7.6, z], .45); }
  };
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) if (i !== 9) tower(s * (54 + rnd() * 2.5 + (s > 0 && i > 2 && i < 7 ? 8.5 : 0)), 60.4 - i * 9.6, 3, 7 + Math.floor(rnd() * 6) + (i > 6 ? 2 : 0), 3, -s, 0); // 광장 양옆 협곡
  for (let i = 0; i < 11; i++) if (i !== 5) tower(-50 + i * 10, -56 - rnd() * 6, 3, 9 + Math.floor(rnd() * 5), 3, 0, 1); // 무대 뒤
  for (let i = 0; i < 18; i++) tower(-110 + i * 13, -90 - rnd() * 22, 4, 12 + Math.floor(rnd() * 9), 3); // 먼 능선
  for (let i = 0; i < 12; i++) if (Math.abs(-66 + i * 12) > 26) tower(-66 + i * 12, 53 + SH + rnd() * 10, 3, 7 + Math.floor(rnd() * 7), 3, 0, -1); // 뒤쪽
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tower(s * 21.4, 42 + SH + i * 9.6, 3, 4 + Math.floor(rnd() * 4), 3, -s, 0); // 먹자골목 양옆
  for (let i = 0; i < 5; i++) tower(-24 + i * 12, 111 + SH, 3, 7 + Math.floor(rnd() * 5), 3, 0, -1); // 골목 끝
  { let y = 0; for (let i = 0; i < 6; i++) { const w = (6 - Math.floor(i * .8)) * CW; block(4, 31, y, -88, w, CH * 5, w); y += CH * 5; D(box, '#ffeedb', [31, y, -88], [w + 1, .8, w + 1]); } D(cone, '#e9b04a', [31, y + 7, -88], [3, 14, 3]); D(low, '#ff5a48', [31, y + 14.6, -88], .8); roofs.push([31, y + 9, -88]); } // 초고층 타워
  for (const o of styles) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setIndex(o.i); const q = new T.Mesh(g, streetLit(new T.MeshPhongMaterial({ normalMap: o.nm, specular: '#5a4048', shininess: 16, map: o.tx, emissiveMap: o.ex, emissive: '#ffdcae', emissiveIntensity: 1.5 }))); q.castShadow = q.receiveShadow = true; scene.add(q); }
  // 가로수
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + .12, x = Math.cos(a) * 43, z = PZ + Math.sin(a) * 43; if (z < -14 || z > PZ + 24 && Math.abs(x) < 18 || x > 20 && Math.abs(z - PZ) < 14) continue; add(cyl, '#8a5a55', [x, 1, z], [.16, 2, .16]); for (let j = 0; j < 4; j++) add(low, ['#c99a45', '#b98a3e', '#d9ae5c', '#c99a45'][j], [x + [0, .5, -.5, 0][j], 2.9 + [0, -.3, -.2, .5][j], z + [0, .3, -.3, 0][j]], [1.15, .9, .95, .8][j]); }
  for (const list of [parts, deco]) { const q = new T.Mesh(bake(list), list === deco ? streetLit(bakedMat.clone()) : bakedMat); q.castShadow = q.receiveShadow = true; scene.add(q); }
  // 장난감 올드카가 광장을 돈다
  const cars = ['#e9b04a', '#5f86c0', '#fff0dc', '#e2604c', '#8fc0ae', '#f0a39a'].map((c, i) => {
    const P = [[box, c, [0, .62, 0], [1.6, .5, 4]], [sph, c, [0, .78, 1.45], [.72, .42, 1]], [sph, c, [0, .74, -1.5], [.78, .4, .95]], [box, c, [0, 1.25, -.25], [1.35, .2, 1.7]], [sph, c, [0, 1.3, -.25], [.72, .28, 1.05]], [box, '#5c4460', [0, 1.05, -.25], [1.38, .46, 1.85]], [box, '#fff0dc', [0, .45, 2.05], [1.7, .16, .16]], [box, '#fff0dc', [0, .45, -2.05], [1.7, .16, .16]]];
    for (const s of [-1, 1]) { P.push([low, '#fff3b8', [s * .55, .75, 2.02], .17], [low, '#ff5a48', [s * .6, .72, -2.05], .12]); for (const z of [1.25, -1.3]) P.push([sph, c, [s * .72, .62, z], [.26, .42, .68]], [cyl, '#3f2c3c', [s * .82, .38, z], [.38, .24, .38], [0, 0, PI / 2]], [cyl, '#fff0dc', [s * .95, .38, z], [.2, .04, .2], [0, 0, PI / 2]]); }
    const q = new T.Mesh(bake(P), bakedMat); q.castShadow = true; scene.add(q); return { q, a: i / 6 * PI * 2 };
  });
  const alley = buildAlley(scene, COLLIDE, phone);
  const m = new T.Matrix4();
  // 조명탑에서 바닥을 훑는 스포트라이트: 빛줄기 + 바닥 원 + 실제 조명
  const LC = ['#ff4f7b', '#ffd23f', '#3fd0ff', '#b46bff', '#ff8a3c', '#5cf0a8'], beamGeo = new T.CylinderGeometry(1, .06, 1, 20, 1, true).translate(0, .5, 0).rotateX(PI / 2);
  const [gx, gt] = canvasTex(128, 128); { const g = gx.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.72, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = g; gx.fillRect(0, 0, 128, 128); }
  const glowMat = (c, o, map) => new T.MeshBasicMaterial({ color: c, map: map || null, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const [hx, soft] = canvasTex(128, 128); { const g = hx.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(Math.cos(i / 8 * PI) * .5 + .5) ** 1.5})`); hx.fillStyle = g; hx.fillRect(0, 0, 128, 128); }
  const beamMat = (c, o) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c) }, o: { value: o } },
    vertexShader: 'varying float l,e;void main(){l=position.z;vec4 p=modelViewMatrix*vec4(position,1.);vec3 ax=normalize(mat3(modelViewMatrix)*vec3(0.,0.,1.)),n=mat3(modelViewMatrix)*vec3(position.xy/length(position.xy),0.);n=normalize(n);vec3 v=normalize(-p.xyz),s=normalize(v-ax*dot(v,ax));e=abs(dot(n,s));gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;uniform float o;varying float l,e;void main(){gl_FragColor=vec4(c,o*pow(clamp(e,.001,1.),2.2)*mix(1.,.12,clamp(l,0.,1.))*(1.-smoothstep(.75,1.,l)));\n#include <colorspace_fragment>\n}' }); Object.defineProperty(m, 'opacity', { set(v) { this.uniforms && (this.uniforms.o.value = v); }, get() { return o; } }); return m; };
  const spots = LC.map((c, i) => {
    const from = new T.Vector3((i - 2.5) * 3.4, 16.2, -12), beam = new T.Mesh(beamGeo, beamMat(c, .09)), pool = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), glowMat(c, .5, soft)); beam.position.copy(from); beam.renderOrder = 3; pool.renderOrder = 2; scene.add(beam, pool);
    let light = null; if (i < (phone ? 3 : 6)) { light = new T.SpotLight(c, 900, 80, .12, .4, 1.6); light.position.copy(from); scene.add(light, light.target); } return { from, beam, pool, light, c: new T.Color(c) };
  });
  // 광장 오른쪽 클럽: 번쩍이는 바닥, 미러볼, 레이저
  // 어두운 유리 타일 + 네온 격자. 벽 조명이 비치는 것처럼 시선에 따라 반사가 움직인다
  const K = CLUB.r / 5.8, cx = x => CLUB.x + (x - 31.6) * K, cz = z => CLUB.z + (z - 3) * K, HH = 8.2; // 작을 때 잡아둔 좌표를 넓어진 클럽에 맞춘다
  const fu = { t: { value: 0 }, b: { value: 0 }, p: { value: 0 } }, clubMat = apron => new T.ShaderMaterial({ uniforms: fu, transparent: !!apron, depthWrite: !apron, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 w;uniform float t,b,p;const float H=${CLUB.r.toFixed(2)},CELL=${(CLUB.r * 2 / 7).toFixed(3)};
      float h2(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*4375.5);}
      vec3 room(vec3 r,vec3 o,float j){float z=r.x>0.?${cx(37.8).toFixed(2)}-o.x:${(CLUB.x - 34).toFixed(2)}-o.x,k=z/(abs(r.x)<.02?.02*sign(z):r.x),X=o.z-${CLUB.z.toFixed(1)}+r.z*k+j,Y=r.y*k;vec3 c=vec3(0.);float f=exp(-max(0.,Y-5.5)*.8);
        for(int i=0;i<5;i++){float a=abs(X-(float(i)-2.)*4.2);c+=vec3(1.,.07,.26)*exp(-a*1.6)*.8+vec3(1.,.5,.2)*exp(-a*10.)*1.5;}
        return c*f+vec3(.13,.16,.95)*exp(-(X*X*.05+(Y-5.)*(Y-5.)*.03))*.75;}
      void main(){vec2 q=w.xz-vec2(${CLUB.x.toFixed(2)},${CLUB.z.toFixed(2)}),u=q/CELL,id=floor(u+.5);vec2 g=abs(fract(u)-.5)*CELL;float d=min(g.x,g.y);
        vec3 r=reflect(normalize(w-cameraPosition),vec3(0.,1.,0.));float n=h2(id),beat=exp(-fract(b)*3.5);
        vec3 c=room(r,w,(n-.5)*1.6)*${apron ? '.42' : '.55'}+vec3(.022,.009,.06);
        ${apron ? `float e=length(max(abs(q)-H,0.));c*=smoothstep(.0,.05,d)*.85+.15;c+=vec3(.0,.42,1.)*exp(-e*2.1)*(.75+beat*.35);gl_FragColor=vec4(c,smoothstep(2.5,1.7,max(abs(q.x),abs(q.y))-H));`
        : `float wave=pow(.5+.5*sin(length(q)*1.15-b*3.14159*(1.+p)),6.),line=smoothstep(.062,.03,d),glow=exp(-d*6.5);
        vec3 nc=mix(vec3(.05,.5,1.),vec3(.42,.12,1.),clamp(.5+q.y/H*-.35+sin(t*.6+q.x*.35)*.35,0.,1.));
        c+=nc*(line*1.5+glow*.55)*(.75+wave*.6+beat*.25)+vec3(.55,.75,1.)*line*(.25+wave*.5);
        float on=step(.76-p*.16,h2(id+floor(b)*7.));c+=mix(nc,vec3(1.,.08,.5),step(.5,n))*on*beat*(.28+p*.2);gl_FragColor=vec4(c,1.);`}
        #include <colorspace_fragment>
      }` });
  const R2 = CLUB.r * 2, clubAt = (m, y) => { m.position.set(CLUB.x, y, CLUB.z); scene.add(m); return m; };
  clubAt(new T.Mesh(new T.PlaneGeometry(R2 + 5.2, R2 + 5.2).rotateX(-PI / 2), clubMat(1)), .022).renderOrder = 1;
  clubAt(new T.Mesh(new T.PlaneGeometry(R2, R2).rotateX(-PI / 2), clubMat(0)), CLUB.h);
  clubAt(new T.Mesh(new T.BoxGeometry(R2 + .06, CLUB.h - .02, R2 + .06), new T.MeshPhongMaterial({ color: '#1b1236', specular: '#5a6cff', shininess: 50 })), CLUB.h / 2 - .01);
  clubAt(new T.Mesh(new T.BoxGeometry(R2 + .12, .075, R2 + .12), new T.MeshBasicMaterial({ color: '#35dcff' })), .06); // 무대 밑에서 새어 나오는 빛
  // 뒷벽과 뼈대, 벽에 붙은 가는 네온 막대
  const dark = new T.MeshPhongMaterial({ color: '#150c26', specular: '#6a5cff', shininess: 40 }), solid = (x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), dark); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const neon = (x, z, h, y, c, g, ry) => { const m = new T.Mesh(new T.CylinderGeometry(.045, .045, h, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(2.4) })), q = new T.Mesh(new T.PlaneGeometry(3, h * 1.5), glowMat(g, .6, soft)); m.position.set(x, y, z); q.position.copy(m.position); q.rotation.y = ry; scene.add(m, q); };
  solid(cx(38), HH / 2, CLUB.z, .3, HH, 13.6 * K); for (let i = 0; i < 7; i++) neon(cx(38) - .25, CLUB.z + (i - 3) * 2.8, 6.2 - Math.abs(i - 3) * .55, 4, '#ffb468', '#ff2f63', -PI / 2);
  for (const s of [-1, 1]) { const z = cz(3 + s * 6.5); for (const x of [25.7, 37.8]) { solid(cx(x), HH / 2, z, .26, HH, .26); COLLIDE.push([cx(x), z, .2]); } solid(cx(31.75), HH, z, 12.3 * K, .22, .22); for (const x of [28.6, 31.6, 34.6]) { neon(cx(x), z + s * .3, 4.8, 2.7, '#7fe6ff', '#3a5cff', 0); COLLIDE.push([cx(x), z + s * .3, .12]); } }
  for (const x of [25.7, 31.6]) solid(cx(x), HH, CLUB.z, .2, .2, 13 * K); { const m = new T.Mesh(new T.BoxGeometry(.07, .07, 13 * K), new T.MeshBasicMaterial({ color: new T.Color('#ff4fd0').multiplyScalar(2) })); m.position.set(cx(25.6), HH - .14, CLUB.z); scene.add(m); }
  for (const s of phone ? [0] : [-1, 1]) { const l = new T.PointLight('#8a4bff', phone ? 130 : 85, 22, 1.5); l.position.set(CLUB.x + 2, 5.6, CLUB.z + s * 4.5); scene.add(l); }
  // 미러볼: 납작한 은색 거울 타일이 저마다 다른 각도로 클럽을 비춘다
  const club = probe([CLUB.x, 5.4, CLUB.z], [0, 0, 0], [0, 0, 0]), ball = new T.Mesh(new T.SphereGeometry(.85, 48, 32), mirrorBall(club)); ball.position.set(CLUB.x, 6.05, CLUB.z); ball.scale.setScalar(1.8);
  const metal = new T.MeshPhongMaterial({ color: '#4a505c', specular: '#ffffff', shininess: 90 }), cap = new T.Mesh(new T.CylinderGeometry(.13, .14, .15, 24), metal), hook = new T.Mesh(new T.TorusGeometry(.09, .013, 8, 24), metal); cap.position.y = .9; hook.position.y = 1.06; ball.add(cap, hook); club.hide = ball; scene.add(ball); solid(CLUB.x, HH - .1, CLUB.z, .03, .3, .03);
  const lasers = [-1, 1].flatMap((sd, k) => [0, 1, 2].map(i => { const b = new T.Mesh(beamGeo, glowMat(['#ff4fd0', '#6ff2ff', '#b4ff5c'][i], .3)); b.position.set(cx(37.5), 7.2, cz(3 + sd * 6)); b.scale.set(.045, .045, 27); b.renderOrder = 3; scene.add(b); return { b, i, s: k ? -1 : 1 }; }));
  const sky2 = [-1, 1].flatMap(s => [0, 1].map(i => { const b = new T.Mesh(beamGeo, beamMat(LC[i + (s > 0 ? 2 : 0)], .1)); b.position.set(s * 9.4, 17, -12.6); b.scale.set(3.4, 3.4, 60); scene.add(b); return b; }));

  // 알전구
  const bulbs = []; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3, b = (i + 1) / 10 * PI * 2 + .3; for (let j = 0; j < 19; j++) { const u = j / 19, x = Math.cos(a) * (1 - u) + Math.cos(b) * u, z = Math.sin(a) * (1 - u) + Math.sin(b) * u; bulbs.push([x * 40, 5 - Math.sin(u * PI) * 1.4, PZ + z * 40]); } }
  // 무대 조명탑에서 광장 양옆 기둥으로 늘어진 줄
  const swag = []; for (const [sx0, i] of [[9.4, 0], [9.4, 9], [-9.4, 4], [-9.4, 5]]) { const a = i / 10 * PI * 2 + .3, x1 = Math.cos(a) * 40, z1 = PZ + Math.sin(a) * 40; for (let j = 0; j <= 34; j++) { const u = j / 34; swag.push([sx0 + (x1 - sx0) * u, 10.6 + (5 - 10.6) * u - Math.sin(u * PI) * 2, -9.2 + (z1 + 9.2) * u]); } }
  bulbs.push(...swag); festoon(scene, bulbs, '#ffcd94', 1.2);
  { const n = 26, pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), glowMat('#ffa66a', .08, soft), n), q = new T.Matrix4(); for (let i = 0; i < n; i++) { const b = i < 14 ? bulbs[i * 13] : swag[(i - 14) * 11 + 5], k = i < 14 ? 7 : 6; q.makeScale(k, 1, k).setPosition(b[0], .035 + i * .0006, b[2]); pool.setMatrixAt(i, q); } pool.frustumCulled = false; pool.renderOrder = 2; scene.add(pool); }
  if (!phone) for (const s of [-1, 1]) { const l = new T.PointLight('#ffbf8c', 62, 30, 1.5); l.position.set(s * 22, 5.5, 8); scene.add(l); }
  for (let i = 0; i < 40; i++) bulbs.push([-10.1 + i * .518, 1.45, -8.3]);
  const bm = new T.InstancedMesh(new T.SphereGeometry(.13, 12, 9), (() => { const q = new T.MeshBasicMaterial({ fog: false }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed *= smoothstep(4.,11.,-(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z);\n#include <project_vertex>'); }; return q; })(), bulbs.length), col = new T.Color();
  bulbs.forEach((b, i) => { m.makeTranslation(...b); bm.setMatrixAt(i, m); }); scene.add(bm);
  const BC = ['#ffd447', '#ff7a4d', '#ff8fb8', '#8ff0d0'].map(c => new T.Color(c));
  // 전광판
  const [sx, stx] = canvasTex(1024, 480);
  const screen = new T.Mesh(new T.PlaneGeometry(14.2, 6.65), new T.MeshBasicMaterial({ color: new T.Color(1.45, 1.45, 1.45), map: stx, fog: false, toneMapped: false })); screen.position.set(0, 10.95, -13.08); scene.add(screen);
  const bill = (x, y, z, w, r) => { const b = new T.Mesh(new T.PlaneGeometry(w, w * .469), new T.MeshBasicMaterial({ color: new T.Color(1.45, 1.45, 1.45), map: stx, fog: false, toneMapped: false })); b.position.set(x, y, z); b.rotation.y = r; scene.add(b); }; // 빌딩 전광판도 같은 카운트다운
  bill(-31, 17, -20, 14, PI / 2 - .3); bill(31, 20, -25, 15, -PI / 2 + .3); bill(-46, 20, PZ, 16, PI / 2); bill(56, 17, PZ, 16, -PI / 2);
  // 음악 모니터: 대기 화면, 그리고 뒤에 깔린 유튜브가 비치는 투명한 구멍
  const [ix, itx] = canvasTex(1024, 576), idle = new T.Mesh(new T.PlaneGeometry(MONITOR.w, MONITOR.h), new T.MeshBasicMaterial({ color: new T.Color(1.3, 1.3, 1.3), map: itx, fog: false, toneMapped: false }));
  const hole = new T.Mesh(idle.geometry, new T.MeshBasicMaterial({ color: 0, opacity: 0, blending: T.NoBlending, fog: false })); for (const q of [idle, hole]) { q.position.set(MONITOR.x, MONITOR.y, MONITOR.z); scene.add(q); } hole.visible = false; let ib = -1;
  let last = '';
  // 눈
  const N = phone ? 600 : 1000, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 84; sp[i * 3 + 1] = Math.random() * 18; sp[i * 3 + 2] = (Math.random() - .5) * 78 + PZ; }
  const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(sp, 3));
  const snow = new T.Points(ng, (() => { const q = new T.PointsMaterial({ color: '#fff', size: .13, transparent: true, opacity: .85, map: gt, depthWrite: false }); q.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', 'gl_PointSize = min(gl_PointSize, 9.);\n#include <fog_vertex>'); }; return q; })()); snow.frustumCulled = false; scene.add(snow);
  let bl = -1;
  return {
    pop, roofs, alley, probes: [city, alley.probe, club],
    follow, video(on) { hole.visible = on; idle.visible = !on; },
    screen(top, main, party, beat) {
      const key = top + main + (party ? Math.floor(beat) % 2 : ''); if (key === last) return; last = key;
      const f = party && Math.floor(beat) % 2; sx.fillStyle = party ? (f ? '#e2503f' : '#ffcf5a') : '#4a2440'; sx.fillRect(0, 0, 1024, 480);
      sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillStyle = party ? (f ? '#fff' : '#4a2440') : '#ffb9a0'; sx.font = '700 72px "IBM Plex Sans KR",sans-serif'; sx.fillText(top, 512, 90);
      sx.fillStyle = party ? (f ? '#ffd447' : '#e8322f') : '#ffd447'; let s = 250; do { sx.font = `${s}px "Black Han Sans","IBM Plex Sans KR",sans-serif`; s -= 10; } while (sx.measureText(main).width > 960); sx.fillText(main, 512, 295); stx.needsUpdate = true;
    },
    update(dt, t, beat, party) {
      key.intensity += ((party ? 1.2 : 1.9) - key.intensity) * Math.min(1, dt * 1.2); // 불꽃놀이 때는 광장을 조금 어둡게
      const b = Math.floor(party ? beat : t * 1.2); if (b !== bl) { bl = b; for (let i = 0; i < bulbs.length; i++) bm.setColorAt(i, col.copy(BC[(i + b) % 4]).multiplyScalar(!party || (i + b) % 2 ? 2.2 : .5)); bm.instanceColor.needsUpdate = true; }
      for (let i = 0; i < N; i++) { sp[i * 3 + 1] -= dt * (.7 + (i % 7) * .1); sp[i * 3] += Math.sin(t + i) * dt * .3; if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] = 18; } ng.attributes.position.needsUpdate = true;
      const spd = party ? 1.55 : .5, bt = Math.floor(beat);
      spots.forEach((q, i) => { // 광장을 가로질러 왔다갔다
        const x = Math.sin(t * spd * (.8 + i * .07) + i * 1.9) * 23, z = 13 + Math.sin(t * spd * (.55 + i * .06) + i * 2.4) * 19, on = !party || (bt + i) % 3 ? 1 : .25, d = q.from.distanceTo(tmp.set(x, .05, z)), r = 1.9 + d * .02;
        q.beam.lookAt(tmp); q.beam.scale.set(r, r, d); q.beam.material.opacity = (party ? .1 : .06) * on; q.pool.position.set(x, .05 + i * .004, z); q.pool.rotation.y = Math.atan2(x - q.from.x, z - q.from.z); q.pool.scale.set(r * 2.2, 1, r * 2.2 * d / 16.2); q.pool.material.opacity = (party ? .26 : .26) * on;
        if (q.light) { q.light.target.position.copy(tmp); q.light.intensity = (party ? 240 : 260) * on; } });
      for (const [o, y, i] of hung) { o.position.y = y + Math.sin(t * 1.4 + i * 2) * .06; o.rotation.z = Math.sin(t * 1.1 + i) * .04; }
      fu.t.value = t; fu.b.value = beat % 4096; fu.p.value = party ? 1 : 0; ball.rotation.y = t * .35;
      lasers.forEach(({ b, i, s }) => { b.lookAt(b.position.x - 13, 7 + Math.sin(t * (1.1 + i * .3) + i * 2) * 3.4 - 1.5, b.position.z + s * 5 + Math.sin(t * (.8 + i * .25) + i) * 6); b.visible = (Math.floor(beat) + i) % 4 !== 0; });
      sky2.forEach((b, i) => { b.rotation.set(-1.15 + Math.sin(t * spd * .8 + i) * .25, Math.sin(t * spd * .6 + i * 2) * .8 + PI * 0, 0); });
      for (const c of cars) { c.a -= dt * (party ? .12 : .065); const hop = party ? Math.abs(Math.sin(beat * PI)) * .55 : 0; const n = cars.indexOf(c), dir = n % 2 ? 1 : -1, u = ((c.a * dir * 60) % 150 + 150) % 150 - 75; c.q.position.set(u, hop, n % 2 ? -23.6 : -27.6); c.q.rotation.set(party ? Math.sin(beat * PI) * .08 : 0, -dir * PI / 2, 0); }
      const q = Math.floor(party ? beat * 2 : t * 3); if (idle.visible && q !== ib) { ib = q; ix.fillStyle = '#4a2440'; ix.fillRect(0, 0, 1024, 576); for (let i = 0; i < 24; i++) { const h = 40 + Math.random() * (party ? 420 : 130); ix.fillStyle = LC[i % 6]; ix.fillRect(20 + i * 41.5, 560 - h, 30, h); } ix.textAlign = 'center'; ix.fillStyle = '#fff'; ix.font = '92px "Black Han Sans",sans-serif'; ix.fillText(party ? '광란의 허리춤' : '신청곡 받습니다', 512, 150); if (!party) { ix.font = '600 40px "IBM Plex Sans KR",sans-serif'; ix.fillText('무대 앞에 와서 신청하세요', 512, 222); } itx.needsUpdate = true; }
      
      pop.intensity *= Math.exp(-dt * 4);
    },
  };
}

// 불꽃 입자 한 덩어리로 전부 처리
export class Fireworks {
  constructor(scene, world, sfx) {
    this.w = world; this.sfx = sfx; const n = this.n = 15000; this.i = 0;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.dat = new Float32Array(n * 2); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.sz = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n);
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('color', new T.BufferAttribute(this.col, 3)); g.setAttribute('dat', new T.BufferAttribute(this.dat, 2));
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true, uniforms: { h: { value: 800 } },
      vertexShader: 'attribute vec3 color;attribute vec2 dat;uniform float h;varying vec4 c;void main(){c=vec4(color,dat.y);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=dat.y<=0.?0.:max(1.5,dat.x*h/-p.z);}',
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(mix(c.rgb,vec3(1.),pow(a,5.)*.8)*a*c.a,0.);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}' });
    const p = new T.Points(g, this.m); p.frustumCulled = false; scene.add(p); this.shells = []; this.models = Array.from({ length: 10 }, () => { const m = rocket(); m.visible = false; m.scale.setScalar(1.7); scene.add(m); return m; }); this.big = new Streaks(scene, 3000); this.rays = new Streaks(scene, 5000, 3);
  }
  add(x, y, z, vx, vy, vz, c, life, size, grav = 3, drag = 1.2) {
    const i = this.i = (this.i + 1) % this.n, k = i * 3; this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz; this.col[k] = c.r; this.col[k + 1] = c.g; this.col[k + 2] = c.b; this.life[i] = this.max[i] = life; this.sz[i] = size; this.grav[i] = grav; this.drag[i] = drag;
  }
  // near: 막대 폭죽 모형이 심지를 태우다 솟는다. 광장 바로 위, 눈에 잘 띄는 높이에서 터진다
  launch(x, z, tx, ty, tz, kind, quiet, sy = 1.5, near = false) {
    const model = near && this.models.find(m => !m.visible) || null, s = { sy, x, y: sy, z, tx, ty, tz, sx: x, sz: z, kind, u: model ? -.3 : 0, quiet, near, model, d: near ? 1.5 : .75 + Math.random() * .25 }; this.shells.push(s);
    if (model) { model.visible = true; model.position.set(x, sy, z); model.quaternion.identity(); if (!quiet) this.sfx.light(); } else this.whistle(s);
  }
  whistle(s) { this.sfx.whistle(BIG.includes(s.kind) ? 1 : s.quiet ? .45 : .9, s.tx / 24); }
  // 하늘을 덮는 대형 불꽃
  huge(x, y, z, kind, near) {
    const tint = Math.random() < .3 ? new T.Color().setHSL(Math.random(), 1, .6) : new T.Color(kind === 'comet' ? '#ffb01f' : '#ffc02e');
    const N = kind === 'giant' ? 230 : kind === 'comet' ? 42 : 170, spin = Math.random() * 6;
    for (let i = 0; i < N; i++) {
      const h = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - h * h), g = i * 2.39996 + spin, q = (near ? .5 : 1) * (kind === 'comet' ? 21 : (kind === 'giant' ? 23 : 21) * (i % 3 ? .8 + Math.random() * .25 : .35 + Math.random() * .4));
      this.big.add(x, y, z, Math.cos(g) * r * q, h * q, Math.sin(g) * r * q, tint, kind === 'giant' ? { life: 3 + Math.random(), trail: 1.5, style: 0, w: .07, drag: 1.25, grav: 2.4, head: .34 } : kind === 'comet' ? { life: 3 + Math.random() * .5, trail: 1.5, style: 1, w: .2, drag: 1.1, grav: 1.2, head: near ? .7 : 1.25 } : { life: 2.6 + Math.random() * 1.2, trail: .75, style: 2, w: .1, drag: 1.2, grav: 4.5, head: .2 });
    }
    this.w.pop.color.copy(tint).lerp(new T.Color('#fff'), .3); this.w.pop.intensity = 22; this.w.pop.position.set(x * .5, 14, -10); this.sfx.boom(1); if (kind !== 'giant') this.sfx.sizzle();
  }
  // 스파클라: 가운데에서 곧은 줄기가 뻗고, 몇 개는 끝에서 다시 갈라진다
  sparkle(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const g = Math.random() * 6.283, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h), dx = Math.cos(g) * r, dz = Math.sin(g) * r, fork = Math.random() < .11, len = fork ? .85 + Math.random() * .2 : .3 + Math.random() * .6;
      this.rays.add(x, y, z, dx * len * 30, h * len * 30, dz * len * 30, RAY, { life: .15 + Math.random() * .08, trail: 1, style: 3, w: .008, drag: 30, grav: 0, head: 0 });
      if (fork) for (let j = 0; j < 7; j++) { const G = Math.random() * 6.283, H = Math.random() * 2 - 1, R = Math.sqrt(1 - H * H), l = .1 + Math.random() * .1; this.rays.add(x + dx * len, y + h * len, z + dz * len, Math.cos(G) * R * l * 30, H * l * 30, Math.sin(G) * R * l * 30, RAY, { life: .15, trail: 1, style: 3, w: .007, drag: 30, grav: 0, head: 0, delay: .06 }); }
    }
  }
  burst(x, y, z, kind, quiet, near) {
    if (BIG.includes(kind)) return this.huge(x, y, z, kind, near);
    const hue = Math.random(), c = new T.Color().setHSL(hue, 1, .6), c2 = new T.Color().setHSL((hue + .35) % 1, 1, .62), gold = new T.Color('#ffc65c');
    if (kind.startsWith('t:')) {
      for (const [dx, dy] of glyph(kind.slice(2, 8))) this.add(x, y, z, dx * 2.4, dy * 2.4 + .5, (Math.random() - .5) * .5, Math.random() < .25 ? gold : c, 2.4 + Math.random() * .8, .42, .35, 2.4);
    } else {
      const mini = kind === 'mini', N = mini ? 70 : kind === 'willow' ? 190 : 230, sp = mini ? 9 : 13 + Math.random() * 5;
      for (let i = 0; i < N; i++) {
        let vx, vy, vz; const a = i / N * PI * 2;
        if (kind === 'ring') { vx = Math.cos(a) * sp; vy = Math.sin(a) * sp * .9; vz = Math.sin(a) * 3; if (i % 3 === 0) { vx *= .5; vy *= .5; } }
        else if (kind === 'heart') { vx = 16 * Math.sin(a) ** 3 * .85; vy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * .85; vz = 0; }
        else { const h = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - h * h), g = i * 2.39996, q = sp * (i % 4 ? 1 : .55); vx = Math.cos(g) * r * q; vy = h * q; vz = Math.sin(g) * r * q; }
        kind === 'willow' ? this.add(x, y, z, vx * .8, vy * .8, vz * .8, gold, 2.6 + Math.random(), .34, 4.5, 1.3) : this.add(x, y, z, vx, vy, vz, kind === 'heart' ? new T.Color('#ff4d7d') : i % 4 ? c : c2, 1.3 + Math.random() * .7, .5, 3, 1.7);
      }
    }
    this.w.pop.color.copy(c).lerp(new T.Color('#fff'), .3); this.w.pop.intensity = 13; this.w.pop.position.set(x * .5, 14, -10);
    if (kind !== 'mini') this.sfx.boom(quiet ? .35 : .8);
  }
  // 옥상에서 위로 뿜는 분수 불꽃
  fountain([x, y, z], c, n) { for (let i = 0; i < n; i++) this.add(x + (Math.random() - .5) * 3, y, z, (Math.random() - .5) * 9, 13 + Math.random() * 11, (Math.random() - .5) * 5, Math.random() < .3 ? GOLD : c, .9 + Math.random() * .7, .6, 13, .5); }
  update(dt, H) {
    this.m.uniforms.h.value = H; this.big.update(dt, H); this.rays.update(dt, H);
    clock.t.value += dt; clock.h.value = H;
    for (const s of this.shells) {
      const was = s.u; s.u += dt / s.d; const m = s.model;
      if (s.u < 0) { m.position.set(s.sx + Math.sin(s.u * 160) * .05, s.sy, s.sz); for (let i = 0; i < 2; i++) this.add(s.sx, s.sy - .85, s.sz, (Math.random() - .5) * 4, Math.random() * 2.5, (Math.random() - .5) * 4, GOLD, .3, .2, 5); continue; }
      if (m && was < 0) this.whistle(s);
      const e = s.near ? s.u ** 2.4 : 1 - (1 - s.u) ** 2, ey = s.near ? s.u ** 1.25 : e, px = s.x, py = s.y, pz = s.z; s.x = s.sx + (s.tx - s.sx) * e; s.y = s.sy + (s.ty - s.sy) * ey; s.z = s.sz + (s.tz - s.sz) * e;
      if (m) { _d.set(s.x - px, s.y - py + .001, s.z - pz).normalize(); m.quaternion.slerp(_r.setFromUnitVectors(UP, _d), .3); m.position.set(s.x, s.y, s.z); for (let i = 0; i < 6; i++) this.add(s.x - _d.x * (1 + Math.random()), s.y - _d.y * (1 + Math.random()), s.z - _d.z * (1 + Math.random()), (Math.random() - .5) * 2.4 - _d.x * 5, (Math.random() - .5) * 2.4 - _d.y * 5, (Math.random() - .5) * 2.4 - _d.z * 5, i % 3 ? GOLD : EMBER, .35 + Math.random() * .4, .36, 2); }
      else this.add(s.x, s.y, s.z, (Math.random() - .5), -2, 0, GOLD, .45, .4, 1);
      if (s.u >= 1) { if (m) m.visible = false; this.burst(s.x, s.y, s.z, s.kind, s.quiet, s.near); }
    }
    this.shells = this.shells.filter(s => s.u < 1);
    for (let i = 0; i < this.n; i++) { if (this.life[i] <= 0) { this.dat[i * 2 + 1] = 0; continue; } const k = i * 3, d = Math.exp(-this.drag[i] * dt); this.life[i] -= dt; this.vel[k] *= d; this.vel[k + 1] = this.vel[k + 1] * d - this.grav[i] * dt; this.vel[k + 2] *= d; this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt; const u = Math.max(0, this.life[i] / this.max[i]); this.dat[i * 2] = this.sz[i]; this.dat[i * 2 + 1] = Math.min(1, u * 2.2) * (u < .4 ? .55 + Math.random() * .45 : 1); }
    for (const a of ['position', 'color', 'dat']) this.g.attributes[a].needsUpdate = true;
  }
}
const GOLD = new T.Color('#ffcf70'), RAY = new T.Color('#ffd84a'), EMBER = new T.Color('#ff7a2a'), UP = new T.Vector3(0, 1, 0), _d = new T.Vector3(), _r = new T.Quaternion(), gc = {}; export const BIG = ['giant', 'comet', 'crackle'];
function glyph(s) {
  if (gc[s]) return gc[s]; const c = document.createElement('canvas'), W = c.width = 90 * s.length + 20, H = c.height = 110, x = c.getContext('2d', { willReadFrequently: true });
  x.font = '96px "Black Han Sans","IBM Plex Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(s, W / 2, H / 2);
  const d = x.getImageData(0, 0, W, H).data, o = [], st = s.length > 2 ? 5 : 4; for (let y = 0; y < H; y += st) for (let q = 0; q < W; q += st) if (d[(y * W + q) * 4 + 3] > 120) o.push([(q - W / 2) * .085, (H / 2 - y) * .085]); return gc[s] = o;
}

// 덕담이 적힌 풍등
export class Lanterns {
  constructor(scene) { this.s = scene; this.list = []; }
  add(text, name, x, z, seed, instant) {
    const [c, tex] = canvasTex(256, 320); paper(c);
    c.fillStyle = '#7a1f12'; c.textAlign = 'center'; c.textBaseline = 'middle'; let size = 46, lines;
    for (;; size -= 3) { c.font = `700 ${size}px "IBM Plex Sans KR",sans-serif`; lines = ['']; for (const ch of text) { if (ch === '\n' || c.measureText(lines.at(-1) + ch).width > 218) lines.push(''); if (ch !== '\n') lines[lines.length - 1] += ch; } if (lines.length * size * 1.15 < 235 || size < 20) break; }
    lines.forEach((l, i) => c.fillText(l.trim(), 128, 140 + (i - (lines.length - 1) / 2) * size * 1.15)); c.font = '600 25px "IBM Plex Sans KR",sans-serif'; c.fillText(name, 128, 294);
    const m = lantern(tex, seed);
    const l = { m, seed, t: instant ? 40 : 0, x, z, tx: (seed * 2 - 1) * 15, ty: 9.5 + (seed * 7.77 % 1) * 6, tz: -15 - (seed * 3.33 % 1) * 5 }; this.s.add(m); this.list.push(l);
    if (this.list.length > 22) { const o = this.list.shift(); this.s.remove(o.m); o.m.userData.free(); }
  }
  update(dt, t) { for (const l of this.list) { l.t += dt; const u = Math.min(1, l.t / 13), e = u * u * (3 - 2 * u); l.m.position.set(l.x + (l.tx - l.x) * e + Math.sin(t * .3 + l.seed * 9) * .5, 2 + (l.ty - 2) * Math.sqrt(e) + Math.sin(t * .7 + l.seed * 20) * .25, l.z + (l.tz - l.z) * e); l.m.rotation.set(0, Math.sin(t * .4 + l.seed * 9) * .22, Math.sin(t * .8 + l.seed * 5) * .05); } }
}
function paper(c) { const g = c.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#ff9a3c'); g.addColorStop(.65, '#ffd06a'); g.addColorStop(1, '#fff3bd'); c.fillStyle = g; c.fillRect(0, 0, 256, 320); }
