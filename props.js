// 손에 드는 샴페인 잔과 막대 폭죽 모형
import * as T from './vendor/three.module.min.js';
import { bake, G, plainMat } from './animals.js?v=13';
const V = a => a.map(([r, y]) => new T.Vector2(r, y)), PI = Math.PI;
export const clock = { t: { value: 0 }, h: { value: 800 } };

// ── 샴페인: 투명한 잔, 아래가 진한 금빛 술, 뽀글뽀글 올라와 잔 위로 떠오르는 기포
const glassG = new T.LatheGeometry(V([[0, 0], [.15, 0], [.15, .015], [.03, .04], [.018, .07], [.018, .25], [.035, .28], [.1, .335], [.147, .43], [.16, .55], [.15, .68], [.138, .77]]), 28);
const wineG = new T.LatheGeometry(V([[0, .295], [.03, .297], [.088, .345], [.133, .435], [.146, .55], [.139, .66], [0, .66]]), 28);
{ const p = wineG.attributes.position, c = [], a = new T.Color('#ef8a14'), b = new T.Color('#ffcf52'), q = new T.Color(); for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, Math.min(1, (p.getY(i) - .295) / .33)); if (p.getY(i) > .659) q.set('#ffe9a0'); c.push(q.r, q.g, q.b); } wineG.setAttribute('color', new T.Float32BufferAttribute(c, 3)); }
const glassM = new T.MeshPhongMaterial({ color: '#ffffff', transparent: true, opacity: .15, specular: '#ffffff', shininess: 110, side: T.DoubleSide, depthWrite: false });
const wineM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .93 });
const trimG = bake([[new T.TorusGeometry(.139, .0065, 6, 28).rotateX(PI / 2), '#fff6da', [0, .77, 0], 1], [new T.TorusGeometry(.148, .007, 6, 28).rotateX(PI / 2), '#ffd98a', [0, .01, 0], 1],
  [G.sph, '#f0435a', [.15, .775, .02], [.062, .078, .062], [0, 0, -.5]], [G.cone, '#5fbf5a', [.188, .838, .02], [.05, .035, .05], [0, 0, -.5]], ...[[.2, .77, .045], [.175, .745, .07], [.165, .8, .07]].map(p => [G.sph, '#ffe9a8', p, .008])]);
const NB = 30, bubG = new T.BufferGeometry(); { const s = [], p = []; for (let i = 0; i < NB; i++) { s.push(i * 2.4, Math.sqrt((i * .618) % 1), (i * .377) % 1, i < 15 ? 0 : i < 23 ? 1 : 2); p.push(0, .5, 0); } bubG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bubG.setAttribute('sd', new T.Float32BufferAttribute(s, 4)); }
const bubM = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: clock,
  vertexShader: `attribute vec4 sd;uniform float t,h;varying float al;void main(){vec3 p;float s,u=fract(t*(sd.w<.5?.62:.3)*(.75+.5*sd.y)+sd.z);
    if(sd.w<.5){float y=mix(.33,.655,u),R=mix(.05,.125,smoothstep(0.,.45,u));p=vec3(cos(sd.x)*R*sd.y,y,sin(sd.x)*R*sd.y);p.x+=sin(t*7.+sd.x*5.)*.006;s=mix(.01,.021,u);al=smoothstep(0.,.1,u);}
    else if(sd.w<1.5){p=vec3(cos(sd.x+t*.3)*.118,.664+sin(t*5.+sd.x)*.004,sin(sd.x+t*.3)*.118);s=.021+.006*sin(t*4.+sd.x*3.);al=1.;}
    else{p=vec3(cos(sd.x)*.07+sin(t*2.3+sd.x*4.)*.06*u,.68+u*.62,sin(sd.x)*.07+cos(t*1.9+sd.x)*.05*u);s=mix(.018,.05,u)*(1.+.8*smoothstep(.93,1.,u));al=smoothstep(0.,.08,u)*(1.-smoothstep(.93,1.,u));}
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(2.,s*length(modelMatrix[1].xyz)*h*projectionMatrix[1][1]/-v.z);}`,
  fragmentShader: `varying float al;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);if(d>1.)discard;float rim=smoothstep(.55,.92,d)*smoothstep(1.,.93,d),hi=smoothstep(.3,.12,length(p-vec2(-.35,-.38)));gl_FragColor=vec4(1.,.985,.92,al*max(.22,max(rim*.95,hi)));gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}` });
