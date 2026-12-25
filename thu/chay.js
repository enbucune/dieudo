// Chạy thử web trên máy, không cần Google:  node thu/chay.js  rồi mở http://localhost:5310
// Giả lập Google Sheet trong bộ nhớ (tắt là mất), chạy đúng code appscript/may-chu.js.
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const G = path.join(__dirname, '..', 'appscript');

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
  const so = { trang: {}, getId: () => 'gia', getUrl: () => 'about:blank', getSheetByName: t => so.trang[t] || null, insertSheet: t => (so.trang[t] = new Trang(t)) }, tt = {};
  const c = vm.createContext({
    console, SpreadsheetApp: { create: () => so, openById: () => so, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => tt[k] || null, setProperty: (k, v) => { tt[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }
  });
  vm.runInContext(fs.readFileSync(path.join(G, 'may-chu.js'), 'utf8'), c);
  return { goi: (ham, a) => JSON.parse(JSON.stringify(c[ham](...a))), so };
}

const GIA = `<script>window.google={script:{get run(){let ok,loi;const p=new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>(ok=f,p):k==='withFailureHandler'?f=>(loi=f,p):(...a)=>{fetch('/goi/'+k,{method:'POST',body:JSON.stringify(a)}).then(async r=>{const j=await r.json();r.ok?ok(j):loi(new Error(j.loi))}).catch(loi)}});return p}}};</script>`;
function moCong(cong) {
  const m = taoMayChu(), sv = http.createServer((q, s) => {
    if (q.method === 'POST' && q.url.startsWith('/goi/')) {
      let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
        const ham = q.url.slice(5);
        try { if (/_$/.test(ham)) throw new Error('hàm riêng'); s.end(JSON.stringify(m.goi(ham, JSON.parse(b)))); } catch (e) { s.statusCode = 500; s.end(JSON.stringify({ loi: e.message })); }
      }); return;
    }
    s.setHeader('content-type', 'text/html; charset=utf-8');
    s.end(fs.readFileSync(path.join(G, 'index.html'), 'utf8').replace('<script>', () => GIA + '\n<script>'));
  });
  return new Promise(ok => sv.listen(cong, '127.0.0.1', () => ok({ sv, m, cong: sv.address().port })));
}
module.exports = { moCong };
if (require.main === module) moCong(5310).then(() => console.log('Mở http://localhost:5310'));
