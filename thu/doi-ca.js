// Luật anh chốt 01/01/2027: (1) không xếp 1 người đi 2 xe trong cùng 1 ca; (2) xe xoay hết 1 vòng thì 2 người ôm xe đổi ca cho nhau.
//   MK=<mật khẩu web> node thu/ep-logic.js lay   (lấy khung 1 lần)     rồi     node thu/doi-ca.js
const SL = require('../sap-lich.js'), K = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'khung.json'), 'utf8')), N = 56; let dat = 0, hong = 0;
const ok = (t, x, y) => { x ? dat++ : hong++; console.log(x ? 'ĐẠT ' : 'HỎNG', t, x ? '' : JSON.stringify(y)); }, sao = x => JSON.parse(JSON.stringify(x));
const nhanSu = (mau, them, ca) => { const a = []; ['lx', 'tv'].forEach(r => { [...new Set(mau.to.flatMap(o => o[r]).filter(Boolean))].forEach(ms => a.push({ ms, chuc: SL.CHUC[r], ca: (ca || {})[ms] || '' })); for (let i = 0; i < them; i++) a.push({ ms: 'LOT' + r + i, chuc: SL.CHUC[r], ca: '', lot: true }); }); return a; };
function chay(mau, ns, N, vang) { // sắp N ngày nối nhau, trả về các ngày
  let truoc = Object.assign({}, mau.goc), ls = [], chuyen = {}, lien = {}; const kq = [];
  for (let d = 1; d <= N; d++) { const ngay = SL.congNgay(mau.goc.ngay, d); if (ngay.slice(8) === '01') chuyen = {}; const o = { mau, ngay, truoc, homQua: truoc, nhanSu: ns, vang: vang ? vang(d) : {}, vangMai: {}, ban: {}, omKhac: {}, chuyen: Object.assign({}, chuyen), lien: Object.assign({}, lien), lichSu: ls.slice(0, 14), gioQua: null, soXe: mau.goc.lot.length, duPhong: [] }, n = Object.assign(SL.sap(o), { ngay });
    const c = SL.demChuyen([{ mau, ngay: n }]); ns.forEach(p => { if (c[p.ms]) { chuyen[p.ms] = (chuyen[p.ms] || 0) + c[p.ms]; lien[p.ms] = (lien[p.ms] || 0) + 1; } else lien[p.ms] = 0; }); kq.push({ o, n, s: SL.soat(o, n).dem }); truoc = n; ls.unshift(n); }
  return kq;
}
for (const t of ['30', '157', '158']) {
  const mau = sao(K[t]); mau.so = t; const bd = SL.khung(mau, mau.goc), vong = Math.max(...[0, 1].map(b => bd.filter(l => l.b === b).length)), om = r => [...new Set(mau.to.flatMap(o => o[r]).filter(Boolean))];   // luật tính từ 02/01/2027, nên đếm từ lúc xe nào cũng đã xong vòng đầu
  const ds = chay(mau, nhanSu(mau, 4), N), ca = {}; ds.filter(({ n }) => n.ngay >= SL.congNgay('2027-01-02', vong)).forEach(({ n }) => SL.VAI.forEach(r => { const c = SL.caTrongNgay(n, r); for (const p in c) if (c[p].length === 1) (ca[p] = ca[p] || []).push(c[p][0]); }));
  const chuoi = a => { let m = 0, c = 0, z; a.forEach(x => { c = x === z ? c + 1 : 1; z = x; m = Math.max(m, c); }); return m; }, x = om('lx').concat(om('tv')).filter(p => ca[p]).map(p => ({ p, lech: Math.abs(ca[p].filter(k => !k).length * 2 - ca[p].length), chuoi: chuoi(ca[p]) }));
  ok(`${t}: ${N} ngày, không ai ôm 1 ca quá 2 vòng xe (${vong} ngày/vòng)`, x.every(y => y.chuoi <= 2 * vong), x.filter(y => y.chuoi > 2 * vong)); const tb = x.reduce((a, y) => a + y.lech, 0) / x.length; ok(`${t}: ca 1 và ca 2 chia đều, chênh trung bình ${tb.toFixed(1)} ngày`, tb <= vong, x);
  let dung = 0, tong = 0; ds.forEach(({ o, n }) => SL.VAI.forEach(r => { const v = SL.caVong(mau, o.lichSu, n, r, () => ''), c = SL.caTrongNgay(n, r); for (const p in v) if (c[p] && c[p].length === 1) { tong++; if (c[p][0] === v[p]) dung++; } })); ok(`${t}: đổi ca đúng ngày xe hết vòng ${(100 * dung / tong).toFixed(0)}%`, dung / tong > .9, [dung, tong]);
  ok(`${t}: không ai đi 2 xe trong cùng ca`, ds.every(y => !y.s.haiXe.length)); ok(`${t}: đủ người, không chạm giờ`, ds.every(y => !y.s.thieu.lx && !y.s.thieu.tv && !y.s.cham.length));
  // nghỉ quá suất: người chạy 2 ca ở nguyên 1 xe
  const thieu = chay(mau, nhanSu(mau, 0), 28, d => { const v = {}; ['lx', 'tv'].forEach(r => { const a = om(r); v[a[d % a.length]] = v[a[(d + 5) % a.length]] = 'NT'; }); return v; }), hai = thieu.flatMap(({ n, s }) => s.hai.map(p => new Set(n.lot.filter(l => l.lx.includes(p) || l.tv.includes(p)).map(SL.xeCuoi)).size));
  ok(`${t}: thiếu người, ${hai.length} lượt chạy 2 ca đều ở nguyên 1 xe`, hai.length > 0 && hai.every(q => q === 1), hai);
  // cố định ca: người đó không đổi, người ôm cùng xe chạy ca còn lại
  const cap = mau.to.find(o => o.lx[0] && o.lx[1]), cd = chay(mau, nhanSu(mau, 4, { [cap.lx[0]]: 'S' }), 28).map(({ n }) => SL.caTrongNgay(n, 'lx')), dem = (p, k) => cd.filter(c => c[p] && c[p].includes(k)).length; ok(`${t}: cố định sáng thì luôn đi ca 1, người kia đi ca 2`, dem(cap.lx[0], 1) === 0 && dem(cap.lx[1], 0) <= 2, [dem(cap.lx[0], 1), dem(cap.lx[1], 0)]);
  // nút Xoay xe
  const g = { lot: sao(ds[10].n.lot) }, v0 = l => JSON.stringify(l.lot.map(y => [y.xe, y.lx, y.tv])); ok(`${t}: xoay tới rồi lùi thì về như cũ`, v0(SL.xoayTay(mau, SL.xoayTay(mau, g, 1, null), -1, null)) === v0(g));
  const so = bd.filter(l => l.b === 0).length; let q = g; for (let i = 0; i < so; i++) q = SL.xoayTay(mau, q, 1, 0); ok(`${t}: bấm xoay đủ 1 vòng (${so} lần) thì xe về chỗ cũ, ca 1 và ca 2 đổi cho nhau`, q.lot.every((l, i) => l.xe === g.lot[i].xe && String(l.lx) === String(bd[i].b === 0 ? [...g.lot[i].lx].reverse() : g.lot[i].lx)));
  // soát: đổi xe giữa ca
  const a = sao(g), T = bd[0].g[2][0]; a.lot[0].doi = [{ t: T, xe: '51Z00001' }]; ok(`${t}: xe hư, xe rảnh vào thay giữa ca thì không báo`, !SL.haiXe(mau, a).length); const b = sao(g); b.lot[0].doi = [{ t: T, xe: g.lot[1].xe }]; b.lot[1].doi = [{ t: T, xe: g.lot[0].xe }]; ok(`${t}: 2 xe đang chạy đổi nhau giữa ca thì báo đỏ`, SL.haiXe(mau, b).length === 4, SL.haiXe(mau, b));
  const c = sao(g), [p1, b1] = bd[1].g[1]; c.sua = { [b1 + '_' + p1]: { c: 0, lx: g.lot[0].lx[0] } }; ok(`${t}: xếp người đang chạy xe khác cùng ca vào 1 chuyến thì báo đỏ`, SL.haiXe(mau, c).some(y => y.ms === g.lot[0].lx[0]), SL.haiXe(mau, c));
}
// báo bận, thêm xe giữa ngày, xe thay: không đụng người khác, không trùng biển số (lỗi tìm ra 01/01/2027)
for (const t of ['30', '55', '157', '158']) {
  const mau = sao(K[t]); mau.so = t; if (mau.nhom) mau.to.forEach(o => { o.lx = o.lx || []; o.tv = o.tv || []; }); const ns = mau.nhom ? ['lx', 'tv'].flatMap(r => [...new Set(mau.nhom.flatMap(o => o[r]).filter(Boolean))].map(ms => ({ ms, chuc: SL.CHUC[r], ca: '' })).concat(Array.from({ length: 4 }, (_, i) => ({ ms: 'LOT' + r + i, chuc: SL.CHUC[r], ca: '', lot: true })))) : nhanSu(mau, 4), ds = chay(mau, ns, 20); let doiLai = 0, doiNguoi = 0, trung = 0, som = 0;
  ds.forEach(({ o, n }) => { const sua = sao({ lot: n.lot }); if (!mau.nhom) sua.lot[0].lx.reverse(); const ban = sua.lot[1].tv[0], x = SL.thayNguoi(Object.assign({}, o, { vang: { [ban]: 'Ô' } }), sua); if (String(x.lot.map(l => l.lx)) !== String(sua.lot.map(l => l.lx))) doiLai++;
    const g = sao({ lot: n.lot }), d = SL.don(mau, g, 720, { them: { xe: 'XEMOI', b: 0 } }).ngay, y = SL.lap(o, sao(d)); if (g.lot.some((l, i) => String(l.lx) !== String(y.lot[i].lx) || String(l.tv) !== String(y.lot[i].tv))) doiNguoi++;
    const e = SL.don(mau, g, 840, { them: { xe: 'XEMOI', b: 0 } }).ngay, moi = e.lot.length - 1, f = SL.don(mau, e, 600, { rut: 0 }).ngay; if (f.cx.some(c => c[2] === moi && c[0] < 840)) som++;
    const k = sao({ lot: n.lot }), bd = SL.khung(mau, k); k.lot[0].doi = [{ t: bd[0].g[1][0], xe: 'XEDP' }]; k.lot[2].doi = [{ t: bd[2].g[bd[2].g.length - 1][0], xe: 'XEDP' }]; const v = SL.vongCua(mau, k).flat().map(z => z.xe); if (new Set(v).size !== v.length) trung++; });
  ok(`${t}: tiếp viên báo bận thì lái xe giữ nguyên, kể cả chỗ sửa tay`, !doiLai, doiLai); ok(`${t}: thêm xe giữa ngày thì người đang có chỗ giữ nguyên`, !doiNguoi, doiNguoi); ok(`${t}: xe vào lúc 14:00 không bị giao chuyến trước đó`, !som, som); ok(`${t}: 1 xe thay 2 xe trong ngày thì mai vẫn mỗi biển số 1 lốt`, !trung, trung);
}
{ const mau = sao(K['55']); mau.so = '55'; ok('55: ca gãy sáng 1 xe, chiều 1 xe là đúng khung, không báo', !SL.haiXe(mau, mau.goc).length, SL.haiXe(mau, mau.goc)); ok('55: không dùng luật đổi ca theo vòng', !Object.keys(SL.caVong(mau, [], mau.goc, 'lx', () => '')).length); const g = { lot: mau.goc.lot }; ok('55: xoay xe không đổi ca', SL.xoayTay(mau, g, 1, null).lot.every(l => { const y = g.lot.find(z => z.xe === l.xe); return String(y.lx) === String(l.lx) && String(y.tv) === String(l.tv); })); }
console.log(dat + ' đạt, ' + hong + ' hỏng'); process.exit(hong ? 1 : 0);
