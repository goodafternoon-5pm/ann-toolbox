/******************************************************
 * 一字千金「平板作答」後台（Google Apps Script）
 * 只負責在投影和平板之間傳遞題目與筆跡。
 * 資料放在 Google 的暫存區，最多 6 小時就自動消失，
 * 不寫進試算表，也不收學生姓名。
 ******************************************************/
const KEEP = 21600;      // 暫存秒數（6 小時，Google 的上限）
const ONLINE = 25000;    // 平板多久沒回應就算離線（毫秒）

function doGet() {
  return ContentService.createTextOutput('一字千金平板作答後台：運作正常');
}

function doPost(e) {
  let out;
  try { out = handle_(JSON.parse(e.postData.contents)); }
  catch (err) { out = { err: 'bad' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(m) {
  const c = CacheService.getScriptCache(), now = Date.now();
  const R = 'room:' + m.r, seen = t => 'seen:' + m.r + ':' + t, ans = t => 'ans:' + m.r + ':' + t;

  // 投影：開房間
  if (m.a === 'create') {
    let r; do { r = String(1000 + Math.floor(Math.random() * 9000)); } while (c.get('room:' + r));
    const k = Utilities.getUuid();
    c.put('room:' + r, JSON.stringify({ k: k, d: null, end: 0 }), KEEP);
    return { r: r, k: k };
  }

  const raw = c.get(R);
  if (!raw) return { err: 'noroom' };
  const room = JSON.parse(raw);

  // 投影：更新題目與狀態（要有房主鑰匙）
  if (m.a === 'set') {
    if (m.k !== room.k) return { err: 'key' };
    room.d = m.d; room.end = now + (m.left || 0);
    c.put(R, JSON.stringify(room), KEEP);
    return { ok: 1 };
  }

  // 投影：看哪些組連上、完成了沒；want＝1 時才傳筆跡
  if (m.a === 'poll') {
    if (m.k !== room.k) return { err: 'key' };
    const T = [0, 1, 2, 3, 4, 5], all = c.getAll(T.map(seen).concat(T.map(ans)));
    return { t: T.map(t => {
      const s = JSON.parse(all[seen(t)] || 'null'), a = JSON.parse(all[ans(t)] || 'null');
      if (a && !m.want) delete a.s;
      return { on: !!s && now - s.at < ONLINE, a: a };
    }) };
  }

  const t = Number(m.t);

  // 平板：拿題目，順便報到
  if (m.a === 'get') {
    if (m.t != null && t >= 0 && t < 6) {
      const s = JSON.parse(c.get(seen(t)) || 'null');
      if (s && s.dev !== m.dev && now - s.at < ONLINE && !m.force) return { err: 'taken' };
      if (!s || s.dev !== m.dev || now - s.at > 8000) c.put(seen(t), JSON.stringify({ dev: m.dev, at: now }), KEEP);
    }
    return { d: room.d, end: room.end, now: now };
  }

  // 平板：交筆跡（題目換了或已公布答案就不收）
  if (m.a === 'ans') {
    if (!(t >= 0 && t < 6) || !room.d || room.d.q !== m.q || room.d.st === 'done') return { err: 'old' };
    const s = JSON.parse(c.get(seen(t)) || 'null');
    if (s && s.dev !== m.dev) return { err: 'taken' };
    const v = JSON.stringify({ q: m.q, rd: m.rd, done: !!m.done, fin: !!m.fin, s: m.s });
    if (v.length > 90000) return { err: 'big' };
    c.put(ans(t), v, KEEP);
    return { ok: 1 };
  }
  return { err: 'bad' };
}
