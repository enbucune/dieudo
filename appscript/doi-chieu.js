// ĐỐI CHIẾU GPS3: tài xế quẹt thẻ trên thiết bị GPS mỗi khi lái, nên biết được Citybus ghi đúng người lái chưa. Chỉ đọc, chỉ báo lệch để điều độ xem lại:
// GPS cũng có lúc sai (quên đăng xuất thẻ khi qua xe khác), nên không sửa gì trên Citybus. Web tính công và sắp lịch theo người quẹt thẻ, trừ chỗ điều độ bấm "Citybus đúng". Tiếp viên không quẹt thẻ nên không đối chiếu được.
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
// chac = thẻ mở từ 60% thời gian chuyến trở lên; không chắc thì web chỉ cảnh báo, không chuyển công.
// Trả { n: chuyến đã chạy, khop, khong: không ai quẹt thẻ, quenThe: người trước quên rút thẻ nên Citybus vẫn đúng, ds: [chuyến Citybus ghi sai tên tài xế] }
// dangChay: ngày hôm nay, người sau có thể chưa kịp quẹt thẻ nên thẻ của người trước còn mở thì chưa kết luận.
function soGps_(tho, gps, dangChay, chiTiet) {
  const coTen = {}, kq = { n: 0, khop: 0, khong: 0, quenThe: 0, ds: [] }, co = {}, quen = [], nhom = {}, phu = (x, s) => Math.min(x.q, s[1]) - Math.max(x.p, s[0]); tho.forEach(x => { if (x.ten) coTen[khongDau_(x.ten)] = x.ten; });
  tho.forEach(x => {
    if (CB_CHAY_.indexOf(x.st) < 0) return; kq.n++;
    const cb = khongDau_(x.ten), can = 0.4 * (x.q - x.p), the = (gps[x.xe] || []).slice().sort((a, b) => a[0] - b[0]); let s = null, m = 0;
    the.forEach(z => { const o = phu(x, z); if (o > m) { m = o; s = z; } }); if (m < can || !s[2] || !cb) { kq.khong++; return; }
    if (the.some(z => phu(x, z) >= can && cungNguoi_(cb, z[2], coTen))) { kq.khop++; co[x.p + '|' + x.xe] = 1; return; }
    // Chủ thẻ có lái chuyến trước đó thật (Citybus cũng ghi vậy) thì mới có chuyện quên rút thẻ. Không có chuyến nào của mình mà thẻ vẫn mở: người đó lái thay thật.
    const laiTruoc = tho.some(y => y.xe === x.xe && y.p < x.p && phu(y, s) >= can && cungNguoi_(khongDau_(y.ten), s[2], coTen));
    const sau = the.find(z => z !== s && z[0] >= s[1] - 5); if (laiTruoc && sau && cungNguoi_(cb, sau[2], coTen)) { kq.quenThe++; co[x.p + '|' + x.xe] = 1; quen.push({ p: x.p, xe: x.xe, gps: coTen[s[2]] || s[2] }); return; }   // người Citybus ghi quẹt thẻ ngay sau đó trên chính xe này
    if (dangChay && laiTruoc) { kq.khong++; return; }
    const k = [x.t, x.xe, x.ms, s[2]].join('|'), e = nhom[k] = nhom[k] || { loai: 'nguoi', t: x.t, xe: x.xe, h: [], ms: x.ms, cb: x.ten, gps: coTen[s[2]] || s[2], g: [s[0], s[1]], chac: true }; if (m < 0.6 * (x.q - x.p)) e.chac = false; e.h.push(x.p); e.g = [Math.min(e.g[0], s[0]), Math.max(e.g[1], s[1])];
  });
  kq.ds = Object.keys(nhom).map(k => nhom[k]); if (chiTiet) { kq.co = co; kq.quen = quen; } return kq;   // co: chuyến đúng tên; quen: chuyến người trước quên rút thẻ
}

