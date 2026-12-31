// 꾸미기: 모자, 안경, 목도리 색. 머리에 붙어서 같이 움직인다
import * as T from './vendor/three.module.min.js';
import { bake, G, plainMat, KINDS } from './animals.js?v=13';
export const HATS = ['없음', '왕관', '고깔모자', '갓', '꽃', '새싹'], EYES = ['없음', '선글라스', '하트 안경', '동글 안경'], HUES = [0, 28, 50, 130, 175, 215, 275, 325];
const PI = Math.PI, { sph, cone, cyl, box } = G, tube = (r0, r1, h) => new T.CylinderGeometry(r0, r1, h, 26, 1, true);
const petals = [0, 1, 2, 3, 4].map(i => [sph, '#ff6f9f', [Math.cos(i * 1.257) * .1, Math.sin(i * 1.257) * .1, 0], [.075, .075, .04]]);
const crown = () => { const p = [[new T.CylinderGeometry(.25, .23, .13, 26), '#ffc928', [0, .065, 0], 1]]; for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = Math.sin(a) * .225, z = Math.cos(a) * .225; p.push([cone, '#ffc928', [x, .19, z], [.085, .17, .035], [0, a, 0]], [sph, i % 2 ? '#35b6e8' : '#e3242b', [x, .285, z], .034]); } return p; };
const HAT = [null, crown,
  () => [[cone, '#ff4d8d', [0, .23, 0], [.19, .46, .19]], ...[[.09, .16], [.2, .115], [.31, .07]].map(([y, r]) => [cyl, '#ffd21f', [0, y, 0], [r, .035, r]]), [sph, '#ffffff', [0, .47, 0], .065]],
  () => [[cyl, '#17121c', [0, .015, 0], [.56, .022, .56]], [new T.CylinderGeometry(.19, .235, .3, 26), '#17121c', [0, .17, 0], 1], [cyl, '#6b5a78', [0, .05, 0], [.24, .035, .24]]],
  () => [...petals, [sph, '#ffd21f', [0, 0, .025], [.06, .06, .045]]],
  () => [[cyl, '#4f9a35', [0, .09, 0], [.018, .2, .018]], [sph, '#7ccf45', [-.1, .21, 0], [.115, .035, .065], [0, 0, -.45]], [sph, '#7ccf45', [.1, .21, 0], [.115, .035, .065], [0, 0, .45]]],
];
const heart = (() => { const s = new T.Shape(); s.moveTo(0, -.19); s.bezierCurveTo(-.3, .02, -.2, .2, -.09, .19); s.bezierCurveTo(-.03, .185, 0, .14, 0, .11); s.bezierCurveTo(0, .14, .03, .185, .09, .19); s.bezierCurveTo(.2, .2, .3, .02, 0, -.19); return new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false, curveSegments: 14 }); })();
const arms = (c, x, z) => [-1, 1].map(s => [box, c, [s * x, .02, z - .2], [.025, .035, .4]]);
const EYE = [null, null,
  ex => [[heart, '#ff2e63', [-ex, 0, .15], 1], [heart, '#ff2e63', [ex, 0, .15], 1], [box, '#ff2e63', [0, .05, .165], [.1, .03, .03]], ...arms('#ff2e63', ex + .2, .15)],
  ex => { const r = new T.TorusGeometry(.2, .02, 8, 32); return [[r, '#2a1a1c', [-ex - .015, 0, .07], 1], [r, '#2a1a1c', [ex + .015, 0, .07], 1], ...arms('#2a1a1c', ex + .215, .07)]; },
];
const cache = {}, geo = (k, f) => cache[k] ||= bake(f());
// 모자를 얹을 자리: 동물마다 머리 모양이 다르다 [높이, 앞뒤, 크기]
const TOP = k => k.eyesUp ? [.83, .06, 1] : k.wool ? [.79, .02, 1] : k.ear === 'long' ? [.62, .1, .9] : [.635, .0, 1];
export function dress(a, hat, eye, hue) {
  a.acc?.removeFromParent(); const g = a.acc = new T.Group(), k = KINDS[a.kind]; a.head.add(g);
  const put = (gm, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(gm, plainMat); m.castShadow = true; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s); g.add(m); };
  if (HAT[hat]) { const [y, z, s] = TOP(k), gm = geo('h' + hat, HAT[hat]); if (hat === 4) put(gm, k.eyesUp ? -.385 : -.3, k.eyesUp ? .4 : .56, k.eyesUp ? .16 : .2, k.eyesUp ? 1 : 1.15, -.35, -.75, 0); else put(gm, 0, y, z, s, hat === 3 ? .04 : -.05, 0, hat === 2 ? -.12 : 0); }
  a.shades.visible = eye === 1; if (EYE[eye]) put(geo('e' + eye + a.ex, () => EYE[eye](a.ex)), 0, a.ey, a.eyes.position.z);
  for (const m of a.torso.children) if (m.material?.isMeshLambertMaterial) m.material.color.setHSL(hue / 360, .85, .55);
}
