// XE CỦA 4 TUYẾN: vị trí hiện tại (GPS3), hạn giấy tờ (Citybus), vào xưởng (TMS). Tất cả chỉ đọc.
// Tọa độ đầu bến lấy từ chỗ tài xế quẹt thẻ lúc xuất bến (18-25/12/2026), 90% lượt nằm trong 200 m. Thứ tự theo bến của bảng tài mẫu: 30 Chợ Tân Hương, Văn Thánh; 55 Quang Trung, Văn Thánh; 157 Văn Thánh, Trương Gia Mô.
const BEN_GPS_ = { 30: [[10.78815, 106.62136], [10.80123, 106.71768]], 55: [[10.85191, 106.62986], [10.80123, 106.71765]], 157: [[10.80093, 106.71755], [10.76986, 106.76932]], 158: [[10.8009, 106.71759]] };
const cachKm_ = (a, b) => Math.sqrt(Math.pow((a[0] - b[0]) * 111.2, 2) + Math.pow((a[1] - b[1]) * 109.3, 2));
const tXeHs_ = s => trang_(s, 'Hồ sơ xe', ['Biển số', 'Hạn giấy tờ', 'Xưởng', 'Lúc lấy']);
function dsXe_(s) { // mọi xe đang gặp: trong bảng tài mẫu và trong phân công mấy ngày gần nhất
  const o = {}; doc_(tMau_(s), 2).forEach(r => { if (r[0]) { const m = JSON.parse(r[1]); (m.xe || []).concat(m.goc.lot.map(l => l.xe)).forEach(x => { if (x) o[x] = 1; }); } });
  doc_(tPc_(s), 4).forEach(r => { if (r[0]) JSON.parse(r[2]).c.forEach(c => { if (c[2]) o[c[2]] = 1; }); }); return Object.keys(o).sort();
}
// ---------- vị trí hiện tại ----------
function theGps_(moi) {
  const c = CacheService.getScriptCache(), p = tt_(), u = p.getProperty('GPS_USER'), mk = p.getProperty('GPS_PASS'); if (!u || !mk) throw new Error('Chưa nối GPS3');
  let t = moi ? null : c.get('gpsThe'); if (!t) { t = vaoGps_(u, mk); c.put('gpsThe', t, 3000); } return t;
}
// { luc, ben, xe: { biển số: [vĩ độ, kinh độ, tốc độ, 'giờ tín hiệu', phút đứng yên, tên lái xe đang quẹt thẻ, địa chỉ nếu đang đứng ngoài bến] } }. Cả nhóm dùng chung, 40 giây mới hỏi lại.
function viTri_() {
  const c = CacheService.getScriptCache(), nho = c.get('viTri'); if (nho) return JSON.parse(nho);
  const can = {}, kq = {}; dsXe_(so_()).forEach(b => { can[b] = 1; }); let the = theGps_(), r = goiGps_('/vehicleonline/list', { getObd2: false }, the); if (r.ma === 401) { the = theGps_(true); r = goiGps_('/vehicleonline/list', { getObd2: false }, the); }
  const nay = Date.now(), gio = s => { const m = String(s || '').match(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/); return m ? Date.parse(m[0] + '+07:00') : 0; };
  const tim = x => { if (Array.isArray(x)) x.forEach(tim); else if (x && typeof x === 'object') { const b = x.privateCode && bien_(x.privateCode); if (b && can[b] && x.latitude) { const v = Math.round(x.velocity || 0), d = gio(x.lastTimeMove), ten = khongDau_(x.driverName); kq[b] = [+(+x.latitude).toFixed(5), +(+x.longitude).toFixed(5), v, String(x.gpsTime || '').slice(0, 16), v || !d ? 0 : Math.max(0, Math.round((nay - d) / 6e4)), /DANG XUAT/.test(ten) ? '' : ten, '']; } Object.keys(x).forEach(k => { if (x[k] && typeof x[k] === 'object') tim(x[k]); }); } };
  tim(r.o); if (!Object.keys(kq).length) throw new Error('GPS3 không trả vị trí xe');
  // địa chỉ của xe đang đứng ngoài đầu bến từ 10 phút: chỗ nào hỏi rồi thì nhớ 6 giờ
  const ben = Object.keys(BEN_GPS_).reduce((a, t) => a.concat(BEN_GPS_[t]), []), hoi = {}; Object.keys(kq).forEach(b => { const x = kq[b]; if (x[4] >= 10 && !ben.some(y => cachKm_(x, y) < 0.35)) { const k = x[0].toFixed(3) + '/' + x[1].toFixed(3), d = c.get('dc' + k); if (d != null) x[6] = d; else (hoi[k] = hoi[k] || []).push(b); } });
  const ks = Object.keys(hoi).slice(0, 40); if (ks.length) try { UrlFetchApp.fetchAll(ks.map(k => { const x = kq[hoi[k][0]]; return { url: GPS_API_ + '/addresses/' + x[0] + '/' + x[1] + '/true/38040/202', headers: { Authorization: 'Bearer ' + the }, muteHttpExceptions: true }; })).forEach((q, i) => { let d = ''; try { d = chu_(JSON.parse(q.getContentText()).data).slice(0, 90); } catch (e) { /* không có địa chỉ */ } c.put('dc' + ks[i], d, 21600); hoi[ks[i]].forEach(b => { kq[b][6] = d; }); }); } catch (e) { /* thiếu địa chỉ vẫn hiện vị trí */ }
  let cn = null; try { cn = chuyenNay_(); } catch (e) { /* không có thì web dùng bảng phân công đầu ngày */ }
  const ra = { luc: luc_(), ben: BEN_GPS_, xe: kq, nay: cn }; c.put('viTri', JSON.stringify(ra), 40); return ra;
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
// ---------- hồ sơ xe: mỗi đêm 1 lần ----------
function luuHoSo_(giay, xuong) { // giay, xuong = { biển số: {...} }; phần nào không lấy được thì giữ số cũ
  khoa_(() => { const t = tXeHs_(so_()), d = {}; doc_(t, 4).forEach(r => { if (r[0]) d[r[0]] = r; }); Object.keys(Object.assign({}, giay, xuong)).forEach(b => { const r = d[b] || [b, '{}', '{}', '']; d[b] = [b, giay && giay[b] ? json_(giay[b]) : r[1], xuong && xuong[b] ? json_(xuong[b]) : r[2], luc_()]; }); ghi_(t, Object.keys(d).sort().map(b => d[b]), 4); });
}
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
  const cong = (api, data, host) => { const r = goi('/ApiGateway/BasicGateway', { type: 'POST', api: api, data: JSON.stringify(data), host: host, __RequestVerificationToken: ma }); let o; try { o = JSON.parse(r.getContentText()); } catch (e) { throw new Error('TMS trả lỗi ' + r.getResponseCode()); } const d = o.data != null ? o.data : o.Data; if (typeof d === 'string') try { return JSON.parse(d); } catch (e) { return d; } return d; };
  return { vao: vao, cong: cong };
}
// Lần vào xưởng gần nhất của từng xe: { vao, ra ('' = còn trong xưởng), nd: nội dung, noi: xưởng, km }. Dừng sau 150 giây, đêm sau làm tiếp xe cũ nhất trước.
function xuongXe_(u, mk) {
  const t = TmsPhien_(), dau = Date.now(), kq = {}, id = {}, s = so_(), cu = {}; t.vao(u, mk); doc_(tXeHs_(s), 4).forEach(r => { if (r[0]) cu[r[0]] = JSON.parse(r[2] || '{}').luc || ''; });
  (t.cong('vehicle/get_by_department_id_page', { search_value: '', page_no: 0, page_size: -1, sort_column: 0, sort_order: 'asc', draw: 1, department_id: '1203' }, 'vehicle') || []).forEach(x => { id[bien_(x.plate)] = x.id; });
  const ng = x => { const d = String(x || ''); return /^\d{4}-/.test(d) && d >= '2001' ? Utilities.formatDate(new Date(d), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') : ''; };
  dsXe_(s).sort((a, b) => (cu[a] || '') < (cu[b] || '') ? -1 : 1).forEach(b => {
    if (!id[b] || Date.now() - dau > 150000) return; let x; try { x = (t.cong('repair_command/get_command_by_vehicle_id_2', { id: id[b], page_size: 1, page_no: 0 }, 'repair') || [])[0]; } catch (e) { return; }
    kq[b] = { luc: luc_(), vao: x ? ng(x.vehicle_in_date) : '', ra: x ? ng(x.vehicle_out_date) : '', nd: x ? chu_(String(x.repair_command_content || '').replace(/[-_\s]{2,}/g, ' - ')).replace(/^[-\s]+/, '').slice(0, 200) : '', noi: x ? chu_(x.branch_repair_name).slice(0, 60) : '', km: x ? Math.round(x.km || 0) : 0 };
  });
  if (!Object.keys(kq).length) throw new Error('TMS không trả lịch sử xưởng'); return kq;
}
// TMS chỉ mở cho mạng Việt Nam nên Google lúc gọi được lúc không (27/12/2026: lần 1 hết giờ, lần 2 được): thử vài lần, hụt thì lúc có người mở web thử tiếp
function xuongTuDong_(soLan) {
  const p = tt_(), u = p.getProperty('TMS_USER'), mk = p.getProperty('TMS_PASS'); if (!u || !mk) return false;
  for (let i = 0; i < soLan; i++) try { luuHoSo_(null, xuongXe_(u, mk)); p.setProperty('TMS_LUC', luc_()); p.deleteProperty('TMS_LOI'); return true; } catch (e) { p.setProperty('TMS_LOI', String(e.message || e)); console.log('TMS lần ' + (i + 1) + ': ' + e.message); if (String(e.message).indexOf('không nhận') >= 0) break; }
  return false;
}
const tmsCu_ = () => { const l = tt_().getProperty('TMS_LUC'); return !l || Date.now() - Date.parse(l) > 20 * 36e5; };
const ttTms_ = () => { const p = tt_(); return { noi: !!p.getProperty('TMS_USER'), loi: p.getProperty('TMS_LOI') || '', luc: p.getProperty('TMS_LUC') || '' }; };
function xuongMoi_() { // web gọi ngầm khi số liệu xưởng đã cũ; cả nhóm 20 phút mới thử 1 lần
  const c = CacheService.getScriptCache(); if (!tmsCu_() || c.get('xuongMoi')) return null; c.put('xuongMoi', '1', 1200); xuongTuDong_(1); return { hoSo: docHoSo_(so_()), tms: ttTms_() };
}
function hoSoDem_(the) { // chạy sau khi lấy công lúc 3 giờ sáng; lỗi thì ghi lại cho web hiện, không ảnh hưởng việc khác
  try { luuHoSo_(giayToXe_(the), null); } catch (e) { console.log('Hạn xe: ' + e.message); }
  xuongTuDong_(2);
}
// Web mở màn Xe mà chưa có hồ sơ (hoặc có xe mới) thì lấy hạn giấy tờ ngay
function hoSoXe_() { luuHoSo_(giayToXe_(theCitybus_()), null); return docHoSo_(so_()); }
function noiTms_(u, mk) { // điều độ nhập trên web; đúng thì lưu rồi lấy luôn
  u = String(u || '').trim(); mk = String(mk || ''); if (!u || !mk) throw new Error('Nhập đủ tài khoản và mật khẩu TMS'); TmsPhien_().vao(u, mk); tt_().setProperties({ TMS_USER: u, TMS_PASS: mk }); tt_().deleteProperty('TMS_LOI');
  const x = xuongXe_(u, mk); luuHoSo_(null, x); tt_().setProperty('TMS_LUC', luc_()); return { xe: Object.keys(x).length, trong: Object.keys(x).filter(b => x[b].vao && !x[b].ra).length };
}
function docHoSo_(s) { const o = {}; doc_(tXeHs_(s), 4).forEach(r => { if (r[0]) { const x = JSON.parse(r[2] || '{}'); delete x.luc; o[r[0]] = Object.assign(JSON.parse(r[1] || '{}'), x.vao !== undefined ? { xuong: x } : {}); } }); return o; }
