// ĐỐI CHIẾU GPS3: tài xế quẹt thẻ trên thiết bị GPS mỗi khi lái, nên biết được Citybus ghi đúng người lái chưa. Chỉ đọc, chỉ báo lệch để điều độ xem lại:
// GPS cũng có lúc sai (quên đăng xuất thẻ khi qua xe khác), nên không tự đổi công hay lịch. Tiếp viên không quẹt thẻ nên không đối chiếu được.
// Lượt quẹt thẻ: gps = { 'biển số': [[phút đăng nhập, phút đăng xuất, 'TEN KHONG DAU', km]] }, máy chủ tự lấy lúc 3 giờ sáng khi đã nối GPS3 (cuối file); cong-cu/quet-the.py trên máy Mac là cách dự phòng.
const tDc_ = s => trang_(s, 'Đối chiếu GPS3', ['Ngày', 'Kết quả', 'Lúc so']);
const khongDau_ = s => String(s || '').replace(/[Đđ]/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
function khacChu_(a, b) { // số chữ cái khác nhau (thêm, bớt, đổi)
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0))); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length];
}
// Cùng một người: tên giống hệt, hoặc chỉ sai 1 chữ cái và tên trên GPS không phải tên của ai khác
const cungNguoi_ = (cb, gps, coTen) => cb === gps || !coTen[gps] && cb.split(' ').length === gps.split(' ').length && khacChu_(cb, gps) <= 1;

// So theo LỊCH CHẠY trên Citybus (anh dặn 26/12/2026), không theo giờ bấm đi, về vì giờ bấm có thể bị chỉnh sai.
// tho = [{ t: tuyến, p, q: phút đi, về theo lịch chạy, xe, ms, ten, st }] của 1 ngày.
// Trả { n: chuyến đã chạy, khop, khong: không ai quẹt thẻ, quenThe: người trước quên rút thẻ nên Citybus vẫn đúng, ds: [chỗ Citybus sai] }
function soGps_(tho, gps) {
  const coTen = {}, kq = { n: 0, khop: 0, khong: 0, quenThe: 0, ds: [] }, nhom = {}, phu = (a, b, s) => Math.min(b, s[1]) - Math.max(a, s[0]); tho.forEach(x => { if (x.ten) coTen[khongDau_(x.ten)] = x.ten; });
  tho.forEach(x => {
    const chay = CB_CHAY_.indexOf(x.st) >= 0, cb = khongDau_(x.ten), the = (gps[x.xe] || []).slice().sort((a, b) => a[0] - b[0]); let s = null, m = 0;
    the.forEach(z => { const o = phu(x.p, x.q, z); if (o > m) { m = o; s = z; } }); if (m < 0.4 * (x.q - x.p)) s = null;
    let loai = '';
    if (chay) {
      kq.n++; if (!s || !s[2]) { kq.khong++; return; }
      if (cungNguoi_(cb, s[2], coTen) || the.some(z => phu(x.p, x.q, z) >= 0.4 * (x.q - x.p) && cungNguoi_(cb, z[2], coTen))) { kq.khop++; return; }
      const sau = the.find(z => z !== s && z[0] >= s[1] - 5); if (cb && sau && cungNguoi_(cb, sau[2], coTen)) { kq.quenThe++; return; }   // người Citybus ghi quẹt thẻ ngay sau đó trên chính xe này
      loai = 'nguoi';
    } else if (x.st === 'IDLE' && s && s[2] && s[3] >= 4 && s[1] - s[0] <= 120 && Math.abs(s[0] - x.p) <= 25 && !tho.some(y => y !== x && y.xe === x.xe && CB_CHAY_.indexOf(y.st) >= 0 && phu(y.p, y.q, s) > 15)) loai = 'quen'; else return;
    const k = [loai, x.t, x.xe, x.ms, s[2]].join('|'), e = nhom[k] = nhom[k] || { loai: loai, t: x.t, xe: x.xe, h: [], ms: x.ms, cb: x.ten, gps: coTen[s[2]] || s[2], g: [s[0], s[1]] }; e.h.push(x.p); e.g = [Math.min(e.g[0], s[0]), Math.max(e.g[1], s[1])];
  });
  kq.ds = Object.keys(nhom).map(k => nhom[k]); return kq;
}

