// 먹자골목 끝의 1등 상품: 금빛 단상 위의 붉은 양. 엽전 300냥을 모으면 이 모습으로 변신한다
import * as T from './vendor/three.module.min.js';
import { bake, G, plainMat, Animal } from './animals.js?v=13';
import { board } from './food.js?v=13';
const { sph, cyl } = G, PI = Math.PI, X = 0, Z = 118.8;
export const PRIZE = { id: 'prize', name: '붉은 양', use: '붉은 양 구경하기', x: X, z: 113.4, r: 4.2 };
export function buildPrize(scene, collide) {
  const g = new T.Group(); g.position.set(X, 0, Z); g.rotation.y = PI; scene.add(g); collide.push([X, Z, 3.2]);
  const GOLD = '#ffc83a', DEEP = '#d9951c', P = [], add = (...p) => P.push(p);
  // 세 단짜리 단상
  for (const [r, h, y, c] of [[3.1, .5, .25, '#b3161c'], [2.45, .45, .72, '#fff0cf'], [1.8, .4, 1.14, '#d9261c']]) add(cyl, c, [0, y, 0], [r, h, r]), add(cyl, GOLD, [0, y + h / 2, 0], [r + .06, .08, r + .06]);
  // 쌓인 엽전 더미와 벨벳 줄
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, a = i * 2.4, r = Math.sqrt((i % 45) / 45) * 1.05; add(cyl, i % 3 ? GOLD : DEEP, [s * 3.9 + Math.cos(a) * r, .05 + (1.05 - r) * .75 * ((i * .37) % 1), .7 + Math.sin(a) * r], [.21, .05, .21], [Math.sin(i) * .5, 0, Math.cos(i * 1.7) * .5]); }
  for (const s of [-1, 1]) { for (const [x, z] of [[2.2, 3.3], [4.6, 2.5]]) add(cyl, GOLD, [s * x, .55, z], [.06, 1.1, .06]), add(sph, GOLD, [s * x, 1.15, z], .12), add(cyl, DEEP, [s * x, .04, z], [.26, .08, .26]); for (let i = 0; i <= 14; i++) { const u = i / 14; add(sph, '#c3121f', [s * (2.2 + u * 2.4), 1 - Math.sin(u * PI) * .3, 3.3 - u * .8], [.12, .06, .07]); } }
  const body = new T.Mesh(bake(P), plainMat); body.castShadow = body.receiveShadow = true; g.add(body);
  // 햇살 무늬 뒷판
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); for (let i = 0; i < 28; i++) { x.fillStyle = i % 2 ? '#3b1a5e' : '#54277f'; x.beginPath(); x.moveTo(256, 256); x.arc(256, 256, 256, i / 28 * PI * 2, (i + 1.02) / 28 * PI * 2); x.fill(); }
  x.lineWidth = 26; x.strokeStyle = '#ffc83a'; x.beginPath(); x.arc(256, 256, 243, 0, 7); x.stroke(); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
  const sun = new T.Mesh(new T.CircleGeometry(4.5, 64), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, fog: false, color: '#ffffff' })); sun.position.set(0, 4.9, -2.3); g.add(sun);
  // 번갈아 깜빡이는 전구
  const lamp = [0, 1].map(k => { const m = new T.Mesh(bake(Array.from({ length: 20 }, (_, i) => { const a = (i * 2 + k) / 40 * PI * 2; return [sph, '#ffffff', [Math.cos(a) * 4.27, 4.9 + Math.sin(a) * 4.27, -2.2], .13]; })), new T.MeshBasicMaterial({ fog: false })); g.add(m); return m; });
  // 위에서 내려오는 빛줄기
  const beamMat = new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), beams = [-1, 1].map(s => { const m = new T.Mesh(new T.ConeGeometry(2.1, 10, 28, 1, true).translate(0, -5, 0), beamMat); m.position.set(s * 4.4, 10.6, -1.7); m.rotation.z = -s * .42; g.add(m); return m; });
  const sign = board('붉은 양 (300냥)', 4.7, 1.02, '#fff3d6', '#c3121f', 88); sign.position.set(0, 9.55, -1.9); g.add(sign);
  const sheep = new Animal('redsheep', { scarf: 46, seed: .37 }); sheep.root.scale.setScalar(2.3); sheep.root.position.y = 1.38; g.add(sheep.root); sheep.root.updateWorldMatrix(true, true);
  return { x: X, z: Z, hop: 0, update(dt, t, beat, me, cam, mode, crazy) {
    const dx = cam.x - me.x, dz = cam.z - me.z, u = Math.max(0, Math.min(1, ((X - me.x) * dx + (Z - me.z) * dz) / (dx * dx + dz * dz || 1))), block = u > .22 && Math.hypot(me.x + dx * u - X, me.z + dz * u - Z) < 4.6; // 카메라와 나 사이를 가리면 잠깐 비켜준다. 앞에 붙어 서 있을 때는 그대로 둔다
    g.visible = !block && me.z > 34; if (!g.visible) return; this.hop = Math.max(0, this.hop - dt);
    const on = Math.floor(t * 3) % 2; lamp.forEach((m, i) => m.material.color.setStyle('#ffe9a8').multiplyScalar(i === on ? 2.2 : .55)); sun.rotation.z = t * .12; beams.forEach((m, i) => { m.rotation.x = Math.sin(t * .9 + i * 2) * .12; });
    sheep.root.rotation.y = Math.sin(t * .7) * .4; sheep.update(dt, t, beat, { mode: this.hop > 0 ? 'jump' : mode, since: .3, raise: this.hop > 0 ? 1 : 0, crazy });
  } };
}
