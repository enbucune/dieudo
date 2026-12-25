// TỰ LẤY CÔNG: khoảng 3 giờ sáng mỗi đêm hỏi Citybus (chỉ đọc) xem hôm qua ai chạy mấy chuyến, ghi vào trang "Công".
// Bật: đặt CITYBUS_USER và CITYBUS_PASS trong Cài đặt dự án > Thuộc tính tập lệnh, rồi chạy batTuLayCong 1 lần. Đăng nhập xong thì 2 ô đó
// tự xoá, chỉ giữ mã gia hạn phiên (CITYBUS_RT). Tắt: chạy tatTuLayCong. Đổi mật khẩu Citybus thì đặt lại 2 ô rồi chạy batTuLayCong.
// Lỗi thì Google gửi mail cho chủ dự án; đêm sau tự lấy bù các ngày thiếu. Cách đếm phải giống cong-cu/lay-cong.py.
const CB_TUYEN_ = { 30: 218, 55: 223, 157: 170, 158: 171 };              // tuyến: id trên Citybus
const CB_CHAY_ = ['FINISHED', 'IN_PROGRESS', 'PROPOSE_LOST_TRIP'];       // đề xuất mất chuyến: xe vẫn có chạy
const CB_LAI_NGAY = 3, CB_TOI_DA = 31;                                   // mỗi đêm xem lại 3 ngày (có chuyến sửa muộn); thiếu lâu thì bù tối đa 31 ngày

function batTuLayCong() {
  const kq = layCong_(); tatTuLayCong();
  ScriptApp.newTrigger('layCongDem').timeBased().everyDays(1).atHour(3).create();
  console.log('XONG. ' + kq + ' Từ nay web tự lấy công khoảng 3 giờ sáng mỗi đêm.');
}
function tatTuLayCong() { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'layCongDem') ScriptApp.deleteTrigger(t); }); }
function layCongDem() { console.log(layCong_()); }