// Nhận lượt quẹt thẻ của 1 ngày, lấy lại chuyến Citybus ngày đó rồi so
function luuGps_(ngay, gps) {
  ngay = ngay_(ngay); if (!gps || typeof gps !== 'object' || Object.keys(gps).length > 300) throw new Error('Dữ liệu không đúng');
  Object.keys(gps).forEach(k => { if (!/^[0-9A-Z]{6,12}$/.test(k) || !Array.isArray(gps[k]) || gps[k].length > 80 || gps[k].some(z => !Array.isArray(z) || z.length !== 4 || !Number.isInteger(z[0]) || !Number.isInteger(z[1]) || !/^[A-Z ]{0,60}$/.test(z[2]) || typeof z[3] !== 'number')) throw new Error('Lượt quẹt thẻ không đúng'); });
  const ds = [], ten = {}, hong = [], tho = []; layNgay_(theCitybus_(), ngay, ds, ten, hong, tho); if (hong.length) throw new Error('Chưa lấy đủ chuyến Citybus: ' + hong.join(', '));
  luuCong_(ds, ten); const kq = soGps_(tho, gps); luuDc_({ [ngay]: kq }); return { n: kq.n, khop: kq.khop, khong: kq.khong, quenThe: kq.quenThe, lech: kq.ds.length };
}
function luuDc_(moi) { // giữ 35 ngày
  khoa_(() => { const t = tDc_(so_()), xa = congNgay_(luc_().slice(0, 10), -35); ghi_(t, doc_(t, 3).filter(r => r[0] >= xa && !moi[r[0]]).concat(Object.keys(moi).map(d => [d, json_(moi[d]), luc_()])).sort((a, b) => a[0] < b[0] ? -1 : 1), 3); });
}
// Các ngày trong 2 tuần gần đây còn chỗ lệch: điều độ có thể đã sửa trên Citybus nên lấy lại chuyến
const ngayConLech_ = (nay, toiDa) => doc_(tDc_(so_()), 3).filter(r => r[0] >= congNgay_(nay, -14) && JSON.parse(r[1]).ds.length).map(r => r[0]).slice(-toiDa);
function soatLai_(thoNgay) { // thoNgay = { ngày: chuyến mới lấy }: chuyến nào Citybus đã sửa cho khớp thì bỏ khỏi danh sách
  const moi = {}; doc_(tDc_(so_()), 3).forEach(r => {
    const tho = thoNgay[r[0]]; if (!tho || !tho.length) return; const kq = JSON.parse(r[1]), coTen = {}, truoc = JSON.stringify(kq.ds); tho.forEach(x => { if (x.ten) coTen[khongDau_(x.ten)] = 1; });
    kq.ds = kq.ds.map(e => Object.assign({}, e, { h: e.h.filter(p => { const x = tho.find(y => y.t === e.t && y.xe === e.xe && y.p === p); return x && (e.loai === 'quen' ? CB_CHAY_.indexOf(x.st) < 0 : !cungNguoi_(khongDau_(x.ten), khongDau_(e.gps), coTen)); }) })).filter(e => e.h.length);
    if (JSON.stringify(kq.ds) !== truoc) moi[r[0]] = kq;
  });
  if (Object.keys(moi).length) luuDc_(moi);
}

