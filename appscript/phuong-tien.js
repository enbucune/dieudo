// PHƯƠNG TIỆN (anh yêu cầu 28/12/2026): gộp 3 nguồn để biết mỗi xe đang thế nào, cập nhật nhanh nhất. Tất cả chỉ đọc.
//   GPS3    xe có đang ở xưởng không, vào lúc nào, ra lúc nào. Đây là chuẩn.
//   TMS     đề xuất sửa chữa: sửa gì, xưởng nào, duyệt tới đâu, hẹn ngày nào xong. "Ngày ra" của lệnh TMS KHÔNG phải lúc xe ra xưởng (50H70114: đề xuất 07:42, ghi ra 07:43), đừng dùng.
//   Citybus lịch chạy đang ghi (chuyenNay_), hạn giấy tờ (giayToXe_).
// Nhanh: khi có người mở web, khoảng 9 phút hỏi TMS 1 lần (đề xuất chờ duyệt + đề xuất từ hôm qua). Đủ: mỗi đêm hỏi từng xe, lấy cả km và lượt vào xưởng hôm trước.
// Bình Triệu vừa là xưởng Quang Thuận vừa là bãi đậu, trạm sạc (đêm nào cũng hơn 20 xe vào): sac = 1 nên chỉ tính là đi xưởng khi ở đó ban ngày và có đề xuất gửi Quang Thuận.
const XUONG_ = { THP: { ten: 'Thành Hiệp Phát', p: [10.6799, 106.5838], r: 0.4 }, QTH: { ten: 'Quang Thuận', p: [10.8383, 106.7159], r: 0.25, sac: 1 } };
const XUONG_TMS_ = { 764: 'THP', 765: 'QTH' }, KHO_NHA_ = 1203;            // mã xưởng trên TMS; 1203 = CITY BUS tự cấp decal, không phải đi xưởng
const TU_CHOI_ = [9, 33], CHO_DUYET_ = [1, 3, 5, 17, 65];                  // trạng thái đề xuất: 3 chờ chi nhánh, 5 chờ pháp chế, 17 chờ xưởng, 65 chờ lập lệnh, 129 đã có lệnh, 257 xong
const phutCach_ = (a, b) => (Date.parse(b + ':00Z') - Date.parse(a + ':00Z')) / 6e4;   // 2 giờ dạng yyyy-mm-ddThh:mm
const nayVn_ = () => Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
const hoaTron_ = s => String(s || '').replace(/[Đđ]/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

// Mốc bảo dưỡng ghi trong nội dung: "Bảo dưỡng 80.000km", "Bảo dưỡng 126769(120.000)" -> 80000, 120000; không có thì 0
function mocBd_(nd) {
  const k = hoaTron_(nd), i = k.indexOf('BAO DUONG'); if (i < 0) return 0;
  return (k.slice(i + 9, i + 70).match(/\d[\d.,]*/g) || []).map(z => +z.replace(/[.,]/g, '')).filter(n => n >= 1e4 && n <= 6e5 && n % 1e4 === 0).reduce((a, b) => Math.max(a, b), 0);
}
function donGon_(x) { // 1 đề xuất trên TMS -> dạng gọn; việc nội bộ (cấp decal) thì null. vt = chỉ xuất vật tư, giữ lại vì có số km
  if (+x.branch_repair_id === KHO_NHA_ || !x.vehice_in_out_code) return null;
  const nd = chu_(String(x.check_in_out_summary || '') + ' ' + String(x.suggest_content || '')).replace(/\s*✓\s*[-+.]*\s*/g, ' · ').replace(/^[\s·\-+]+/, '').replace(/^(.{217}).{4,}$/, '$1…'), ng = (s, n) => { const d = String(s || ''); return /^20\d\d-/.test(d) ? d.slice(0, n) : ''; };
  return { ma: String(x.vehice_in_out_code), ngay: ng(x.suggest_date, 16), tt: +x.request_status || 0, xong: ng(x.expected_date, 10), noi: XUONG_TMS_[x.branch_repair_id] || chu_(x.Branch_repair_name).slice(0, 40), nd: nd, km: Math.round(+x.km || 0), moc: mocBd_(nd), vt: /^XUAT /.test(hoaTron_(nd)) ? 1 : 0 };
}
// Km tới hết hôm qua = số km xưởng gõ lúc xe vào + phần còn lại của ngày đó (theo giờ đề xuất, xe chạy 5:00-22:30) + km GPS các ngày sau; web cộng thêm km hôm nay. So 89 cặp lần xưởng ghi (28/12/2026): lệch thường 37 km, 80% dưới 84 km.
// Xưởng hay gõ nhầm (73.013, 938.702), đồng hồ km GPS thì 5/47 xe sai cả trăm nghìn km, nên không tin riêng số nào:
// quy hết các số ra km hôm nay rồi lấy số mới nhất mà nhiều số khác cùng ra gần bằng (lệch dưới 2.500 km). ngayKm = { 'yyyy-mm-dd': km chạy trong ngày }, dongHo = đồng hồ km GPS
const phanNgay_ = s => Math.min(1, Math.max(0, (22.5 - (+s.slice(11, 13) + s.slice(14, 16) / 60)) / 17.5));   // phần quãng đường còn lại trong ngày sau giờ này
function kmXe_(don, ngayKm, dongHo) {
  const ng = Object.keys(ngayKm || {}).sort(), dau = ng[0], den = ng[ng.length - 1], gan = ng.slice(-14), tb = gan.length ? gan.reduce((a, d) => a + ngayKm[d], 0) / gan.length : 0;
  const doc = don.filter(x => x.ngay && x.km >= 500 && x.km < 9e5 && !(x.moc && x.km < x.moc - 8000)).sort((x, y) => x.ngay < y.ngay ? 1 : -1); if (!doc.length || !ng.length) return null;
  const het = doc.map(x => { const g = x.ngay.slice(0, 10), xa = Math.max(0, phutCach_(g + 'T00:00', dau + 'T00:00') / 1440 - 1); return { g: x.ngay, xa: xa, n: x.km + tb * xa + (ngayKm[g] || 0) * phanNgay_(x.ngay) + ng.filter(d => d > g).reduce((a, d) => a + ngayKm[d], 0) }; });
  const trong = het.filter(q => !q.xa), quy = trong.length > 1 ? trong : het, ho = q => 2500 + 60 * q.xa, khop = quy.map(q => quy.filter(r => r !== q && Math.abs(r.n - q.n) <= ho(q) + 60 * r.xa).length + (dongHo && Math.abs(dongHo - q.n) <= ho(q) ? 1 : 0)), max = Math.max.apply(null, khop), q = quy[khop.findIndex(k => k * 2 >= max)];
  const n = q.xa > 0 && dongHo && Math.abs(dongHo - q.n) <= ho(q) ? dongHo : q.n; return { n: Math.round(n), den: den, tb: Math.round(tb), goc: q.g };   // số xưởng gõ quá 90 ngày thì đồng hồ GPS (nếu hợp) sát hơn
}
const gopLuot_ = ds => { const kq = []; ds.slice().sort((a, b) => a.vao < b.vao ? -1 : a.vao > b.vao ? 1 : 0).forEach(l => { const c = kq.filter(q => q.x === l.x).pop(); if (c && phutCach_(c.ra, l.vao) <= 45) { if (l.ra > c.ra) c.ra = l.ra; } else kq.push({ x: l.x, vao: l.vao, ra: l.ra }); }); return kq; };
function banNgay_(l) { let n = 0; for (let d = l.vao.slice(0, 10); d <= l.ra.slice(0, 10); d = congNgay_(d, 1)) n += Math.max(0, phutCach_(l.vao > d + 'T06:30' ? l.vao : d + 'T06:30', l.ra < d + 'T21:30' ? l.ra : d + 'T21:30')); return n; }
// Lượt vào xưởng từ các lần dừng trên GPS3. dung = [{ a, z: giờ dừng, giờ đi, p: [vĩ độ, kinh độ] }] của 1 xe
function luotXuong_(dung, don) {
  return gopLuot_([].concat.apply([], Object.keys(XUONG_).map(x => dung.filter(s => phutCach_(s.a, s.z) >= 5 && cachKm_(s.p, XUONG_[x].p) < XUONG_[x].r).map(s => ({ x: x, vao: s.a, ra: s.z }))))).filter(l =>
    phutCach_(l.vao, l.ra) >= 15 && (!XUONG_[l.x].sac || banNgay_(l) >= 20 && don.some(o => o.noi === l.x && !o.vt && TU_CHOI_.indexOf(o.tt) < 0 && phutCach_(o.ngay, l.ra) >= -60 && phutCach_(o.ngay, l.vao) <= 3 * 1440)));
}

// ---------- hồ sơ xe trong Sheet ----------
// Mỗi xe 1 dòng. g: hạn giấy tờ; x: { luc, don: [đề xuất, mới trước], moc: { mốc km: [ngày bảo dưỡng, số km xưởng ghi] }, luot: [lượt ở xưởng theo GPS] }; k: km; d: điều độ ghi { tt, gc, luc, cu: [các lần trước] }
function tXeHs_(s) { const t = trang_(s, 'Hồ sơ xe', ['Biển số', 'Hạn giấy tờ', 'Xưởng', 'Lúc lấy', 'Km', 'Điều độ ghi']), o = t.getRange(1, 5, 1, 2); if (!o.getDisplayValues()[0][1]) o.setValues([['Km', 'Điều độ ghi']]).setFontWeight('bold'); return t; }
const mo_ = s => { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } };
const docXe_ = s => { const o = {}; doc_(tXeHs_(s), 6).forEach(r => { if (r[0]) o[r[0]] = { g: mo_(r[1]), x: mo_(r[2]), luc: r[3], k: mo_(r[4]), d: mo_(r[5]) }; }); return o; };
function luuXeHs_(sua) { // sua = { biển số: { g, don, du (danh sách đầy đủ), luot, k, d } }: phần nào không có thì giữ số cũ. sua là hàm(số đang có) thì chạy trong khoá: so rồi ghi liền, không ai chen vào giữa
  khoa_(() => {
    const s = so_(), co = docXe_(s); if (typeof sua === 'function') sua = sua(co); Object.keys(sua).forEach(b => {
      const c = co[b] = co[b] || { g: {}, x: {}, k: {}, d: {} }, m = sua[b]; if (m.g) c.g = m.g; if (m.k) c.k = m.k; if (m.d) c.d = m.d;
      if (m.don) {
        const theo = {}; (c.x.don || []).concat(m.don).forEach(o => { if (!o.vt) theo[o.ma] = o; }); const moc = c.x.moc || {}; m.don.forEach(o => { if (o.moc && TU_CHOI_.indexOf(o.tt) < 0 && CHO_DUYET_.indexOf(o.tt) < 0 && !((moc[o.moc] || [''])[0] > o.ngay.slice(0, 10))) moc[o.moc] = [o.ngay.slice(0, 10), o.km]; });
        c.x = { luc: m.du ? luc_() : c.x.luc || '', don: Object.keys(theo).map(k => theo[k]).sort((a, z) => a.ngay < z.ngay ? 1 : -1).slice(0, 8), moc: moc, luot: c.x.luot || [] };
      }
      if (m.luot && m.luot.length) c.x.luot = gopLuot_((c.x.luot || []).concat(m.luot)).slice(-12); c.luc = luc_();
    });
    ghi_(tXeHs_(s), Object.keys(co).sort().map(b => [b, json_(co[b].g), json_(co[b].x), co[b].luc || '', json_(co[b].k), json_(co[b].d)]), 6);
  });
}
function docHoSo_(s) { const co = docXe_(s), o = {}; Object.keys(co).forEach(b => { const c = co[b]; o[b] = Object.assign({}, c.g, { don: c.x.don || [], moc: c.x.moc || {}, luot: c.x.luot || [] }, c.k.n ? { km: c.k } : {}, c.d.luc ? { ghi: c.d } : {}); }); return o; }