function theCitybus_() {
  const p = tt_(), key = CITYBUS_KEY, u = p.getProperty('CITYBUS_USER'), mk = p.getProperty('CITYBUS_PASS');
  const gui = (url, than, json) => { const r = UrlFetchApp.fetch(url, Object.assign({ method: 'post', muteHttpExceptions: true, payload: json ? JSON.stringify(than) : than }, json ? { contentType: 'application/json' } : {})); let o = null; try { o = JSON.parse(r.getContentText()); } catch (e) { /* trang lỗi */ } return { ma: r.getResponseCode(), o: o || {} }; };
  if (u && mk) {
    const a = gui('https://api.vato.vn/api/authenticate/login', { username: u.trim(), password: mk }, true), the = (a.o.data || {}).customToken;
    if (a.ma >= 500) throw new Error('Citybus đang lỗi ' + a.ma + ', lát nữa chạy lại');
    if (!the) throw new Error('Citybus không nhận tài khoản này, xem lại CITYBUS_USER và CITYBUS_PASS');
    const b = gui('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=' + key, { token: the, returnSecureToken: true }, true);
    if (!b.o.refreshToken) throw new Error('Đăng nhập Citybus lỗi ' + b.ma);
    p.setProperty('CITYBUS_RT', b.o.refreshToken); p.deleteProperty('CITYBUS_USER'); p.deleteProperty('CITYBUS_PASS'); return b.o.idToken;
  }
  const rt = p.getProperty('CITYBUS_RT'); if (!rt) throw new Error('Chưa đặt CITYBUS_USER và CITYBUS_PASS trong Thuộc tính tập lệnh');
  const c = gui('https://securetoken.googleapis.com/v1/token?key=' + key, { grant_type: 'refresh_token', refresh_token: rt });
  if (c.ma >= 500) throw new Error('Google đang lỗi ' + c.ma + ', đêm sau tự lấy bù');
  if (!c.o.id_token) throw new Error('Phiên Citybus đã hết. Đặt lại CITYBUS_USER và CITYBUS_PASS rồi chạy batTuLayCong');
  if (c.o.refresh_token && c.o.refresh_token !== rt) p.setProperty('CITYBUS_RT', c.o.refresh_token);
  return c.o.id_token;
}
// gio[mã NV] = [đi, về, số chuyến] trong ngày (phút), tính cả chuyến đã phân công mà chưa tới giờ: để sắp lịch hôm sau không bắt người về muộn đi sớm
function gioCong_(ds, ngay, gio) {
  const goc = Date.parse(ngay + 'T00:00:00+07:00'), nay = Date.now(), ph = s => { const m = String(s || '').match(/(\d{4}-\d\d-\d\d)?T?(\d\d):(\d\d)/); return m ? +m[2] * 60 + +m[3] + (m[1] && m[1] > ngay ? 1440 : 0) : null; };
  ds.forEach(t => {
    const di = ph((t.schedule || {}).start_time); if (di == null || !(CB_CHAY_.indexOf(t.status) >= 0 || t.status === 'IDLE' && goc + di * 6e4 > nay)) return;
    let ve = ph(t.return_time || t.checkout_at); if (ve == null || ve <= di || ve > di + 240) ve = di + 60;
    ['driver', 'conductor'].forEach(r => { const p = t[r] || {}, ms = String(p.employee_id || ''); if (!/^\d{3,}$/.test(ms) || laMat_(p)) return; const x = gio[ms] = gio[ms] || [di, ve, 0]; x[0] = Math.min(x[0], di); x[1] = Math.max(x[1], ve); x[2]++; });
  });
  return gio;
}
// Đề xuất mất chuyến rồi ghi lại chuyến mới thì Citybus giữ cả 2 dòng cùng lịch chạy (cùng chiều, hoặc cùng xe): chỉ lấy dòng đã chạy, không thì công bị đếm 2 lần
const boTrung_ = ds => { const k = t => [(t.line || {}).id, (t.vehicle || {}).plate].map((x, i) => i + '|' + x + '|' + (t.schedule || {}).start_time), co = {}; ds.forEach(t => { if (t.status === 'FINISHED' || t.status === 'IN_PROGRESS') k(t).forEach(x => { co[x] = 1; }); }); return ds.filter(t => t.status !== 'PROPOSE_LOST_TRIP' || !k(t).some(x => co[x])); };
const laMat_ = p => String(p.full_name || '').normalize('NFC').toLowerCase().indexOf('mất chuy') >= 0;
function demCong_(ds, ten) { // ten: gom tên người chạy. 1 chuyến tính cho lái xe và tiếp viên, bỏ người ảo "Mất Chuyến"
  const c = {};
  ds.forEach(t => { if (CB_CHAY_.indexOf(t.status) >= 0) ['driver', 'conductor'].forEach(r => { const p = t[r] || {}, ms = String(p.employee_id || ''); if (/^\d{3,}$/.test(ms) && !laMat_(p)) { c[ms] = (c[ms] || 0) + 1; ten[ms] = [p.full_name || '', r === 'driver' ? 'LX' : 'TV']; } }); });
  return c;
}
function layCong_() {
  const the = theCitybus_(), nay = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), tuyen = Object.keys(CB_TUYEN_), cuoi = {}, ds = [], hong = [], ten = {};
  doc_(tCong_(so_()), 4).forEach(r => { if (r[0] && !(cuoi[r[1]] > r[0])) cuoi[r[1]] = r[0]; });
  const xa = congNgay_(nay, -CB_TOI_DA), tu = tuyen.map(t => cuoi[t] || xa).concat([congNgay_(nay, -CB_LAI_NGAY)]).sort()[0];   // lấy bù từ ngày cuối cùng đã có của tuyến thiếu nhất
  const lai = ngayConLech_(nay, 14), thoNgay = {}, lay = d => { if (thoNgay[d]) return; thoNgay[d] = []; layNgay_(the, d, ds, ten, hong, thoNgay[d]); };
  for (let d = tu < xa ? xa : tu; d < nay; d = congNgay_(d, 1)) lay(d); lai.forEach(lay);
  layNgay_(the, nay, ds, ten, hong);   // hôm nay: 3 giờ sáng chưa xe nào chạy nên lấy được bảng phân công còn nguyên
  if (ds.length) luuCong_(ds, ten);
  if (!hong.length && !soGpsTuDong_(thoNgay)) soatLai_(thoNgay);
  hoSoDem_(the);
  if (hong.length) throw new Error('Chưa lấy được công: ' + hong.slice(0, 8).join(', ') + (hong.length > 8 ? '…' : '') + '. Đêm sau tự lấy bù.');
  return !ds.length ? 'Citybus chưa có chuyến nào.' : 'Đã lấy công từ ' + ds[0].ngay + ' đến ' + ds[ds.length - 1].ngay + '.';
}
// Bảng phân công điều độ đã xếp trên Citybus, chỉ lấy khi phần lớn chuyến chưa chạy: trong ngày xe hay bị dồn, đổi nên không còn đúng thứ tự gốc
function phanCong_(ds, ngay) {
  const goc = Date.parse(ngay + 'T00:00:00+07:00'), nay = Date.now(), l = [], c = []; let chua = 0;
  ds.forEach(t => { const m = String((t.schedule || {}).start_time || '').match(/^(\d\d):(\d\d)/), xe = String((t.vehicle || {}).plate || '').replace(/[^0-9A-Z]/g, ''); if (!m || !xe || t.status === 'CANCELLED') return; const p = +m[1] * 60 + +m[2], ten = String((t.line || {}).name || ''), ms = x => x && !laMat_(x) && /^\d{3,}$/.test(String(x.employee_id || '')) ? String(x.employee_id) : ''; if (goc + p * 6e4 > nay) chua++; let i = l.indexOf(ten); if (i < 0) i = l.push(ten) - 1; c.push([p, i, xe, ms(t.driver), ms(t.conductor)]); });
  return c.length && chua >= c.length * 0.6 ? { l: l, c: c } : null;
}
function layNgay_(the, d, ds, ten, hong, tho) { // tho: gom từng chuyến để đối chiếu GPS3 // 1 ngày của mọi tuyến
  const tuyen = Object.keys(CB_TUYEN_), a = Date.parse(d + 'T00:00:00+07:00'), hoi = tuyen.map(t => ({ url: 'https://api.futabus.vn/bus-management/routes/' + CB_TUYEN_[t] + '/trips?from=' + a + '&to=' + (a + 864e5 - 1) + '&page=0&size=500', headers: { 'x-access-token': the }, muteHttpExceptions: true }));
  let kq = null; for (let lan = 0; lan < 2 && !kq; lan++) try { if (lan) Utilities.sleep(3000); kq = UrlFetchApp.fetchAll(hoi); if (!lan && kq.some(r => r.getResponseCode() >= 500)) kq = null; } catch (e) { /* đứt mạng: thử lại 1 lần */ }
  tuyen.forEach((t, i) => { // tuyến nào lấy không đủ thì để nguyên số cũ
    let x = null; try { if (kq[i].getResponseCode() === 200) x = JSON.parse(kq[i].getContentText()).data; } catch (e) { x = null; }
    let items = Array.isArray(x) ? x : x && x.items; if (!Array.isArray(items) || !Array.isArray(x) && x.total > items.length) { hong.push('tuyến ' + t + ' ngày ' + d); return; }
    items = boTrung_(items);
    if (tho) items.forEach(x => { const ph = s => { const m = String(s || '').match(/^(\d\d):(\d\d)/); return m ? +m[1] * 60 + +m[2] : null; }, l = x.schedule || {}, h = ph(l.start_time), q = ph(l.finish_time), xe = String((x.vehicle || {}).plate || '').replace(/[^0-9A-Z]/g, ''), p = x.driver || {}; if (h != null && xe) tho.push({ t: t, p: h, q: q == null ? h + 50 : q < h ? q + 1440 : q, xe: xe, ms: laMat_(p) ? '' : String(p.employee_id || ''), ten: laMat_(p) ? '' : chu_(p.full_name), st: x.status }); });
    const c = demCong_(items, ten), g = gioCong_(items, d, {}), p = phanCong_(items, d); if (Object.keys(g).length) ds.push({ ngay: d, tuyen: t, c: c, g: g, p: p });
  });
}
// Web mở ra thì hỏi lại hôm qua, hôm nay (và ngày mai nếu đã phân công) ai chạy thật, để lịch ngày mai nối theo thực tế. Cả nhóm dùng chung: 30 phút mới hỏi Citybus 1 lần.
function congMoi_(thang) {
  const c = CacheService.getScriptCache(); if (c.get('congMoi')) return null; c.put('congMoi', '1', 1800);
  try {
    const the = theCitybus_(), nay = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), ds = [], ten = {}, hong = [], thoNgay = {}; [congNgay_(nay, -1), nay, congNgay_(nay, 1)].concat(ngayConLech_(nay, 5)).forEach(d => { if (!thoNgay[d]) layNgay_(the, d, ds, ten, hong, thoNgay[d] = []); });
    if (ds.length) luuCong_(ds, ten); if (!hong.length) soatLai_(thoNgay); if (hong.length) throw new Error('thiếu ' + hong.slice(0, 4).join(', '));
  } catch (e) { c.put('congMoi', '1', 600); throw e; }
  return khoa_(() => Object.assign({ thang: thang }, docCong_(so_(), thang)));
}
