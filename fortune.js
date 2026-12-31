// 점집: 고양이 도사의 천막과 새해 운세
import * as T from './vendor/three.module.min.js';
import { bake, G, plainMat, Animal } from './animals.js?v=13';
import { board, PLAZA } from './food.js?v=13';
const { sph, cone, cyl, box } = G, PI = Math.PI, pick = a => a[Math.floor(Math.random() * a.length)];
export const SEER = { id: 'seer', name: '점집', use: '점 보기', x: -25.2, z: PLAZA.z + 3, r: 3.4, at: [-28.6, PLAZA.z + 3] };
export const HELLO = ['어서 와. 올 줄 알았다', '복채는 첫 판만 공짜다냥', '너 얼굴에 2027이라고 써 있다', '카드가 너를 부른다냥'];
export const AFTER = { 대길: ['이런 점괘 처음 본다냥', '나도 좀 데려가라냥'], 길: ['괜찮네. 진짜 괜찮아'], 중길: ['나쁘지 않다냥'], 소길: ['작아도 복은 복이다냥'], 평: ['무난한 게 제일 어렵다냥'], 대박: ['천막 접고 너 따라간다냥', '복채 두 배로 받을걸'] };

const GRADES = [['대박', 1], ['대길', 3], ['길', 4], ['중길', 4], ['소길', 3], ['평', 2]];
const HEAD = {
  대박: ['우주가 네 편이라 다른 사람들이 서운해한다', '넘어져도 돈 위로 넘어진다'],
  대길: ['미뤄둔 일이 저절로 풀린다. 진짜로', '하는 말마다 씨가 된다. 말조심', '올해의 주인공 자리가 비어 있다. 앉아라'],
  길: ['버틴 만큼 돌려받는 해다', '우연히 들어간 가게가 맛집이다', '귀인이 온다. 이미 단톡방에 있다'],
  중길: ['상반기는 준비 운동, 하반기에 달린다', '천천히 가는데 이상하게 먼저 도착한다', '고민하던 그거, 해도 된다'],
  소길: ['작은 복이 자주 온다. 주머니를 비워둬라', '큰 한 방은 없어도 매일 하나씩 웃는다', '늦게 풀리는 대신 오래 간다'],
  평: ['아무 일 없는 하루가 제일 큰 복이다', '욕심만 줄이면 다 잘 풀린다', '허리만 잘 챙기면 무탈하다'],
};
const LINES = {
  재물: ['패딩 주머니에서 만 원 나온다', '새는 구독료부터 막아라', '들어온 돈이 드디어 하루 이상 머문다', '배달비만 아껴도 부자 된다', '로또는 재미로만. 월급이 진짜다', '3월에 뜻밖의 돈이 들어온다'],
  사랑: ['읽씹한 사람이 후회한다', '웃길 때 제일 매력 있다', '먼저 연락하면 반은 성공이다', '가까운 데 있다. 고개를 돌려라', '전 애인 꿈은 개꿈이다', '올해는 네가 고르는 쪽이다'],
  일: ['칼퇴운이 강하다', '회의가 취소되는 기운이 있다', '네 공을 누가 드디어 알아본다', '벌여둔 일이 하나씩 끝난다', '말 한마디로 일이 반으로 준다', '여름에 좋은 제안이 온다'],
  몸: ['허리는 돌릴수록 좋아진다', '물만 잘 마셔도 피부가 산다', '계단이 너를 기다린다', '잠이 보약이다. 폰 내려놔라', '운동 등록보다 출석이 중요하다', '야식은 이틀에 한 번만'],
};
const LUCKY = ['붕어빵 꼬리', '짝 안 맞는 양말', '친구가 두고 간 우산', '오래된 영수증', '귤 두 개', '초록색 라이터', '편의점 스티커', '고양이 털 한 올', '냉장고 자석', '병뚜껑'], WHEN = ['새벽 두 시', '점심 먹고 바로', '비 오는 화요일', '월급날 아침', '금요일 여섯 시', '첫눈 오는 날'];
export function tell() {
  let n = Math.random() * GRADES.reduce((a, g) => a + g[1], 0), i = 0; while ((n -= GRADES[i][1]) > 0) i++; const g = GRADES[i][0], base = 5 - i * .55;
  return { g, head: pick(HEAD[g]), rows: Object.entries(LINES).map(([k, v]) => [k, Math.max(1, Math.min(5, Math.round(base + (Math.random() - .6) * 2.4))), pick(v)]), item: pick(LUCKY), when: pick(WHEN) };
}