// ---------- TMS ----------
const hoiDon_ = o => ['vehice_in_out/get-request-list', Object.assign({ status: 0, from: null, to: null, ps: 40, p: 1, roles: [], roles_list: '' }, o), 'repair'];
const ganDon_ = (ds, can, kq) => { (ds || []).forEach(x => { const b = bien_(x.plate), d = can[b] && donGon_(x); if (d) (kq[b] = kq[b] || []).push(d); }); return kq; };
function vaoTms_() { const p = tt_(), u = p.getProperty('TMS_USER'), mk = p.getProperty('TMS_PASS'); if (!u || !mk) return null; const t = TmsPhien_(); t.vao(u, mk); return t; }
function donMoi_(t, co, can) { // đề xuất chờ duyệt và đề xuất từ hôm qua của cả công ty, lọc xe mình; xe đang chờ duyệt mà không thấy nữa (vừa được duyệt, bị từ chối) thì hỏi riêng xe đó
  const n = nayVn_(), kq = {}, r = t.congNhieu([hoiDon_({ status: 1, ps: 100 }), hoiDon_({ status: 2, ps: 100 }), hoiDon_({ from: congNgay_(n, -1), to: congNgay_(n, 1), ps: 200 })]); if (r.some(x => !x)) throw new Error('TMS trả thiếu danh sách đề xuất'); r.forEach(x => ganDon_(x, can, kq));
  const thay = {}; Object.keys(kq).forEach(b => kq[b].forEach(d => { thay[d.ma] = 1; })); const hoi = Object.keys(co).filter(b => can[b] && (co[b].x.don || []).some(d => CHO_DUYET_.indexOf(d.tt) >= 0 && !thay[d.ma] && d.ngay.slice(0, 10) >= congNgay_(n, -14))).slice(0, 8);
  if (hoi.length) t.congNhieu(hoi.map(b => hoiDon_({ keyword: b.slice(0, 3) + '-' + b.slice(3), ps: 10 }))).forEach(x => ganDon_(x, can, kq)); return kq;
}
function donTungXe_(t, co, ds) { // cả lịch sử, 4 xe 1 lượt (TMS chịu khoảng 1 xe/giây). Dừng sau 150 giây, lần sau làm tiếp xe cũ nhất trước
  const dau = Date.now(), kq = {}, xep = ds.slice().sort((a, b) => ((co[a] || { x: {} }).x.luc || '') < ((co[b] || { x: {} }).x.luc || '') ? -1 : 1);
  for (let i = 0; i < xep.length && Date.now() - dau < 150000; i += 4) { const n = xep.slice(i, i + 4), can = {}; n.forEach(b => { can[b] = 1; }); t.congNhieu(n.map(b => hoiDon_({ keyword: b.slice(0, 3) + '-' + b.slice(3) }))).forEach((x, j) => { if (x) { kq[n[j]] = kq[n[j]] || []; ganDon_(x, can, kq); } }); }
  if (!Object.keys(kq).length) throw new Error('TMS không trả đề xuất sửa chữa'); return kq;
}

