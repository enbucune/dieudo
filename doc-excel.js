// ĐỌC EXCEL ngay trên trình duyệt: bảng công (nhân sự + off) và bảng tài (biểu đồ giờ, tổ ôm xe, lịch các ngày đã chạy).
// Rút gọn từ lapbt.js của web edit. File Excel không gửi đi đâu, chỉ kết quả đọc được lưu vào Sheet.
const DX = (function () {
const MA_OFF = ['NT', 'P', 'Ô', 'O', 'Ro', 'ĐT'], hai = n => String(n).padStart(2, '0');
const gon = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim(), HOA = v => gon(v).toUpperCase();
const sdt = v => { const d = String(v == null ? '' : v).replace(/\D/g, ''); return d.length === 9 && d[0] !== '0' ? '0' + d : d; };
async function moZip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), td = new TextDecoder(); let e = buf.byteLength - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('không phải file .xlsx');
  const n = dv.getUint16(e + 10, true), ents = {}; let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < n && dv.getUint32(p, true) === 0x02014b50; i++) {
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    ents[td.decode(u8.subarray(p + 46, p + 46 + nl))] = { kieu: dv.getUint16(p + 10, true), dai: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nl + xl + cl;
  }
  return async k => {
    const x = ents[k]; if (!x) return '';
    const st = x.off + 30 + dv.getUint16(x.off + 26, true) + dv.getUint16(x.off + 28, true), data = u8.subarray(st, st + x.dai);
    return x.kieu === 0 ? td.decode(data) : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}
const moX = s => s.replace(/&(lt|gt|quot|apos|amp|#x[0-9a-f]+|#\d+);/gi, (m, k) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[k] || String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)));
const tt = (s, k) => { const m = s.match(new RegExp('(?:^|\\s)' + k + '="([^"]*)"')); return m ? moX(m[1]) : ''; };
const chuT = s => moX([...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(''));
async function moExcel(buf) {
  const z = await moZip(buf), dich = {};
  for (const m of (await z('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\b([^>]*)>/g)) dich[tt(m[1], 'Id')] = tt(m[1], 'Target');
  const trang = [...(await z('xl/workbook.xml')).matchAll(/<sheet\b([^>]*)>/g)].map(m => { const t = dich[tt(m[1], 'r:id')] || ''; return { ten: tt(m[1], 'name'), duong: t[0] === '/' ? t.slice(1) : 'xl/' + t }; });
  const chung = [...(await z('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => chuT(m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')));
  return { trang, o: async sh => {
    const g = [];
    for (const c of (await z(sh.duong)).matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = tt(c[1], 'r').match(/^([A-Z]+)(\d+)$/); if (!ref || !c[2] || +ref[2] > 200) continue;
      let cot = 0; for (const ch of ref[1]) cot = cot * 26 + ch.charCodeAt(0) - 64; if (cot > 50) continue;
      const t = tt(c[1], 't'), v = c[2].match(/<v>([\s\S]*?)<\/v>/);
      (g[+ref[2] - 1] = g[+ref[2] - 1] || [])[cot - 1] = t === 'inlineStr' ? chuT(c[2]) : t === 's' ? chung[+v[1]] || '' : t === 'e' ? '' : v ? moX(v[1]) : '';
    }
    return Array.from(g, r => Array.from(r || [], v => gon(v)));
  } };
}
// Bảng công: có cột "MÃ NV" + "LÁI XE"/"TIẾP VIÊN" + ngày 1..31, tuyến ghi "(MST 30)"
function docCong(g, kq) {
  const dau = g.slice(0, 6).flat().join(' '), tuyen = (dau.match(/MST\s*(\d+\w?)/i) || [])[1];
  const th = (dau.match(/THÁNG\s*:?\s*(\d{1,2})/i) || [])[1], nam = (dau.match(/NĂM\s*(\d{4})/i) || [])[1];
  if (!tuyen || !th || !nam) return false;
  const thang = nam + '-' + hai(+th); let c = null, co = false;
  for (const r of g) {
    const h = r.map(HOA), i = h.indexOf('MÃ NV');
    if (i >= 0) {
      const lx = h.indexOf('LÁI XE'), tv = h.indexOf('TIẾP VIÊN');
      c = { ms: i, ten: lx >= 0 ? lx : tv, chuc: lx >= 0 ? 'LX' : 'TV', sdt: h.indexOf('SỐ ĐIỆN THOẠI'), dau: h.indexOf('ĐẦU TÀI'), cn: h.indexOf('CHI NHÁNH'), ngay: {} };
      h.forEach((v, k) => { if (k > c.ten && /^\d{1,2}$/.test(v) && +v >= 1 && +v <= 31) c.ngay[k] = +v; });
      continue;
    }
    if (!c || c.ten < 0 || !/^\d{3,}$/.test(r[c.ms] || '') || !r[c.ten]) continue;
    const ms = r[c.ms]; co = true;
    kq.nhanSu.push({ ms, ten: r[c.ten], chuc: c.chuc, tuyen, sdt: sdt(r[c.sdt]), dau: r[c.dau] || '', cn: r[c.cn] || '' });
    for (const k in c.ngay) { const m = MA_OFF.find(x => HOA(x) === HOA(r[k])); if (m) { const o = kq.off[thang] = kq.off[thang] || {}; (o[ms] = o[ms] || {})[c.ngay[k]] = m; } }
  }
  return co;
}

// ---------- bảng tài: mỗi sheet 1 ngày ----------
const bienSo = v => { const b = HOA(v).replace(/[\s.\-]/g, ''); return /^\d\d[A-Z]{1,2}\d{4,6}$/.test(b) ? b : ''; };
const boNgoac = v => gon(gon(v).replace(/\([^)]*\)/g, ' '));
const khoa = v => boNgoac(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const phut = v => { const s = gon(v), m = s.match(/^(\d{1,2})\s*[:hH]\s*(\d{2})/); if (m) return +m[1] * 60 + +m[2]; if (!/^\d*\.\d+$/.test(s)) return null; return Math.round((+s % 1) * 1440) % 1440; };
const tenBen = s => gon(s).toLowerCase().replace(/(^|\s)(\S)/g, (_, a, c) => a + c.toUpperCase()).replace(/\bBxb\b/, 'BXB').replace(/\bCc\b/, 'CC');
function isoSheet(ten, homNay) { // "26.12.13", "01,12" -> ngày; năm suy theo hôm nay
  const m = ten.match(/^\s*(\d{1,2})[.,](\d{1,2})(?!\d)/); if (!m || +m[2] > 12 || +m[2] < 1 || +m[1] > 31 || +m[1] < 1) return '';
  const k = y => y + '-' + hai(+m[2]) + '-' + hai(+m[1]), y = +homNay.slice(0, 4), xa = (Date.parse(k(y)) - Date.parse(homNay)) / 864e5;
  return xa > 60 ? k(y - 1) : xa < -300 ? k(y + 1) : k(y);
}
// 1 sheet -> { tuyen, ben, chuyen: [{ t, b, xe, lx, tv }] (lx, tv là tên), nguoi: {tên: {ms, ten, sdt, chuc}}, to: [{ xe, lx, tv }], dau: {tên: 'S'|'C'} }
function docNgay(g) {
  const i = g.findIndex(r => r.some(v => HOA(v) === 'GIỜ XB') && r.some(v => HOA(v) === 'LÁI XE')); if (i < 0) return null;
  const tren = g.slice(0, i).flat().map(gon).filter(Boolean), tuyen = (tren.join(' ').match(/TUYẾN[^0-9]{0,20}(\d{2,3}\w?)/i) || [])[1]; if (!tuyen) return null;
  const h = g[i].map(HOA), khoi = [], nguoi = {}, dau = {}, to = [], chuyen = [];
  h.forEach((v, c) => { if (v !== 'GIỜ XB') return; const k = { t: c }; for (let x = c + 1; x < c + 10 && h[x] !== 'GIỜ XB'; x++) { if (h[x] === 'SỐ XE' || h[x] === 'BKS') k.xe = x; if (h[x] === 'LÁI XE') k.lx = x; if (h[x] === 'TIẾP VIÊN') k.tv = x; } if (k.xe && k.lx && k.tv) khoi.push(k); });
  if (!khoi.length) return null;
  const ngoac = (tren.join(' ').match(/\(([^()]*(?:=+>|→)[^()]*)\)/) || [])[1];
  const ben = ngoac ? ngoac.split(/=+>|→/).map(tenBen) : [tenBen((tren.find(v => / - /.test(v) && !/LỊCH|NGÀY/i.test(v)) || 'Bến đầu').split(' - ')[0])];
  const them = (r, c, chuc) => { const ten = boNgoac(r[c]), ms = gon(r[c + 1]); if (!ten || /^\d/.test(ten)) return ''; const k = khoa(ten); if (/^\d{3,}$/.test(ms) && !(nguoi[k] || {}).ms) nguoi[k] = { ms, ten, chuc, sdt: sdt(r[c + 2]) }; return k; };
  let xuong = null;
  for (const r of g.slice(i + 1)) {
    const u = r.map(HOA), a = u.indexOf('LÁI XE XUỐNG CA'), b = u.indexOf('TIẾP VIÊN XUỐNG CA');
    if (a >= 0 && u[a + 1] === 'MSNV') { xuong = { lx: a, tv: b }; continue; }
    if (xuong) { them(r, xuong.lx, 'LX'); if (xuong.tv >= 0) them(r, xuong.tv, 'TV'); continue; }
    khoi.slice(0, 2).forEach((k, b2) => { const t = phut(r[k.t]), xe = bienSo(r[k.xe]); if (t != null && xe) chuyen.push({ t, b: b2, xe, lx: them(r, k.lx, 'LX'), tv: them(r, k.tv, 'TV') }); });
  }
  if (!chuyen.length) return null;
  chuyen.sort((x, y) => x.t - y.t || x.b - y.b);
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) { // bảng "BÀN GIAO PHƯƠNG TIỆN" + ghi chú (s)/(c) sau tên
    const m = gon(g[r][c]).match(/^(\D+?)\s*\(\s*([sc])\s*\)$/i); if (m) dau[khoa(m[1])] = m[2].toUpperCase();
    if (HOA(g[r][c]) !== 'BKS' || to.length) continue;
    const cot = {}; for (let x = c + 1; x < c + 8; x++) if (/^(LX|TV)[12]$/.test(HOA(g[r][x]))) cot[HOA(g[r][x])] = x;
    if (!cot.LX1 || !cot.LX2) continue;
    for (let y = r + 1; y < g.length && y < r + 40; y++) { const xe = bienSo(g[y][c]); if (!xe) break; const v = k => cot[k] ? khoa(g[y][cot[k]]) : ''; to.push({ xe, lx: [v('LX1'), v('LX2')], tv: [v('TV1'), v('TV2')] }); }
  }
  const phu = khoi.length === 1 ? tren.find(v => / - /.test(v) && !/LỊCH|NGÀY/i.test(v)) || '' : '';
  return { tuyen, ben, chuyen, nguoi, to, dau, tua: [tren.find(v => /LỊCH LÀM VIỆC/i.test(v)) || '', phu] };
}
const nhieuNhat = a => { const c = {}; let k = '', n = 0; a.forEach(x => { if (x !== '' && x != null) { c[x] = (c[x] || 0) + 1; if (c[x] > n) { n = c[x]; k = x; } } }); return k; };
const chiaCa = a => { let j0 = null; for (let j = 1; j < a.length; j++) if (a[j] !== a[j - 1] && (j0 == null || Math.abs(j - a.length / 2) < Math.abs(j0 - a.length / 2))) j0 = j; return j0; };

// Nhiều ngày của 1 tuyến (mới nhất trước) -> mẫu cho SL.sap + lịch các ngày đã có
function dungMau(ds) {
  const maCua = {}, L = SL; // tên -> mã NV. Gõ tắt chữ lót ("Nguyễn H Văn A" = "Nguyễn Hoàng Văn A") vẫn nhận ra
  ds.forEach(d => Object.keys(d.nguoi).forEach(k => { if (!maCua[k]) maCua[k] = d.nguoi[k].ms; }));
  const ma = k => {
    if (!k) return ''; if (maCua[k]) return maCua[k]; const a = k.split(' ');
    const g = Object.keys(maCua).find(x => { const b = x.split(' '); return a.length === b.length && a[0] === b[0] && a[a.length - 1] === b[b.length - 1] && a.every((w, i) => w[0] === b[i][0]); });
    return g ? maCua[g] : '';
  };
  // 1) biểu đồ theo số xe: kiểu lốt gặp nhiều nhất
  const kieu = {};
  ds.forEach(d => {
    const by = {}; d.chuyen.forEach(c => (by[c.xe] = by[c.xe] || []).push(c));
    const lot = Object.values(by).sort((a, b) => a[0].b - b[0].b || a[0].t - b[0].t), n = lot.length, dauNgay = d.chuyen[0].t;
    if (lot.some(x => x[0].t > dauNgay + 120)) return; // xe vào thay giữa ngày: không lấy làm mẫu
    const k = JSON.stringify(lot.map(x => x.map(c => [c.t, c.b]))), o = (kieu[n] = kieu[n] || {}), e = (o[k] = o[k] || { n: 0, gc: lot.map(() => []) }); e.n++;
    lot.forEach((x, i) => ['lx', 'tv'].forEach(r => { const j = chiaCa(x.map(c => c[r])); if (j) e.gc[i].push(j); }));
  });
  const bd = {};
  Object.keys(kieu).forEach(n => { const k = Object.keys(kieu[n]).sort((a, b) => kieu[n][b].n - kieu[n][a].n)[0], e = kieu[n][k]; if (e.n > 1 || ds.length < 5) bd[n] = JSON.parse(k).map((g, i) => ({ b: g[0][1], g, gc: +nhieuNhat(e.gc[i]) || Math.floor(g.length / 2) })); });
  // 2) đưa từng ngày về dạng lốt
  const lich = {};
  ds.forEach(d => {
    if (lich[d.iso]) return; const tra = {}; d.chuyen.forEach(c => { tra[c.b + '_' + c.t] = c; }); let tot = null;
    Object.keys(bd).forEach(n => {
      let co = 0, tong = 0;
      const lot = bd[n].map(l => { const x = l.g.map(g => tra[g[1] + '_' + g[0]] || {}), xe = nhieuNhat(x.map(c => c.xe)); x.forEach(c => { tong++; if (c.xe && c.xe === xe) co++; }); const p = (r, a, b) => ma(nhieuNhat(x.slice(a, b).map(c => c[r]))); return { to: -1, xe: (x[0] || {}).xe || xe || '', lx: [p('lx', 0, l.gc), p('lx', l.gc)], tv: [p('tv', 0, l.gc), p('tv', l.gc)] }; });
      if (tong && (!tot || co / tong > tot.d)) tot = { d: co / tong, lot };
    });
    if (tot && tot.d > 0.85) lich[d.iso] = { lot: tot.lot };
  });
  const cacNgay = Object.keys(lich).sort().reverse(); if (!cacNgay.length) return null;
  const moc = cacNgay[0], goc = lich[moc], gan = n => cacNgay.filter(x => L.cach(x, moc) < n), nguoc = x => Math.abs(L.tuan(x) - L.tuan(moc)) % 2;
  // 3) tổ ôm xe: bảng bàn giao; xe không có trong bảng thì ghép với tổ có người đang chạy xe đó
  const bang = ((ds.find(d => d.to.length) || {}).to || []).map(t => ({ xe: t.xe, lx: t.lx.map(ma), tv: t.tv.map(ma) }));
  const lanChay = {}; gan(21).forEach(x => lich[x].lot.forEach(l => ['lx', 'tv'].forEach(r => l[r].forEach((p, k) => { if (p) { const o = lanChay[l.xe] = lanChay[l.xe] || {}; const q = p + '|' + r + '|' + (k ^ nguoc(x)); o[q] = (o[q] || 0) + 1; } }))));
  const diem = (xe, t) => Object.keys(lanChay[xe] || {}).reduce((a, q) => a + (t.lx.concat(t.tv).includes(q.split('|')[0]) ? lanChay[xe][q] : 0), 0);
  const xeChay = goc.lot.map(l => l.xe), to = [], conLai = bang.filter(t => !xeChay.includes(t.xe));
  xeChay.forEach(xe => { let t = bang.find(b => b.xe === xe); if (!t) { const s = conLai.map(b => [diem(xe, b), b]).sort((a, b) => b[0] - a[0])[0]; if (s && s[0] >= 4) { t = s[1]; conLai.splice(conLai.indexOf(t), 1); } } to.push({ xe, lx: t ? t.lx.slice() : ['', ''], tv: t ? t.tv.slice() : ['', ''], tuDoan: !t }); });
  const daCo = new Set(to.flatMap(t => t.lx.concat(t.tv)).filter(Boolean));
  to.forEach(t => ['lx', 'tv'].forEach(r => {
    const f = (p, k) => (lanChay[t.xe] || {})[p + '|' + r + '|' + k] || 0;
    if (t.tuDoan) [0, 1].forEach(k => { const c = Object.keys(lanChay[t.xe] || {}).filter(q => q.endsWith('|' + r + '|' + k)).map(q => q.split('|')[0]).filter(p => !daCo.has(p)).sort((a, b) => f(b, k) - f(a, k))[0]; if (c && f(c, k) >= 4) { t[r][k] = c; daCo.add(c); } });
    const [a, b] = t[r]; if (f(a, 0) + f(b, 1) < f(b, 0) + f(a, 1)) t[r] = [b, a]; // chỗ 0 = người chạy sáng trong tuần của ngày mốc
  }));
  to.forEach(t => { delete t.tuDoan; });
  const toCua = {}; to.forEach((t, i) => { toCua[t.xe] = i; }); bang.forEach(b => { if (toCua[b.xe] == null) { const i = to.findIndex(t => t.lx.concat(t.tv).some(p => p && b.lx.concat(b.tv).includes(p))); if (i >= 0) toCua[b.xe] = i; } });
  Object.values(lich).forEach(n => n.lot.forEach(l => { l.to = toCua[l.xe] == null ? -1 : toCua[l.xe]; }));
  // 4) đảo đầu bến: thứ Hai mà quá nửa số xe sang bến kia
  const dao = []; let truoc = null;
  cacNgay.slice().reverse().forEach(x => { const v = [new Set(), new Set()]; const b = bd[lich[x].lot.length]; lich[x].lot.forEach((l, i) => v[b[i].b].add(l.xe)); if (truoc && v[1].size && L.thuHai(x) && [...v[1]].filter(p => truoc[0].has(p)).length > v[1].size / 2) dao.push(x); truoc = v; });
  const kc = dao.slice(1).map((x, i) => L.cach(dao[i], x));
  // 5) ca của từng người: cố định ca nếu gần như chỉ chạy 1 ca qua nhiều tuần; lâu không chạy thì tạm không sắp
  const ca = {}, ls = {}, ghiChu = Object.assign({}, ...ds.slice().reverse().map(d => d.dau));
  gan(35).forEach(x => lich[x].lot.forEach(l => ['lx', 'tv'].forEach(r => l[r].forEach((p, k) => { if (p) { const o = ls[p] = ls[p] || { n: [0, 0], w: new Set(), cuoi: x }; o.n[k]++; o.w.add(L.tuan(x)); } }))));
  const danhSach = {}; ds[0] && Object.values(ds[0].nguoi).forEach(p => { danhSach[p.ms] = p; });
  const dauMa = {}; Object.keys(ghiChu).forEach(k => { const m = ma(k); if (m) dauMa[m] = ghiChu[k]; });
  Object.keys(danhSach).forEach(p => {
    const o = ls[p]; if (!o || L.cach(o.cuoi, moc) > 10) { if (cacNgay.length > 10) ca[p] = 'X'; return; }
    const t = o.n[0] + o.n[1], s = o.n[0] / t; if (dauMa[p] === 'S' && s >= 0.6 || t >= 12 && o.w.size >= 4 && s >= 0.9) ca[p] = 'S'; else if (dauMa[p] === 'C' && s <= 0.4 || t >= 12 && o.w.size >= 4 && s <= 0.1) ca[p] = 'C';
  });
  return { mau: { tua: ds[0].tua, ben: ds[0].ben, bd, to, moc, goc: { ngay: moc, lot: goc.lot }, dao: dao.length ? { moc: dao[dao.length - 1], chuKy: kc.length && kc[kc.length - 1] % 7 === 0 && kc[kc.length - 1] <= 28 ? kc[kc.length - 1] : 14 } : null, xe: [...new Set(Object.values(lich).flatMap(n => n.lot.map(l => l.xe)))].sort() }, lich, ca, nguoi: danhSach };
}

// Đọc 1 file, gộp vào kq = { nhanSu, off, xe, mau, lich }
async function docFile(f, kq, homNay, bao) {
  const x = await moExcel(await f.arrayBuffer()), ngay = x.trang.map((s, i) => ({ s, i, iso: isoSheet(s.ten, homNay) })).filter(n => n.iso); let co = false;
  for (let i = 1; i + 1 < ngay.length; i++) { // tên sheet gõ nhầm ngày ("19.01" nằm giữa 18.10 và 20.10): suy theo 2 sheet bên cạnh
    const a = ngay[i - 1].iso, b = ngay[i + 1].iso, k = SL.cach(a, b); if (k >= 0 && k <= 7 && (ngay[i].iso < a || ngay[i].iso > b)) ngay[i].iso = k === 2 ? SL.congNgay(a, 1) : '';
  }
  for (let i = ngay.length - 1; i >= 0; i--) if (!ngay[i].iso) ngay.splice(i, 1);
  if (!ngay.length) { for (const s of x.trang) co = docCong(await x.o(s), kq) || co; }
  else {
    ngay.sort((a, b) => a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : b.i - a.i); const theo = {}, han = new Date(Date.parse(ngay[0].iso) - 75 * 864e5).toISOString().slice(0, 10); let i = 0;
    for (const n of ngay) { if (n.iso < han) break; if (bao && ++i % 8 === 0) { bao(i); await new Promise(r => setTimeout(r)); } const d = docNgay(await x.o(n.s)); if (d) { d.iso = n.iso; (theo[d.tuyen] = theo[d.tuyen] || []).push(d); } }
    for (const t in theo) { const m = dungMau(theo[t]); if (!m) continue; co = true; kq.mau[t] = m.mau; kq.lich[t] = m.lich; kq.xe[t] = m.mau.goc.lot.length; Object.values(m.nguoi).forEach(p => kq.nhanSu.push(Object.assign({ tuyen: t, dau: '', cn: '', ca: m.ca[p.ms] || '-' }, p))); }
  }
  if (!co) throw new Error('không thấy danh sách nhân sự');
}
return { gon, sdt, moExcel, docNgay, dungMau, isoSheet, docFile };
})();
if (typeof module !== 'undefined') module.exports = DX;
