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
  constructor(o) { Object.assign(this, o); this.el = document.getElementById('yt'); this.st = null; this.active = false; this.docked = false; this.muted = false; this.last = 0; }
  set(st) { // 가장 나중에 고른 곡이 이긴다
    if (this.st && st.t <= this.st.t) return false; this.st = st; this.active = !!st.v; this.failed = false; this.play(); return true;
  }
  async play() {
    const st = this.st; this.startedAt = 0;
    if (!st.v) { this.player?.stopVideo?.(); this.el.className = ''; this.dock(false); this.onVideo(false); return; }
    try {
      const YT = await load(); if (this.st !== st) return;
      if (!this.player) await (this.making ||= new Promise(ok => { this.player = new YT.Player('ytp', { width: W, height: H, videoId: st.v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { this.ready = true; ok(); }, onStateChange: e => this.change(e.data), onError: e => this.fail(e.data) } }); }));
      else if (!this.ready) await this.making;
      if (this.st !== st) return;
      this.el.classList.add('on'); this.onVideo(true); this.mute(this.muted); this.player.loadVideoById(st.v, Math.max(0, (this.now() - st.t) / 1000 < 4 ? 0 : (this.now() - st.t) / 1000)); this.startedAt = performance.now();
    } catch { this.active = false; this.onError('유튜브를 불러오지 못했어요'); }
  }
  change(s) { this.state = s; if (s === 1) { if (this.auto) { this.auto = false; setTimeout(() => this.dock(false), 700); } this.sync(); } if (s === 0 && this.active) { this.player.seekTo(0); this.player.playVideo(); } }
  fail(c) { if (this.failed) return; this.failed = true; this.active = false; this.el.className = ''; this.dock(false); this.onVideo(false); this.onError(c === 101 || c === 150 ? '이 영상은 유튜브 밖 재생이 막혀 있어요. 다른 영상을 골라주세요.' : '이 영상을 재생할 수 없어요. 다른 링크를 넣어주세요.'); }
  want() { const d = this.player.getDuration?.() || 0; return d ? ((this.now() - this.st.t) / 1000) % d : 0; }
  sync() { const live = this.player.getVideoData?.()?.isLive, d = this.player.getDuration?.() || 0; if (live || d < 5) return; const w = this.want(), diff = Math.abs(w - this.player.getCurrentTime()); if (Math.min(diff, d - diff) > 2) this.player.seekTo(w, true); }
  tick() { const t = performance.now(); if (!this.active || !this.ready || t - this.last < 5000) return; this.last = t;
    if (this.state === 1) this.sync(); else if (this.startedAt && t - this.startedAt > 5000 && !this.docked && this.state !== 3 && !this.auto) { this.auto = true; this.dock(true); } } // 자동 재생이 막힌 폰: 눌러서 시작하도록 앞으로 꺼낸다
  mute(m) { this.muted = m; if (this.ready) m ? this.player.mute() : (this.player.unMute(), this.player.setVolume(75)); }
  dock(on) { on = on && this.active; this.docked = on; this.el.classList.toggle('dock', on); if (!on) this.auto = false; this.onDock(on); }
  place(cam, m) { // 모니터 네 모서리에 맞춰 화면을 비튼다
    if (!this.active || this.docked || !this.ready) return; const q = [];
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { v3.set(m.x + a * m.w / 2, m.y + b * m.h / 2, m.z).applyMatrix4(cam.matrixWorldInverse); if (v3.z > -.3) { this.el.style.visibility = 'hidden'; return; } v3.applyMatrix4(cam.projectionMatrix); q.push([(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]); }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1) { this.el.style.visibility = 'hidden'; return; }
    const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    this.el.style.visibility = ''; this.el.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].map(n => +n.toFixed(9)).join()})`;
  }
}
