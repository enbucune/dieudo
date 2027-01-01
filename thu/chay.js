// Chạy thử web trên máy, không cần Google:  node thu/chay.js  rồi mở http://localhost:5310
// Giả lập Google Sheet trong bộ nhớ (tắt là mất), chạy đúng code appscript/may-chu.js.
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const crypto = require('crypto'), GOC = path.join(__dirname, '..'), G = path.join(GOC, 'appscript'), MK = 'thu';

function taoMayChu() {
  class Trang {
    constructor(ten) { this.ten = ten; this.o = []; this.max = 1000; this.cot = 26; }
    getMaxRows() { return this.max; }
    getMaxColumns() { return this.cot; }
    insertColumnsAfter(_, n) { this.cot += n; }
    getLastRow() { for (let i = this.o.length; i > 0; i--) if ((this.o[i - 1] || []).some(v => v !== '' && v != null)) return i; return 0; }
    insertRowsAfter(_, n) { this.max += n; }
    setFrozenRows() {}
    getRange(r, c, n = 1, m = 1) {
      if (r + n - 1 > this.max || c + m - 1 > this.cot || n < 1 || m < 1) throw new Error('Vùng nằm ngoài Sheet');
      const t = this, vung = {
        setNumberFormat: () => vung, setFontWeight: () => vung,
        setValues(v) { if (v.length !== n || v.some(d => d.length !== m)) throw new Error('Sai kích thước setValues'); v.forEach((d, i) => d.forEach((x, j) => { (t.o[r - 1 + i] = t.o[r - 1 + i] || [])[c - 1 + j] = String(x); })); return vung; },
        setValue: v => vung.setValues([[v]]),
        getDisplayValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => (t.o[r - 1 + i] || [])[c - 1 + j] || '')),
        getDisplayValue: () => vung.getDisplayValues()[0][0],
        clearContent: () => vung.setValues(Array.from({ length: n }, () => Array(m).fill('')))
      };
      return vung;
    }
  }
  const so = { trang: {}, getId: () => 'gia', getUrl: () => 'about:blank', getSheetByName: t => so.trang[t] || null, insertSheet: t => (so.trang[t] = new Trang(t)) }, tt = {}, nho = {};
  const c = vm.createContext({
    console, SpreadsheetApp: { create: () => so, openById: () => so, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => tt[k] || null, setProperty: (k, v) => { tt[k] = v; }, setProperties: o => { Object.assign(tt, o); }, deleteProperty: k => { delete tt[k]; } }) },
    MK_DAU: { muoi: 'm', bam: crypto.createHash('sha256').update('m|' + MK).digest('base64') },
    CacheService: { getScriptCache: () => ({ get: k => nho[k] || null, put: (k, v) => { nho[k] = v; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: x => ({ setMimeType: () => x }) },
    Utilities: {
      DigestAlgorithm: {}, Charset: {}, sleep() {}, formatDate: (d, z, f) => { const x = new Date(d.getTime() + 7 * 36e5).toISOString(); return f === 'yyyy-MM-dd' ? x.slice(0, 10) : x; }, getUuid: () => crypto.randomUUID(),
      computeDigest: (_, x) => crypto.createHash('sha256').update(x).digest(), computeHmacSha256Signature: (x, k) => crypto.createHmac('sha256', k).update(x).digest(),
      base64Encode: b => b.toString('base64'), base64EncodeWebSafe: b => b.toString('base64url')
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }
  });
  for (const f of ['may-chu.js', 'lay-cong.js', 'doi-chieu.js', 'xe.js', 'phuong-tien.js', 'dem-chuyen.js']) vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), c);
  return { goi: (ham, a) => JSON.parse(JSON.stringify(c[ham + '_'](...a))), post: b => c.doPost({ postData: { contents: b } }), so, nho, c };
}

function moCong(cong) {
  const m = taoMayChu(), sv = http.createServer((q, s) => {
    if (q.method === 'POST' && q.url === '/api') { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => s.end(m.post(b))); return; }
    const js = (q.url.match(/^\/(sap-lich|doc-excel|phuong-tien)\.js/) || [])[1];
    if (js) { s.setHeader('content-type', 'text/javascript; charset=utf-8'); s.end(fs.readFileSync(path.join(GOC, js + '.js'))); return; }
    s.setHeader('content-type', 'text/html; charset=utf-8');
    s.end(fs.readFileSync(path.join(GOC, 'index.html')));
  });
  return new Promise(ok => sv.listen(cong, '127.0.0.1', () => ok({ sv, m, cong: sv.address().port })));
}
module.exports = { moCong };
if (require.main === module) moCong(5310).then(() => console.log('Mở http://localhost:5310, mật khẩu: ' + MK));