export function champagne() {
  const g = new T.Group(), add = (o, r) => { o.renderOrder = r; g.add(o); }; add(new T.Mesh(wineG, wineM), 1); const b = new T.Points(bubG, bubM); b.frustumCulled = false; add(b, 2); add(new T.Mesh(glassG, glassM), 3); add(new T.Mesh(trimG, plainMat), 0); return g;
}

// ── 막대 폭죽: 빨간 고깔, 빨강·하양 사선 몸통, 밧줄, 나무 막대, 꼬인 심지
const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff6f0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e0262b'; for (let i = -3; i < 6; i++) { const a = i * 85.34; x.beginPath(); x.moveTo(a, 256); x.lineTo(a + 43, 256); x.lineTo(a + 43 + 171, 0); x.lineTo(a + 171, 0); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return t; })();
const bodyG = new T.CylinderGeometry(.2, .2, .66, 28), bodyM = new T.MeshPhongMaterial({ map: tex, specular: '#777777', shininess: 50 });
const partsG = bake([[new T.LatheGeometry(V([[0, 0], [.27, 0], [.3, .02], [.295, .05], [.04, .42], [.015, .44], [0, .445]]), 28), '#e0262b', [0, .32, 0], 1], [G.cyl, '#b81d24', [0, -.335, 0], [.2, .02, .2]],
  ...[-.05, -.005].map(y => [new T.TorusGeometry(.212, .024, 8, 28).rotateX(PI / 2), '#e9edf2', [0, y, 0], 1]), [new T.TorusGeometry(.055, .02, 8, 14).rotateX(PI / 2), '#e9edf2', [0, -.028, .25], 1], [G.cyl, '#f0a030', [0, -.38, .25], [.032, .95, .032]],
  ...[0, 1, 2, 3, 4].map(i => [G.sph, i % 2 ? '#d98a1f' : '#f5ad3c', [Math.sin(i * 1.5) * .018, -.37 - i * .04, -.02], [.034, .03, .034], [0, 0, .5]])]);
export function rocket() { const g = new T.Group(); for (const [a, m] of [[bodyG, bodyM], [partsG, plainMat]]) { const o = new T.Mesh(a, m); o.castShadow = true; g.add(o); } return g; }

// ── 풍등: 종이 안쪽에서 불빛이 아른거리고, 아래로 작은 불꽃이 보인다
const LG = new T.CylinderGeometry(1.15, .85, 2.6, 4, 1, true).rotateY(PI / 4); { const uv = LG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4); }
const FLICK = `float fl(float s){return .5+.5*(sin(t*9.+s*17.)*.45+sin(t*14.3+s*41.)*.3+sin(t*23.7+s*7.)*.25);}`;
const flameG = new T.PlaneGeometry(2, 2);
export function lantern(tex, seed) {
  const g = new T.Group(), u = { map: { value: tex }, seed: { value: seed }, t: clock.t };
  const paper = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float t,seed;varying vec2 q;${FLICK}void main(){vec2 p=vec2(fract(q.x)-.5+sin(t*3.1+seed*9.+q.y*3.)*.07,q.y-.16);float f=fl(seed),g=exp(-dot(p*vec2(2.,1.35),p*vec2(2.,1.35))*(5.2-2.2*f));vec3 c=texture2D(map,vec2(fract(q.x),q.y)).rgb;c=c*(.55+.7*g*(.7+.5*f))+vec3(1.,.55,.14)*g*(.16+.24*f);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
  const flame = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: u, vertexShader: 'varying vec2 q;void main(){q=position.xy;float s=length(modelMatrix[1].xyz);vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*s*2.1;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float t,seed;varying vec2 q;${FLICK}void main(){float f=fl(seed);vec2 p=q*2.1;p.y+=.42;p.x+=sin(t*8.+seed*20.+p.y*5.)*.09*max(p.y,0.);float y=p.y/(.95+.3*f),w=.27*sqrt(max(y,0.))*(1.-y)*2.1,a=step(0.,y)*step(y,1.)*smoothstep(w,w*.55,abs(p.x));vec3 c=mix(vec3(1.,.98,.78),vec3(1.,.42,.06),smoothstep(.15,.95,y+abs(p.x)*1.6));float h=exp(-dot(q,q)*4.5)*(.26+.2*f)*smoothstep(1.,.6,length(q));gl_FragColor=vec4(c*a+vec3(1.,.55,.18)*h*(1.-a),a);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}` });
  g.add(new T.Mesh(LG, paper)); const m = new T.Mesh(flameG, flame); m.position.y = -1.22; m.renderOrder = 4; m.frustumCulled = false; g.add(m); g.userData.free = () => { paper.dispose(); flame.dispose(); tex.dispose(); }; return g;
}