export function buildSeer(scene, collide) {
  const g = new T.Group(), [X, Z] = SEER.at; g.position.set(X, 0, Z); g.rotation.y = PI / 2; scene.add(g); collide.push([X, Z, 2.5]);
  const A = '#5b2a86', B = '#f2c14e', cloth = [], solid = [], N = 14;
  // 천막: 뒤와 옆만 두른 벽, 뾰족한 지붕, 지붕 끝 술 장식
  for (let i = 0; i < N; i++) { const a = i / N * PI * 2, c = i % 2 ? A : '#7d3fae', x = Math.sin(a), z = Math.cos(a); if (z < .55) cloth.push([box, c, [x * 2.75, 1.6, z * 2.75], [1.26, 3.2, .07], [0, a, 0]]); cloth.push([sph, i % 2 ? B : '#ff7eb0', [x * 3.06, 3.12, z * 3.06], [.3, .24, .12], [0, a, 0]]); }
  const cap = (r0, r1, y, h, c0, c1) => { for (let i = 0; i < N; i++) cloth.push([new T.CylinderGeometry(r1, r0, h, 4, 1, true, (i - .5) / N * PI * 2, PI * 2 / N), i % 2 ? c0 : c1, [0, y, 0], 1]); };
  cap(3.1, 1.25, 3.75, 1.1, A, '#7d3fae'); cap(1.25, .06, 4.95, 1.3, A, '#7d3fae'); cloth.push([sph, B, [0, 5.72, 0], .2]);
  for (const s of [-1, 1]) solid.push([cyl, '#8a5a55', [s * 1.75, 1.6, 2.2], [.07, 3.2, .07]]);
  solid.push([cyl, '#8c1f3f', [0, .5, 1.15], [1.12, 1, .8]], [cyl, B, [0, 1.01, 1.15], [1.16, .06, .84]], [cyl, '#6b1631', [0, 1.05, 1.15], [1.04, .03, .74]], [cyl, B, [0, 1.12, 1.15], [.24, .12, .24]]);
  for (const [x, r] of [[-.62, .3], [-.78, -.1], [.66, -.25]]) solid.push([box, '#fff3d6', [x, 1.085 + Math.abs(r) * .03, 1.35], [.24, .02, .36], [0, r, 0]], [box, '#c92a20', [x, 1.097 + Math.abs(r) * .03, 1.35], [.17, .012, .28], [0, r, 0]]);
  for (const x of [-.95, .95]) solid.push([cyl, '#fff3d6', [x, 1.2, .95], [.06, .3, .06]]);
  const cm = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, specular: '#3a2050', shininess: 12, emissive: '#5a2a80', emissiveIntensity: .22 }), tent = new T.Mesh(bake(cloth), cm), body = new T.Mesh(bake(solid), plainMat); tent.castShadow = body.castShadow = body.receiveShadow = true; g.add(tent, body);
  const orb = new T.Mesh(new T.SphereGeometry(.34, 32, 24), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v,o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;o=position;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n,v,o;uniform float t;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-max(dot(N,V),0.),2.2),s=sin(o.x*13.+t*1.3+sin(o.y*11.-t))*sin(o.y*12.-t*.9+sin(o.z*9.+t));vec3 c=mix(vec3(.16,.03,.42),vec3(.9,.2,.75),.5+.5*s);c=mix(c,vec3(.45,.95,1.4),f);c+=vec3(1.3)*pow(max(dot(N,normalize(vec3(-.4,.7,.6))),0.),60.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); orb.position.set(0, 1.46, 1.15); g.add(orb);
  const flames = [-.95, .95].map(x => { const m = new T.Mesh(new T.SphereGeometry(.055, 10, 8), new T.MeshBasicMaterial({ color: new T.Color('#ffb648').multiplyScalar(2.4), fog: false })); m.position.set(x, 1.43, .95); g.add(m); return m; });
  const sign = board('점집', 2.1, .95, '#5b2a86', '#ffd86b', 92); sign.position.set(0, 3.72, 2.95); g.add(sign);
  const light = new T.PointLight('#c07bff', 26, 11, 1.5); light.position.set(0, 2.6, 1.6); g.add(light);
  const cat = new Animal('cat', { seed: .62 }); cat.root.position.set(0, .28, -.1); g.add(cat.root); // 도사
  cat.head.add(new T.Mesh(bake([[sph, '#6b2fa0', [0, .68, -.02], [.3, .16, .3]], [sph, '#8a4cc4', [0, .8, -.03], [.2, .13, .2]], [sph, B, [0, .71, .27], [.055, .07, .035]], [cone, '#ff7eb0', [0, .93, .02], [.045, .2, .045]]]), plainMat));
  return { cat, wave: 0, update(dt, t, beat, me, cam, mode, crazy) {
    const far = Math.hypot(me.x - X, me.z - Z) > 46; cat.root.visible = !far; if (far) return; this.wave = Math.max(0, this.wave - dt); orb.material.uniforms.t.value = t; orb.position.y = 1.46 + Math.sin(t * 1.6) * .02; flames.forEach((f, i) => f.scale.set(1, 1.5 + Math.sin(t * 11 + i * 2) * .3, 1)); light.intensity = 24 + Math.sin(t * 2.3) * 4;
    cat.update(dt, t, beat, { mode, crazy, raise: Math.min(1, this.wave * 2) * .95 }); const o = Math.hypot(cam.x - X, cam.z - Z) < 4.6 ? .12 : 1; cm.opacity += (o - cm.opacity) * Math.min(1, dt * 9); cm.depthWrite = cm.opacity > .9; sign.visible = cm.opacity > .5;
  } };
}
