// 배경 화질: 빛 번짐(블룸), 필름 색감(ACES), 비네트, 바닥에 깔리는 안개, 젖은 바닥 반사, 알전구 빛무리
import * as T from './vendor/three.module.min.js';

// 안개: 멀수록 짙고, 땅 가까이는 노을빛으로 더 뿌옇다
T.ShaderChunk.fog_pars_vertex += '\n#ifdef USE_FOG\nvarying float vFogY;\n#endif\n';
T.ShaderChunk.fog_vertex += '\n#ifdef USE_FOG\nvFogY=(transpose(mat3(viewMatrix))*mvPosition.xyz).y+cameraPosition.y;\n#endif\n';
T.ShaderChunk.fog_pars_fragment += '\n#ifdef USE_FOG\nvarying float vFogY;\n#endif\n';
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fogF=smoothstep(fogNear,fogFar,vFogDepth);
  fogF=max(fogF,(1.-exp(-max(0.,vFogDepth-16.)*.017))*exp(-max(vFogY,0.)*.055)*.5);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.17,.085,.24),fogColor,smoothstep(0.,42.,vFogY)),fogF);
  gl_FragColor.rgb*=mix(vec3(.84,.99,1.2),vec3(.94,1.,1.07),smoothstep(.1,.9,dot(gl_FragColor.rgb,vec3(.21,.72,.07)))); // 건물·바닥·동물만 맑게. 불꽃과 전구는 제 색 그대로
#endif`;

// 광장과 골목을 한 번 찍어 두고 젖은 바닥에 비춘다. 상자 안 위치에 맞춰 반사 방향을 바로잡는다
const NOISE = 'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(41.3,289.1)),dot(i+vec2(1.,0.),vec2(41.3,289.1)),dot(i+vec2(0.,1.),vec2(41.3,289.1)),dot(i+1.,vec2(41.3,289.1))))*4375.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}';
export function wet(mat, probe, amt = 1) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { wenv: probe.tex, wc: { value: probe.pos }, w0: { value: probe.min }, w1: { value: probe.max } });
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vW;uniform samplerCube wenv;uniform vec3 wc,w0,w1;${NOISE}\n` + s.fragmentShader.replace('#include <envmap_fragment>', `{
      float pud=smoothstep(.5,.68,n2(vW.xz*.17)*.7+n2(vW.xz*.55+9.)*.3);vec3 vd=normalize(vW-cameraPosition),wn=normalize(mix(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.),.55+pud*.42));
      vec3 r=reflect(vd,wn);r.y=max(abs(r.y),.02);vec3 m=max((w1-vW)/r,(w0-vW)/r);vec3 dir=vW+r*min(min(m.x,m.y),m.z)-wc;
      vec3 e=min(textureLod(wenv,dir,mix(3.2,.8,pud)).rgb,vec3(3.));float f=pow(1.-max(dot(-vd,wn),0.),4.);
      outgoingLight*=1.-pud*.42;outgoingLight+=e*mix(.1,.5,pud)*(.18+f)*${amt.toFixed(2)};}`);
  };
  return mat;
}
export const probe = (pos, min, max) => ({ pos: new T.Vector3(...pos), min: new T.Vector3(...min), max: new T.Vector3(...max), tex: { value: null } });
export function capture(renderer, scene, p, size) {
  if (p.hide) p.hide.visible = false;
  const rt = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), c = new T.CubeCamera(.5, 400, rt); c.position.copy(p.pos); scene.add(c); c.update(renderer, scene); scene.remove(c); p.tex.value = rt.texture; if (p.hide) p.hide.visible = true;
}

export const mirrorBall = p => new T.ShaderMaterial({ uniforms: { env: p.tex },
  vertexShader: 'varying vec3 o,w;varying mat3 m;void main(){o=position;m=mat3(modelMatrix);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `uniform samplerCube env;varying vec3 o,w;varying mat3 m;const float PI=3.14159265,ROWS=18.;
    float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
    void main(){vec3 p=normalize(o);float px=length(fwidth(p)),la=asin(clamp(p.y,-1.,1.))/PI+.5,row=min(floor(la*ROWS),ROWS-1.),lc=((row+.5)/ROWS-.5)*PI,n=ROWS*2.,lo=atan(p.z,p.x)/(2.*PI)+.5,col=min(floor(lo*n),n-1.);
      vec2 f=vec2(fract(lo*n),fract(la*ROWS)),size=vec2(2.*PI*cos(lc)/n,PI/ROWS),d=min(f,1.-f)*size;float edge=min(d.x/max(.35,cos(lc)),d.y),line=smoothstep(.005,.005+max(px,.004),edge);
      float a=((col+.5)/n-.5)*2.*PI;vec2 id=vec2(col,row);vec3 c=vec3(cos(lc)*cos(a),sin(lc),cos(lc)*sin(a)),j=vec3(h1(id),h1(id+7.),h1(id+13.))-.5;
      vec3 N=normalize(m*normalize(c+j*.035)),V=normalize(w-cameraPosition),R=reflect(V,N);
      vec3 e=min(textureLod(env,R,1.).rgb,vec3(4.));float l=dot(e,vec3(.3,.5,.2));e=mix(vec3(l),e,.62)*1.7;
      vec3 vr=(viewMatrix*vec4(R,0.)).xyz;float key=smoothstep(.62,.93,dot(vr,normalize(vec3(-.55,.62,.56)))),fill=smoothstep(.1,-.55,R.y)*(.75+.25*vr.z),rim=pow(1.-max(dot(-V,N),0.),3.);
      vec3 k=e+vec3(.82,.92,1.)*(key*2.4+fill*.34+rim*.22+.025);k*=.86+.28*h1(id+3.);
      vec3 grout=vec3(.012,.012,.02)+vec3(.7,.8,1.)*pow(max(dot((viewMatrix*vec4(normalize(m*p),0.)).xyz,normalize(vec3(-.2,.72,.66))),0.),14.)*.5;
      gl_FragColor=vec4(mix(grout,k,line),1.);
      #include <colorspace_fragment>
    }` });

// 건물: 틈과 처마 밑은 어둡게, 길가는 가게 불빛을 받아 따뜻하게, 꼭대기는 밤하늘 쪽으로 식힌다
export function streetLit(mat) {
  mat.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      diffuseColor.rgb*=mix(vec3(.88,.84,.88),vec3(.42,.38,.66),smoothstep(8.,52.,vW.y))*mix(.62,1.,smoothstep(0.,3.4,vW.y));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.46,.18)*exp(-max(vW.y-1.,0.)*.13)*.55;`);
  };
  return mat;
}

