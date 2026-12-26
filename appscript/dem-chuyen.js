// ĐẾM CHUYẾN: hôm đó mỗi tài xế, tiếp viên đi bao nhiêu chuyến theo Citybus, rồi đếm lại theo GPS3 (anh yêu cầu 27/12/2026). Chỉ đọc.
// Điều hành trực tuyến hay chỉnh nhầm sang tên tài xế khác, còn GPS3 có tên người quẹt thẻ nên biết ai lái thật. Tiếp viên không quẹt thẻ: chỉ biết chiếc xe họ đi có chạy chuyến đó không.
const tDem_ = s => trang_(s, 'Đếm chuyến', ['Ngày', 'Tóm tắt', 'Lúc đếm', 'Chi tiết']);
const DEM_LECH_ = 20;   // phút: xe rời bến, vào bến quanh giờ đi, giờ về trong khoảng này thì tính là có chạy chuyến đó

function tramGps_(the, ngay, bien) { // lượt xe ra vào bến: { biển số: [{ vao, ra: phút, b: tên điểm, dv, dr: tên tài xế lúc vào, lúc ra }] }
  const ma = JSON.parse(tt_().getProperty('GPS_XE') || '{}'), ids = bien.map(b => ma[b]).filter(Boolean), kq = {}; if (!ids.length) return kq;
  const r = goiGps_('/stationsinout/page', { pageIndex: 0, pageSize: 5000, fromDate: ngay + 'T00:00:00', toDate: ngay + 'T23:59:59', vehicleIds: ids, companyId: 38040, languageId: 1 }, the), d = r.o.data || {}, ds = Array.isArray(d) ? d : d.items || []; if ([200, 204].indexOf(r.o.statusCode) < 0) throw new Error('GPS3 trả lỗi ' + (r.o.statusCode || r.ma));
  const ph = s => { const m = String(s || '').match(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/); return !m || m[1] < '2000' ? null : +m[2] * 60 + +m[3] + (m[1] > ngay ? 1440 : m[1] < ngay ? -1440 : 0); }, ten = s => { const x = khongDau_(s); return x === 'LAI XE DANG XUAT' ? '' : x; };
  ds.forEach(x => { const b = bien_(x.privateCode); (kq[b] = kq[b] || []).push({ vao: ph(x.timeInStation), ra: ph(x.timeOutStation), b: chu_(x.landMarkName), dv: ten(x.driverInStation), dr: ten(x.driverOutStation) }); }); return kq;
}

