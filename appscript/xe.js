// XE CỦA 4 TUYẾN: vị trí hiện tại (GPS3), hạn giấy tờ (Citybus), phiên đăng nhập TMS. Tất cả chỉ đọc. Sửa chữa, km, bảo dưỡng ở phuong-tien.js.
// Tọa độ đầu bến lấy từ chỗ tài xế quẹt thẻ lúc xuất bến (18-25/12/2026), 90% lượt nằm trong 200 m. Thứ tự theo bến của bảng tài mẫu: 30 Chợ Tân Hương, Văn Thánh; 55 Quang Trung, Văn Thánh; 157 Văn Thánh, Trương Gia Mô.
const BEN_GPS_ = { 30: [[10.78815, 106.62136], [10.80123, 106.71768]], 55: [[10.85191, 106.62986], [10.80123, 106.71765]], 157: [[10.80093, 106.71755], [10.76986, 106.76932]], 158: [[10.8009, 106.71759]] };
const cachKm_ = (a, b) => Math.sqrt(Math.pow((a[0] - b[0]) * 111.2, 2) + Math.pow((a[1] - b[1]) * 109.3, 2));
function dsXe_(s) { // mọi xe đang gặp: trong bảng tài mẫu và trong phân công mấy ngày gần nhất
  const o = {}; doc_(tMau_(s), 2).forEach(r => { if (r[0]) { const m = JSON.parse(r[1]); (m.xe || []).concat(m.goc.lot.map(l => l.xe)).forEach(x => { if (x) o[x] = 1; }); } });
  doc_(tPc_(s), 4).forEach(r => { if (r[0]) JSON.parse(r[2]).c.forEach(c => { if (c[2]) o[c[2]] = 1; }); }); return Object.keys(o).sort();
}
// ---------- vị trí hiện tại ----------
function theGps_(moi) {
  const c = CacheService.getScriptCache(), p = tt_(), u = p.getProperty('GPS_USER'), mk = p.getProperty('GPS_PASS'); if (!u || !mk) throw new Error('Chưa nối GPS3');
  let t = moi ? null : c.get('gpsThe'); if (!t) { t = vaoGps_(u, mk); c.put('gpsThe', t, 3000); } return t;
}
// { luc, ben, xe: { biển số: [vĩ độ, kinh độ, tốc độ, 'giờ tín hiệu', phút đứng yên, tên lái xe đang quẹt thẻ, địa chỉ nếu đang đứng ngoài bến, km chạy hôm nay] } }. Cả nhóm dùng chung, 40 giây mới hỏi lại.
function viTri_() {
  const c = CacheService.getScriptCache(), nho = c.get('viTri'); if (nho) return JSON.parse(nho);
  const can = {}, kq = {}; dsXe_(so_()).forEach(b => { can[b] = 1; }); let the = theGps_(), r = goiGps_('/vehicleonline/list', { getObd2: false }, the); if (r.ma === 401) { the = theGps_(true); r = goiGps_('/vehicleonline/list', { getObd2: false }, the); }
  const nay = Date.now(), gio = s => { const m = String(s || '').match(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/); return m ? Date.parse(m[0] + '+07:00') : 0; };
  const tim = x => { if (Array.isArray(x)) x.forEach(tim); else if (x && typeof x === 'object') { const b = x.privateCode && bien_(x.privateCode); if (b && can[b] && x.latitude) { const v = Math.round(x.velocity || 0), d = gio(x.lastTimeMove), ten = khongDau_(x.driverName); kq[b] = [+(+x.latitude).toFixed(5), +(+x.longitude).toFixed(5), v, String(x.gpsTime || '').slice(0, 16), v || !d ? 0 : Math.max(0, Math.round((nay - d) / 6e4)), /DANG XUAT/.test(ten) ? '' : ten, '', Math.round(+x.totalKm || 0)]; } Object.keys(x).forEach(k => { if (x[k] && typeof x[k] === 'object') tim(x[k]); }); } };
  tim(r.o); if (!Object.keys(kq).length) throw new Error('GPS3 không trả vị trí xe');
  // địa chỉ của xe đang đứng ngoài đầu bến từ 10 phút: chỗ nào hỏi rồi thì nhớ 6 giờ
  const ben = Object.keys(BEN_GPS_).reduce((a, t) => a.concat(BEN_GPS_[t]), []), hoi = {}; Object.keys(kq).forEach(b => { const x = kq[b]; if (x[4] >= 10 && !ben.some(y => cachKm_(x, y) < 0.35)) { const k = x[0].toFixed(3) + '/' + x[1].toFixed(3), d = c.get('dc' + k); if (d != null) x[6] = d; else (hoi[k] = hoi[k] || []).push(b); } });
  const ks = Object.keys(hoi).slice(0, 40); if (ks.length) try { UrlFetchApp.fetchAll(ks.map(k => { const x = kq[hoi[k][0]]; return { url: GPS_API_ + '/addresses/' + x[0] + '/' + x[1] + '/true/38040/202', headers: { Authorization: 'Bearer ' + the }, muteHttpExceptions: true }; })).forEach((q, i) => { let d = ''; try { d = chu_(JSON.parse(q.getContentText()).data).slice(0, 90); } catch (e) { /* không có địa chỉ */ } c.put('dc' + ks[i], d, 21600); hoi[ks[i]].forEach(b => { kq[b][6] = d; }); }); } catch (e) { /* thiếu địa chỉ vẫn hiện vị trí */ }
  let cn = null; try { cn = chuyenNay_(); } catch (e) { /* không có thì web dùng bảng phân công đầu ngày */ }
  const ra = { luc: luc_(), ben: BEN_GPS_, xuong: XUONG_, xe: kq, nay: cn }; c.put('viTri', JSON.stringify(ra), 40); return ra;
}
// Lịch chạy hôm nay đang ghi trên Citybus: trong ngày điều độ hay đổi xe, đổi người nên phải lấy lại, 2 phút 1 lần.
// { ngay, c: { tuyến: { l: [tên chiều], c: [[phút đi, phút về, chiều, xe, mã lái xe, mã tiếp viên, 0 chưa chạy | 1 đang chạy | 2 xong | 3 đề xuất mất chuyến]] } } }
function chuyenNay_() {
  const k = CacheService.getScriptCache(), nho = k.get('chuyenNay'); if (nho) return JSON.parse(nho);
  const ngay = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), a = Date.parse(ngay + 'T00:00:00+07:00'), the = theCitybus_(), T = Object.keys(CB_TUYEN_), kq = {}, ST = { IDLE: 0, IN_PROGRESS: 1, FINISHED: 2, PROPOSE_LOST_TRIP: 3 };
  const ph = s => { const m = String(s || '').match(/^(\d\d):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; }, ms = x => x && !laMat_(x) && /^\d{3,}$/.test(String(x.employee_id || '')) ? String(x.employee_id) : '';
  UrlFetchApp.fetchAll(T.map(t => ({ url: 'https://api.futabus.vn/bus-management/routes/' + CB_TUYEN_[t] + '/trips?from=' + a + '&to=' + (a + 864e5 - 1) + '&page=0&size=500', headers: { 'x-access-token': the }, muteHttpExceptions: true }))).forEach((r, i) => {
    if (r.getResponseCode() !== 200) return; const x = JSON.parse(r.getContentText()).data, l = [], c = []; ((Array.isArray(x) ? x : x.items) || []).forEach(t => { const h = t.schedule || {}, p = ph(h.start_time), q = ph(h.finish_time), xe = bien_((t.vehicle || {}).plate), ten = String((t.line || {}).name || ''); if (p == null || !xe || ST[t.status] == null) return; let j = l.indexOf(ten); if (j < 0) j = l.push(ten) - 1; c.push([p, q == null ? p + 50 : q < p ? q + 1440 : q, j, xe, ms(t.driver), ms(t.conductor), ST[t.status]]); });
    if (c.length) kq[T[i]] = { l: l, c: c };
  });
  const ra = { ngay: ngay, c: kq }; k.put('chuyenNay', JSON.stringify(ra), 120); return ra;
}
// ---------- hạn giấy tờ ----------
function giayToXe_(the) { // hạn đăng kiểm, bảo hiểm, phù hiệu trên Citybus: 1 lần gọi cho cả công ty
  const r = UrlFetchApp.fetch('https://api.futabus.vn/bus-management/vehicles?page=0&size=3000', { headers: { 'x-access-token': the }, muteHttpExceptions: true }), can = {}, kq = {}; if (r.getResponseCode() !== 200) throw new Error('Citybus lỗi ' + r.getResponseCode());
  dsXe_(so_()).forEach(b => { can[b] = 1; }); const ng = s => { const m = String(s || '').match(/^(\d\d)\/(\d\d)\/(\d{4})/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
  (JSON.parse(r.getContentText()).data.items || []).forEach(x => { const b = bien_(x.plate); if (can[b]) kq[b] = { dk: ng(x.registration_expiry_date), bh: ng(x.insurance_date), ph: ng(x.badge_date), ghe: x.seats || 0, nam: x.manufacture_year || 0 }; }); return kq;
}
// ---------- TMS: phiên đăng nhập bằng cookie ----------
const TMS_ = 'https://tms.futabus.vn', TMS_UA_ = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
function TmsPhien_() {
  const banh = {}; let ma = '';
  const goi = (duong, than) => { let r; try { r = UrlFetchApp.fetch(TMS_ + duong, Object.assign({ followRedirects: false, muteHttpExceptions: true, headers: { Cookie: Object.keys(banh).map(k => k + '=' + banh[k]).join('; '), 'User-Agent': TMS_UA_ } }, than ? { method: 'post', payload: than } : {})); } catch (e) { throw new Error('Google không gọi được TMS'); }
    [].concat((r.getAllHeaders() || {})['Set-Cookie'] || []).forEach(x => { const m = String(x).match(/^([^=;]+)=([^;]*)/); if (m) banh[m[1]] = m[2]; }); return r; };
  const laMa = r => { const m = r.getContentText().match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/); if (!m) throw new Error('TMS không mở được phiên'); ma = m[1]; };
  const vao = (u, mk) => {
    goi('/Account/Login'); const r = goi('/Account/Login', { Username: u, Password: mk }); if (r.getResponseCode() !== 302 || String((r.getAllHeaders() || {}).Location || '').indexOf('Choose_Branch') < 0) throw new Error('TMS không nhận tài khoản này');
    laMa(goi('/Account/Choose_Branch_Warehouse')); const hoi = (d, x) => JSON.parse(goi(d, Object.assign({ __RequestVerificationToken: ma }, x)).getContentText()), chon = (ds, f) => { const x = (ds || []).filter(f)[0]; if (!x) throw new Error('TMS không thấy kho CITY BUS'); return String(x.id); };
    const dv = chon(hoi('/Account/GetCompanyByParentId', { parent_id: '0', company_type_id: '1' }).Data, x => /HỒ CHÍ MINH/i.test(x.name)), cn = chon(hoi('/Account/GetBranchPermissedByParentId', { parent_id: dv }).Data, x => x.name === 'CITY BUS'), kho = chon(hoi('/Account/GetWarehouse', { branch_id: cn }).Data, x => /CITY BUS/i.test(x.name));
    if (hoi('/Account/CheckBranchWarehousePermission', { comp_id: dv, branch_id: cn, warehouse_id: kho }) !== 1) throw new Error('Tài khoản TMS không xem được kho CITY BUS'); laMa(goi('/Home/Index'));
  };
  // hỏi nhiều lệnh cùng lúc: ds = [[api, data, host]], lệnh nào lỗi thì chỗ đó null
  const congNhieu = ds => { let r; try { r = UrlFetchApp.fetchAll(ds.map(x => ({ url: TMS_ + '/ApiGateway/BasicGateway', method: 'post', followRedirects: false, muteHttpExceptions: true, headers: { Cookie: Object.keys(banh).map(k => k + '=' + banh[k]).join('; '), 'User-Agent': TMS_UA_ }, payload: { type: 'POST', api: x[0], data: JSON.stringify(x[1]), host: x[2], __RequestVerificationToken: ma } }))); } catch (e) { throw new Error('Google không gọi được TMS'); }
    return r.map(q => { try { const o = JSON.parse(q.getContentText()), d = o.data != null ? o.data : o.Data, k = typeof d === 'string' ? JSON.parse(d) : d; return Array.isArray(k) ? k : null; } catch (e) { return null; } }); };
  return { vao: vao, congNhieu: congNhieu };
}