// ---------- GPS3 ----------
function trangGps_(the, ten, tu, den, ids) {
  const r = goiGps_('/' + ten + '/page', { pageIndex: 0, pageSize: 9000, fromDate: tu + 'T00:00:00', toDate: den + 'T23:59:59', vehicleIds: ids.map(Number), companyId: 38040, languageId: 1 }, the), d = r.o.data || {};
  if ([200, 204].indexOf(r.o.statusCode) < 0) throw new Error('GPS3 trả lỗi ' + (r.o.statusCode || r.ma)); return Array.isArray(d) ? d : d.items || d.data || [];
}
function dungGps_(the, ngay, bien) { // { biển số: [{ a, z, p }] }: mọi lần dừng trong 1 ngày
  const cua = maXeGps_(the, bien), kq = {}; if (!Object.keys(cua).length) return kq;
  trangGps_(the, 'stop-report', ngay, ngay, Object.keys(cua)).forEach(x => { const b = cua[x.vehicleId]; if (b && x.startLatitude) (kq[b] = kq[b] || []).push({ a: String(x.startTime).slice(0, 16), z: String(x.endTime).slice(0, 16), p: [x.startLatitude, x.startLongitude] }); }); return kq;
}
// Báo cáo dừng của GPS3 thiếu lần đang đứng, và xe nhích trong sân thì có khi mất luôn đoạn đó (50E21447 nằm Tân Túc từ 07:30, báo cáo chỉ có tới 10:16).
// Xe đang trong sân xưởng mà từ lần dừng cuối ở đó chưa dừng chỗ nào khác thì vẫn là 1 lượt, nối tới giờ này; không thì tính từ lúc đứng yên.
function dungNay_(dung, vt) {
  const gio = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 16), n = Date.now(), z = gio(n);
  Object.keys(vt || {}).forEach(b => {
    const g = vt[b], p = [g[0], g[1]], x = Object.keys(XUONG_).find(k => cachKm_(p, XUONG_[k].p) < XUONG_[k].r); if (!x) return; const ds = dung[b] || [], gan = r => ds.filter(s => cachKm_(s.p, XUONG_[x].p) < XUONG_[x].r + r), t = gan(0).map(s => s.z).sort().pop();
    const lien = t && !ds.some(s => s.a > t && gan(0.3).indexOf(s) < 0), yen = g[2] < 5 && g[4] >= 3 ? gio(n - g[4] * 6e4) : '', a = lien && (!yen || t < yen) ? t : yen; if (a) (dung[b] = ds).push({ a: a, z: z, p: p });
  }); return dung;
}
function kmNgay_(the, bien) { // { biển số: { ngay: { ngày: km }, ho: đồng hồ km GPS } } của 90 ngày; GPS3 chỉ cho hỏi 1 lần tối đa 1 tháng
  const cua = maXeGps_(the, bien), n = nayVn_(), kq = {}; if (!Object.keys(cua).length) return kq;
  for (let i = 0; i < 90; i += 30) trangGps_(the, 'storage-km-report', congNgay_(n, -i - 30), congNgay_(n, -i - 1), Object.keys(cua)).forEach(x => { const b = cua[x.vehicleId], d = String(x.date).slice(0, 10); if (!b) return; const k = kq[b] = kq[b] || { ngay: {}, ho: 0, d: '' }; k.ngay[d] = Math.max(0, +x.ariseKmGPS || 0); if (d > k.d) { k.d = d; k.ho = +x.lastKmGPS || 0; } }); return kq;
}