// ---------- máy chủ tự lấy lượt quẹt thẻ trên GPS3 (chỉ đọc) ----------
// Tài khoản nằm ở Thuộc tính tập lệnh (GPS_USER, GPS_PASS), điều độ nhập trên web bằng nút Nối GPS3. GPS3 từng chặn máy nước ngoài: gọi không được thì ghi GPS_LOI cho web hiện ra.
const GPS_API_ = 'https://gps3.binhanh.vn/api/v1';
function goiGps_(duong, than, the) {
  let r; try { r = UrlFetchApp.fetch(GPS_API_ + duong, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: the ? { Authorization: 'Bearer ' + the } : {}, payload: JSON.stringify(than) }); } catch (e) { throw new Error('Google không gọi được GPS3'); }
  let o = null; try { o = JSON.parse(r.getContentText()); } catch (e) { /* trang lỗi */ } return { ma: r.getResponseCode(), o: o || {} };
}
function vaoGps_(u, mk) {
  const r = goiGps_('/authentication/login', { UserName: u, Password: mk, IPClient: '127.0.0.1', AppType: 0, ClientType: 1 }), d = r.o.data || {};
  if (d['0'] !== 1 || !d['9']) throw new Error(r.ma >= 500 ? 'GPS3 đang lỗi ' + r.ma : 'GPS3 không nhận tài khoản này'); return d['9'];
}
const bien_ = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
function quetGps_(the, ngay, bien) { // { biển số: [[phút vào, phút ra, tên, km]] } của 1 ngày
  const p = tt_(); let ma = JSON.parse(p.getProperty('GPS_XE') || '{}');
  if (bien.some(b => ma[b] == null)) { // mã xe trên GPS3: phải lấy cả danh sách nên nhớ lại, xe không có thì nhớ 0
    const tat = {}, tim = x => { if (Array.isArray(x)) x.forEach(tim); else if (x && typeof x === 'object') { if (x.id != null && x.privateCode) tat[bien_(x.privateCode)] = x.id; Object.keys(x).forEach(k => { if (x[k] && typeof x[k] === 'object') tim(x[k]); }); } };
    tim(goiGps_('/vehicleonline/list', { getObd2: false }, the).o); if (!Object.keys(tat).length) throw new Error('GPS3 không trả danh sách xe');
    const moi = {}; Object.keys(ma).concat(bien).forEach(b => { moi[b] = tat[b] || 0; }); ma = moi; p.setProperty('GPS_XE', JSON.stringify(ma));
  }
  const cua = {}; bien.forEach(b => { if (ma[b]) cua[ma[b]] = b; });
  const r = goiGps_('/check-in-check-out-detail/page', { pageIndex: 0, pageSize: 5000, fromDate: ngay + 'T00:00:00', toDate: ngay + 'T23:59:59', vehicleIds: Object.keys(cua).map(Number), companyId: 38040, languageId: 1 }, the);
  if ([200, 204].indexOf(r.o.statusCode) < 0) throw new Error('GPS3 trả lỗi ' + (r.o.statusCode || r.ma)); const d = r.o.data || {}, ds = Array.isArray(d) ? d : d.items || [], kq = {};
  const phut = s => { const m = String(s || '').match(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/); return m ? +m[2] * 60 + +m[3] + (m[1] > ngay ? 1440 : m[1] < ngay ? -1440 : 0) : null; };
  ds.forEach(x => { const b = cua[x.vehicleId], a = phut(x.startTime), z = phut(x.endTime); if (b && a != null && z != null) (kq[b] = kq[b] || []).push([Math.max(0, a), z, khongDau_(x.driverName), Math.round((+x.totalKm || 0) * 10) / 10]); }); return kq;
}
// thoNgay = { ngày: chuyến Citybus }: so từng ngày đã qua. Lỗi GPS3 không được làm hỏng việc lấy công.
function soGpsTuDong_(thoNgay) {
  const p = tt_(), u = p.getProperty('GPS_USER'), mk = p.getProperty('GPS_PASS'); if (!u || !mk) return null;
  try {
    const the = vaoGps_(u, mk), moi = {}; Object.keys(thoNgay).sort().slice(-14).forEach(d => { const tho = thoNgay[d]; if (tho.length) moi[d] = soGps_(tho, quetGps_(the, d, Object.keys(tho.reduce((o, x) => { o[x.xe] = 1; return o; }, {})))); });
    if (Object.keys(moi).length) luuDc_(moi); p.deleteProperty('GPS_LOI'); return moi;
  } catch (e) { p.setProperty('GPS_LOI', String(e.message || e)); console.log('GPS3: ' + e.message); return null; }
}
function noiGps_(u, mk) { // nối xong thì so luôn ngày hôm qua
  u = String(u || '').trim(); mk = String(mk || ''); if (!u || !mk) throw new Error('Nhập đủ tài khoản và mật khẩu GPS3'); vaoGps_(u, mk);
  tt_().setProperties({ GPS_USER: u, GPS_PASS: mk }); const d = congNgay_(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), -1), ds = [], hong = [], tho = []; layNgay_(theCitybus_(), d, ds, {}, hong, tho);
  const r = hong.length ? null : soGpsTuDong_({ [d]: tho }); if (!r) throw new Error(tt_().getProperty('GPS_LOI') || 'chưa lấy đủ chuyến Citybus'); return { ngay: d, n: r[d].n, khop: r[d].khop, khong: r[d].khong, quenThe: r[d].quenThe, lech: r[d].ds.length };
}