// Như soGps_, thêm 1 bước: chỗ tưởng người trước quên rút thẻ mà lịch sử Citybus cho thấy tên vốn đúng như GPS rồi bị đổi sang người khác, thì là điều hành chỉnh nhầm
function soGpsKy_(tho, gps, dangChay, theCb) {
  const kq = soGps_(tho, gps, dangChay, true), nhom = {}; kq.quen.forEach(e => { const x = tho.find(y => y.p === e.p && y.xe === e.xe), k = [x.t, x.xe, x.ms, e.gps].join('|'); (nhom[k] = nhom[k] || []).push(Object.assign({ x: x }, e)); });
  const ds = Object.keys(nhom).slice(0, 40).map(k => nhom[k]), ls = ds.length && theCb ? lichSu_(theCb, ds.map(a => a[0].x.ma).filter(Boolean)) : {};
  ds.forEach(a => {
    const x = a[0].x, d = doiTen_(ls[x.ma], x.ten); if (!d || khongDau_(d[2]) !== khongDau_(a[0].gps)) return; const z = (gps[x.xe] || []).find(s => khongDau_(s[2]) === khongDau_(a[0].gps) && s[1] >= x.p) || [x.p, x.q];
    kq.ds.push({ loai: 'nguoi', t: x.t, xe: x.xe, h: a.map(e => e.p), ms: x.ms, cb: x.ten, gps: a[0].gps, g: [z[0], z[1]], chac: true }); kq.quenThe -= a.length; a.forEach(e => { delete kq.co[e.p + '|' + e.xe]; }); kq.quen = kq.quen.filter(e => !a.some(y => y.p === e.p && y.xe === e.xe));
  });
  return kq;
}
// Lần gần nhất đổi sang tên tài xế đang ghi: [lúc, ai đổi, từ ai, sang ai]
const doiTen_ = (h, ten) => (h || []).map((q, i) => i && h[i - 1][3] !== q[3] ? [q[0], q[2], h[i - 1][3], q[3]] : null).filter(q => q && khongDau_(q[3]) === khongDau_(ten)).pop() || null;
const gonSo_ = kq => { delete kq.co; delete kq.quen; return kq; };

