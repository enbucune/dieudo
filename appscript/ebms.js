// SOÁT CITYBUS: so từng chuyến trên Citybus với EBMS và thẻ tài xế trên GPS3 để biết xe nào, ai chạy thật, Citybus có ghi sai hay bị chỉnh nhầm không (anh yêu cầu 27/12/2026). Chỉ đọc cả 3 nơi.
// EBMS: lịch chạy đúng 100%, không có tên người; xe và giờ thì hay sót, hay nhầm (nhất là tuyến 158, xe thay từ tuyến khác). Nên EBMS lệch chỉ là dấu hiệu để xem, GPS3 mới là trọng tài.
// Không liệt kê "đề xuất mất chuyến" (anh dặn 11/11/2026). Không bao giờ sửa giờ, sửa chuyến ở đâu.
const EB_TUYEN_ = { 30: 51, 55: 75, 157: 373, 158: 372 };                // tuyến: mã trên EBMS
const EB_NHA_ = 'http://dnvt.ebms.vn/', EB_CUA_ = 'http://identity.ebms.vn', EB_LECH_ = 7;   // phút: giờ về lệch từ ngần này mới đáng xem
const tEb_ = s => trang_(s, 'Soát Citybus', ['Ngày', 'Tuyến', 'Tóm tắt', 'Lúc soát', 'Chi tiết']);

