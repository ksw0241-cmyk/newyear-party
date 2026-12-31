// 유튜브 공식 플레이어를 무대 모니터 자리에 맞춰 붙이고, 모두 같은 지점을 재생한다.
import * as T from './vendor/three.module.min.js';
export function videoId(s) {
  s = String(s).trim(); if (/^[\w-]{11}$/.test(s)) return s;
  try { const u = new URL(/^https?:/.test(s) ? s : 'https://' + s), h = u.hostname.replace(/^(www|m|music)\./, ''); let v = '';
    if (h === 'youtu.be') v = u.pathname.slice(1, 12); else if (h === 'youtube.com') v = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/) || [])[1] || '';
    return /^[\w-]{11}$/.test(v) ? v : ''; } catch { return ''; }
}
let api; const load = () => api ||= new Promise((ok, no) => { window.onYouTubeIframeAPIReady = () => ok(window.YT); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(); }; document.head.append(s); });
const W = 640, H = 360, v3 = new T.Vector3();

export class Jukebox {
  constructor(o) { Object.assign(this, o); this.el = document.getElementById('yt'); this.st = null; this.active = false; this.docked = false; this.muted = false; this.last = 0; this.lead = 1.5; this.off = 0; this.sought = -1e9; this.vol = 1; this.level = 1; this.at = -1; this.moved = 0; }
  set(st) { // 가장 나중에 고른 곡이 이긴다
    if (this.st && st.t <= this.st.t) return false; this.st = st; this.active = !!st.v; this.failed = false; this.play(); return true;
  }
  async play() {
    const st = this.st; this.startedAt = 0; this.off = 0; this.sought = -1e9; this.played = false;
    if (!st.v) { this.player?.stopVideo?.(); this.el.className = ''; this.dock(false); this.onVideo(false); return; }
    try {
      const YT = await load(); if (this.st !== st) return;
      if (!this.player) await (this.making ||= new Promise(ok => { this.player = new YT.Player('ytp', { width: W, height: H, videoId: st.v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { this.ready = true; ok(); }, onStateChange: e => this.change(e.data), onError: e => this.fail(e.data) } }); }));
      else if (!this.ready) await this.making;
      if (this.st !== st) return;
      this.el.classList.add('on'); this.onVideo(true); this.mute(this.muted); this.player.loadVideoById(st.v, (this.now() - st.t) / 1000 < 6 ? 0 : (this.now() - st.t) / 1000 + this.lead); this.startedAt = performance.now();
    } catch { this.active = false; this.onError('유튜브를 불러오지 못했어요'); }
  }
  change(s) { this.state = s; if (s === 1) { this.played = true; if (this.auto) { this.auto = false; setTimeout(() => this.dock(false), 700); } } if (s === 0 && this.active) { this.player.seekTo(0); this.player.playVideo(); } }
  fail(c) { if (this.failed) return; this.failed = true; this.active = false; this.el.className = ''; this.dock(false); this.onVideo(false); this.onError(c === 101 || c === 150 ? '이 영상은 유튜브 밖 재생이 막혀 있어요. 다른 영상을 골라주세요.' : '이 영상을 재생할 수 없어요. 다른 링크를 넣어주세요.'); }
  want() { const d = this.player.getDuration?.() || 0; return d ? ((this.now() - this.st.t) / 1000) % d : 0; }
  sync() { // 건너뛰면 다시 불러오느라 소리가 끊긴다. 4초 넘게, 연달아 어긋날 때만, 30초에 한 번까지 맞춘다
    const live = this.player.getVideoData?.()?.isLive, d = this.player.getDuration?.() || 0, t = performance.now(); if (live || d < 20) return;
    let diff = this.want() - this.player.getCurrentTime(); diff -= Math.round(diff / d) * d;
    if (this.check) { this.check = false; if (Math.abs(diff) < 8) this.lead = Math.min(6, Math.max(0, this.lead + diff)); } // 불러오는 데 걸린 시간만큼 다음엔 앞서 간다
    if (Math.abs(diff) < 4) { this.off = 0; return; }
    if (++this.off < 2 || t - this.sought < 30000) return; this.off = 0; this.sought = t; this.check = true; this.player.seekTo((this.want() + this.lead) % d, true);
  }
  // 영상 시계가 3초 넘게 안 가면 광고(또는 멈춤)로 보고 건너뛰러 갈 버튼을 띄운다. 시계가 다시 가면 무대로 돌려보낸다
  watch(t) {
    const on = this.active && this.ready && !this.resting && this.startedAt; if (!on) { this.stick(false); return; }
    const c = this.player.getCurrentTime?.() || 0; if (Math.abs(c - this.at) > .05) { this.at = c; this.moved = t; if (this.ad && this.state === 1) { this.ad = false; this.dock(false); } }
    this.stick(t - Math.max(this.moved, this.startedAt) > 3000 && !this.docked);
  }
  stick(on) { if (on !== !!this.stuck) { this.stuck = on; this.onStuck(on); } }
  showAd() { this.ad = true; this.dock(true); }
  tick() { const t = performance.now(); if (t - (this.seen || 0) > 400) { this.seen = t; this.watch(t); } if (!this.active || !this.ready || this.resting || t - this.last < 5000) return; this.last = t;
    if (this.state === 1) { if (t - this.moved < 1500) this.sync(); } else if (this.startedAt && t - this.startedAt > 5000 && !this.played && !this.docked && !this.auto) { this.auto = true; this.dock(true); } } // 자동 재생이 막힌 폰: 눌러서 시작하도록 앞으로 꺼낸다
  mute(m) { this.muted = m; this.sent = null; this.volume(); }
  volume() { if (!this.ready) return; const v = this.muted ? 0 : Math.min(100, Math.round(Math.round(this.vol * 15) * 5 * this.level)); if (v === this.sent) return; const was = this.sent; this.sent = v; if (!v) this.player.mute(); else { if (!was) this.player.unMute(); this.player.setVolume(v); } }
  setLevel(v) { this.level = v; this.volume(); }
  duck(on, dt) { const to = on ? 0 : 1; if (this.vol === to) return; this.vol = on ? Math.max(0, this.vol - dt * 2) : Math.min(1, this.vol + dt * 2); this.volume(); } // 클럽 안에서는 유튜브 소리만 줄인다. 영상은 계속 돈다
  rest(on) { on = on && this.active; if (on === !!this.resting) return; this.resting = on; if (!this.ready) return; if (on) { this.dock(false); this.player.pauseVideo?.(); } else if (this.active) this.player.playVideo?.(); this.el.classList.toggle('on', !on && this.active); this.onVideo(!on && this.active); } // 자정 파티 동안 쉰다
  dock(on) { on = on && this.active; this.docked = on; this.el.classList.toggle('dock', on); if (!on) this.auto = this.ad = false; this.onDock(on); }
  park() { this.put(`scale(${Math.min(1, innerWidth / W)})`); }
  put(s) { if (s !== this.tf) this.el.style.transform = this.tf = s; }
  place(cam, m) { // 모니터 네 모서리에 맞춰 화면을 비튼다
    if (!this.active || this.docked || !this.ready) return; const q = [];
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { v3.set(m.x + a * m.w / 2, m.y + b * m.h / 2, m.z).applyMatrix4(cam.matrixWorldInverse); if (v3.z > -.3) return this.park(); v3.applyMatrix4(cam.projectionMatrix); q.push([(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]); }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1 || q.every(p => p[0] < 0) || q.every(p => p[0] > innerWidth) || q.every(p => p[1] < 0) || q.every(p => p[1] > innerHeight)) return this.park();
    const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    this.put(`matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].map(n => +n.toFixed(7)).join()})`);
  }
}