// Nhận lượt quẹt thẻ của 1 ngày, lấy lại chuyến Citybus ngày đó rồi so
function luuGps_(ngay, gps) {
  ngay = ngay_(ngay); if (!gps || typeof gps !== 'object' || Object.keys(gps).length > 300) throw new Error('Dữ liệu không đúng');
  Object.keys(gps).forEach(k => { if (!/^[0-9A-Z]{6,12}$/.test(k) || !Array.isArray(gps[k]) || gps[k].length > 80 || gps[k].some(z => !Array.isArray(z) || z.length !== 4 || !Number.isInteger(z[0]) || !Number.isInteger(z[1]) || !/^[A-Z ]{0,60}$/.test(z[2]) || typeof z[3] !== 'number')) throw new Error('Lượt quẹt thẻ không đúng'); });
  const ds = [], ten = {}, hong = [], tho = []; layNgay_(theCitybus_(), ngay, ds, ten, hong, tho); if (hong.length) throw new Error('Chưa lấy đủ chuyến Citybus: ' + hong.join(', '));
  ghiNgay_(ds, ten); const kq = soGps_(tho, gps); luuDc_({ [ngay]: kq }); return { n: kq.n, khop: kq.khop, khong: kq.khong, quenThe: kq.quenThe, lech: kq.ds.length };
}
function luuDc_(moi) { // giữ 35 ngày
  khoa_(() => { const t = tDc_(so_()), xa = congNgay_(luc_().slice(0, 10), -35); ghi_(t, doc_(t, 3).filter(r => r[0] >= xa && !moi[r[0]]).concat(Object.keys(moi).map(d => [d, json_(moi[d]), luc_()])).sort((a, b) => a[0] < b[0] ? -1 : 1), 3); });
}
// Các ngày trong 2 tuần gần đây còn chỗ lệch: điều độ có thể đã sửa trên Citybus nên lấy lại chuyến
const ngayConLech_ = (nay, toiDa) => doc_(tDc_(so_()), 3).filter(r => r[0] >= congNgay_(nay, -14) && JSON.parse(r[1]).ds.some(e => e.loai === 'nguoi')).map(r => r[0]).slice(-toiDa);
function soatLai_(thoNgay) { // thoNgay = { ngày: chuyến mới lấy }: chuyến nào Citybus đã sửa cho khớp thì bỏ khỏi danh sách
  const moi = {}; doc_(tDc_(so_()), 3).forEach(r => {
    const tho = thoNgay[r[0]]; if (!tho || !tho.length) return; const kq = JSON.parse(r[1]), coTen = {}, truoc = JSON.stringify(kq.ds); tho.forEach(x => { if (x.ten) coTen[khongDau_(x.ten)] = 1; });
    kq.ds = kq.ds.filter(e => e.loai === 'nguoi').map(e => Object.assign({}, e, { h: e.h.filter(p => { const x = tho.find(y => y.t === e.t && y.xe === e.xe && y.p === p); return x && !cungNguoi_(khongDau_(x.ten), khongDau_(e.gps), coTen); }) })).filter(e => e.h.length);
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
function maXeGps_(the, bien) { // { mã xe trên GPS3: biển số }. Phải lấy cả danh sách mới biết mã nên nhớ lại, xe không có thì nhớ 0 và mỗi ngày hỏi lại 1 lần (xe mới gắn GPS)
  const p = tt_(), cua = {}, nay = nayVn_(); let ma = JSON.parse(p.getProperty('GPS_XE') || '{}');
  if (bien.some(b => ma[b] == null) || bien.some(b => !ma[b]) && p.getProperty('GPS_XE_NGAY') !== nay) {
    const tat = {}, tim = x => { if (Array.isArray(x)) x.forEach(tim); else if (x && typeof x === 'object') { if (x.id != null && x.privateCode) tat[bien_(x.privateCode)] = x.id; Object.keys(x).forEach(k => { if (x[k] && typeof x[k] === 'object') tim(x[k]); }); } };
    tim(goiGps_('/vehicleonline/list', { getObd2: false }, the).o); if (!Object.keys(tat).length) throw new Error('GPS3 không trả danh sách xe');
    const moi = {}; Object.keys(ma).concat(bien).forEach(b => { moi[b] = tat[b] || 0; }); ma = moi; p.setProperty('GPS_XE', JSON.stringify(ma)); p.setProperty('GPS_XE_NGAY', nay);
  }
  bien.forEach(b => { if (ma[b]) cua[ma[b]] = b; }); return cua;
}
function quetGps_(the, ngay, bien) { // { biển số: [[phút vào, phút ra, tên, km]] } của 1 ngày
  if (!bien.length) return {};   // đầu ngày chưa chuyến nào chạy xong
  const cua = maXeGps_(the, bien); if (!Object.keys(cua).length) return {};
  const r = goiGps_('/check-in-check-out-detail/page', { pageIndex: 0, pageSize: 5000, fromDate: ngay + 'T00:00:00', toDate: ngay + 'T23:59:59', vehicleIds: Object.keys(cua).map(Number), companyId: 38040, languageId: 1 }, the);
  if ([200, 204].indexOf(r.o.statusCode) < 0) throw new Error('GPS3 trả lỗi ' + (r.o.statusCode || r.ma)); const d = r.o.data || {}, ds = Array.isArray(d) ? d : d.items || [], kq = {};
  const phut = s => { const m = String(s || '').match(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/); return m ? +m[2] * 60 + +m[3] + (m[1] > ngay ? 1440 : m[1] < ngay ? -1440 : 0) : null; };
  ds.forEach(x => { const b = cua[x.vehicleId], a = phut(x.startTime), z = phut(x.endTime); if (b && a != null && z != null) (kq[b] = kq[b] || []).push([Math.max(0, a), z, khongDau_(x.driverName), Math.round((+x.totalKm || 0) * 10) / 10]); }); return kq;
}
// thoNgay = { ngày: chuyến Citybus }: so từng ngày đã qua. Lỗi GPS3 không được làm hỏng việc lấy công.
function soGpsTuDong_(thoNgay, theCb) {
  const p = tt_(), u = p.getProperty('GPS_USER'), mk = p.getProperty('GPS_PASS'); if (!u || !mk) return null;
  try {
    const the = vaoGps_(u, mk), moi = {}, luc = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm').split(/[ :]/); Object.keys(thoNgay).sort().slice(-14).forEach(d => { const nay = d === luc[0], tho = thoNgay[d].filter(x => !nay || x.q + 30 <= +luc[1] * 60 + +luc[2]); if (thoNgay[d].length) moi[d] = gonSo_(soGpsKy_(tho, quetGps_(the, d, Object.keys(tho.reduce((o, x) => { o[x.xe] = 1; return o; }, {}))), nay, theCb)); });
    if (Object.keys(moi).length) luuDc_(moi); p.deleteProperty('GPS_LOI'); return moi;
  } catch (e) { p.setProperty('GPS_LOI', String(e.message || e)); console.log('GPS3: ' + e.message); return null; }
}
function noiGps_(u, mk) { // nối xong thì so luôn ngày hôm qua
  u = String(u || '').trim(); mk = String(mk || ''); if (!u || !mk) throw new Error('Nhập đủ tài khoản và mật khẩu GPS3'); vaoGps_(u, mk);
  tt_().setProperties({ GPS_USER: u, GPS_PASS: mk }); const d = congNgay_(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), -1), r = soNgay_(d); return { ngay: d, n: r.n, lech: r.ds.length };
}
// Điều độ mở ngày nào thì soát tên tài xế ngày đó
function soNgay_(ngay, thang) {
  ngay = ngay_(ngay); if (ngay > Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd')) throw new Error('Ngày này chưa chạy'); if (!tt_().getProperty('GPS_USER')) throw new Error('Chưa nối GPS3');
  const ds = [], ten = {}, hong = [], tho = [], the = theCitybus_(); layNgay_(the, ngay, ds, ten, hong, tho); if (hong.length) throw new Error('Chưa lấy đủ chuyến Citybus'); if (ds.length) ghiNgay_(ds, ten);
  const r = soGpsTuDong_({ [ngay]: tho }, the); if (!r) throw new Error(tt_().getProperty('GPS_LOI') || 'GPS3 đang lỗi'); return Object.assign(r[ngay] || { n: 0, khop: 0, khong: 0, quenThe: 0, ds: [] }, { luc: luc_() }, thang ? { so: Object.assign({ thang: thang }, docCong_(so_(), thang)) } : {});
}