// ---------- đăng nhập, đọc trang chuyến của EBMS ----------
const ebChu_ = s => String(s || '').replace(/&#x([0-9a-f]+);/gi, (_, c) => String.fromCharCode(parseInt(c, 16))).replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const ebChuaVao_ = h => /Đăng nhập hệ thống|Tên đăng nhập|identity\.ebms\.vn/.test(h);
function vaoEbms_(u, mk) { // OpenID: trang chủ -> trang đăng nhập -> gửi mật khẩu -> nhận phiên. Trả chuỗi cookie
  const a = {}, b = {}, dau = (r, k) => { const h = r.getAllHeaders(), x = Object.keys(h).find(y => y.toLowerCase() === k); return x ? h[x] : null; }, day = (goc, url) => /^https?:/i.test(url) ? url : goc.replace(/\/$/, '') + (url[0] === '/' ? '' : '/') + url;
  const di = (url, hop, o) => { const r = UrlFetchApp.fetch(url, Object.assign({ muteHttpExceptions: true, followRedirects: false }, o || {}, { headers: Object.assign({ 'User-Agent': 'Mozilla/5.0', Cookie: Object.keys(hop).map(k => k + '=' + hop[k]).join('; ') }, (o || {}).headers || {}) })); [].concat(dau(r, 'set-cookie') || []).forEach(s => { const x = s.split(';')[0], i = x.indexOf('='); if (i > 0) hop[x.slice(0, i).trim()] = x.slice(i + 1).trim(); }); return r; };
  const toi = r => { const l = [].concat(dau(r, 'location') || [])[0]; if (!l) throw new Error('EBMS đang lỗi ' + r.getResponseCode()); return l; };
  const l1 = toi(di(EB_NHA_, b)), l2 = day(EB_CUA_, toi(di(l1, a))), m = di(l2, a).getContentText().match(/id=['"]modelJson['"][^>]*>([\s\S]*?)<\/script>/); if (!m) throw new Error('Trang đăng nhập EBMS đã đổi');
  const mau = JSON.parse(ebChu_(m[1].trim())), than = { username: u, password: mk, rememberMe: 'false' }; than[mau.antiForgery.name] = mau.antiForgery.value;
  const r = di(day(EB_CUA_, mau.loginUrl), a, { method: 'post', payload: than, headers: { Referer: l2, Origin: EB_CUA_ } }); if (r.getResponseCode() !== 302) throw new Error('EBMS không nhận tài khoản này');
  const h = di(day(EB_CUA_, toi(r)), a).getContentText(), f = h.match(/<form[^>]*action=['"]([^'"]*)['"]/i), o = {}; (h.match(/<input[^>]*type=['"]hidden['"][^>]*>/gi) || []).forEach(x => { const n = x.match(/name=['"]([^'"]*)/i), v = x.match(/value=['"]([^'"]*)/i); if (n) o[n[1]] = v ? ebChu_(v[1]) : ''; }); if (!f) throw new Error('EBMS không trả phiên đăng nhập');
  let k = di(day(EB_NHA_, ebChu_(f[1])), b, { method: 'post', payload: o, headers: { Referer: EB_CUA_ + '/', Origin: EB_CUA_ } }); for (let i = 0; i < 5 && [301, 302].indexOf(k.getResponseCode()) >= 0; i++) k = di(day(EB_NHA_, toi(k)), b);
  return Object.keys(b).map(x => x + '=' + b[x]).join('; ');
}
function docEbms_(ngay) { // { tuyến: [{ p, q: phút đi, về theo lịch, ben, xe: xe chạy thật, di, ve: phút đi, về thật }] }
  const p = tt_(), u = p.getProperty('EBMS_USER'), mk = p.getProperty('EBMS_PASS'); if (!u || !mk) throw new Error('Chưa nối EBMS'); const t = Object.keys(EB_TUYEN_), so = 62135596800 + Date.parse(ngay + 'T00:00:00Z') / 1000 + '0000000';   // EBMS đếm ngày bằng số nhịp từ năm 1
  const lay = ck => UrlFetchApp.fetchAll(t.map(x => ({ url: EB_NHA_ + 'EarningYield/Trip/' + EB_TUYEN_[x] + '?SrvDate=' + so, headers: { Cookie: ck, 'User-Agent': 'Mozilla/5.0' }, muteHttpExceptions: true }))).map(r => r.getContentText());
  let ck = p.getProperty('EBMS_PHIEN') || '', h = ck ? lay(ck) : ['Tên đăng nhập']; if (h.some(ebChuaVao_)) { ck = vaoEbms_(u, mk); p.setProperty('EBMS_PHIEN', ck); h = lay(ck); if (h.some(ebChuaVao_)) throw new Error('EBMS không nhận tài khoản này'); }
  return t.reduce((o, x, i) => { o[x] = tachEbms_(h[i]); return o; }, {});
}
function tachEbms_(html) {
  const chu = x => ebChu_(String(x).replace(/<[^>]+>/g, '')).trim(), ph = s => { const m = s.match(/(\d{1,2}):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; };
  return (html.match(/<tr class="(?:odd|even)" id="dt\d+">[\s\S]*?<\/tr>/g) || []).map(r => (r.match(/<td[^>]*>[\s\S]*?<\/td>/g) || []).map(chu)).filter(c => c.length >= 17 && ph(c[4]) != null).map(c => ({ ben: c[2], p: ph(c[4]), q: ph(c[5]), xe: bien_(c[7]), di: ph(c[8]), ve: ph(c[9]) }));
}

// ---------- so 1 tuyến 1 ngày ----------
// tho: chuyến Citybus [{ t, p, q: phút đi, về theo lịch, l: tên chiều, xe, ms, ten, msv, tv, st, di, ve: phút đi, về Citybus ghi, bam: phút tiếp viên bấm kết thúc, ma }], eb: dòng EBMS,
// gps: { xe: [[phút mở thẻ, phút rút, 'TEN', km]] }, chua: phút lúc này nếu soát hôm nay (chuyến chưa xong thì để đó), không thì null.
// Trả lại từng chuyến, thêm: ex, ed, ev = xe, giờ đi, giờ về EBMS ghi; lp = giờ lịch bên EBMS; th = người có thẻ trên xe đó; k = kết luận; xd, nd = xe đúng, người đúng
//   ''    khớp                                             EB  = EBMS sót hoặc ghi nhầm, Citybus đúng
//   XE    Citybus ghi sai xe                               LAI = Citybus ghi sai tài xế (LAI? = thẻ chỉ khớp một phần)
//   MAT   Citybus ghi không chạy mà xe có chạy              KHONG = ghi có chạy mà EBMS lẫn GPS3 đều không thấy
//   GIO   giờ về bị ghi lệch so với lúc tiếp viên bấm         LICH = lịch chạy khác EBMS, thừa hoặc thiếu chuyến
//   TREO  ngày đã qua mà chuyến chưa kết thúc                ? = lệch EBMS mà GPS3 không đủ để kết luận        CHO = chưa chạy xong
function soCb_(tho, eb, gps, chua) {
  const coTen = {}; tho.forEach(x => { if (x.ten && !/mất chuy/i.test(x.ten)) coTen[khongDau_(x.ten)] = x.ten; }); const phu = (a, b, c, d) => Math.min(b, d) - Math.max(a, c), ten = z => z && z[2] ? coTen[z[2]] || z[2] : '';
  const the = (xe, a, b, ai) => { let kq = null, m = 0; (gps[xe] || []).forEach(z => { const o = phu(a, b, z[0], z[1]); if (o > m && (!ai || cungNguoi_(khongDau_(ai), z[2], coTen))) { m = o; kq = z; } }); return m >= 0.4 * (b - a) ? kq : null; };   // thẻ mở trên xe trong lúc chạy; ai: chỉ tìm thẻ của người đó
  const ds = tho.filter(x => x.st !== 'PROPOSE_LOST_TRIP' && x.st !== 'CANCELLED').map(x => Object.assign({}, x, { k: '' })), chay = x => x.st === 'FINISHED' || x.st === 'IN_PROGRESS';
  // bến bên EBMS ứng với chiều nào của Citybus: chiều có nhiều chuyến cùng giờ, cùng xe nhất
  const phieu = {}, chieu = {}, con = eb.slice(); eb.forEach(e => ds.forEach(x => { if (x.p === e.p && x.xe === e.xe) { const k = phieu[e.ben] = phieu[e.ben] || {}; k[x.l] = (k[x.l] || 0) + 1; } })); Object.keys(phieu).forEach(b => { chieu[b] = Object.keys(phieu[b]).sort((x, y) => phieu[b][y] - phieu[b][x])[0]; });
  const ghep = f => ds.forEach(x => { if (x.e) return; const i = con.findIndex(e => (!chieu[e.ben] || chieu[e.ben] === x.l) && f(x, e)); if (i >= 0) x.e = con.splice(i, 1)[0]; });
  ghep((x, e) => x.p === e.p && x.q === e.q && x.xe === e.xe); ghep((x, e) => x.p === e.p && x.q === e.q); ghep((x, e) => x.p === e.p);
  tho.filter(x => x.st === 'PROPOSE_LOST_TRIP').forEach(x => { const i = con.findIndex(e => e.p === x.p && (!chieu[e.ben] || chieu[e.ben] === x.l)); if (i >= 0) con.splice(i, 1); });
  ghep((x, e) => Math.abs(x.p - e.p) <= 10 && (!e.xe || e.xe === x.xe)); ghep((x, e) => Math.abs(x.p - e.p) <= 10);
  const saiLai = {}; soGps_(tho, gps, chua != null).ds.forEach(e => e.h.forEach(h => { saiLai[h + '|' + e.xe] = e; }));
  ds.forEach(x => {
    const e = x.e || {}, a = x.di != null ? x.di : x.p, b = x.ve != null && x.ve > a ? x.ve : a + (x.q - x.p), ebChay = e.di != null || e.ve != null; delete x.e; x.ex = e.xe || ''; x.ed = e.di; x.ev = e.ve; x.lp = e.p;
    if (chua != null && (x.st === 'IN_PROGRESS' || Math.max(b, x.q) + 30 > chua)) { x.k = 'CHO'; return; }
    if (eb.length && (x.lp == null || x.lp !== x.p)) { x.k = 'LICH'; x.th = ten(the(x.xe, a, b)); return; }
    if (!chay(x)) { // Citybus ghi không chạy
      if (!ebChay) return; const c = e.di != null ? e.di : e.p, d = e.ve != null && e.ve > c ? e.ve : c + (x.q - x.p), z = the(e.xe, c, d); x.th = ten(z);
      if (ds.some(y => y !== x && chay(y) && y.xe === e.xe && phu(c, d, y.di != null ? y.di : y.p, y.ve != null ? y.ve : y.q) > 0.5 * (d - c))) { x.k = 'EB'; return; }   // xe đó lúc ấy đang chạy chuyến khác: EBMS gán nhầm chuyến
      x.k = z ? 'MAT' : '?'; if (z) { x.xd = e.xe; x.nd = ten(z); } return;
    }
    const minh = the(x.xe, a, b, x.ten), t = minh || the(x.xe, a, b), sai = saiLai[x.p + '|' + x.xe]; x.th = ten(t);
    const khac = minh || !x.ten ? '' : Object.keys(gps).find(y => y !== x.xe && (z => z && phu(a, b, z[0], z[1]) >= 0.6 * (b - a) && (y === e.xe || z[3] >= 1))(the(y, a, b, x.ten)));   // thẻ của tài xế này lúc đó nằm trên xe khác
    if (khac && !(sai && ebChay && e.xe === x.xe)) { x.k = 'XE'; x.xd = khac; return; }   // EBMS cũng thấy xe này chạy, người khác cầm thẻ: sai người chứ không sai xe
    if (sai) { x.k = sai.chac === false ? 'LAI?' : 'LAI'; x.nd = sai.gps; return; }
    if (x.st === 'IN_PROGRESS') { x.k = 'TREO'; return; }
    if (x.ve != null && x.bam != null && Math.abs(x.ve - x.bam) >= EB_LECH_ && (e.ve == null || e.xe !== x.xe || Math.abs(x.bam - e.ve) < Math.abs(x.ve - e.ve))) { x.k = 'GIO'; return; }   // EBMS đứng về phía giờ bấm. EBMS khớp giờ đã sửa thì là tiếp viên quên bấm, sửa đúng
    if (!eb.length || ebChay && e.xe === x.xe) return;
    x.k = minh || t && t[3] >= 1 ? 'EB' : t || e.xe ? '?' : 'KHONG';
  });
  return ds.concat(con.filter(e => chua == null || e.q + 30 < chua).map(e => ({ p: e.p, q: e.q, l: chieu[e.ben] || e.ben, xe: '', ten: '', tv: '', st: '', ex: e.xe, ed: e.di, ev: e.ve, lp: e.p, k: 'LICH' }))).sort((x, y) => x.p - y.p);
}

// ---------- soát 1 ngày, lưu lại ----------
// Trang "Soát Citybus": [ngày, tuyến, tóm tắt { n, dem: { kết luận: số chuyến } }, lúc soát, chi tiết]. Cột chi tiết nặng nên chỉ đọc đúng dòng cần. Giữ 120 dòng gần nhất (30 ngày x 4 tuyến).
const EB_COT_ = ['p', 'q', 'l', 'xe', 'ms', 'msv', 'di', 've', 'bam', 'st', 'ex', 'ed', 'ev', 'lp', 'th', 'k', 'xd', 'nd', 'ma'];
function luuSoat_(ngay, kq) {
  khoa_(() => {
    const t = tEb_(so_()); if (t.getMaxColumns() < 5) t.insertColumnsAfter(t.getMaxColumns(), 1); const co = doc_(t, 2);
    Object.keys(kq).forEach(ty => { let i = co.findIndex(r => r[0] === ngay && r[1] === ty); if (i < 0 && co.length >= 120) i = co.reduce((m, r, j) => r[0] < co[m][0] ? j : m, 0); if (i < 0) i = co.length; co[i] = [ngay, ty]; if (i + 2 > t.getMaxRows()) t.insertRowsAfter(t.getMaxRows(), 20); t.getRange(i + 2, 1, 1, 5).setNumberFormat('@').setValues([[ngay, ty, json_({ n: kq[ty].n, dem: kq[ty].dem, gps: kq[ty].gps }), luc_(), json_(kq[ty])]]); });
  });
}
function docSoat_(ngay) { const t = tEb_(so_()), o = {}; if (t.getMaxColumns() < 5) return o; doc_(t, 4).forEach((r, i) => { if (r[0] === ngay) o[r[1]] = Object.assign(JSON.parse(t.getRange(i + 2, 5).getDisplayValue()), { luc: r[3] }); }); return o; }
const tomSoat_ = s => { const o = {}, xa = congNgay_(luc_().slice(0, 10), -14); doc_(tEb_(s), 4).forEach(r => { if (r[0] >= xa) (o[r[0]] = o[r[0]] || {})[r[1]] = JSON.parse(r[2]); }); return o; };

function soatCb_(ngay, lai, thoSan) { // thoSan: chuyến Citybus vừa lấy xong thì khỏi lấy lại
  ngay = ngay_(ngay); const gio = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm').split(/[ :]/), nay = gio[0]; if (ngay > nay) throw new Error('Ngày này chưa chạy'); if (!tt_().getProperty('EBMS_USER')) throw new Error('Chưa nối EBMS');
  if (!lai) { const cu = docSoat_(ngay), k = Object.keys(cu); if (k.length && (ngay < nay && k.every(t => cu[t].luc >= new Date(Date.parse(congNgay_(ngay, 1) + 'T00:30:00+07:00')).toISOString()) || k.every(t => Date.now() - Date.parse(cu[t].luc) < 9e5))) return cu; }   // ngày đã qua thì soát 1 lần là đủ, hôm nay 15 phút soát lại
  const the = theCitybus_(); let tho = thoSan; if (!tho) { const ds = [], ten = {}, hong = []; tho = []; layNgay_(the, ngay, ds, ten, hong, tho); if (hong.length) throw new Error('Chưa lấy đủ chuyến Citybus'); if (ds.length) ghiNgay_(ds, ten); }
  const eb = docEbms_(ngay), xe = {}; tho.forEach(x => { xe[x.xe] = 1; }); Object.keys(eb).forEach(t => eb[t].forEach(e => { if (e.xe) xe[e.xe] = 1; })); let gps = null; try { gps = quetGps_(vaoGps_(tt_().getProperty('GPS_USER'), tt_().getProperty('GPS_PASS')), ngay, Object.keys(xe)); } catch (e) { console.log('GPS3: ' + e.message); }
  const chua = ngay === nay ? +gio[1] * 60 + +gio[2] : null, kq = {}, can = [], biet = {}; doc_(tNs_(so_()), 1).forEach(r => { biet[r[0]] = 1; });
  Object.keys(EB_TUYEN_).forEach(t => {
    const cua = tho.filter(x => x.t === t); if (!cua.length) return; const r = soCb_(cua, eb[t], gps || {}, chua), l = [], dem = {}; r.forEach(x => { if (!gps && ['KHONG', 'XE', 'LAI', 'LAI?'].indexOf(x.k) >= 0) x.k = '?'; if (l.indexOf(x.l) < 0) l.push(x.l); dem[x.k] = (dem[x.k] || 0) + 1; if (x.ma && ['', 'EB', 'CHO'].indexOf(x.k) < 0) can.push(x); });
    const la = {}; cua.forEach(x => { if (x.ms && !biet[x.ms]) la[x.ms] = [x.ten, 'LX']; if (x.msv && !biet[x.msv]) la[x.msv] = [x.tv, 'TV']; });   // người chưa có trong Nhân sự: gửi kèm tên
    kq[t] = { n: r.length, dem: dem, gps: !!gps, l: l, r: r, sua: {}, la: la };
  });
  const ls = lichSu_(the, can.slice(0, 60).map(x => x.ma));
  Object.keys(kq).forEach(t => { const o = kq[t]; o.r = o.r.map(x => { if (ls[x.ma] && can.indexOf(x) >= 0) { const s = suaCuoi_(ls[x.ma], x.k); if (s) o.sua[x.ma] = s; } if (x.th && khongDau_(x.th) === khongDau_(x.ten)) x.th = '='; return EB_COT_.map(c => c === 'l' ? o.l.indexOf(x.l) : x[c] == null ? '' : x[c]); }); });
  luuSoat_(ngay, kq); return docSoat_(ngay);
}
// Citybus ghi lại mọi lần chỉnh của từng chuyến: ai, lúc nào, làm gì, lúc đó chuyến đứng tên ai, xe nào. Không giữ số điện thoại.
function lichSu_(the, ma) {
  const kq = {}; for (let i = 0; i < ma.length; i += 40) UrlFetchApp.fetchAll(ma.slice(i, i + 40).map(m => ({ url: 'https://api.futabus.vn/bus-management/assignment-history?trip_code=' + encodeURIComponent(m) + '&page=0&size=50', headers: { 'x-access-token': the }, muteHttpExceptions: true }))).forEach((r, j) => {
    try { kq[ma[i + j]] = JSON.parse(r.getContentText()).data.items.map(x => [String(x.createdDate || '').slice(0, 16), chu_(x.actionTypeName), chu_(x.updaterName), chu_(x.driverName), chu_(x.conductorName), bien_(x.plate), chu_(x.routeTripStatusName)]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); } catch (e) { /* chuyến này không đọc được lịch sử */ }
  });
  return kq;
}
function suaCuoi_(h, k) { // lần chỉnh gây ra chỗ sai: [lúc, ai, việc, đổi gì]
  const doi = []; h.forEach((q, i) => { const p = h[i - 1]; if (!p) return; const d = [[3, 'tài xế'], [4, 'tiếp viên'], [5, 'xe']].filter(c => p[c[0]] !== q[c[0]]).map(c => c[1] + ' ' + (p[c[0]] || 'trống') + ' → ' + (q[c[0]] || 'trống')); if (d.length) doi.push([q[0], q[2], q[1], d.join(', '), d]); });
  if (k === 'GIO') { const g = h.filter(q => /giờ về|về bến/i.test(q[1])).pop(); return g ? [g[0], g[2], g[1], ''] : null; }
  const can = k === 'XE' ? 'xe ' : /^LAI|^MAT/.test(k) ? 'tài xế ' : '', x = doi.filter(y => !can || y[4].some(z => z.indexOf(can) === 0)).pop(); return x ? x.slice(0, 4) : h[0] ? [h[0][0], h[0][2], h[0][1], ''] : null;
}
function lichSuChuyen_(ma) { ma = String(ma || ''); if (!/^[0-9A-Z]{6,30}$/.test(ma)) throw new Error('Mã chuyến không đúng'); const r = lichSu_(theCitybus_(), [ma])[ma]; if (!r) throw new Error('Citybus không trả lịch sử chuyến này'); return r; }
function noiEbms_(u, mk) { // nối xong thì soát luôn hôm qua
  u = String(u || '').trim(); mk = String(mk || ''); if (!u || !mk) throw new Error('Nhập đủ tài khoản và mật khẩu EBMS'); const ck = vaoEbms_(u, mk); tt_().setProperties({ EBMS_USER: u, EBMS_PASS: mk, EBMS_PHIEN: ck });
  const d = congNgay_(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), -1), r = soatCb_(d, 1); return { ngay: d, n: Object.keys(r).reduce((s, t) => s + r[t].n, 0), sai: Object.keys(r).reduce((s, t) => s + Object.keys(r[t].dem).filter(k => ['', 'EB', 'CHO', '?'].indexOf(k) < 0).reduce((a, k) => a + r[t].dem[k], 0), 0) };
}
function soatDem_(tho, ngay) { if (!tt_().getProperty('EBMS_USER') || !tho || !tho.length) return; try { soatCb_(ngay, 1, tho); tt_().deleteProperty('EBMS_LOI'); } catch (e) { tt_().setProperty('EBMS_LOI', String(e.message || e)); console.log('EBMS: ' + e.message); } }