// ---------- cập nhật ----------
const ghiTms_ = e => { const p = tt_(); if (e) { p.setProperty('TMS_LOI', String(e.message || e)); console.log('TMS: ' + e.message); } else { p.setProperty('TMS_LUC', luc_()); p.deleteProperty('TMS_LOI'); } };
function xeNhanh_() { // vài giây: đề xuất mới trên TMS, lượt vào xưởng hôm nay của xe có đề xuất hoặc đang đứng ở xưởng
  const s = so_(), co = docXe_(s), can = {}, sua = {}, n = nayVn_(); dsXe_(s).forEach(b => { can[b] = 1; });
  try { const t = vaoTms_(); if (t) { const d = donMoi_(t, co, can); Object.keys(d).forEach(b => { sua[b] = { don: d[b] }; }); ghiTms_(); } } catch (e) { ghiTms_(e); }
  try {
    const vt = viTri_().xe, don = b => ((sua[b] || {}).don || []).concat(((co[b] || { x: {} }).x.don) || []), xem = Object.keys(can).filter(b => vt[b] && Object.keys(XUONG_).some(x => cachKm_(vt[b], XUONG_[x].p) < XUONG_[x].r) || don(b).some(o => o.ngay.slice(0, 10) >= congNgay_(n, -3)) || (((co[b] || { x: {} }).x.luot) || []).some(l => l.ra.slice(0, 10) >= congNgay_(n, -1)));
    if (xem.length) { const d = dungNay_(dungGps_(theGps_(), n, xem), vt); xem.forEach(b => { const l = luotXuong_(d[b] || [], don(b)); if (l.length) (sua[b] = sua[b] || {}).luot = l; }); }
  } catch (e) { console.log('Lượt xưởng: ' + e.message); }
  if (Object.keys(sua).length) luuXeHs_(sua);
}
function xeDu_(the) { // khoảng 1 phút: từng xe một, chạy mỗi đêm hoặc khi số liệu cũ quá 20 giờ. Phần nào lỗi thì giữ số cũ của phần đó
  const s = so_(), ds = dsXe_(s), co = docXe_(s), sua = {}, n = nayVn_(), o = b => sua[b] = sua[b] || {}; let du = false;
  try { const g = giayToXe_(the || theCitybus_()); Object.keys(g).forEach(b => { o(b).g = g[b]; }); } catch (e) { console.log('Hạn xe: ' + e.message); }
  try { const t = vaoTms_(); if (t) { const d = donTungXe_(t, co, ds); Object.keys(d).forEach(b => { o(b).don = d[b]; o(b).du = 1; }); ghiTms_(); du = true; } } catch (e) { ghiTms_(e); }
  try {
    const g = theGps_(), km = kmNgay_(g, ds), don = b => (sua[b] || {}).don || ((co[b] || { x: {} }).x.don) || [], dung = {};
    for (let i = tt_().getProperty('XE_DU_2') ? 2 : 8; i >= 0; i--) { const h = i > 2 ? ds.filter(b => don(b).some(o => o.ngay.slice(0, 10) >= congNgay_(n, -9))) : ds, d = h.length ? dungGps_(g, congNgay_(n, -i), h) : {}; Object.keys(d).forEach(b => { dung[b] = (dung[b] || []).concat(d[b]); }); }   // lần đầu xem lại 8 ngày cho xe có đề xuất
    try { dungNay_(dung, viTri_().xe); } catch (e) { /* thiếu vị trí hiện tại vẫn ghi được lượt đã xong */ }
    ds.forEach(b => { const k = km[b] && kmXe_(don(b), km[b].ngay, km[b].ho), l = luotXuong_(dung[b] || [], don(b)); if (k) o(b).k = k; if (l.length) o(b).luot = l; });
  } catch (e) { console.log('Km, lượt xưởng: ' + e.message); }
  if (Object.keys(sua).length) luuXeHs_(sua); if (du) tt_().setProperty('XE_DU_2', luc_()); return du;
}
const xeCu_ = () => { const l = tt_().getProperty('XE_DU_2'); return !l || Date.now() - Date.parse(l) > 20 * 36e5; };
const ttTms_ = () => { const p = tt_(); return { noi: !!p.getProperty('TMS_USER'), loi: p.getProperty('TMS_LOI') || '', luc: p.getProperty('TMS_LUC') || '' }; };
function xeMoi_(ep) { // web gọi ngầm. Cả nhóm 9 phút mới hỏi TMS 1 lần, bấm "Cập nhật ngay" thì 90 giây; bản đầy đủ mà hụt thì 20 phút sau mới thử lại
  const c = CacheService.getScriptCache(); if (!c.get(ep ? 'xeEp' : 'xeMoi')) { c.put('xeMoi', '1', 540); c.put('xeEp', '1', 90); if (xeCu_() && !c.get('xeDu')) { c.put('xeDu', '1', 1200); xeDu_(); } else xeNhanh_(); }
  return { hoSo: docHoSo_(so_()), tms: ttTms_() };
}
function hoSoDem_(the) { if (!xeDu_(the) && tt_().getProperty('TMS_USER') && String(tt_().getProperty('TMS_LOI')).indexOf('không nhận') < 0) xeDu_(the); }   // chạy sau khi lấy công lúc 3 giờ sáng; TMS chỉ mở cho mạng Việt Nam nên Google lúc gọi được lúc không, hụt thì thử thêm 1 lần
function noiTms_(u, mk) { // điều độ nhập trên web; đúng thì lưu rồi lấy luôn
  u = String(u || '').trim(); mk = String(mk || ''); if (!u || !mk) throw new Error('Nhập đủ tài khoản và mật khẩu TMS'); TmsPhien_().vao(u, mk); tt_().setProperties({ TMS_USER: u, TMS_PASS: mk }); tt_().deleteProperty('TMS_LOI');
  xeDu_(); const h = docHoSo_(so_()); return { xe: Object.keys(h).length, cho: Object.keys(h).filter(b => h[b].don.some(d => CHO_DUYET_.indexOf(d.tt) >= 0 && d.ngay.slice(0, 10) >= congNgay_(nayVn_(), -14))).length };
}
// Điều độ ghi tình trạng xe. cu = lúc ghi mà web đang thấy; khác thì người khác vừa ghi, không đè
function ghiXe_(bien, tt, gc, cu) {
  bien = String(bien || ''); if (dsXe_(so_()).indexOf(bien) < 0) throw new Error('Không có xe này'); if (['', 'hu', 'pt', 'dp'].indexOf(tt) < 0) throw new Error('Tình trạng không đúng'); gc = note_(gc).slice(0, 300);
  let d; luuXeHs_(co => { const c = (co[bien] || { d: {} }).d; if ((c.luc || '') !== (cu || '')) throw new Error('Người khác vừa ghi xe này, tải lại trang để xem');
    d = { tt: tt, gc: gc, luc: luc_(), cu: (c.luc ? [{ tt: c.tt, gc: c.gc, luc: c.luc }] : []).concat(c.cu || []).slice(0, 10) }; return { [bien]: { d: d } }; }); return d;
}
