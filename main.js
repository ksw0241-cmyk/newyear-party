import * as T from './vendor/three.module.min.js';
import { champagne } from './props.js?v=13';
import { FOODS, FOOD_IDS, foodGeo, confine, PLAZA, SH } from './food.js?v=13';
import { Animal, KINDS, PLAYABLE, bake, G, plainMat } from './animals.js?v=13';
import { Post, capture } from './post.js';
import { CLUB, BIG, buildWorld, Fireworks, Lanterns, STALLS, COLLIDE, MONITOR } from './world.js?v=13';
import * as audio from './audio.js?v=17';
import { Arcade, GAMES, ITEMS, COIN, BOARD, GLYPHS } from './games.js?v=17';
import { connect } from './net.js';
import { SEER, HELLO, AFTER, tell, buildSeer } from './fortune.js?v=13';
import { PRIZE, buildPrize } from './prize.js?v=18';
import { dress, HATS, EYES, HUES } from './acc.js?v=16';
import { DANCES, groove } from './dance.js?v=19';
import { Jukebox, videoId } from './youtube.js?v=10';

const $ = id => document.getElementById(id), sfx = audio.sfx, PI = Math.PI;
const MIDNIGHT = Date.parse('2027-01-01T00:00:00+09:00');
const LUCK = ['새해 복 많이 받아', '올해는 돈 많이 벌자', '아프지 말고 건강하자', '하는 일 다 잘 풀려라', '올해도 잘 부탁해', '로또 되면 나 잊지 마', '살은 내가 뺄게 넌 행복해', '월급 두 배 가자', '올해는 꼭 자주 보자', '걱정은 작년에 두고 와', '좋은 사람만 만나라', '잠 푹 자는 한 해 되길'];
const EN = (() => { try { return localStorage.getItem('ny-lang') === 'en'; } catch { return false; } })(); if (EN) try { await (await import('./en.js?v=19')).start([LUCK]); } catch (e) { console.warn(e); }
const NPC_SAY = ['허리가 멈추질 않아', '골반 주의', '내일 못 일어난다', '흔들어', '음메에에', '누가 나 좀 말려줘', '작년 허리 두고 왔다', '올해는 허리다', '으쌰으쌰'];
const CLUB_SAY = ['이거 내 노래야', '골반에 참기름 발랐다', '바닥 뚫는다', '디제이 누구냐', '비켜봐', '느낌 온다', '땀 좀 닦고', '아직 자정도 아닌데'];
// 무대: 가운데 계단으로 올라가고, 위에서는 화면 앞까지만 걷는다. 앞으로는 그냥 뛰어내린다
const STG = { x: 10.6, z0: -16.7, z1: -8, h: 1.68 }, onStage = (x, z) => Math.abs(x) < STG.x && z < STG.z1 && z > STG.z0;
const floorAt = o => inClub(o) ? CLUB.h : onStage(o.x, o.z) ? STG.h : Math.abs(o.x) < 3.6 && o.z < -6.8 && o.z > -8.1 ? STG.h * (-6.8 - o.z) / 1.3 : 0;
for (let i = COLLIDE.length; i--;) if (COLLIDE[i][1] <= -12 && COLLIDE[i][1] >= -12.6 && Math.abs(COLLIDE[i][0]) < 9) COLLIDE.splice(i, 1);
function stageWalk(p, px, pz) {
  if (!onStage(p.x, p.z)) return;
  if (!onStage(px, pz) && Math.abs(p.x) > 3.4) { if (Math.abs(px) >= STG.x) p.x = Math.sign(px) * STG.x; else p.z = pz >= STG.z1 ? STG.z1 : STG.z0; return; }
  p.x = clamp(p.x, -8.2, 8.2); p.z = Math.max(p.z, -11.9); const dx = p.x + 7.2, dz = p.z + 9.4, d = Math.hypot(dx, dz) || .01; if (d < 1.2) { p.x = -7.2 + dx / d * 1.2; p.z = -9.4 + dz / d * 1.2; }
}
const inClub = o => Math.max(Math.abs(o.x - CLUB.x), Math.abs(o.z - CLUB.z)) < CLUB.r + .1, lift = (o, dt) => { o.a.base = (o.a.base || 0) + (floorAt(o) - (o.a.base || 0)) * Math.min(1, dt * 16); }; // 클럽 바닥은 한 단 높다
const NPC_IDLE = ['졸려', '몇 분 남았어?', '아직 네 발이 편해', '몇 시야', '붕어빵 먹고 싶다', '몸 푸는 중'];
const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, a, b, d = 0) => Number.isFinite(v) ? clamp(v, a, b) : d;
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u202a-\u202e]/g, ' ').trim().slice(0, n) : '';
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

// ── 방: 주소의 # 뒤가 방 코드
// 뒤에 아무것도 없는 짧은 주소는 모두 같은 광장(HOME)으로 들어간다
const HOME = 'cmy5s6smbsfnqr';
let code = location.hash.slice(1); if (!/^[A-Za-z0-9_-]{8,40}$/.test(code)) code = HOME;
addEventListener('hashchange', () => location.reload());

// ── 주최자만 자정 미리보기를 쓴다. 전용 주소(?host=열쇠)로 한 번 열면 이 기기가 기억한다
const HOST_HASH = 'dced650ad02c537c7edeeaad1ccea4cd0941e252b3ba9f200ff8638f79e704d6';
const isHost = await (async () => { const q = new URLSearchParams(location.search).get('host'), k = q || store.get('ny-host'); if (q) history.replaceState(null, '', location.pathname + location.hash); if (!k) return false; const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k))); const ok = [...d].map(b => b.toString(16).padStart(2, '0')).join('') === HOST_HASH; if (ok) store.set('ny-host', k); return ok; })();
const inviteUrl = () => location.origin + location.pathname + (code === HOME ? '' : '#' + code);

