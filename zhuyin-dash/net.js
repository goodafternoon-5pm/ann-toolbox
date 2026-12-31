/* ===== 手機連線（從一叫高下 zhuyin-duel/net.js 複製，只改了頻道名稱）=====
   主畫面和手機都連到免費的公共轉送站（MQTT over WebSocket），訊息同時走好幾站，其中一站壞掉也能玩。
   內容用 QR code 裡的鑰匙加密（AES-GCM），轉送站看不到內容；鑰匙只在網址 # 後面，不會送到伺服器。
   轉送站失效時，改 BROKERS 這份清單就好。 */
const BROKERS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
const rid = n => { const A = "abcdefghjkmnpqrstuvwxyz23456789"; return [...crypto.getRandomValues(new Uint8Array(n))].map(b => A[b % A.length]).join(""); };

function mqttLink(url, subTopic, onData, onState) {
  let ws, ready = false, buf = new Uint8Array(0), last = 0, wait = 1000, retry = 0;
  const te = new TextEncoder();
  const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
  const str = s => { const b = te.encode(s); return cat([b.length >> 8, b.length & 255], b); };
  const packet = (head, body) => { const l = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); l.push(n ? d | 128 : d); } while (n); return cat([head], l, body); };
  const send = p => { if (ws && ws.readyState === 1) ws.send(p); };
  const setReady = v => { if (ready !== v) { ready = v; onState(); } };
  function open() {
    clearTimeout(retry); buf = new Uint8Array(0); last = Date.now();
    let me;
    try { me = ws = new WebSocket(url, "mqtt"); } catch { again(); return; }
    me.binaryType = "arraybuffer";
    me.onopen = () => send(packet(0x10, cat(str("MQTT"), [4, 2, 0, 60], str("zy" + rid(16)))));
    me.onmessage = e => { if (me !== ws) return; last = Date.now(); buf = cat(buf, new Uint8Array(e.data)); parse(); };
    me.onclose = () => { if (me === ws) { setReady(false); again(); } };
    me.onerror = () => {};
  }
  function again() { clearTimeout(retry); retry = setTimeout(open, wait); wait = Math.min(wait * 2, 15000); }
  function parse() {
    for (;;) {
      let len = 0, mul = 1, i = 1;
      for (;; i++) { if (i >= buf.length) return; len += (buf[i] & 127) * mul; mul *= 128; if (!(buf[i] & 128)) break; }
      const from = i + 1; if (buf.length < from + len) return;
      const type = buf[0] >> 4, qos = (buf[0] >> 1) & 3, body = buf.slice(from, from + len); buf = buf.slice(from + len);
      if (type === 2) { if (body[1] === 0) send(packet(0x82, cat([0, 1], str(subTopic), [0]))); else ws.close(); }
      else if (type === 9) { wait = 1000; setReady(true); }
      else if (type === 3) onData(body.slice(2 + (body[0] << 8 | body[1]) + (qos ? 2 : 0)));
    }
  }
  setInterval(() => {
    if (!ws || ws.readyState > 1) return;
    if (Date.now() - last > 50000) { const old = ws; ws = null; try { old.close(); } catch {} setReady(false); again(); }   // 太久沒回應，重連
    else if (ready) send(new Uint8Array([0xC0, 0]));
  }, 20000);
  open();
  return { get ready() { return ready; }, pub: (topic, data) => { if (ready) send(packet(0x30, cat(str(topic), data))); },
    wake() { if (!ws || ws.readyState > 1) { wait = 1000; open(); } } };
}

/* 開一個房間。role 是 "host"（主畫面）或 "phone"（手機）。回傳 { send(物件), online() 連上幾站, wake() } */
async function openRoom(room, keyText, role, onMsg, onState) {
  const raw = Uint8Array.from(atob(keyText.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  const base = "ann-zhuyin-dash/" + room + "/", inT = base + (role === "host" ? "h" : "p"), outT = base + (role === "host" ? "p" : "h");
  const seen = new Set();
  const got = async d => {
    try {
      const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: d.slice(0, 12) }, key, d.slice(12))));
      if (seen.has(m.id)) return;                       // 同一則訊息會從好幾站送來，只處理一次
      seen.add(m.id); if (seen.size > 2000) seen.delete(seen.values().next().value);
      onMsg(m);
    } catch {}
  };
  const links = BROKERS.map(u => mqttLink(u, inT, got, () => onState && onState()));
  return {
    online: () => links.filter(l => l.ready).length,
    wake: () => links.forEach(l => l.wake()),
    async send(o) {
      const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify({ ...o, id: rid(12) }))));
      const d = new Uint8Array(12 + ct.length); d.set(iv); d.set(ct, 12);
      links.forEach(l => l.pub(outT, d));
    }
  };
}
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