// tho: chuyến Citybus của mọi tuyến [{ t, p, q, l, xe, ms, ten, msv, tv, st, di, ve, ma }]; the: { xe: [[phút mở thẻ, phút rút, 'TEN', km]] }; tram: như trên; chua: phút lúc này nếu là hôm nay, không thì null
// Trả { tuyến: { lx: { mã: [tên, Citybus, GPS, chuyến không có thẻ] }, tv: { mã: [tên, Citybus, chuyến xe có chạy] }, sai: [{ h: [phút], xe, ms, ten, nd: tên trên GPS, msd, chac, ma }], quen: [như sai], dung: [[phút, xe, mã tiếp viên]] xe không chạy } }
function demGps_(tho, the, tram, chua, soSan) {
  const coTen = {}, maTen = {}, kq = {}; tho.forEach(x => { if (x.ten) { const k = khongDau_(x.ten); coTen[k] = x.ten; (maTen[k] = maTen[k] || {})[x.ms] = 1; } });
  const xong = tho.filter(x => CB_CHAY_.indexOf(x.st) >= 0 && (chua == null || Math.max(x.q, x.ve || 0) + 30 <= chua)), so = soSan ? soSan(xong) : soGps_(xong, the, chua != null, true), khoa = (h, xe) => h + '|' + xe, sai = {}, quen = {}; so.ds.forEach(e => e.h.forEach(h => { sai[khoa(h, e.xe)] = e; })); so.quen.forEach(e => { quen[khoa(e.p, e.xe)] = e; });
  // bến đầu của từng chiều: điểm mà xe hay rời nhất đúng giờ đi
  const phieu = {}, ben = {}; xong.forEach(x => (tram[x.xe] || []).forEach(i => { if (x.di != null && i.ra != null && Math.abs(i.ra - x.di) <= 6) { const k = x.t + '|' + x.l, o = phieu[k] = phieu[k] || {}; o[i.b] = (o[i.b] || 0) + 1; } })); Object.keys(phieu).forEach(k => { const t = k.split('|')[0], o = phieu[k]; (ben[t] = ben[t] || {})[Object.keys(o).sort((a, b) => o[b] - o[a])[0]] = 1; });
  xong.forEach(x => {
    const o = kq[x.t] = kq[x.t] || { lx: {}, tv: {}, sai: [], quen: [], dung: [] }, di = x.di != null ? x.di : x.p, ve = x.ve != null ? x.ve : x.q, B = ben[x.t] || {}, k = khoa(x.p, x.xe);
    const gan = (m, f) => (tram[x.xe] || []).filter(i => B[i.b] && f(i) != null && Math.abs(f(i) - m) <= DEM_LECH_).sort((a, b) => Math.abs(f(a) - m) - Math.abs(f(b) - m))[0], a = gan(di, i => i.ra), b = gan(ve, i => i.vao > di + 8 ? i.vao : null), chay = !!a || !!b || (the[x.xe] || []).some(z => z[3] >= 1 && Math.min(z[1], ve) - Math.max(z[0], di) >= 0.4 * (ve - di));
    const lx = (ms, ten) => o.lx[ms] = o.lx[ms] || [ten, 0, 0, 0], ghi = (ds, e, them) => { const cu = ds.find(y => y.xe === x.xe && y.ms === x.ms && y.nd === e.gps); if (cu) cu.h.push(x.p); else ds.push(Object.assign({ h: [x.p], xe: x.xe, ms: x.ms, ten: x.ten, nd: e.gps, ma: x.ma }, them)); };
    if (x.ms) {
      const m = lx(x.ms, x.ten), ten = [a && a.dr, b && b.dv].filter(Boolean), e = sai[k] || (!quen[k] && ten.length && !ten.some(z => cungNguoi_(khongDau_(x.ten), z, coTen)) && !(the[x.xe] || []).some(z => Math.min(z[1], ve) - Math.max(z[0], di) >= 0.4 * (ve - di) && cungNguoi_(khongDau_(x.ten), z[2], coTen)) ? { gps: coTen[ten[0]] || ten[0], chac: false } : null); m[1]++;
      if (e) { const mg = Object.keys(maTen[khongDau_(e.gps)] || {}), msd = mg.length === 1 ? mg[0] : ''; ghi(o.sai, e, { chac: e.chac !== false, msd: msd }); if (msd) lx(msd, e.gps)[2]++; }
      else if (ten.length || so.co[k]) { m[2]++; if (quen[k]) ghi(o.quen, quen[k], {}); } else m[3]++;
    }
    if (x.msv) { const v = o.tv[x.msv] = o.tv[x.msv] || [x.tv, 0, 0]; v[1]++; if (chay) v[2]++; else o.dung.push([x.p, x.xe, x.msv]); }
  });
  return kq;
}