// ── 시각: 기기 시계가 많이 틀리면 서버 시각으로 보정
let skew = 0; const now = () => Date.now() + skew;
fetch('style.css?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(r => { const d = Date.parse(r.headers.get('date')) + 500; if (Math.abs(d - Date.now()) > 2500) skew = d - Date.now(); }).catch(() => { });
let rehearsal = 0;
const target = () => rehearsal || MIDNIGHT;

// ── 3D
const renderer = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(55, 1, .2, 700);
await Promise.race([Promise.all([document.fonts.load('40px "Black Han Sans"', '복새해2027양:많이받으세요까지조심히들어가대박건강광란의허리춤신청곡습니다먹자골목음악클럽덩' + GLYPHS + '점집' + FOODS.map(f => f.name).join('')), document.fonts.load('600 40px "IBM Plex Sans KR"', '새해 복')]).catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
const world = buildWorld(scene), fw = new Fireworks(scene, world, sfx), lanterns = new Lanterns(scene), post = new Post(renderer, matchMedia('(pointer:coarse)').matches);
world.screen('', '', false, 0); if (post.on) for (const p of world.probes) capture(renderer, scene, p, 256); // 젖은 바닥에 비칠 풍경
let ratio = Math.min(matchMedia('(pointer:coarse)').matches ? 1.6 : 2, devicePixelRatio);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 68 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
if (window.visualViewport) { const f = () => document.documentElement.style.setProperty('--kb', Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px'); visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); }

// ── 이름표와 말풍선
const _v = new T.Vector3();
class Tag {
  constructor(name, cls = '') { this.el = document.createElement('div'); this.el.className = 'tag ' + cls; this.b = document.createElement('b'); this.b.textContent = name; if (!name) this.b.hidden = true; this.el.append(this.b); $('tags').append(this.el); }
  say(text, ms = 6500) { this.bub?.remove(); this.bub = document.createElement('p'); this.bub.textContent = text; this.el.prepend(this.bub); this.until = performance.now() + ms; }
  place(x, y, z) {
    if (this.bub && performance.now() > this.until) { this.bub.remove(); this.bub = null; }
    if (this.b.hidden && !this.bub) { this.el.hidden = true; return; }
    _v.set(x, y, z).project(camera); const vis = _v.z < 1 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.2; this.el.hidden = !vis; if (!vis) return;
    this.el.style.transform = `translate(${((_v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; this.el.style.zIndex = Math.round((1 - _v.z) * 9999);
  }
  remove() { this.el.remove(); }
}
// 광란의 파티는 12시 1분까지 딱 1분. 끝나면 다들 지쳐서 한마디씩 하고 집에 간다
const HOME_AT = () => 60, HOME_SAY = ['아 집 가서 자야지', '개피곤하다', '내 허리 어디 갔냐', '라면 먹고 자자', '택시 잡히나', '엉덩이가 아직도 뜨거워', '씻지 말고 자야지', '난 여기서 잘래', '전화하지 마라 잔다', '막차 끊겼대', '해장국 먹을 사람', '한 발짝도 못 가겠다', '올해는 운동한다 진짜', '집이 왜 이렇게 머냐', '나 두고 가지 마', '조심히들 들어가'];
let wasHome = false, turnBack = 0;
const SPOTS = [...STALLS, ...GAMES, { id: 'dj', name: '음악 모니터', use: '신청곡 틀기', x: 0, z: -6.6 }, { id: 'old', name: '2026년 담당', use: '2026년과 인사하기', x: -7.4, z: -6.4, r: 2.6 }, SEER, PRIZE, ...FOODS], DRINK = ['champ', 'soju'];
const stallTags = STALLS.map(s => new Tag(s.name, 'stall')), gameTags = GAMES.map(s => new Tag(s.name, 'stall')); for (const g of GAMES) COLLIDE.push([...g.at, g.id === 'punch' ? 1 : g.id === 'wheel' ? 1.3 : .8]);

// 먹자골목 점원과 단골
const staff = world.alley.staff; for (const q of staff) q.tag = new Tag('');
const GUEST_SAY = ['사장님 여기 한 병 더', '딱 한 잔만 더', '올해도 고생했다', '나 안 취했어', '첫차 타고 가지 뭐', '이모 어묵 국물 좀'], CLERK_SAY = ['둘이 먹다 하나 가도 몰라요', '떨이요 떨이', '구경은 공짜예요', '맛없으면 반만 드세요'], CLOSE_SAY = ['마감합니다', '남은 거 싸드릴게요', '내일 쉽니다', '다리 아파 죽겠네'];
function runAlley(dt, t, beat, fest, home) {
  if (me && me.z < 12 + SH) { for (const q of staff) { q.a.root.visible = false; q.tag.el.hidden = true; } return; } // 멀면 쉬게 둔다
  world.alley.steam(t);
  for (const q of staff) {
    q.a.root.visible = true; q.wave = Math.max(0, (q.wave || 0) - dt);
    if (me && q.f) { const inside = Math.hypot(q.f.x - me.x, q.f.z - me.z) < 4.6; if (inside && !q.inside) { q.tag.say(pick(q.f.hi), 3200); q.wave = 2.4; sfx.bellhop(); } q.inside = inside; }
    if (me && !q.tag.bub && Math.random() < dt * .03) q.tag.say(pick(home ? CLOSE_SAY : q.guest ? GUEST_SAY : CLERK_SAY), 2800);
    q.a.update(dt, t, beat, { mode: home ? 'tired' : fest ? 'dance' : 'stand', raise: Math.min(1, q.wave * 2) * .95, drunk: q.guest ? 1.6 : 0, crazy: fest });
    q.tag.place(q.x, 2.5, q.z); if (me && Math.hypot(q.x - me.x, q.z - me.z) > 26) q.tag.el.hidden = true;
  }
}

// ── 손에 드는 것
const stickGeo = bake([[G.cyl, '#8d8aa5', [0, .32, 0], [.022, .75, .022]], [G.sph, '#fff3b8', [0, .7, 0], .07]]);
const GOLD = new T.Color('#ffd06a'), WHITE = new T.Color('#fff6d8');

// ── 엉덩이 로켓: 불붙고(0.9초) → 솟고 → 불꽃으로 터지고 → 떨어져 튕긴다
const FIRE = ['#ff5a1f', '#ffb02e', '#fff0a0'].map(c => new T.Color(c)), YELP = ['앗 뜨거', '엉덩이에 불났다', '간다아아아', '엄마 나 날아', '내려줘어어', '이게 아닌데', '올해 목표는 우주'];
const FLY_END = 5.5;
function ignite(o, vol = .5) { if (o.fly >= 0) return false; o.fly = 0; o.boomed = o.landed = false; o.tag.say(pick(YELP), 2200); sfx.rocket(vol); return true; }
function ride(o, dt) { // 공중 높이를 돌려준다
  const root = o.a.root; if (!(o.fly >= 0)) return 0; o.fly += dt; const f = o.fly, r = root.rotation.y, bx = o.x - Math.sin(r) * .45, bz = o.z - Math.cos(r) * .45; let y = 0;
  root.rotation.z = 0; root.scale.setScalar(1); root.visible = true;
  if (f < .9) { root.position.x += Math.sin(f * 70) * .07; for (let i = 0; i < 3; i++) fw.add(bx, .55, bz, -Math.sin(r) * 3 + Math.random() - .5, .5 + Math.random() * 2, -Math.cos(r) * 3 + Math.random() - .5, pick(FIRE), .3 + Math.random() * .3, .38, -2, 1.5); }
  else if (f < 2.5) { const u = (f - .9) / 1.6; y = u * u * 27; root.rotation.y += f * 9; for (let i = 0; i < 9; i++) fw.add(bx + (Math.random() - .5) * .5, y + .3 - Math.random() * 1.2, bz + (Math.random() - .5) * .5, (Math.random() - .5) * 2.5, -5 - Math.random() * 6, (Math.random() - .5) * 2.5, pick(FIRE), .5 + Math.random() * .7, o.me ? .34 : .5, 1, 1.4); }
  else if (f < 3.3) { y = 27; root.visible = false; if (!o.boomed) { o.boomed = true; fw.burst(o.x, 28, o.z, o.me ? pick(['giant', 'comet']) : pick(['crackle', 'peony', 'heart', 'ring', 'willow', 't:' + (o.name ? o.name.slice(0, 4) : pick(['악', '아뜨', '슝', '음메']))]), true); } }
  else if (f < 4.6) { const u = (f - 3.3) / 1.3; y = 27 * (1 - u * u); root.rotation.z = u * 19; }
  else { if (!o.landed) { o.landed = true; if (!me || Math.hypot(o.x - me.x, o.z - me.z) < 12) sfx.thud(); spray(o.x, .3, o.z, 22, FIRE[2]); } const u = Math.min(1, (f - 4.6) / .9), q = Math.cos(u * 16) * (1 - u); root.scale.set(1 + q * .45, 1 - q * .55, 1 + q * .45); }
  if (f > FLY_END) { o.fly = -1; root.scale.setScalar(1); root.rotation.z = 0; }
  root.position.y = y; return y;
}

// ── 참가자
const _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _eu = new T.Euler();
class Person {
  constructor(id, name, kind, scarf, me) {
    this.id = id; this.name = name; this.kind = kind; this.scarf = scarf; this.me = me;
    this.hat = this.eye = this.step = 0; this.a = new Animal(kind, { scarf, seed: scarf / 360 }); scene.add(this.a.root); this.tag = new Tag(name, me ? 'me' : '');
    this.x = this.nx = 0; this.z = this.nz = 11.5; this.r = this.nr = PI; this.moving = false; this.held = ''; this.heldAt = 0; this.sips = 0; this.drunk = 0; this.emote = ''; this.eAt = 0; this.raise = 0; this.seen = performance.now(); this.dancing = false; this.fly = -1; this.y = 0;
    this.items = { spark: new T.Mesh(stickGeo, plainMat), champ: champagne(), ...Object.fromEntries(FOOD_IDS.map(f => [f, new T.Mesh(foodGeo(f), plainMat)])) };
    for (const m of Object.values(this.items)) { m.visible = false; this.a.hand.add(m); } this.items.spark.rotation.x = 2.2; this.items.champ.scale.setScalar(1.15);
  }
  hold(h) { this.held = h; this.heldAt = performance.now(); this.sips = h === 'champ' || h === 'soju' ? 3 : 4; if (FOOD_IDS.includes(h)) this.items[h].scale.setScalar(1.25); for (const k in this.items) this.items[k].visible = k === h; }
  do(e) { this.emote = e; this.eAt = performance.now(); }
  update(dt, t, beat, party) {
    if (!this.me) { const e = 1 - Math.exp(-9 * dt); const d = Math.hypot(this.nx - this.x, this.nz - this.z); if (d > 8) { this.x = this.nx; this.z = this.nz; } this.x += (this.nx - this.x) * e; this.z += (this.nz - this.z) * e; this.r += Math.atan2(Math.sin(this.nr - this.r), Math.cos(this.nr - this.r)) * e; this.moving = d > .12; }
    const since = (performance.now() - this.eAt) / 1000, away = !this.me && performance.now() - this.seen > 12000;
    if (this.emote === 'bow' && since > 2.3 || this.emote === 'jump' && since > .6 || this.emote === 'toast' && since > 1.6) this.emote = '';
    const own = this.step > 0 && this.dancing; const mode = this.fly >= 0 ? 'jump' : this.emote === 'bow' || this.emote === 'jump' ? this.emote : this.moving ? 'walk' : away ? 'sleep' : own ? 'stand' : party || this.dancing ? 'dance' : inClub(this) ? 'club' : 'stand';
    const want = this.pose > performance.now() || this.held === 'spark' ? .95 : this.emote === 'toast' ? 1 : this.held ? .72 : 0; this.raise += (want - this.raise) * Math.min(1, dt * 10); this.drunk = Math.max(0, this.drunk - dt / 70);
    this.a.root.position.set(this.x, 0, this.z); this.a.root.rotation.y = this.r; lift(this, dt);
    this.a.update(dt, t, beat, { mode, style: Math.floor(beat / 16) % 2, raise: this.raise, drunk: this.drunk, since: this.fly >= 0 ? .3 : since, crazy: party }); if (own && mode === 'stand') { groove(this.a, this.step, t, beat); this.grv = true; } else if (this.grv) { this.grv = false; this.a.torso.position.set(0, 0, 0); this.a.body.position.x = this.a.body.position.z = this.a.body.rotation.x = 0; } this.y = ride(this, dt);
    if (this.held && this.held !== 'spark') { // 팔을 흔들어도 잔은 늘 똑바로. 건배할 때만 기울여 마신다
      const g = this.items[this.held], h = this.a.hand; h.updateWorldMatrix(true, false); h.getWorldQuaternion(_q1).invert(); const sip = this.emote === 'toast' ? Math.sin(clamp((since - .5) / 1, 0, 1) * PI) * .8 : 0;
      g.quaternion.copy(_q1).multiply(_q2.setFromEuler(_eu.set(-sip, this.a.root.rotation.y, Math.sin(t * 3) * .05, 'YXZ'))); g.position.set(0, -.02, .05); g.position.add(_v.set(0, -.2, 0).applyQuaternion(_q1));
    }
    if (this.held === 'spark') { // 손끝에서 튀는 불똥
      this.items.spark.localToWorld(_v.set(0, .72, 0)); this.acc = (this.acc || 0) + dt * 26; this.ray = Math.min(40, (this.ray || 0) + dt * 420); const nr = this.ray | 0; this.ray -= nr; fw.sparkle(_v.x, _v.y, _v.z, nr);
      while (this.acc > 1) { this.acc--; const a = Math.random() * 6.28, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h), s = 1.5 + Math.random() * 3; fw.add(_v.x, _v.y, _v.z, Math.cos(a) * r * s, h * s + .6, Math.sin(a) * r * s, Math.random() < .4 ? WHITE : GOLD, .22 + Math.random() * .4, .13, 4, 2); }
      fw.add(_v.x, _v.y, _v.z, 0, 0, 0, WHITE, .06, .42, 0, 0);
      if (this.me && Math.random() < .35) sfx.crackle();
      if (performance.now() - this.heldAt > 45000) this.hold('');
    }
    this.tag.place(this.x, this.y + (this.a.base || 0) + this.a.p.y + (this.kind === 'rabbit' ? 3.1 : 2.55), this.z);
  }
  become(kind) { // 자리와 손에 든 것은 그대로 두고 몸만 바꾼다
    const old = this.a; this.kind = kind; this.a = new Animal(kind, { scarf: this.scarf, seed: this.scarf / 360 }); dress(this.a, this.hat, this.eye, this.scarf); scene.add(this.a.root); for (const m of Object.values(this.items)) this.a.hand.add(m); scene.remove(old.root);
    spray(this.x, 1.5, this.z, 70, new T.Color('#ff4a30')); spray(this.x, 2.6, this.z, 50); if (kind === 'redsheep' && !this.wasRed) { this.wasRed = true; this.do('jump'); this.tag.say('음메에에에!', 4000); log('', `${this.name} 님이 붉은 양으로 변신했어요`, true); }
  }
  wear(hat, eye, scarf) { if (hat === this.hat && eye === this.eye && scarf === this.scarf) return; this.hat = hat; this.eye = eye; this.scarf = scarf; dress(this.a, hat, eye, scarf); }
  own(k) { if (k === this.item) return; this.item = k; this.tag.em?.remove(); if (ITEMS[k] && !COIN[k]) { this.tag.em = document.createElement('em'); this.tag.em.textContent = ITEMS[k] + ' 주인'; this.tag.b.before(this.tag.em); } }
  gone() { scene.remove(this.a.root); this.tag.remove(); }
}

// ── 구경꾼 동물들
const NK = ['redsheep', 'bear', 'capy', 'cat', 'pig', 'frog', 'tiger', 'penguin', 'rabbit', 'horse', 'sheep', 'otter', 'pig', 'bear', 'cat', 'frog', 'bear', 'rabbit'], DANCERS = [6, 7, 10, 11, 16, 17]; // 클럽 붙박이들
const NP = [[-5.0, -5.4], [4.6, -5.4], [-6.0, -3.4], [6.4, -3.9], [-22, -3], [22, -3], [38.6, 11.6], [49.5, 13.6], [-6.4, 5], [6.6, 5.4], [40.6, 18.2], [49, 17.6], [-20, 24], [20.5, 24], [-12, 33], [12.5, 34], [51.4, 10.6], [44.2, 14.6]];
const npcs = NP.flatMap(([x, z], i) => { if (NK[i] === 'redsheep') return []; /* 붉은 양은 골목 끝 상품으로만 */ const a = new Animal(NK[i], { seed: (i * .37 + .11) % 1 }); a.root.position.set(x, 0, z); const club = DANCERS.indexOf(i); a.root.rotation.y = club >= 0 ? Math.atan2(CLUB.x - 10 - x, CLUB.z - z) : i % 3 ? Math.atan2(-x, 6 - z) : PI + (i - 8) * .1; const r0 = a.root.rotation.y; scene.add(a.root); const col = [x, z, .75]; COLLIDE.push(col); a.wear = i % 2 === 0; return { club, col, i, x0: x, z0: z, step: 0, r: r0, r0, fly: -1, a, x, z, lazy: i % 3 === 1, d: (i * .37 % 1) * 1.4, tag: new Tag('') }; });
npcs.filter(n => n.a.tongue).forEach((n, i) => { n.a.out = i % 2 === 0; }); // 평소엔 절반만 혀를 내민다. 참가자는 안 내민다
const giant = new Animal('redsheep', { seed: .02 }); giant.out = true; giant.root.scale.setScalar(20.5); giant.shades.visible = true; giant.root.visible = false; giant.shadow.visible = false; scene.add(giant.root);
const oldHorse = new Animal('horse', { seed: .5 }); oldHorse.root.position.set(-7.2, 1.68, -9.4); scene.add(oldHorse.root); const horseTag = new Tag('2026년 담당');
// 2026년 담당: 누르거나 가까이 가서 말을 걸면 올해 수고했다고 해준다. 나한테만 들린다
const BYE = [n => `${n}, 올해 진짜 수고했어`, () => '버틴 것만으로도 잘한 거야', n => `내가 일 년 내내 봤잖아. ${n} 열심히 살았어`, () => '힘들었던 건 내가 다 싣고 퇴근할게', () => '안 풀린 건 다 내 탓 해. 나 오늘 퇴사야', () => '2027년한테 너 잘 봐달라고 말해놨어', () => '울지 마. 나도 울어', () => '아프지 말고 밥 잘 챙겨 먹고']; let byeN = 0, byeAt = -9;
const thank = () => { if (!me || now() >= target() || performance.now() - byeAt < 500) return; byeAt = performance.now(); horseTag.say(BYE[byeN++ % BYE.length](me.name), 5000); sfx.pop(); };
const horseHit = e => { const P = y => { const v = new T.Vector3(-7.2, y, -9.4).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, a = P(4.1), b = P(1.6); return a[2] < 1 && Math.abs(e.clientX - a[0]) < Math.max(36, (b[1] - a[1]) * .5) && e.clientY > a[1] - 34 && e.clientY < b[1] + 14; };
// 점집
const seer = buildSeer(scene, COLLIDE), seerTag = new Tag('점집', 'stall'), seerTalk = new Tag(''); let seerIn = false, told = null;
// 골목 끝의 붉은 양
const prize = buildPrize(scene, COLLIDE), prizeTag = new Tag(''); let prizeIn = false;
const prizeSay = () => { prizeTag.say(red ? pick(['형제여, 왔구나', '음메. 우리 좀 멋지다', '붉은 양은 둘이면 더 좋지']) : pick([`${GOAL - coins}냥만 더 모아 와`, `나처럼 되려면 ${GOAL}냥이야`, '게임 1등 하면 금방이야', '엽전 냄새가 나는데?']), 3800); prize.hop = 1.4; };

// ── 상태
const oldId = performance.getEntriesByType('navigation')[0]?.type === 'reload' && (() => { try { return sessionStorage.getItem('ny-id'); } catch { } })(); // 새로고침해도 같은 사람
const myId = oldId || [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(36)).join('').slice(0, 9);
try { sessionStorage.setItem('ny-id', myId); } catch { }
const people = new Map(); let me = null, net = null, links = 0, joinedAt = 0;
const hist = [], wishes = [];
const send = (t, d) => net?.send(t, d);
function log(name, text, sys) {
  const d = document.createElement('div'); if (sys) { d.className = 'sys'; d.textContent = text; } else { const b = document.createElement('b'); b.textContent = name; d.append(b, text); }
  $('log').append(d); while ($('log').children.length > (innerWidth < 640 ? 5 : 9)) $('log').firstChild.remove(); setTimeout(() => d.style.opacity = 0, 24000); setTimeout(() => d.remove(), 25200);
}
let toastT; function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2300); }
const remember = (n, x) => { hist.push([n, x]); if (hist.length > 12) hist.shift(); };
function addWish(x, n, px, pz, s, instant) { wishes.push([x, n, s]); if (wishes.length > 14) wishes.shift(); lanterns.add(x, n, px, pz, s, instant); }
const spray = (x, y, z, n, c = GOLD) => { for (let i = 0; i < n; i++) fw.add(x, y, z, (Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6, c, .5 + Math.random() * .5, .16, 7, 1.5); };
function doBite(p) { // 한 입씩 줄어든다
  const f = FOODS.find(q => q.id === p.held), mine = p === me; p.do('toast'); p.sips--; p.items[p.held].scale.setScalar(1.25 * (.4 + p.sips * .15)); if (Math.hypot(p.x - me.x, p.z - me.z) < 14) sfx.munch();
  if (p.sips <= 0) { p.tag.say('잘 먹었습니다', 2400); setTimeout(() => { if (p.held === f.id && p.sips <= 0) { p.hold(''); if (mine) pushState(true); } }, 900); } else p.tag.say(pick(f.yum), 1800);
}
function doToast(p) {
  if (!p.held || p.held === 'spark') return; if (!DRINK.includes(p.held)) return doBite(p);
  p.do('toast'); { const h = p.held; p.sips--; p.drunk = Math.min(2.2, p.drunk + (h === 'soju' ? .55 : .3)); if (p.sips <= 0) setTimeout(() => p.held === h && p.sips <= 0 && p.hold(''), 1700); }
  let near = 0; for (const q of [me, ...people.values()]) if (q && q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 5 && DRINK.includes(q.held)) { q.do('toast'); near++; }
  if (Math.hypot(p.x - me.x, p.z - me.z) < 14) sfx.clink(); spray(p.x, 2.5, p.z, near ? 60 : 26);
  if (near) p.tag.say('짠!', 2200); else { const n = [...npcs, ...staff].reduce((a, b) => Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b); n.tag.say(pick(['짠이다 음메', '혼술이냐', '나도 한 잔만', '원샷 가자']), 2600); }
}

function onMessage(m) {
  if ((m.t === 's' || m.t === 'a') && m.a) hearBid(m.a);
  if ((m.t === 's' || m.t === 'm') && m.m) heardMusic(m.m); // 곡 정보는 모두가 계속 나눠서, 한 번 놓치거나 늦게 들어와도 같이 듣는다
  let p = people.get(m.i);
  if (m.t === 's') {
    const nm = str(m.nm, 10) || '손님', k = PLAYABLE.includes(m.k) || m.k === 'redsheep' ? m.k : 'rabbit', c = num(m.c, 0, 360);
    if (p && num(m.n, 0, 1e15) < (p.n || 0)) return; if (p && p.name !== nm) { p.gone(); people.delete(m.i); p = null; } if (p && p.kind !== k) p.become(k);
    if (!p) { if (people.size >= 40) return; p = new Person(m.i, nm, k, c, false); p.x = num(m.x, -50, 60); p.z = num(m.z, -40, 130); people.set(m.i, p); log('', `${nm} 님이 광장에 왔어요`, true); sfx.lantern(); count(); pushState(true); }
    if (num(m.n, 0, 1e15) < (p.n || 0)) return; p.n = m.n; // 두 경로 중 늦게 온 옛 위치는 무시
    p.nx = num(m.x, -50, 60); p.nz = num(m.z, -40, 130); p.nr = num(m.r, -10, 10); p.dancing = !!m.d; p.step = Math.floor(num(m.d, 1, DANCES.length, 1)) - 1; if (Array.isArray(m.w)) p.wear(Math.floor(num(m.w[0], 0, HATS.length - 1)), Math.floor(num(m.w[1], 0, EYES.length - 1)), c); p.own(Number.isInteger(m.it) ? m.it : -1); if (Array.isArray(m.b)) BOARD.forEach((g, i) => arcade.record(g, nm, Math.round(num(m.b[i], 0, 1000)))); p.drunk = Math.max(p.drunk, num(m.dr, 0, 2.2) - .1); const h = ['spark', 'champ', ...FOOD_IDS].includes(m.h) ? m.h : ''; if (h !== p.held) p.hold(h); p.seen = performance.now(); return;
  }
  if (m.t === 'h') { pushState(true); const first = [myId, ...people.keys()].filter(i => i !== m.i).sort()[0]; if (first === myId) sendRank(); if (first === myId && (hist.length || wishes.length || juke.st)) send('y', { to: m.i, log: hist, w: wishes, m: juke.st }); return; }
  if (m.t === 'r') { if (Array.isArray(m.r)) BOARD.forEach((g, i) => { if (Array.isArray(m.r[i])) for (const e of m.r[i].slice(0, 12)) if (Array.isArray(e)) arcade.record(g, str(e[0], 10), Math.round(num(e[1], 0, 1000))); }); return; }
  if (m.t === 'y') { if (m.to !== myId || onMessage.got) return; onMessage.got = 1; heardMusic(m.m); if (Array.isArray(m.log)) for (const e of m.log.slice(-12)) if (Array.isArray(e)) { const n = str(e[0], 10), x = str(e[1], 80); if (x) { log(n, x); remember(n, x); } } if (Array.isArray(m.w)) for (const e of m.w.slice(-14)) if (Array.isArray(e)) { const x = str(e[0], 44); if (x) addWish(x, str(e[1], 10), 0, 0, num(e[2], 0, 1), true); } return; }
  if (!p) return; p.seen = performance.now();
  if (performance.now() - (p.lastAct || 0) < 60) return; p.lastAct = performance.now();
  if (m.t === 'b') { log('', `${p.name} 님이 나갔어요`, true); p.gone(); people.delete(m.i); count(); }
  if (m.t === 'c') { const x = str(m.x, 80); if (x) { p.tag.say(x); log(p.name, x); remember(p.name, x); sfx.pop(); } }
  if (m.t === 'e' && ['bow', 'jump'].includes(m.e)) p.do(m.e);
  if (m.t === 'e' && m.e === 'rocket' && now() >= MIDNIGHT) ignite(p);
  if (m.t === 'g' && BOARD.includes(m.g)) scored(p, m.g, Math.round(num(m.v, 0, 1000)), m.top === 1);
  if (m.t === 'e' && m.e === 'selfie') joinSelfie(p, m);
  if (m.t === 'k') doToast(p);
  if (m.t === 'f') fw.launch(num(m.x, -50, 60), num(m.z, -40, 130), num(m.tx, -30, 30), num(m.ty, 8, 20, 12), -9, /^(t:.{1,4}|peony|ring|willow|heart|giant|comet|crackle)$/.test(m.k) ? m.k : 'peony', false, 3.2, true);
  if (m.t === 'l') { const x = str(m.x, 44); if (x) { addWish(x, p.name, p.x, p.z, num(m.s, 0, 1), false); log(p.name, '풍등: ' + x); sfx.lantern(); } }
}
function count() { $('count').textContent = people.size + 1 + '명'; $('dot').className = links ? 'on' : ''; $('btnPeople').title = links ? '연결됨' : '연결 중'; }
let lastTune = 0, lastSend = 0, lastKey = '', seq = Date.now();
function pushState(force) {
  if (!me) return; const t = performance.now(), key = [me.x.toFixed(2), me.z.toFixed(2), me.r.toFixed(2), me.held, me.dancing, me.step].join();
  if (!force && t - lastSend < (key === lastKey ? 2500 : 130 + people.size * 9)) return; lastSend = t; lastKey = key;
  send('s', { n: ++seq, x: +me.x.toFixed(2), z: +me.z.toFixed(2), r: +me.r.toFixed(2), h: me.held, d: me.dancing ? 1 + me.step : 0, dr: +me.drunk.toFixed(1), nm: me.name, k: me.kind, c: me.scarf, w: [me.hat, me.eye], it: me.item ?? -1, b: BOARD.map(g => bests[g] || 0), ...(bid && now() < bid.end + 2000 ? { a: bid } : {}), ...(juke.st && t - lastTune > 2000 ? (lastTune = t, { m: juke.st }) : {}) });
}

// ── 오락과 엽전
const bests = {}, soon = () => target() - now() < 40000 && target() - now() > -HOME_AT() * 1000; let coins = Math.round(num(Number(store.get('ny-coin') ?? 100), 0, 99999, 100)), danced = false;
// 엽전: 게임과 돌림판으로 벌고 물건을 산다. 300냥을 채우는 순간 붉은 양이 된다. 자정 파티 동안은 전부 공짜
const GOAL = 300, COST = { spark: 5, champ: 10, rocket: 5, lantern: 10, wheel: 10 }, costOf = s => s.id === 'seer' ? (tellN ? FEE : 0) : soon() ? 0 : COST[s.id] || (s.food ? 5 : 0); let red = store.get('ny-red') === '1';
const purse = () => { $('purse').textContent = `엽전 ${coins}냥`; $('purseTo').textContent = red ? '' : `붉은 양까지 ${Math.max(0, GOAL - coins)}냥`; };
const earn = n => { coins = Math.max(0, coins + n); store.set('ny-coin', coins); purse(); if (n > 0) turnRed(); };
const purseLeft = () => coins - (bid && bid.who === myId && bid.id !== soldId ? bid.bid : 0); // 경매에 걸어둔 돈은 빼고 센다
const pay = n => { if (!n) return true; if (purseLeft() < n) { toast(`엽전이 모자라요. ${n}냥이 필요해요. 디디알, 다트, 펀치, 풍선으로 벌 수 있어요`); return false; } earn(-n); return true; };
function turnRed() {
  if (!me || red || coins < GOAL) return; red = true; store.set('ny-red', '1'); store.set('ny-kind', 'redsheep'); purse();
  setTimeout(() => { if (arcade.on) arcade.close(); me.become('redsheep'); pushState(true); sfx.lantern(); sfx.baa(); if (soon()) return; big('붉은 양 변신', `엽전 ${GOAL}냥을 모았어요`, 'text'); setTimeout(() => { if (/^(붉은 양|Red Sheep)/.test($('big').textContent)) big(''); }, 3400); }, arcade.on ? 2200 : 300);
}
const clerkSay = (id, s) => { const q = staff.find(q => q.f?.id === id); q.tag.say(s || pick(q.f.give), 3200); q.wave = 1.4; };
// 점수를 순위표에 올린다. 1등이 아니었다가 1등이 되면 true
function scored(p, g, v, said) { const was = arcade.rank(g)[0]?.[0]; arcade.record(g, p.name, v); boast(p, g, v); const top = v > 0 && arcade.rank(g)[0]?.[0] === p.name && was !== p.name || !!said && v > 0; if (top) champion(p, g, v); if (top) log('', `${p.name} 님이 ${GAMES.find(q => q.id === g).name} 1등에 올랐어요`, true); if (g === 'punch' || g === 'balloon') clerkSay(g); return top; }
// 1등이 나오면 어디서 뭘 하고 있든 모두의 화면에 띠가 지나가고, 팡파르와 불꽃이 터진다
const champs = []; let champOn = false;
function champion(p, g, v) { const s = (target() - now()) / 1000; if (s < 16 && s > -HOME_AT()) return; champs.push([p, g, v]); if (champs.length > 3) champs.shift(); if (!champOn) nextChamp(); }
function nextChamp() {
  const c = champs.shift(), s = (target() - now()) / 1000; if (!c || s < 16 && s > -HOME_AT()) { champs.length = 0; champOn = false; $('champ').hidden = true; return; } champOn = true; const [p, g, v] = c;
  $('champName').textContent = p === me ? `${p.name}, 1등!` : `${p.name} 님 1등!`; $('champWhat').textContent = `${GAMES.find(q => q.id === g).name} ${v}점` + (p === me ? ', 30냥 받았어요' : ''); $('champ').hidden = true; void $('champ').offsetWidth; $('champ').hidden = false;
  sfx.win(); if (!p.emote) p.do('jump'); spray(p.x, 2.6, p.z, 90); for (const [i, x] of [-11, 0, 11].entries()) setTimeout(() => fw.launch(x * .6, -14, innerWidth < innerHeight ? x * .5 : x, 21 + (i === 1 ? 4 : 0), -20, i === 1 ? 't:1등' : 'ring', true), 150 + i * 320); setTimeout(nextChamp, 4300);
}
for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.style.cssText = `left:${(i * 37 % 100)}%;--d:${(i * 53 % 90) / 100}s;--x:${(i * 71 % 160) - 80}px;--r:${360 + i * 67 % 700}deg;background:${['#ffd21f', '#d9261c', '#35b6e8', '#fff6ea', '#46b53c'][i % 5]}`; $('champ').append(c); }
const boast = (p, g, v) => { const nm = GAMES.find(q => q.id === g).name; p.tag.say(`${nm} ${v}점`, 3600); log('', `${p.name} 님 ${nm} ${v}점`, true); };
const arcade = new Arcade(scene, { sfx, now, BEAT: audio.BEAT,
  onOpen: g => { danced = me.dancing; [me.x, me.z, me.r] = g.stand; me.hold(''); if (g.id === 'ddr') { me.dancing = true; me.step = 0; } pushState(true); },
  onClose: () => { me.dancing = danced; camera.clearViewOffset(); pushState(true); },
  onAct: (e, v) => { me.do(e === 'throw' ? 'toast' : 'jump'); if (e === 'punch') { if (!calm) shake = v / 1800; if (v > 750) { const p = GAMES.find(q => q.id === 'punch').at; spray(p[0] + .7, 2.2, p[1] + .4, 50); }; } },
  onScore: (g, v, c) => { bests[g] = Math.max(bests[g] || 0, v); store.set('ny-best-' + me.name + '-' + g, bests[g]); const bonus = scored(me, g, v) ? 30 : 0; send('g', { g, v, top: bonus ? 1 : 0 }); earn(c + bonus); return bonus; } });
// 경매: 돌림판이 멈추면 방 전체에 열린다. 상태를 모두가 나눠 갖고 가장 높은 값이 이긴다
// 순위표는 방마다 이 기기에 남겨서 새로고침해도 이어진다
try { const r = JSON.parse(store.get('ny-rank-' + code) || '[]'); BOARD.forEach((g, i) => { for (const e of r[i] || []) arcade.record(g, str(e[0], 10), Math.round(num(e[1], 0, 1000))); }); } catch { }
arcade.onRecord = () => store.set('ny-rank-' + code, JSON.stringify(arcade.dump()));
arcade.near = () => me && Math.hypot(me.x - 13.9, me.z - 89) < 34;
const sendRank = () => { if (BOARD.some(g => arcade.board[g].size)) send('r', { r: arcade.dump(12) }); };
let bid = null, soldId = '';
const SPIN = 4500;
function hearBid(a) {
  if (!a || typeof a.id !== 'string' || a.id.length > 24 || !ITEMS[a.k] || ![a.t, a.end, a.bid].every(Number.isFinite) || a.bid < 0 || a.bid > 99999 || Math.abs(now() - a.t) > 70000 || a.end > a.t + SPIN + 40000) return;
  const n = { id: a.id, k: a.k, t: a.t, end: a.end, bid: Math.floor(a.bid), who: str(a.who, 24), nm: str(a.nm, 10), by: str(a.by, 10) };
  if (!bid || bid.id !== n.id) { if (n.id === soldId || bid && bid.id !== soldId && (bid.t < n.t || bid.t === n.t && bid.id < n.id)) return; if (bid && bid.id !== soldId && bid.id.startsWith(myId) && !n.id.startsWith(myId)) earn(COST.wheel); /* 동시에 돌려서 밀리면 돌려준다 */ bid = n; log('', `${n.by} 님이 돌림판을 돌렸어요`, true); return; }
  bid.end = Math.max(bid.end, n.end); if (n.bid > bid.bid || n.bid === bid.bid && n.who && n.who < bid.who) { bid.bid = n.bid; bid.who = n.who; bid.nm = n.nm; if (now() > bid.t + SPIN) sfx.pop(); }
}
function spinWheel() { if (bid && bid.id !== soldId) { toast('지금 경매가 끝나면 돌릴 수 있어요'); return; } if (!pay(COST.wheel)) return; const t = now(), k = Math.floor(Math.random() * ITEMS.length), c = COIN[k]; hearBid({ id: myId + Math.floor(t % 1e7), k, t, end: t + SPIN + (c ? 0 : 15000), bid: 0, who: c ? myId : '', nm: c ? me.name : '', by: me.name }); send('a', { a: bid }); clerkSay('wheel'); }
for (const b of $('auction').querySelectorAll('button')) b.onclick = () => { const t = now(); if (!bid || t > bid.end || t < bid.t + SPIN) return; if (bid.who === myId) { toast('이미 제일 높게 불렀어요'); return; } const v = bid.bid + Number(b.dataset.b); if (v > coins) { toast('엽전이 모자라요. 게임을 하면 벌 수 있어요'); return; } bid = { ...bid, bid: v, who: myId, nm: me.name, end: Math.min(bid.t + SPIN + 40000, Math.max(bid.end, t + 5000)) }; sfx.coin(); send('a', { a: bid }); };
let aKey = '';
function runGames(dt, t, ms) {
  arcade.update(dt, t); if (arcade.on && soon()) { arcade.close(); toast('곧 자정이에요. 광장으로 모이세요!'); }
  gameTags.forEach((g, i) => { const s = GAMES[i]; me && !arcade.on && Math.hypot(me.x - s.at[0], me.z - s.at[1]) < 24 ? g.place(s.at[0], s.tag, s.at[1]) : g.el.hidden = true; });
  if (bid && arcade.wheel(bid, ms) && me && Math.hypot(me.x - GAMES[3].at[0], me.z - GAMES[3].at[1]) < 16) sfx.clack();
  const live = !!me && bid && bid.id !== soldId && ms > bid.t + SPIN && !COIN[bid.k] && !soon(); if ($('auction').hidden === !!live) $('auction').hidden = !live;
  if (live) { const s = Math.max(0, Math.ceil((bid.end - ms) / 1000)), key = [bid.id, bid.bid, bid.who, s, coins].join(); if (key !== aKey) { aKey = key; $('aItem').textContent = ITEMS[bid.k]; $('aBid').textContent = bid.who ? `${bid.who === myId ? '내가' : bid.nm + ' 님이'} ${bid.bid}냥 불렀어요` : '아직 아무도 안 불렀어요'; $('aSec').textContent = s + '초'; $('aCoin').textContent = `내 엽전 ${coins}냥`; } }
  if (bid && bid.id !== soldId && ms > bid.end + 700) { // 낙찰
    soldId = bid.id; const w = bid.who === myId ? me : people.get(bid.who), item = ITEMS[bid.k]; if (!me) return; if (COIN[bid.k]) { log('', `${bid.by} 님이 돌림판에서 ${COIN[bid.k]}냥을 뽑았어요`, true); clerkSay('wheel', `${COIN[bid.k]}냥 당첨이요!`); if (w) { w.tag.say(`${COIN[bid.k]}냥 땄다`, 3600); spray(w.x, 3, w.z, 60); } if (w === me) { sfx.coin(); toast(`엽전 ${COIN[bid.k]}냥을 뽑았어요`); earn(COIN[bid.k]); } return; } if (!bid.who) { log('', `${item} 유찰. 아무도 안 샀어요`, true); return; }
    log('', `${bid.nm} 님이 ${bid.bid}냥에 ${item} 낙찰`, true); sfx.gavel(); if (w === me) { earn(-bid.bid); me.own(bid.k); store.set('ny-item', bid.k); pushState(true); toast(`${item} 낙찰! 이름표에 달아드렸어요`); } if (w) { w.tag.say(`${item} 내 거다`, 4500); spray(w.x, 3, w.z, 60); }
  }
}

// ── 무대 음악: 영상과 시작 시각만 나눠 갖고 각자 유튜브에서 재생한다
const juke = new Jukebox({ now, onVideo: on => { world.video(on); }, onDock: on => { $('dock').hidden = !on; $('dockText').textContent = juke.ad ? '광고가 끝나거나 건너뛰면 무대로 돌아가요' : '친구들과 같이 들으려면 재생 버튼을 눌러주세요'; }, onStuck: on => { $('btnAd').hidden = !on; }, onError: s => toast(s) });
function setMusic(m) { if (!m || typeof m !== 'object' || !Number.isFinite(m.t) || m.t > now() + 60000 || (m.v !== '' && !/^[\w-]{11}$/.test(m.v)) || now() >= MIDNIGHT && m.t < MIDNIGHT) return false; return juke.set({ v: m.v, t: m.t, n: str(m.n, 10) }); }
const newMusic = v => ({ v, t: Math.max(now(), (juke.st?.t || 0) + 1), n: me?.name || '' });
function heardMusic(m) { if (setMusic(m) && m.t !== MIDNIGHT && (m.v || performance.now() - joinedAt > 8000)) log('', `${juke.st.n || '친구'} 님이 ${m.v ? '음악을 틀었어요' : '음악을 껐어요'}`, true); }
function openMusic() { if (now() >= target() && now() < target() + HOME_AT() * 1000) { toast('지금은 파티 음악 시간이에요. 끝나면 신청할 수 있어요'); return; } $('yerr').textContent = ''; $('yOff').hidden = $('yDock').hidden = !juke.active; $('music').showModal(); }
$('yClose').onclick = () => $('music').close(); $('btnUndock').onclick = () => juke.dock(false); $('btnAd').onclick = () => juke.showAd();
$('yDock').onclick = () => { $('music').close(); juke.dock(true); };
$('yOff').onclick = () => { const m = newMusic(''); setMusic(m); send('m', { m }); log('', '음악을 껐어요', true); $('music').close(); };
$('yGo').onclick = e => { e.preventDefault(); const v = videoId($('yurl').value); if (!v) { $('yerr').textContent = '유튜브 영상 링크가 아니에요. 공유 버튼의 링크를 넣어주세요.'; return; } const m = newMusic(v); setMusic(m); send('m', { m }); log('', '음악을 틀었어요', true); $('yurl').value = ''; $('music').close(); };

// ── 입장
const CHOICES = red ? [...PLAYABLE, 'redsheep'] : PLAYABLE; purse();
let kind = CHOICES.includes(store.get('ny-kind')) ? store.get('ny-kind') : pick(PLAYABLE), preview = null;
$('nick').value = store.get('ny-name') || '';
const saved = (k, a, b, d) => { const v = store.get('ny-' + k); return v === null || v === '' || !Number.isFinite(+v) ? d : Math.round(clamp(+v, a, b)); }; // 나갔다 와도 꾸민 것, 낙찰품, 최고 점수가 그대로
// 고르기 칸에 넣을 동물 얼굴을 게임 속 모델 그대로 찍는다
const portraits = (kinds, N, view, wear) => {
  const rt = new T.WebGLRenderTarget(N, N, { samples: 4 }), s = new T.Scene(), c = new T.PerspectiveCamera(view[0], 1, .1, 30), px = new Uint8Array(N * N * 4), out = {}, key = new T.DirectionalLight('#fff4e0', 2.6); key.position.set(-2, 4, 5); s.add(key, new T.HemisphereLight('#ffffff', '#c08a70', 2));
  for (const k of kinds) {
    const a = new Animal(k, { seed: .3, scarf: wear ? wear[2] : null }); if (wear) dress(a, ...wear); a.root.rotation.y = .22; a.update(.016, 0, 0, { mode: 'stand' }); s.add(a.root); c.position.set(0, view[1] - .02, 5.2); c.lookAt(0, view[1], 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(s, c); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); s.remove(a.root);
    const v = document.createElement('canvas'); v.width = v.height = N; const g = v.getContext('2d'), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4, al = px[i + 3] / 255; for (let q = 0; q < 3; q++) im.data[o + q] = al ? 255 * Math.pow(Math.min(1, px[i + q] / 255 / al), 1 / 2.2) : 0; im.data[o + 3] = px[i + 3]; }
    g.putImageData(im, 0, 0); out[k] = v;
  }
  renderer.setRenderTarget(null); rt.dispose(); return out;
};
const faces = portraits([...PLAYABLE, 'redsheep'], 144, [18.5, 1.62]);
for (const k of CHOICES) { const b = document.createElement('button'); b.type = 'button'; b.append(faces[k]); b.setAttribute('aria-label', KINDS[k].name); b.title = KINDS[k].name; b.setAttribute('role', 'radio'); b.dataset.k = k; b.onclick = () => choose(k); $('kinds').append(b); }
{ const b = document.createElement('button'); b.type = 'button'; b.id = 'anyone'; b.textContent = '아무나'; b.onclick = () => choose(pick(PLAYABLE.filter(k => k !== kind))); $('kinds').append(b); }
function choose(k) { kind = k; $('kindName').textContent = KINDS[k].name; for (const b of $('kinds').children) if (b.dataset.k) b.setAttribute('aria-checked', b.dataset.k === k); if (preview) scene.remove(preview.root); preview = new Animal(k, { scarf: 12 }); scene.add(preview.root); }
choose(kind); $('roomNote').textContent = '모두 같은 광장으로 들어가요.';
$('joinForm').onsubmit = async e => {
  e.preventDefault(); if (me) return; const name = str($('nick').value, 10); if (!name) return; audio.start(); audio.loadCrowd(); store.set('ny-name', name); store.set('ny-kind', kind);
  scene.remove(preview.root); preview = null; me = new Person(myId, name, kind, saved('hue', 0, 359, Math.floor(Math.random() * 360)), true); store.set('ny-hue', me.scarf); me.wasRed = red; me.wear(saved('hat', 0, HATS.length - 1, 0), saved('eye', 0, EYES.length - 1, 0), me.scarf); { const it = saved('item', -1, ITEMS.length - 1, -1); if (it >= 0) me.own(it); } me.x = (Math.random() - .5) * 6; me.z = 7.5 + Math.random() * 4; joinedAt = performance.now(); arcade.mine = name; for (const g of BOARD) { bests[g] = Math.max(arcade.board[g].get(name) || 0, saved('best-' + name + '-' + g, 0, 1000, 0)); if (bests[g]) arcade.record(g, name, bests[g]); }
  $('join').hidden = true; $('hud').hidden = false; $('nick').blur(); count(); setTimeout(turnRed, 2500); log('', '가까이 가면 버튼이 떠요. 게임으로 엽전을 벌어서 샴페인, 폭죽, 풍등을 사요. 300냥을 모으면 붉은 양으로 변신해요. 클럽은 오른쪽, 먹자골목은 뒤쪽, 점집은 왼쪽이에요' + (matchMedia('(pointer:fine)').matches ? '. 스페이스는 점프, 시프트를 누른 채 움직이면 달려요' : '. 왼쪽 스틱을 끝까지 밀면 달려요'), true);
  try { net = await connect(code, myId, onMessage, n => { const was = links; links = n; count(); if (n > was) { pushState(true); send('h'); sendRank(); } }); } catch { toast('실시간 연결에 실패했어요. 새로고침해 주세요.'); }
};
addEventListener('pagehide', () => net?.bye());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { audio.resume(); pushState(true); } });
addEventListener('pointerdown', () => audio.resume(), true);
setInterval(() => { if (document.hidden) pushState(true); }, 3000); // 다른 앱을 보는 동안에도 자리는 지킨다

setInterval(() => { if (me && Math.random() < .5) sendRank(); }, 15000); // 순위표는 가끔 서로 맞춰서 모두 같은 표를 본다

// ── 조작
const keys = {}, typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || $('lantern').open || $('music').open || $('fortune').open || $('photo').open || $('wear').open || !!arcade.on;
addEventListener('keydown', e => { if (!me) return; if (typing()) { if (e.key === 'Escape') document.activeElement.blur(); return; } if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { $('msg').focus(); e.preventDefault(); return; } keys[e.code] = true; if (e.repeat) return; if (e.code === 'Space') { document.activeElement?.blur?.(); emote('jump'); e.preventDefault(); } if (e.code === 'KeyE') $('btnUse').hidden || $('btnUse').click(); if (e.code === 'KeyF') $('btnItem').hidden || $('btnItem').click(); });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let tap = null, yaw = 0, pitch = 0, joy = [0, 0], push = 0, drag = null, zoom = 1, pinch = 0; const fingers = new Map(), setZoom = z => { zoom = clamp(z, .55, 2.4); };
$('gl').addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * .0012)); }, { passive: false });
$('gl').addEventListener('pointerdown', e => { fingers.set(e.pointerId, e); pinch = 0; document.activeElement?.blur?.(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; tap = fingers.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; $('gl').setPointerCapture(e.pointerId); });
$('gl').addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) setZoom(zoom * pinch / d); pinch = d; drag = null; return; } if (!drag || drag.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * .006; pitch = clamp(pitch + (e.clientY - drag.y) * .022, -3, 9); drag.x = e.clientX; drag.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) $('gl').addEventListener(n, e => { fingers.delete(e.pointerId); pinch = 0; drag = null; if (n === 'pointerup' && tap && performance.now() - tap.t < 450 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12 && !arcade.on && horseHit(e)) thank(); tap = null; });
{ const s = $('stick'), k = s.firstElementChild; let id = null; const mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); push = l; if (l > 1) { x /= l; y /= l; } joy = [x, y]; s.classList.toggle('dash', l > 1.45); k.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', e => e.pointerId === id && mv(e)); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { id = null; joy = [0, 0]; push = 0; s.classList.remove('dash'); k.style.transform = ''; }); }
function emote(e) { if (e === 'selfie') { startSelfie(); return; } if (e === 'wear') { openWear(); return; } if (e === 'rocket') { if (now() >= target() && ignite(me, 1) && !rehearsal) send('e', { e }); return; } if (e === 'dance') { $('dances').hidden = !$('dances').hidden; } else if (!me.emote) { me.do(e); send('e', { e }); if (e === 'bow') sfx.pop(); } }
// 춤 고르기: 추던 춤을 다시 누르면 멈춘다
function setDance(i) { const same = me.dancing && me.step === i; me.dancing = !same; me.step = same ? 0 : i; $('dances').hidden = true; pushState(true); }
DANCES.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { b.blur(); setDance(i); }; $('dances').append(b); });
{ const b = document.createElement('button'); b.type = 'button'; b.textContent = '그만 추기'; b.onclick = () => { b.blur(); me.dancing = false; me.step = 0; $('dances').hidden = true; pushState(true); }; $('dances').append(b); }
for (const b of $('emotes').children) b.onclick = () => emote(b.dataset.e);
const speak = x => { me.tag.say(x); log(me.name, x); remember(me.name, x); send('c', { x }); sfx.pop(); };
$('chat').onsubmit = e => { e.preventDefault(); const x = str($('msg').value, 80); if (!x) return; $('msg').value = ''; speak(x); if (matchMedia('(pointer:fine)').matches) $('msg').blur(); };
$('btnLuck').onclick = () => { $('msg').value = pick(LUCK); };
// 소리: 아이콘을 누르면 음악·효과음 크기 조절이 펼쳐진다. 70이 원래 크기
const VOL = { mus: $('vMus'), fx: $('vFx') }; let muted = false;
const showVol = on => { $('vol').hidden = !on; $('btnSound').setAttribute('aria-expanded', on); if (on) { const r = $('tools').getBoundingClientRect(); $('vol').style.top = r.bottom + 6 + 'px'; $('vol').style.right = innerWidth - r.right + 'px'; } };
const mute = m => { muted = m; audio.setMuted(m); juke.mute(m); $('btnSound').classList.toggle('off', m); $('vMute').textContent = m ? '소리 켜기' : '전부 끄기'; };
function setVol(k, v) { VOL[k].value = v; VOL[k].style.setProperty('--v', v + '%'); audio.setLevel(k, v / 70); if (k === 'mus') juke.setLevel(v / 70); }
for (const k of ['mus', 'fx']) { const old = parseInt(store.get('ny-vol-' + k), 10); setVol(k, old >= 0 && old <= 100 ? old : 70); VOL[k].oninput = () => { if (muted) mute(false); setVol(k, +VOL[k].value); store.set('ny-vol-' + k, VOL[k].value); }; VOL[k].onpointerup = () => VOL[k].blur(); }
VOL.fx.onchange = () => sfx.pop();
$('btnSound').onclick = () => { $('btnSound').blur(); showVol($('vol').hidden); }; $('vMute').onclick = () => { $('vMute').blur(); mute(!muted); };
$('vIos').hidden = !(/iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
addEventListener('pointerdown', e => { if (!$('vol').hidden && !e.target.closest?.('#vol,#btnSound')) showVol(false); }, true); addEventListener('resize', () => showVol(false));
$('btnLang').textContent = EN ? '한국어' : 'English'; $('btnLang').onclick = () => { try { localStorage.setItem('ny-lang', EN ? 'ko' : 'en'); } catch { } location.reload(); };
$('btnPeople').onclick = () => toast((links ? '' : '연결 중이에요. ') + '지금 있는 사람: ' + [me.name, ...[...people.values()].map(p => p.name)].join(', '));
$('btnInvite').onclick = async () => { const url = inviteUrl(); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '광란의 카운트다운', text: '자정에 같이 카운트다운하자', url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); toast('초대 링크를 복사했어요. 친구에게 붙여넣으세요.'); } catch { toast('주소창의 링크를 복사해서 보내주세요.'); } };
$('btnPreview').onclick = () => { if (!isHost || rehearsal || MIDNIGHT - now() < 90000) return; rehearsal = now() + 12000; arcade.close(); toast('12초 뒤 자정이에요. 미리보기 버튼은 나한테만 보여요.'); };
let nearStall = null, lastShot = 0;
$('btnUse').onclick = () => {
  const s = nearStall; if (!s) return; if (['spark', 'champ'].includes(s.id) || s.food) { if (!pay(costOf(s))) return; }
  if (s.id === 'spark') { me.hold('spark'); sfx.light(); pushState(true); }
  if (s.id === 'champ') { me.hold('champ'); sfx.cork(); spray(s.x, 2, s.z, 30, WHITE); pushState(true); }
  if (s.id === 'rocket') { if (performance.now() - lastShot < 700) return; if (!pay(costOf(s))) return; lastShot = performance.now(); const k = pick(['giant', 'comet', 'crackle', 'giant', 'ring', 'willow', 'heart', 't:복', 't:대박', 't:' + me.name.slice(0, 4)]), d = { x: s.x, z: s.z, tx: +((Math.random() - .5) * 16).toFixed(1), ty: +(10.5 + Math.random() * 4).toFixed(1), k }; fw.launch(d.x, d.z, d.tx, d.ty, -9, k, false, 3.2, true); send('f', d); }
  if (s.food) { me.hold(s.id); s.id === 'soju' ? sfx.cork() : sfx.pop(); pushState(true); const q = staff.find(q => q.f === s); q.tag.say(pick(s.give), 2800); q.wave = 1.2; }
  if (s.id === 'old') thank();
  if (s.id === 'prize') { prizeSay(); sfx.baa(); }
  if (s.id === 'seer') { if (soon()) toast('지금은 자정 파티부터 즐겨요'); else openFortune(); }
  if (s.id === 'dj') openMusic();
  if (GAMES.includes(s)) { if (soon()) toast('지금은 자정 파티부터 즐겨요'); else if (me.fly >= 0) return; else if (s.id === 'wheel') spinWheel(); else arcade.open(s.id); }
  if (s.id === 'lantern') { if (purseLeft() < costOf(s)) { pay(costOf(s)); return; } $('lantern').showModal(); $('wish').focus(); }
};
$('btnItem').onclick = () => { if (me.held && me.held !== 'spark') { if (!me.emote && me.sips > 0) { send('k'); doToast(me); } } else if (me.held === 'spark') { me.hold(''); pushState(true); } };
$('wishRandom').onclick = () => { $('wish').value = pick(LUCK); }; $('wishCancel').onclick = () => $('lantern').close();
$('wishGo').onclick = e => { e.preventDefault(); const x = str($('wish').value, 44); if (!x) { $('wish').focus(); return; } if (!pay(soon() ? 0 : COST.lantern)) { $('lantern').close(); return; } const s = +Math.random().toFixed(3); addWish(x, me.name, me.x, me.z, s, false); log(me.name, '풍등: ' + x); send('l', { x, s }); sfx.lantern(); $('wish').value = ''; $('lantern').close(); };

// ── 캐릭터 바꾸기: 언제든 공짜. 붉은 양은 300냥을 모은 사람만, 한 번 얻으면 계속 갈아입을 수 있다
let woreAt = -9e9; const wearBtns = [...PLAYABLE, 'redsheep'].map(k => { const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'); b.type = 'button'; c.width = faces[k].width; c.height = faces[k].height; c.getContext('2d').drawImage(faces[k], 0, 0); b.dataset.k = k; b.append(c, n); $('wearList').append(b);
  b.onclick = () => { if (k === 'redsheep' && !red) { $('wearSay').textContent = `붉은 양은 ${GOAL}냥을 모으면 열려요. ${Math.max(0, GOAL - coins)}냥 남았어요`; return; } $('wear').close(); if (k === me.kind || me.fly >= 0) return; woreAt = performance.now(); store.set('ny-kind', k); me.become(k); me.tag.say(k === 'redsheep' ? '음메에에에!' : `나 이제 ${KINDS[k].name}`, 2600); sfx.lantern(); if (k === 'redsheep') sfx.baa(); pushState(true); }; return b; });
function openWear() { if (snap || arcade.on || me.fly >= 0 || performance.now() - woreAt < 1200) return; joy = [0, 0]; for (const k in keys) keys[k] = false; $('wearSay').textContent = '누르면 바로 바뀌어요'; wearTab(false); for (const b of wearBtns) { const k = b.dataset.k, lock = k === 'redsheep' && !red; b.classList.toggle('lock', lock); b.setAttribute('aria-pressed', k === me.kind); b.lastChild.textContent = lock ? `${KINDS[k].name} (${GOAL}냥)` : KINDS[k].name; } $('wear').showModal(); }
// 꾸미기 칸: 고르면 바로 입고, 다음에 와도 그대로다
function wearTab(on) { $('dressUp').hidden = !on; $('wearList').hidden = $('wearSay').hidden = on; $('tabKind').setAttribute('aria-pressed', !on); $('tabDress').setAttribute('aria-pressed', on); if (on) mirror(); }
function mirror() { const c = portraits([me.kind], 300, [31, 1.52], [me.hat, me.eye, me.scarf])[me.kind]; c.id = 'mirror'; $('mirror').replaceWith(c); const i = HUES.indexOf(me.scarf); [[$('dHat'), me.hat], [$('dEye'), me.eye], [$('dHue'), i]].forEach(([r, v]) => [...r.children].forEach((b, n) => b.setAttribute('aria-pressed', n === v))); $('hueRow').hidden = !!KINDS[me.kind].bow; }
function put(k, v) { const w = { hat: me.hat, eye: me.eye, hue: me.scarf, [k]: v }; me.wear(w.hat, w.eye, w.hue); store.set('ny-' + k, v); sfx.pop(); mirror(); pushState(true); }
for (const [id, k, list] of [['dHat', 'hat', HATS], ['dEye', 'eye', EYES]]) list.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => put(k, i); $(id).append(b); });
for (const h of HUES) { const b = document.createElement('button'); b.type = 'button'; b.style.background = `hsl(${h} 85% 55%)`; b.setAttribute('aria-label', '목도리 색 ' + (HUES.indexOf(h) + 1)); b.onclick = () => put('hue', h); $('dHue').append(b); }
$('tabKind').onclick = () => wearTab(false); $('tabDress').onclick = () => wearTab(true);
$('wearClose').onclick = () => $('wear').close(); setInterval(() => { if ($('wear').open && nearMidnight()) $('wear').close(); }, 500);

// ── 셀카: 누른 사람 둘레에 있던 친구들이 자동으로 줄을 서고, 저마다 자기 화면에서 같은 자리를 찍는다. 사진은 각자 기기에만 남는다
let snap = null, shotUrl = '', shotFile = null, shotLater = false, snapAt = -9e9;
const nearMidnight = () => { const s = (target() - now()) / 1000; return s > -16 && s < 13; };
function slotOf(i, n) { if (n < 2) return [0, 0]; return (n === 4 ? [[-1, 0], [1, 0], [-2.15, -1], [2.15, -1]] : [[-1, 0], [1, 0], [0, -1.35], [-2.15, -1], [2.15, -1], [-3.3, -1.9], [3.3, -1.9]])[i] || [0, -2.6]; } // 앞줄 둘 사이와 양옆으로 벌려 세워 아무도 안 가린다. [옆, 앞뒤]
function openSnap(d, by) { showVol(false); snap = { ...d, at: performance.now() + 3900, n: -1 }; snapAt = performance.now(); document.body.classList.add('snapping'); $('snap').hidden = false; $('snapNo').hidden = false; $('snapWho').textContent = d.w.length > 1 ? `${d.w.length}명이서 같이 찰칵` : '카메라 보세요'; for (const id of d.w) { const p = id === myId ? me : people.get(id); if (p) p.pose = performance.now() + 4300; } }
function closeSnap() { snap = null; document.body.classList.remove('snapping'); $('snap').hidden = true; if (me) me.pose = 0; }
function startSelfie() {
  if (snap || arcade.on || me.fly >= 0 || performance.now() - snapAt < 1500) return; joy = [0, 0];
  const w = [myId, ...[...people.values()].filter(p => Math.hypot(p.x - me.x, p.z - me.z) < 7.5 && performance.now() - p.seen < 9000).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, 6).map(p => p.id)];
  const d = { x: +me.x.toFixed(2), z: +me.z.toFixed(2), r: +Math.atan2(Math.sin(yaw), Math.cos(yaw)).toFixed(3), w }; send('e', { e: 'selfie', ...d }); openSnap(d, me.name); sfx.pop();
}
function joinSelfie(p, m) {
  if (!me || !Array.isArray(m.w) || m.w[0] !== m.i) return; const w = m.w.slice(0, 7).filter(i => typeof i === 'string'), d = { x: num(m.x, -50, 60), z: num(m.z, -40, 130), r: num(m.r, -4, 4), w }; p.tag.say('셀카 찍자!', 2600); p.pose = performance.now() + 4300;
  if (!w.includes(myId) || snap || typing() || me.moving || me.fly >= 0 || Math.hypot(me.x - d.x, me.z - d.z) > 10) return; openSnap(d, p.name); sfx.pop();
}
// 화면에서 사진으로 남는 네모
function snapRect() { const W = innerWidth, H = innerHeight; let w, h; if (W < H) { w = Math.min(W * .9, H * .66 * .75); h = w / .75; } else { h = H * .74; w = Math.min(W * .9, h * 4 / 3); } return { w, h, x: (W - w) / 2, y: (H - h) / 2 }; }
function runSnap(dt) {
  if (!snap) return; const left = (snap.at - performance.now()) / 1000, n = Math.ceil(left), i = snap.w.indexOf(myId);
  if (me.moving || arcade.on) { closeSnap(); return; }
  const c = Math.cos(snap.r), s = Math.sin(snap.r), [a, b] = slotOf(i, snap.w.length), e = 1 - Math.exp(-7 * dt); me.x += (snap.x + a * c + b * s - me.x) * e; me.z += (snap.z - a * s + b * c - me.z) * e; me.r += Math.atan2(Math.sin(snap.r - me.r), Math.cos(snap.r - me.r)) * e;
  const R = snapRect(), H = innerHeight, tan = Math.tan(camera.fov * PI / 360), num2 = snap.w.length, wide = num2 < 2 ? 2.6 : num2 < 4 ? 4.4 : num2 < 6 ? 6.3 : 8.6, tallN = num2 < 3 ? 3.5 : 4.3, d = Math.max(tallN / 2 / (tan * R.h / H), wide / 2 / (tan * R.w / H)), hi = me.a.base || 0;
  _v.set(snap.x + s * d, hi + 1.75 + d * (num2 > 2 ? .3 : .16), snap.z + c * d); confine(_v, PLAZA.r + 4, 13.6, 105 + SH, 8.9, 53.6); cam.lerp(_v, 1 - Math.exp(-6 * dt)); look.lerp(_v.set(snap.x, hi + 1.55, snap.z), 1 - Math.exp(-8 * dt));
  Object.assign($('snapBox').style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' });
  if (n !== snap.n) { snap.n = n; $('snapN').textContent = n > 0 && n < 4 ? n : ''; if (n > 0 && n < 4) sfx.tick(3); }
}
function takeSnap() { // 그린 바로 그 순간에 베껴야 한다
  if (!snap || performance.now() < snap.at) return; const R = snapRect(), gl = $('gl'), k = gl.width / innerWidth, W = innerWidth < innerHeight ? 1080 : 1440, m = 44, w = W - m * 2, h = Math.round(w * R.h / R.w), H = h + m + 190, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
  const who = snap.w.map(i => i === myId ? me.name : people.get(i)?.name).filter(Boolean).join(', '), ms = now(), dt = new Date(ms + 9 * 3600e3), to = Math.ceil((target() - ms) / 1000);
  g.fillStyle = '#fff6ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#2b1226'; g.fillRect(m, m, w, h); g.drawImage(gl, R.x * k, R.y * k, R.w * k, R.h * k, m, m, w, h);
  let fs = 62; g.fillStyle = '#2b1226'; g.textBaseline = 'middle'; do g.font = `${fs}px "Do Hyeon","Apple SD Gothic Neo",sans-serif`; while (g.measureText(who).width > w && (fs -= 3) > 26); g.fillText(who, m, m + h + 66, w);
  g.font = '42px "Do Hyeon","Apple SD Gothic Neo",sans-serif'; g.fillStyle = '#d9261c'; g.fillText(to <= 0 ? '새해 복 많이 받으세요' : `2027년까지 ${to >= 3600 ? Math.floor(to / 3600) + '시간 ' : ''}${to >= 60 ? Math.floor(to / 60) % 60 + '분' : to + '초'}`, m, m + h + 134); g.fillStyle = '#2b1226'; g.textAlign = 'right'; g.fillText(dt.toISOString().slice(0, 16).replace(/-/g, '.').replace('T', ' '), W - m, m + h + 134);
  closeSnap(); sfx.shutter(); $('flash').style.transition = 'none'; $('flash').style.opacity = calm ? .25 : .8; requestAnimationFrame(() => requestAnimationFrame(() => { $('flash').style.transition = ''; $('flash').style.opacity = 0; }));
  cv.toBlob(b => { if (!b) { toast('사진을 만들지 못했어요. 다시 찍어주세요'); return; } shotFile = new File([b], `newyear-${Math.floor(ms / 1000)}.jpg`, { type: 'image/jpeg' }); shotUrl = cv.toDataURL('image/jpeg', .9); $('phImg').src = shotUrl; if (nearMidnight()) { shotLater = true; toast('찍었어요! 사진은 파티 끝나고 보여줄게요'); } else setTimeout(showPhoto, 500); }, 'image/jpeg', .9);
}
function showPhoto() { if (!shotUrl || snap) return; if (nearMidnight() || typing()) { shotLater = true; return; } shotLater = false; for (const k in keys) keys[k] = false; $('photo').showModal(); }
setInterval(() => { if ($('photo').open && nearMidnight()) { $('photo').close(); shotLater = true; } else if (shotLater && !nearMidnight() && !typing() && !(now() > target() && now() - target() < HOME_AT() * 1000)) showPhoto(); }, 500); // 자정 직전엔 사진을 치우고, 파티가 끝나면 다시 보여준다
$('snapNo').onclick = closeSnap; $('phClose').onclick = () => $('photo').close(); $('phAgain').onclick = () => { $('photo').close(); startSelfie(); }; $('phHow').hidden = !matchMedia('(pointer:coarse)').matches;
$('phSave').onclick = async () => { if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [shotFile] })) { try { await navigator.share({ files: [shotFile] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = shotUrl; a.download = shotFile.name; document.body.append(a); a.click(); a.remove(); };

// 새해 점: 카드 세 장 중 하나를 고른다. 첫 점은 공짜, 다시 보면 복채 10냥
const FEE = 10; let tellN = +store.get('ny-tell-' + code) || 0;
function openFortune() { told = null; $('fPick').hidden = false; $('fOut').hidden = true; $('fAsk').textContent = tellN ? `카드 한 장 고르세요. 복채 ${FEE}냥이에요. 지금 ${coins}냥 있어요` : '카드 한 장 고르세요. 첫 점은 공짜예요'; for (const b of $('fCards').children) b.className = ''; if (!$('fortune').open) $('fortune').showModal(); seer.wave = 2; }
for (const b of $('fCards').children) b.onclick = () => {
  if (told) return; if (tellN && purseLeft() < FEE) { $('fAsk').textContent = `복채가 모자라요. 디디알이나 펀치로 엽전을 벌어 오세요`; return; }
  if (tellN) earn(-FEE); store.set('ny-tell-' + code, ++tellN); const f = told = tell(); b.className = 'up'; sfx.lantern();
  setTimeout(() => { if (told !== f) return; $('fPick').hidden = true; $('fOut').hidden = false; $('fWho').textContent = `${me.name} 님의 2027년`; $('fGrade').textContent = f.g; $('fHead').textContent = f.head; $('fRows').replaceChildren(...f.rows.map(([k, n, x]) => { const l = document.createElement('li'), a = document.createElement('b'), m = document.createElement('i'), p = document.createElement('span'); a.textContent = k; m.textContent = '●'.repeat(n) + '○'.repeat(5 - n); m.setAttribute('aria-label', `5점 중 ${n}점`); p.textContent = x; l.append(a, m, p); return l; })); $('fLuck').textContent = `행운의 물건은 ${f.item}, 행운의 시간은 ${f.when}`; sfx.coin(); seerTalk.say(pick(AFTER[f.g]), 5000); }, 750);
};
$('fAgain').onclick = openFortune; $('fClose').onclick = $('fNo').onclick = () => $('fortune').close(); $('fTell').onclick = () => { if (told) speak(`내 2027년은 ${told.g}. ${told.head}`); $('fortune').close(); };

// ── 자정 연출
const frontRoofs = world.roofs.filter(r => r[2] < 5 && r[2] > -95 && Math.abs(r[0]) < 62), nearRoofs = frontRoofs.filter(r => r[2] > -70 && r[2] < -12), ROOFC = ['#ff4d8d', '#35d6ff', '#ffd52e', '#ff5a2c'].map(c => new T.Color(c));
let nextFly = 0, flyIdx = 0, nextRoof = 0, lastBar = -1;
let wasParty = now() >= MIDNIGHT, lastSec = -1, partyT0 = wasParty ? -99 : 0, nextShell = 0, shake = 0, cues = []; let nextBig = 0, bigSide = 1, bigN = 0, sky = 0, skyOn = false, touched = -9;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function big(text, small, cls) { $('big').className = cls || ''; $('big').replaceChildren(); if (!text) return; const s = document.createElement('span'); s.textContent = text; $('big').append(s); if (small) { const m = document.createElement('small'); m.textContent = small; $('big').append(m); } }
const side = s => s * (innerWidth < innerHeight ? 10 : 20);
function begin(t) {
  partyT0 = t; nextShell = 0; nextBig = t + 2.4; nextFly = 0; flyIdx = 0; shake = calm ? 0 : .6; sfx.bell(.85); $('flash').style.transition = 'none'; $('flash').style.opacity = calm ? .3 : .85; requestAnimationFrame(() => requestAnimationFrame(() => { $('flash').style.transition = ''; $('flash').style.opacity = 0; }));
  big('2027', '새해 복 많이 받으세요', 'text'); horseTag.say('퇴근합니다', 3000);
  cues = [[.35, () => sfx.newYear()], [2.1, () => sfx.bell(.85)], [4.2, () => sfx.bell(.85)], ...Array.from({ length: 8 }, (_, i) => [10.5 + i * 6.32, () => sfx.bell(.55)]), [1.3, () => { sfx.rocket(); fw.launch(0, -14, 0, 24, -20, 't:2027', true); }], [2.6, () => sfx.baa()], [4.2, () => big('전원 기립', '광란의 허리춤 시작', 'text')], [5, () => fw.launch(-6, -14, side(-1), 27, -24, 't:새해복', true)], [8.5, () => big('엉덩이 발사', '한 마리씩 갑니다', 'text')], [11, () => big('')], [9, () => fw.launch(6, -14, side(1), 27, -24, 't:대박', true)]];
}
function backHome() { wasHome = false; for (const n of npcs) { n.x = n.x0; n.z = n.z0; n.r = n.r0; n.step = 0; n.said = false; n.a.root.visible = true; n.a.root.position.set(n.x, 0, n.z); n.col[2] = .75; } giant.root.position.y = 0; }
// 한 마리의 퇴근길: 무대 옆 골목으로 빠져서 건물 사이로 사라진다
function goHome(n, dt, ht, t, beat) {
  const leave = 3.5 + n.i * 1.35, stay = n.i === 7 || n.i === 11, sd = n.x0 < 0 ? -1 : 1; let mode = 'tired';
  if (ht > 75 && !stay) { n.a.root.visible = false; n.tag.place(0, -99, 0); n.col[2] = -9; return; }
  if (ht > leave - 1.2 && !n.said) { n.said = true; if (me) n.tag.say(HOME_SAY[n.i % HOME_SAY.length], 5200); }
  if (ht > leave && stay) mode = 'sleep';
  else if (ht > leave && n.a.root.visible) {
    n.col[2] = -9; mode = 'trudge'; const [gx, gz] = [[sd * 18, -5.5], [sd * 42, -21], [sd * 66, -25.5]][n.step] || [n.x, n.z], dx = gx - n.x, dz = gz - n.z, d = Math.hypot(dx, dz);
    if (d < .6) { if (++n.step > 2) { n.a.root.visible = false; n.tag.say('', 1); } } else { const v = (3 + n.i % 4 * .25) * dt; n.x += dx / d * v; n.z += dz / d * v; const r = Math.atan2(dx, dz) + Math.sin(t * 1.3 + n.i) * .18; n.r += Math.atan2(Math.sin(r - n.r), Math.cos(r - n.r)) * Math.min(1, dt * 4); }
    for (const s of STALLS) { const ax = n.x - s.x, az = n.z - s.z, q = Math.hypot(ax, az) || .01; if (q < 2.3) { n.x = s.x + ax / q * 2.3; n.z = s.z + az / q * 2.3 - dt * 1.5; } }
  }
  n.a.shades.visible = false; n.a.update(dt, t, beat, { mode }); n.a.root.position.set(n.x, 0, n.z); n.a.root.rotation.set(0, n.r, 0); n.a.root.scale.setScalar(1);
  if (n.a.root.visible) n.tag.place(n.x, mode === 'sleep' ? 1.9 : 2.6, n.z); else n.tag.el.hidden = true;
}
function finish() { rehearsal = 0; if (me?.fly >= 0) me.fly = 5.4; big(''); toast('미리보기 끝. 진짜는 자정에 만나요.'); }

// ── 매 프레임
const maxRatio = ratio, minRatio = Math.min(ratio, .85); let quick = 0, ups = 0;
let prev = performance.now(), slow = 0; const cam = new T.Vector3(0, 5, 18), look = new T.Vector3(0, 4, -8), f2 = n => String(n).padStart(2, '0');
function frame() {
  requestAnimationFrame(frame);
  const p0 = performance.now(), raw = (p0 - prev) / 1000, dt = Math.min(.05, raw), t = p0 / 1000; prev = p0;
  if (document.hasFocus() && raw < .3) { // 느리면 해상도만 낮추고, 다시 빨라지면 되돌린다. 빛 번짐은 끄지 않는다(불꽃이 밋밋해진다)
    if (raw > .034) { quick = 0; if (++slow > 90 && ratio > minRatio) { ratio = Math.max(minRatio, ratio - .35); slow = 0; resize(); } } else { slow = Math.max(0, slow - 1); quick += raw; if (quick > 8 && ratio < maxRatio && ups < 3) { ups++; quick = 0; ratio = Math.min(maxRatio, ratio + .35); resize(); } }
  }
  const ms = now(), left = target() - ms, party = left <= 0, beat = ms / audio.BEAT, sec = Math.ceil(left / 1000);
  if (party && !wasParty) begin(t); if (!party && wasParty) { big(''); cues = []; backHome(); } wasParty = party; const pt = party ? t - partyT0 : 0;
  const ht = party ? (ms - target()) / 1000 - HOME_AT() : -1, home = ht > 0, fest = party && !home;
  if (home && !wasHome) { wasHome = true; if (ht < 4 && me) { big('집에 가자', '아 진짜 잘 놀았다', 'text'); sfx.baa(); cues.push([pt + 4.5, () => big('')], [pt + 34, () => rehearsal || toast('광장은 계속 열려 있어요. 더 놀다 가도 돼요.')]); } }
  if (rehearsal && ht > 44) finish();
  cues = cues.filter(c => pt >= c[0] ? (c[1](), false) : true);
  if (sec !== lastSec) {
    lastSec = sec; const s = Math.max(0, sec), clock = `${f2(Math.floor(s / 3600))}:${f2(Math.floor(s / 60) % 60)}:${f2(s % 60)}`;
    $('clockLabel').textContent = party ? '지금은' : rehearsal ? '미리보기 자정까지' : '2027년까지'; $('clockNum').textContent = party ? '2027년' : clock; $('joinTime').textContent = party ? '2027년이 됐어요. 광란의 허리춤이 한창이에요.' : `2027년까지 ${clock}`;
    $('btnPreview').hidden = !isHost || MIDNIGHT - ms < 90000; $('btnRocket').hidden = !party;
    if (!party && sec === 60 && me && me.z > 28 + SH) toast('1분 남았어요. 광장으로 모이세요!'); if (!party && sec === 10) turnBack = t + 2.5; // 다들 무대를 보게 돌려준다
    if (!party && sec <= 10 && sec > 0 && me) { big(String(sec)); sfx.count(sec); }
  }
  world.screen(home ? '조심히 들어가세요' : party ? '새해 복 많이 받으세요' : '2027년까지', party ? '2027' : $('clockNum').textContent, party, home ? 0 : beat); world.update(dt, t, beat, fest); if (ms >= MIDNIGHT && !(juke.st?.t >= MIDNIGHT)) juke.set({ v: '', t: MIDNIGHT, n: '' }); /* 자정이 되면 틀어둔 영상은 끝난다 */ world.follow(me ? me.x : 0, me ? me.z - 5 : 4); juke.rest(fest); juke.tick(); { const club = !!me && inClub(me); juke.duck(club || fest, dt); audio.music(ms, fest || club && (party || sec > 10), juke.active && !club && !fest || partyT0 > 0 && pt < 4.1); /* 자정 종이 먼저 두 번 울리고 음악이 들어온다 */ }

  // 불꽃놀이: 집에 갈 때까지 1분은 쉴 틈 없이, 그 뒤엔 띄엄띄엄
  if (fest && t > nextBig) { const fresh = pt >= 0 && pt < 290 && partyT0 > 0; nextBig = t + (fresh ? 1.7 + Math.random() * 1.6 : 7 + Math.random() * 6); bigSide = -bigSide; if (!document.hidden) fw.launch(bigSide * 8, -18, bigSide * (5 + Math.random() * 13), 30 + Math.random() * 6, -26 - Math.random() * 6, BIG[bigN++ % 3], true); }
  if (fest && t > nextShell) { const fresh = pt >= 0 && pt < 290 && partyT0 > 0; nextShell = t + (fresh ? .22 + Math.random() * .5 : 1.2 + Math.random() * 2.2); if (!document.hidden) { const near = Math.random() < .4, sd = Math.random() < .5 ? -1 : 1; fw.launch(near ? sd * 20 : (Math.random() - .5) * 26, near ? 9 : -18, near ? sd * (4 + Math.random() * 10) : (Math.random() - .5) * 40, near ? 11 + Math.random() * 4 : 17 + Math.random() * 8, near ? -9 : -22 - Math.random() * 8, pick(['peony', 'peony', 'ring', 'willow', 'heart', 'peony', 't:' + pick(['복', '양', '2027', '대박', '건강'])]), true, near ? 3.2 : 1.5, near); } }

  if (fest && !document.hidden && (pt > 9 || partyT0 < 0)) { // 한 마리씩 줄줄이 발사
    if (t > nextFly) { const first = partyT0 > 0 && pt < 34; if (!first && Math.random() < .07) { npcs.forEach((n, i) => setTimeout(() => ignite(n, i % 4 ? 0.12 : .4), i * 130)); nextFly = t + 9; } else { const n = first ? npcs[flyIdx++ % npcs.length] : pick(npcs); ignite(n); nextFly = t + (first ? .75 + Math.random() * .7 : 1.4 + Math.random() * 2.6); } }
  }
  if (fest && !document.hidden) { // 빌딩 옥상 폭죽
    const fresh = partyT0 > 0 && pt < 290, bar = Math.floor(beat / 8);
    if (t > nextRoof) { nextRoof = t + (fresh ? .3 + Math.random() * .45 : 1.5 + Math.random() * 2.5); const [x, y, z] = pick(frontRoofs); fw.launch(x, z, x + (Math.random() - .5) * 10, y + 8 + Math.random() * 9, z + 3, pick(['peony', 'ring', 'willow', 'peony']), true, y); }
    if (bar !== lastBar) { lastBar = bar; if (fresh && bar % 2 === 0) { sfx.boom(.5); for (const r of nearRoofs) fw.launch(r[0], r[2], r[0], r[1] + 9, r[2] + 2, 'mini', true, r[1]); } } // 네 마디마다 일제 사격
    if (fresh ? beat % 8 < 5 : beat % 32 < 4) nearRoofs.forEach((r, i) => { if (Math.random() < dt * 60) fw.fountain(r, ROOFC[(i + bar) % ROOFC.length], 2); });
  }

  // 나
  if (me) {
    let mx = joy[0], mz = joy[1]; if (!typing()) { mx += (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); mz += (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); }
    const px = me.x, pz = me.z, l = Math.hypot(mx, mz); me.moving = l > .15 && me.emote !== 'bow' && !(me.fly >= 0);
    me.dash = me.moving && (push > 1.45 || !typing() && !!(keys.ShiftLeft || keys.ShiftRight)); /* 시프트를 누르거나 스틱을 테두리 밖까지 밀면 달린다 */ if (me.dash && Math.random() < dt * 34) fw.add(me.x + (Math.random() - .5) * .5, (me.a.base || 0) + .15, me.z + (Math.random() - .5) * .5, 0, 1 + Math.random(), 0, WHITE, .3 + Math.random() * .25, .22, 1, 2);
    if (me.moving) { const k = Math.min(1, l) / l * (me.dash ? 16.5 : 8.8) * dt, c = Math.cos(yaw), s = Math.sin(yaw), wob = Math.sin(t * 2) * me.drunk * .35, dx = (mx * c + mz * s) * k, dz = (-mx * s + mz * c) * k; me.x += dx * Math.cos(wob) - dz * Math.sin(wob); me.z += dx * Math.sin(wob) + dz * Math.cos(wob); const r = Math.atan2(dx, dz); me.r += Math.atan2(Math.sin(r - me.r), Math.cos(r - me.r)) * Math.min(1, dt * 14); }
    for (const [cx, cz, cr] of COLLIDE) { const dx = me.x - cx, dz = me.z - cz, d = Math.hypot(dx, dz) || .01, m = cr + .4; if (d < m) { me.x = cx + dx / d * m; me.z = cz + dz / d * m; } } confine(me, PLAZA.r, 10.2, 95 + SH); stageWalk(me, px, pz);
    pushState(); nearStall = null; { let q = 1; for (const s of SPOTS) { if (s.id === 'old' && party) continue; const d = Math.hypot(me.x - s.x, me.z - s.z) / (s.r || 3.6); if (d < q) { q = d; nearStall = s; } } }
    const use = nearStall && !(nearStall.id === me.held) ? nearStall.use + (costOf(nearStall) ? ` (${costOf(nearStall)}냥)` : '') : ''; if ($('btnUse').dataset.v !== use) { $('btnUse').dataset.v = use; $('btnUse').textContent = use; $('btnUse').hidden = !use; }
    const it = DRINK.includes(me.held) ? '건배' : me.held && me.held !== 'spark' ? '한 입 먹기' : me.held === 'spark' ? '스파클라 끄기' : ''; if ($('btnItem').dataset.v !== it) { $('btnItem').dataset.v = it; $('btnItem').textContent = it; $('btnItem').hidden = !it; }
    me.update(dt, t, beat, fest);
  }
  for (const p of people.values()) { p.update(dt, t, beat, fest); if (p0 - p.seen > 75000) { p.gone(); people.delete(p.id); count(); } }
  for (const n of npcs) { lift(n, dt); if (home && !(n.fly >= 0)) { goHome(n, dt, ht, t, beat); continue; } const up = party && (pt > .3 + n.d || partyT0 < 0); n.a.shades.visible = up && n.a.wear; n.a.update(dt, t, beat, n.fly >= 0 ? { mode: 'jump', since: .3, crazy: true } : { crazy: up, style: n.club % 2 ? 0 : 1, mode: n.club >= 0 && (up ? Math.floor(beat / 16) % 2 : sec > 10) ? 'club' : up ? 'dance' : sec <= 10 ? 'tremble' : n.lazy ? 'sleep' : 'four', wild: 1.25 }); if (Math.random() < dt * (party ? .035 : .008) && me) n.tag.say(pick(n.club >= 0 && (!party || Math.random() < .4) ? CLUB_SAY : party ? NPC_SAY : NPC_IDLE), 2800); n.a.root.position.x = n.x; const hy2 = ride(n, dt); n.a.root.rotation.y = n.r0; if (n.fly >= .9 && n.fly < 2.5) n.a.root.rotation.y += n.fly * 9; n.tag.place(n.x, hy2 + (party ? 2.4 : 1.8), n.z); if (!party && n.fly >= 0) { n.fly = 99; ride(n, 0); n.a.root.position.y = 0; } }
  runAlley(dt, t, beat, fest, home);
  if (me) { prize.update(dt, t, beat, me, camera.position, home ? 'tired' : 'dance', fest); const pin = Math.hypot(me.x - prize.x, me.z - prize.z) < 11; if (pin && !prizeIn) prizeSay(); prizeIn = pin; prizeTag.place(prize.x, 6.9, prize.z); if (!pin || arcade.on) prizeTag.el.hidden = true; if (pin && Math.random() < dt * 9) spray(prize.x + (Math.random() - .5) * 5, 2 + Math.random() * 5, prize.z - 2, 1); }
  if (me) { seer.update(dt, t, beat, me, camera.position, home ? 'tired' : fest ? 'dance' : 'stand', fest); const [sx, sz] = SEER.at, sd2 = Math.hypot(me.x - sx, me.z - sz), inside = sd2 < 7; if (inside && !seerIn) { seerTalk.say(pick(HELLO), 3600); seer.wave = 2.4; } seerIn = inside; seerTag.place(sx, 6.4, sz); if (sd2 > 34 || arcade.on) seerTag.el.hidden = true; seerTalk.place(sx, 3.1, sz); if (sd2 > 26) seerTalk.el.hidden = true; if ($('fortune').open && soon()) $('fortune').close(); } else seerTag.el.hidden = true;
  // 2026년 말은 로켓 퇴근, 2027년 붉은 양이 솟는다
  const hy = party ? (partyT0 < 0 ? 99 : Math.max(0, pt - 1.3) ** 2 * 5) : 0; oldHorse.root.visible = hy < 60; oldHorse.root.position.set(-7.2, 1.68 + hy, -9.4 + hy * .25); oldHorse.root.rotation.y = hy * .5;
  if (hy < 60) { oldHorse.update(dt, t, beat, { mode: party ? 'jump' : 'stand', since: .3, raise: party ? 0 : clamp(2.6 - (performance.now() - byeAt) / 1000, 0, 1) }); if (hy > 0) for (let i = 0; i < 6; i++) fw.add(-7.2 + (Math.random() - .5) * .6, 1.9 + hy, -9.4 + hy * .25, (Math.random() - .5) * 2, -6, 0, GOLD, .7, .5, 1); } horseTag.place(-7.2, 4.2 + hy, -9.4); if (hy > 25 || !me) horseTag.el.hidden = true;
  giant.root.visible = party && (pt > 2.2 || partyT0 < 0); if (giant.root.visible) { const u = partyT0 < 0 ? 1 : clamp((pt - 2.2) / 2.6, 0, 1), e = 1 - (1 - u) ** 3; const dn = clamp((ht - 12) / 16, 0, 1); giant.root.position.set(0, -36 + e * 36 - dn * dn * 46, -41); giant.root.visible = dn < 1; giant.shades.visible = !home; giant.update(dt, t, beat, { crazy: true, mode: home ? 'tired' : 'dance', wild: 1.1 }); }
  if (preview) { preview.root.rotation.y = .1 + Math.sin(t) * .35; preview.update(dt, t, beat, { mode: 'dance' }); }
  stallTags.forEach((g, i) => { me ? g.place(STALLS[i].x, 3.7, STALLS[i].z) : g.el.hidden = true; });

  // 카메라: 축제 중엔 하늘이 더 보이게
  const tall = innerWidth < innerHeight;
  if (me) {
    // 20초마다 6초씩 하늘을 올려다보며 대형 불꽃 연발. 움직이거나 화면을 돌리는 중이면 카메라는 그대로 둔다
    const show = fest && partyT0 > 0 && pt > 11 && (pt - 11) % 20 < 6; if (show && !skyOn && !document.hidden) [-15, 15, 0, -20, 20].forEach((x, i) => cues.push([pt + .2 + i * .75, () => fw.launch(x * .4, -18, tall ? x * .6 : x, 31 + (i % 2) * 5, -27, BIG[i % 3], true)])); skyOn = show;
    if (me.moving || drag) touched = t; sky += ((show && !calm && t - touched > 2 ? 1 : 0) - sky) * Math.min(1, dt * 2.2); const fov = (tall ? 68 : 58) + sky * 8; if (Math.abs(camera.fov - fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (t < turnBack && !drag) yaw += (Math.round(yaw / (2 * PI)) * 2 * PI - yaw) * Math.min(1, dt * 4);
    const free = !arcade.on, d = 8.8 * zoom, up = (party ? 2.2 : 1.5) + sky * 4.6; _v.set(me.x + Math.sin(yaw) * d, clamp((party ? 2.9 : 3.5) + (zoom - 1) * 4 - pitch * .5, .6, 9) + (me.a.base || 0) * .8, me.z + Math.cos(yaw) * d); confine(_v, PLAZA.r + 4, 13.6, 105 + SH, 8.9, 53.6); if (free) cam.lerp(_v, 1 - Math.exp(-6 * dt)); _v.set(me.x - Math.sin(yaw) * 6, 2.9 + up + pitch + me.y * .85 + (me.a.base || 0) * .8, me.z - Math.cos(yaw) * 6); if (free) look.lerp(_v, 1 - Math.exp(-7 * dt));
  } else { const a = Math.sin(t * .12) * .06; cam.set(Math.sin(a) * 16, 3.2, 17); look.set(0, tall ? 1.5 : 5.6, -6); if (preview) preview.root.position.set(tall ? 0 : 1.7, tall ? 4.15 : .3, tall ? 9 : 10); if (!tall && preview) look.x = 0; }
  if (me && arcade.on) { const g = arcade.spot(); cam.lerp(_v.set(...g.cam), 1 - Math.exp(-5 * dt)); look.lerp(_v.set(...g.look), 1 - Math.exp(-6 * dt)); const w = innerWidth, h = innerHeight; tall ? camera.setViewOffset(w, h, 0, h * .3, w, h) : camera.setViewOffset(w, h, -(w >= 1000 && h > 640 ? Math.min(350, w * .27) : Math.min(230, w * .16)), 0, w, h); }
  runGames(dt, t, ms);
  if (me && snap) { touched = t; runSnap(dt); }
  if (me) world.alley.fade(me, cam, dt);
  camera.position.copy(cam); if (shake > .01) { shake *= Math.exp(-dt * 1.5); camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; } camera.lookAt(look);
  if (fest && !calm) camera.rotateZ(Math.sin(beat * PI) * .008);
  camera.updateMatrixWorld(); fw.update(dt, innerHeight * ratio); lanterns.update(dt, t);
  juke.place(camera, MONITOR);
  post.render(scene, camera, t); takeSnap();
}
frame();
