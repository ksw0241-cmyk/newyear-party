// 꼬리가 길게 남는 불꽃 줄기. 궤적을 전부 셰이더가 계산해서 큰 불꽃도 가볍다.
import * as T from './vendor/three.module.min.js';
const HEAD = `attribute vec3 o,v,c;attribute vec4 a,b;uniform float now,h;varying vec3 vc;varying vec4 q;varying vec2 r;
vec3 P(float t){t=max(t,0.);float k=b.y,e=(1.-exp(-k*t))/k;return o+v*e-vec3(0.,b.z,0.)*(t-e)/k;}
float px(float z){return 2.*max(-z,.1)/(projectionMatrix[1][1]*h);}`;
export class Streaks {
  constructor(scene, n, segs = 14) {
    this.n = n; this.i = 0; this.now = 1; this.u = { now: { value: 1 }, h: { value: 800 } };
    const A = this.A = { o: 3, v: 3, c: 3, a: 4, b: 4 }; for (const k in A) { A[k] = new T.InstancedBufferAttribute(new Float32Array(n * A[k]), A[k]); A[k].setUsage(T.DynamicDrawUsage); }
    const P = [], I = []; for (let i = 0; i <= segs; i++) { const s = (i / segs) ** 1.4; P.push(s, -1, 0, s, 1, 0); if (i < segs) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const make = (pos, idx, vs, fs) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); for (const k in A) g.setAttribute(k, A[k]); g.instanceCount = n; const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, premultipliedAlpha: true, uniforms: this.u, vertexShader: HEAD + vs, fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); };
    // 꼬리: s=0 머리, s=1 끝
    make(P, I, `void main(){float t=now-a.x;if(t<0.||t>a.y){gl_Position=vec4(2.,2.,2.,1.);return;}
      float s=position.x,L=min(a.z,t),p=t-s*L;vec4 A=modelViewMatrix*vec4(P(p),1.),B=modelViewMatrix*vec4(P(p+.02),1.);vec2 d=B.xy/-B.z-A.xy/-A.z;d=length(d)<1e-6?vec2(0.,1.):normalize(d);
      float w=max(b.x*(a.w>.5&&a.w<1.5?1.+2.2*s:1.-.5*s),px(A.z)*.75);A.xy+=vec2(-d.y,d.x)*w*position.y;vc=c;q=vec4(s,t/a.y,a.w,p);r=vec2(position.y,fract(a.x*91.7+v.x*7.3+v.y*3.1));gl_Position=projectionMatrix*A;}`,
      `uniform float now;varying vec3 vc;varying vec4 q;varying vec2 r;float H(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){float s=q.x,u=q.y,st=q.z,e=1.-abs(r.x)*abs(r.x),al;vec3 k;bool dust=st>.5&&st<1.5||(st<.5&&u>.5+r.y*.4);
        if(st>2.5){k=mix(vec3(1.,.97,.8),vc,smoothstep(0.,.9,s));al=(1.-u*u)*e;}
        else if(dust){vec2 g=vec2(q.w*70.,(r.x*.5+.5)*3.),f=floor(g);float n=H(f+r.y*50.);vec2 z=fract(g)-.5;al=step(.52,n)*smoothstep(.5,.1,length(z))*(.35+.65*H(vec2(n*9.,floor(now*14.))))*pow(1.-s,.6)*2.3;k=mix(vc,vec3(1.,.95,.75),H(f.yx)*.5);if(st<.5){k=vc*vec3(.85,.5,.3);al*=.9;}}
        else if(st>1.5){float g=q.w*24.+r.y*9.,n=H(vec2(floor(g),r.y));al=smoothstep(.0,.3,fract(g))*smoothstep(1.,.6,fract(g))*(.25+.75*n)*(1.-s)*e*1.3;k=mix(vec3(1.,.9,.65),vc,smoothstep(0.,.35,s));}
        else{k=mix(vec3(1.),vc,smoothstep(0.,.05,s));k=mix(k,vc*vec3(.75,.16,.08),smoothstep(.12,.75,s));al=(1.-s)*e*1.15;}
        al*=1.-smoothstep(.62,1.,u);gl_FragColor=vec4(k*al,0.);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}`);
    // 머리: 빛나는 점
    make([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], `void main(){float t=now-a.x;if(t<0.||t>a.y||b.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec4 A=modelViewMatrix*vec4(P(t),1.);A.xy+=position.xy*max(b.w,px(A.z)*2.);vc=c;r=position.xy;q=vec4(t/a.y);gl_Position=projectionMatrix*A;}`,
      `varying vec3 vc;varying vec4 q;varying vec2 r;void main(){float d=length(r);if(d>1.)discard;float g=pow(1.-d,3.)*.55,k=smoothstep(.26,.12,d);gl_FragColor=vec4((vc*g+vec3(1.,.96,.85)*k)*(1.-smoothstep(.55,.9,q.x)),0.);gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));\n#include <colorspace_fragment>\n}`);
  }
  // style: 0 선 → 재, 1 반짝이 가루, 2 끊긴 금빛, 3 스파클라 줄기
  add(x, y, z, vx, vy, vz, c, { life = 3, trail = 1, style = 0, w = .06, drag = 1, grav = 2, head = .3, delay = 0 }) {
    const i = this.i = (this.i + 1) % this.n, { o, v, c: C, a, b } = this.A;
    o.setXYZ(i, x, y, z); v.setXYZ(i, vx, vy, vz); C.setXYZ(i, c.r, c.g, c.b); a.setXYZW(i, this.now + delay, life, trail, style); b.setXYZW(i, w, drag, grav, head); this.dirty = true;
  }
  update(dt, h) { this.now += dt; this.u.now.value = this.now; this.u.h.value = h; if (this.dirty) { for (const k in this.A) this.A[k].needsUpdate = true; this.dirty = false; } }
}