// ---------- đếm 1 ngày, lưu lại ----------
function demNgay_(ngay, lai) {
  ngay = ngay_(ngay); const g = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm').split(/[ :]/), nay = g[0]; if (ngay > nay) throw new Error('Ngày này chưa chạy'); if (!tt_().getProperty('GPS_USER')) throw new Error('Chưa nối GPS3');
  if (!lai) { const r = doc_(tDem_(so_()), 4).find(x => x[0] === ngay); if (r && (ngay < nay && Date.parse(r[2]) >= Date.parse(congNgay_(ngay, 1) + 'T00:30:00+07:00') || Date.now() - Date.parse(r[2]) < 9e5)) return Object.assign(JSON.parse(r[3]), { luc: r[2] }); }   // ngày đã qua đếm 1 lần là đủ, hôm nay 15 phút đếm lại
  const the = theCitybus_(), ds = [], ten = {}, hong = [], tho = []; layNgay_(the, ngay, ds, ten, hong, tho); if (hong.length) throw new Error('Chưa lấy đủ chuyến Citybus'); if (ds.length) ghiNgay_(ds, ten); return luuDem_(ngay, tho, the);
}
function luuDem_(ngay, tho, theCb) {
  const g = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm').split(/[ :]/), xe = Object.keys(tho.reduce((o, x) => { o[x.xe] = 1; return o; }, {})), the = vaoGps_(tt_().getProperty('GPS_USER'), tt_().getProperty('GPS_PASS')), quet = quetGps_(the, ngay, xe);
  const t = demGps_(tho, quet, tramGps_(the, ngay, xe), ngay === g[0] ? +g[1] * 60 + +g[2] : null, xong => soGpsKy_(xong, quet, ngay === g[0], theCb)), can = []; Object.keys(t).forEach(k => t[k].sai.forEach(e => can.push(e.ma)));
  const ls = lichSu_(theCb, can.slice(0, 60)), tom = {};
  Object.keys(t).forEach(k => {
    const o = t[k]; o.sai.forEach(e => { const d = doiTen_(ls[e.ma], e.ten), h = (ls[e.ma] || [])[0]; if (d) e.sua = d; else if (h) e.xep = [h[0], h[2]]; e.nham = !!d && khongDau_(d[2]) === khongDau_(e.nd); });   // nham: tên vốn đúng rồi bị đổi sang người khác
    tom[k] = { lx: Object.keys(o.lx).length, tv: Object.keys(o.tv).length, sai: o.sai.reduce((s, e) => s + e.h.length, 0), dung: o.dung.length };
  });
  const kq = { t: t }, luc = luc_(); khoa_(() => { const s = tDem_(so_()); ghi_(s, doc_(s, 4).filter(r => r[0] !== ngay && r[0] >= congNgay_(ngay < g[0] ? ngay : g[0], -35)).concat([[ngay, json_(tom), luc, json_(kq)]]).sort((a, b) => a[0] < b[0] ? -1 : 1), 4); }); return Object.assign(kq, { luc: luc });
}
function demDem_(tho, ngay, the) { if (!tt_().getProperty('GPS_USER') || !tho || !tho.length) return; try { luuDem_(ngay, tho, the); } catch (e) { console.log('Đếm chuyến: ' + e.message); } }
const tomDem_ = s => { const o = {}, xa = congNgay_(luc_().slice(0, 10), -14); doc_(tDem_(s), 2).forEach(r => { if (r[0] >= xa) o[r[0]] = JSON.parse(r[1]); }); return o; };

// Citybus ghi lại mọi lần chỉnh của từng chuyến: ai, lúc nào, làm gì, lúc đó chuyến đứng tên ai, xe nào. Không giữ số điện thoại.
function lichSu_(the, ma) {
  const kq = {}; for (let i = 0; i < ma.length; i += 40) UrlFetchApp.fetchAll(ma.slice(i, i + 40).map(m => ({ url: 'https://api.futabus.vn/bus-management/assignment-history?trip_code=' + encodeURIComponent(m) + '&page=0&size=50', headers: { 'x-access-token': the }, muteHttpExceptions: true }))).forEach((r, j) => {
    try { kq[ma[i + j]] = JSON.parse(r.getContentText()).data.items.map(x => [String(x.createdDate || '').slice(0, 16), chu_(x.actionTypeName), chu_(x.updaterName), chu_(x.driverName), chu_(x.conductorName), bien_(x.plate), chu_(x.routeTripStatusName)]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); } catch (e) { /* chuyến này không đọc được lịch sử */ }
  });
  return kq;
}
function lichSuChuyen_(ma) { ma = String(ma || ''); if (!/^[0-9A-Z]{6,30}$/.test(ma)) throw new Error('Mã chuyến không đúng'); const r = lichSu_(theCitybus_(), [ma])[ma]; if (!r) throw new Error('Citybus không trả lịch sử chuyến này'); return r; }
