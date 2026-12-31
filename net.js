// 실시간 접속. 공용 MQTT 중계 두 곳에 동시에 보내고 중복은 버린다.
// 내용은 방 코드로 만든 키로 암호화하므로 중계 서버는 읽을 수 없다.
import mqtt from './vendor/mqtt.esm.js';
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();

export async function connect(code, myId, onMessage, onStatus) {
  const sha = s => crypto.subtle.digest('SHA-256', enc.encode(s));
  const key = await crypto.subtle.importKey('raw', await sha('key:' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'nyparty27/' + [...new Uint8Array(await sha('topic:' + code))].slice(0, 14).map(b => b.toString(16).padStart(2, '0')).join('');
  const seen = new Set();
  let n = 0;
  const session = Math.random().toString(36).slice(2, 7);
  const report = () => onStatus(clients.filter(c => c.connected).length);
  const clients = RELAYS.map(url => {
    const c = mqtt.connect(url, { keepalive: 25, reconnectPeriod: 2500, connectTimeout: 8000, queueQoSZero: false });
    c.on('connect', () => c.subscribe(topic, { qos: 0 }, () => report()));
    c.on('close', report);
    c.on('error', () => {});
    c.on('message', async (_, buf) => {
      if (buf.length > 24000) return;
      try {
        const u = new Uint8Array(buf);
        const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12))));
        if (!m || typeof m.i !== 'string' || m.i === myId) return;
        if (seen.has(m.u)) return;
        seen.add(m.u);
        if (seen.size > 3000) for (const k of seen) { seen.delete(k); if (seen.size < 2000) break; }
        onMessage(m);
      } catch { /* 다른 방이거나 깨진 메시지 */ }
    });
    return c;
  });
  const pack = async (type, data = {}) => {
    const u = session + myId + (n++);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ ...data, i: myId, u, t: type }))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv); out.set(ct, 12);
    return out;
  };
  const post = out => { for (const c of clients) if (c.connected) c.publish(topic, out); };
  let byePack = await pack('b'); // 창이 닫힐 때는 암호화할 틈이 없어 미리 만들어 둔다
  return {
    async send(type, data) { post(await pack(type, data)); },
    bye() { post(byePack); pack('b').then(b => byePack = b); },
  };
}