// 알전구 둘레의 빛무리와 전선. 이웃한 전구끼리만 잇는다
const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.18, 'rgba(255,255,255,.38)'); g.addColorStop(.5, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export function festoon(scene, pts, color, size) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
  const m = new T.PointsMaterial({ color, size, map: haloTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: .75 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', 'gl_PointSize*=smoothstep(2.,9.,-mvPosition.z);\n#include <fog_vertex>'); };
  const p = new T.Points(g, m); p.renderOrder = 4; scene.add(p);
  const L = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.9) L.push(a[0], a[1] + .13, a[2], b[0], b[1] + .13, b[2]); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(L, 3)); scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#2a1a2c' })));
}

// 화면 후처리. 지원하지 않거나 느린 기기는 바로 그린다
export class Post {
  constructor(renderer, phone) {
    this.r = renderer; const x = renderer.extensions; this.on = !!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float'));
    const o = { type: T.HalfFloatType, depthBuffer: false }; this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: phone ? 2 : 4 }); this.N = phone ? 4 : 5; this.div = phone ? 4 : 2; this.mips = Array.from({ length: this.N }, () => new T.WebGLRenderTarget(4, 4, o));
    const M = (u, f, add) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? T.AdditiveBlending : T.NoBlending, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D a;uniform vec2 px;' + f });
    const U = () => ({ a: { value: null }, px: { value: new T.Vector2() } });
    this.bright = M(U(), 'void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(a,v+o*px).rgb,vec3(12.));c+=s/(1.+max(s.r,max(s.g,s.b))*.25);}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.5,l),1.);}');
    this.down = M(U(), 'void main(){vec3 c=texture2D(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=texture2D(a,v+o*px).rgb;}gl_FragColor=vec4(c/8.,1.);}');
    this.up = M(U(), 'void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=texture2D(a,v+o*px).rgb*2.;}c+=texture2D(a,v+vec2(px.x*2.,0.)).rgb+texture2D(a,v-vec2(px.x*2.,0.)).rgb+texture2D(a,v+vec2(0.,px.y*2.)).rgb+texture2D(a,v-vec2(0.,px.y*2.)).rgb;gl_FragColor=vec4(c/12.,1.);}', true);
    this.mix = M({ ...U(), b: { value: null }, t: { value: 0 }, expo: { value: 1.12 }, bloom: { value: .2 } }, `uniform sampler2D b;uniform float t,expo,bloom;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec4 s=texture2D(a,v);vec3 c=s.rgb+texture2D(b,v).rgb*bloom;vec2 q=v-.5;c*=expo*(1.-dot(q,q)*.75);c*=.82;float L=max(c.r,max(c.g,c.b))+1e-5;c=mix(aces(c),c/L*aces(vec3(L)),.68);
        float l=dot(c,vec3(.21,.72,.07));c=mix(vec3(l),c,1.1);c=mix(c,c*c*(3.-2.*c),.35);c=mix(c,c*vec3(1.04,.98,1.06),1.-smoothstep(0.,.35,l));
        c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)/160.*s.a;gl_FragColor=vec4(c,clamp(s.a,0.,1.));}`);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.mix); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); this.cam = new T.Camera(); this.z = new T.Vector2();
  }
  size() { this.r.getDrawingBufferSize(this.z); const { x, y } = this.z; if (this.w === x && this.h === y) return; this.w = x; this.h = y; this.main.setSize(x, y); this.mips.forEach((m, i) => m.setSize(Math.max(2, x / this.div >> i), Math.max(2, y / this.div >> i))); }
  pass(m, src, dst) { m.uniforms.a.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); this.q.material = m; this.r.setRenderTarget(dst); this.r.render(this.s, this.cam); }
  render(scene, camera, t) {
    const r = this.r; if (!this.on) return r.render(scene, camera);
    this.size(); r.setRenderTarget(this.main); r.clear(); r.render(scene, camera); const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
    this.pass(this.bright, this.main, this.mips[0]); for (let i = 1; i < this.N; i++) this.pass(this.down, this.mips[i - 1], this.mips[i]); for (let i = this.N - 1; i > 0; i--) this.pass(this.up, this.mips[i], this.mips[i - 1]);
    this.mix.uniforms.b.value = this.mips[0].texture; this.mix.uniforms.t.value = t % 10; this.pass(this.mix, this.main, null); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
}
