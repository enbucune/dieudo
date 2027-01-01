// Máy chủ web điều độ. Dữ liệu nằm trong 1 Google Sheet do script tự tạo ở Drive của anh (lần mở đầu tiên).
// Trang web (index.html) nằm ở GitHub Pages, gọi vào đây bằng doPost. Link này ai cũng gọi được nên MỌI việc đều phải qua
// xuLy_ (kiểm thẻ đăng nhập). Hàm nào không có dấu _ ở cuối tên là người lạ gọi được: chỉ để doGet và doPost.
// Sheet "Nhân sự": mỗi dòng = 1 người ở 1 tuyến. Sheet "Off yyyy-mm": mỗi dòng = 1 mã NV, cột 1..31.
// Off đi theo mã NV nên người chạy nhiều tuyến chỉ có 1 dòng off.
const COT_NS = ['Mã NV', 'Tên', 'Chức', 'Tuyến', 'SĐT', 'Đầu tài', 'Chi nhánh', 'Ca']; // Ca: '-' đổi theo tuần, S cố định sáng, C cố định chiều, X tạm không sắp
const CA_ = ['', '-', 'S', 'C', 'X'];
const MA_OFF = ['NT', 'P', 'Ô', 'O', 'Ro', 'ĐT'];

// NT, P, Ro không chọn tay: đếm ngày nghỉ trong tháng từ đầu tháng, 4 ngày đầu NT, ngày thứ 5 P, từ ngày thứ 6 Ro.
// Thêm hay xoá 1 ngày thì cả dòng xếp lại. Ô, O, ĐT không nằm trong thứ tự này.
const laOff_ = m => m === 'NT' || m === 'P' || m === 'Ro';
const loai_ = m => laOff_(m) ? 'OFF' : m || '';
function xep_(r) { let n = 0; return r.map((m, i) => i < 2 || !laOff_(m) ? m : ++n <= 4 ? 'NT' : n === 5 ? 'P' : 'Ro'); }
const chu_ = v => String(v == null ? '' : v).normalize('NFC').replace(/\s+/g, ' ').trim().replace(/^[=+@-]+/, ''); // không cho thành công thức trong Sheet
const note_ = v => String(v == null ? '' : v).normalize('NFC').replace(/\r\n?/g, '\n').replace(/^[\s=]+|\s+$/g, '').slice(0, 2000); // note giữ xuống dòng
const ngayCua_ = r => { const o = {}; for (let d = 1; d <= 31; d++) if (r[d + 1]) o[d] = r[d + 1]; return o; };

function doGet() { return ContentService.createTextOutput('Mở web tại https://enbucune.github.io/dieudo/'); } // đừng trả HtmlService: trang đó cho người lạ gọi được hàm không có dấu _ (lay-cong.js)
function doPost(e) {
  let kq;
  try { kq = { ok: true, kq: xuLy_(JSON.parse(e.postData.contents)) }; }
  catch (x) { kq = { ok: false, loi: x.message, dangNhap: !!x.dangNhap }; }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}
function xuLy_(q) {
  const a = Array.isArray(q.a) ? q.a : [];
  if (q.ham === 'dangNhap') return dangNhap_(a[0]);
  if (!theDung_(q.the)) { const x = new Error('Cần đăng nhập'); x.dangNhap = true; throw x; }
  const viec = { tai: tai_, tickOff: tickOff_, nhap: nhap_, luuXe: luuXe_, luuBen: luuBen_, themNguoi: themNguoi_, boNguoi: boNguoi_, luuCa: luuCa_, luuBang: luuBang_, luuTo: luuTo_, luuGhiChu: luuGhiChu_, luuCong: luuCong_, congMoi: congMoi_, luuGps: luuGps_, noiGps: noiGps_, viTri: viTri_, noiTms: noiTms_, xeMoi: xeMoi_, ghiXe: ghiXe_, soNgay: soNgay_, demNgay: demNgay_, lichSuChuyen: lichSuChuyen_, offNhieu: offNhieu_, doiMatKhau: doiMatKhau_ };
  if (!Object.prototype.hasOwnProperty.call(viec, q.ham)) throw new Error('Không có việc này');
  return viec[q.ham].apply(null, a);
}

// ---------- mật khẩu chung + thẻ đăng nhập 30 ngày ----------
// Chỉ lưu mã băm, trong Script Properties. Lần đầu lấy từ MK_DAU (file mat-khau.js, không đưa lên GitHub).
// Quên mật khẩu: xoá thuộc tính MK trong Cài đặt dự án, đưa lại mat-khau.js mới.
const tt_ = () => PropertiesService.getScriptProperties();
const bam_ = (mk, muoi) => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, muoi + '|' + mk, Utilities.Charset.UTF_8));
const kyThe_ = (han, khoa) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(han), khoa));
function bangNhau_(a, b) { let k = a.length ^ b.length; for (let i = 0; i < a.length; i++) k |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return k === 0; }
function mkDung_(mk) {
  const c = CacheService.getScriptCache(), sai = +(c.get('sai') || 0);
  if (sai >= 20) throw new Error('Nhập sai quá nhiều lần, đợi 10 phút rồi thử lại');
  const luu = JSON.parse(tt_().getProperty('MK') || 'null') || (typeof MK_DAU === 'undefined' ? null : MK_DAU);
  if (!luu) throw new Error('Web chưa đặt mật khẩu');
  if (bangNhau_(bam_(String(mk || ''), luu.muoi), luu.bam)) return luu;
  c.put('sai', String(sai + 1), 600); Utilities.sleep(400);
  throw new Error('Sai mật khẩu');
}
function theMoi_() {
  let k = tt_().getProperty('KHOA');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); tt_().setProperty('KHOA', k); }
  const han = Date.now() + 30 * 864e5;
  return han + '.' + kyThe_(han, k);
}
function dangNhap_(mk) { const l = mkDung_(mk); return khoa_(() => { if (!tt_().getProperty('MK')) tt_().setProperty('MK', JSON.stringify(l)); return theMoi_(); }); }
function theDung_(the) {
  const m = String(the || '').match(/^(\d{13})\.(.+)$/), k = tt_().getProperty('KHOA');
  return !!(m && k && +m[1] > Date.now() && bangNhau_(m[2], kyThe_(m[1], k)));
}
function doiMatKhau_(cu, moi) { // đổi xong thì mọi máy khác phải đăng nhập lại
  moi = String(moi || '');
  if (moi.length < 8) throw new Error('Mật khẩu mới phải từ 8 ký tự');
  mkDung_(cu);
  return khoa_(() => {
    const muoi = Utilities.getUuid();
    tt_().setProperty('MK', JSON.stringify({ muoi: muoi, bam: bam_(moi, muoi) })); tt_().deleteProperty('KHOA');
    return theMoi_();
  });
}

function khoa_(viec) {
  const k = LockService.getScriptLock();
  k.waitLock(20000);
  try { const kq = viec(); SpreadsheetApp.flush(); return kq; } finally { k.releaseLock(); }
}
function so_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const s = SpreadsheetApp.create('Điều độ - dữ liệu nhân sự và off');
  p.setProperty('SHEET_ID', s.getId());
  return s;
}
function trang_(s, ten, cot) {
  let t = s.getSheetByName(ten);
  if (!t) {
    t = s.insertSheet(ten);
    const thieu = cot.length - t.getMaxColumns(); // Sheet mới chỉ có 26 cột, tháng cần 33
    if (thieu > 0) t.insertColumnsAfter(t.getMaxColumns(), thieu);
    t.getRange(1, 1, t.getMaxRows(), cot.length).setNumberFormat('@'); // chữ, để SĐT không mất số 0 đầu
    t.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold');
    t.setFrozenRows(1);
  }
  return t;
}
function doc_(t, soCot) { const n = t.getLastRow() - 1; return n > 0 ? t.getRange(2, 1, n, soCot).getDisplayValues() : []; }
function ghi_(t, dong, soCot) {
  const cu = t.getLastRow() - 1;
  const thieu = dong.length + 1 - t.getMaxRows();
  if (thieu > 0) t.insertRowsAfter(t.getMaxRows(), thieu);
  if (dong.length) t.getRange(2, 1, dong.length, soCot).setNumberFormat('@').setValues(dong);
  if (cu > dong.length) t.getRange(2 + dong.length, 1, cu - dong.length, soCot).clearContent();
}
const cotOff_ = () => ['Mã NV', 'Tên'].concat(Array.from({ length: 31 }, (_, i) => String(i + 1)));
function tNs_(s) { const t = trang_(s, 'Nhân sự', COT_NS), o = t.getRange(1, 8); if (!o.getDisplayValue()) o.setValue('Ca').setFontWeight('bold'); return t; }
const tMau_ = s => trang_(s, 'Mẫu bảng tài', ['Tuyến', 'Dữ liệu', 'Lúc lưu']);
const tBang_ = s => trang_(s, 'Bảng tài', ['Ngày', 'Tuyến', 'Nguồn', 'Dữ liệu', 'Lúc lưu']);
const tGc_ = s => trang_(s, 'Ghi chú', ['Ngày', 'Tuyến', 'Ô', 'Nội dung']);   // Ô: "t<số>" = 1 tờ note, "p<mã NV>" = người xuống ca, "v<mã NV>" = cho người nghỉ dài chạy lại từ ngày này, "x<biển số>_<phút>" = chỗ lệch GPS3 đã xem
const tCong_ = s => { const t = trang_(s, 'Công', ['Ngày', 'Tuyến', 'Số chuyến từng mã NV', 'Lúc lấy', 'Giờ đi, về từng mã NV']), o = t.getRange(1, 5); if (!o.getDisplayValue()) o.setValue('Giờ đi, về từng mã NV').setFontWeight('bold'); return t; };   // chuyến chạy thật trên Citybus
const tPc_ = s => trang_(s, 'Phân công Citybus', ['Ngày', 'Tuyến', 'Bảng phân công', 'Lúc lấy']);   // giữ 14 ngày, làm mốc để sắp ngày sau
const tKhac_ = s => trang_(s, 'Chạy khác lịch', ['Ngày', 'Tuyến', 'Kết quả', 'Lúc lấy']);   // người chạy thật so với bảng phân công trước giờ chạy, giữ 35 ngày
const tLa_ = s => trang_(s, 'Người ngoài danh sách', ['Mã NV', 'Tên', 'Chức']);   // có chạy trên Citybus mà không có trong Nhân sự: để bảng công hiện được tên
const luc_ = () => new Date().toISOString();
const congNgay_ = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const tXe_ = s => trang_(s, 'Số xe', ['Tuyến', 'Số xe chạy']);
function tOff_(s, thang) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(thang)) throw new Error('Tháng không đúng: ' + thang);
  return trang_(s, 'Off ' + thang, cotOff_());
}

function docHet_(s, thang) {
  const off = {}, xe = {}, t = tOff_(s, thang), cu = doc_(t, 33).filter(r => r[0]), moi = cu.map(xep_);
  const doi = moi.reduce((a, r, i) => a + r.filter((m, c) => m !== cu[i][c]).length, 0);
  if (doi) ghi_(t, moi, 33);
  moi.forEach(r => { off[r[0]] = ngayCua_(r); });
  doc_(tXe_(s), 2).forEach(r => { if (r[0] && r[1] !== '') xe[r[0]] = +r[1]; });
  // off tháng trước: để sắp nối các ngày đầu tháng
  const thT = congNgay_(thang + '-01', -1).slice(0, 7), t0 = s.getSheetByName('Off ' + thT), offTruoc = {};
  if (t0) doc_(t0, 33).forEach(r => { if (r[0]) offTruoc[r[0]] = ngayCua_(r); });
  // off tháng sau: ngày cuối tháng còn phải sắp mùng 1
  const thS = congNgay_(thang + '-28', 5).slice(0, 7), t1 = s.getSheetByName('Off ' + thS), offSau = {}; if (t1) doc_(t1, 33).forEach(r => { if (r[0]) offSau[r[0]] = ngayCua_(r); });
  // off tháng này và tháng trước, dù đang xem tháng nào: lịch luôn nối từ hôm nay nên phải biết ai vừa nghỉ
  const offThang = {}, nayT = nayVn_(); [nayT.slice(0, 7), congNgay_(nayT.slice(0, 7) + '-01', -1).slice(0, 7)].forEach(th => { const t2 = s.getSheetByName('Off ' + th), o = offThang[th] = {}; if (t2) doc_(t2, 33).forEach(r => { if (r[0]) o[r[0]] = ngayCua_(r); }); });
  const mau = {}; doc_(tMau_(s), 2).forEach(r => { if (r[0]) mau[r[0]] = JSON.parse(r[1]); });
  // bảng tài: cả tháng, 7 ngày đầu tháng sau + 14 ngày trước đó (để biết ai đang chạy ca nào, mấy ngày rồi) + ngày gần nhất trước nữa của mỗi tuyến (để biết vòng xe đang tới đâu)
  const tu = congNgay_(thang + '-01', -14), den = thS + '-07', cu2 = {}, bang = [];
  doc_(tBang_(s), 5).forEach(r => {
    if (!r[0]) return; const x = { ngay: r[0], tuyen: r[1], nguon: r[2], lot: r[3], luc: r[4] };
    if (r[0] >= tu && r[0] <= den) bang.push(x); else if (r[0] < tu && (!cu2[r[1]] || cu2[r[1]].ngay < r[0])) cu2[r[1]] = x;
  });
  Object.keys(cu2).forEach(k => bang.push(cu2[k]));
  bang.forEach(moBang_);
  const ghiChu = {}; doc_(tGc_(s), 4).forEach(r => { if (r[0] >= tu && r[0] <= den && r[3]) (ghiChu[r[1] + '|' + r[0]] = ghiChu[r[1] + '|' + r[0]] || {})[r[2]] = r[3]; });
  return Object.assign(docCong_(s, thang), {
    hoSo: docHoSo_(s), tms: ttTms_(), thang: thang, off: off, offTruoc: offTruoc, offSau: offSau, offThang: offThang, xe: xe, mau: mau, bang: bang, ghiChu: ghiChu, doi: doi,
    nhanSu: doc_(tNs_(s), 8).filter(r => r[0]).map(r => ({ ms: r[0], ten: r[1], chuc: r[2], tuyen: r[3], sdt: r[4], dau: r[5], cn: r[6], ca: CA_.indexOf(r[7]) > 0 ? r[7] : '-' }))
  });
}
// Số chạy thật: cong = tháng đang xem và tháng trước (để sắp nối), gio = giờ đi, về của 14 ngày gần nhất
function docCong_(s, thang) {
  const cong = {}, gio = {}, nguoiLa = {}, thT = congNgay_(thang + '-01', -1).slice(0, 7), gan = congNgay_(new Date().toISOString().slice(0, 10), -14); let congLuc = '';
  doc_(tCong_(s), 5).forEach(r => { const th = r[0].slice(0, 7), k = r[1] + '|' + r[0]; if ((th === thang || th === thT || r[0] >= gan) && r[2] !== '{}') cong[k] = JSON.parse(r[2]); if (r[4] && r[0] >= gan) gio[k] = JSON.parse(r[4]); if (th === thang && r[3] > congLuc) congLuc = r[3]; });
  doc_(tLa_(s), 3).forEach(r => { if (r[0]) nguoiLa[r[0]] = { ten: r[1], chuc: r[2] }; });
  const dc = {}; doc_(tDc_(s), 3).forEach(r => { if (r[0]) dc[r[0]] = Object.assign(JSON.parse(r[1]), { luc: r[2] }); });
  const pc = {}, moiNhat = {}; doc_(tPc_(s), 4).forEach(r => { if (r[0]) (moiNhat[r[1]] = moiNhat[r[1]] || []).push(r); });   // mỗi tuyến 3 ngày mới nhất là đủ để nối
  Object.keys(moiNhat).forEach(k => moiNhat[k].sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 3).forEach(r => { pc[k + '|' + r[0]] = JSON.parse(r[2]); }));
  const khac = {}; doc_(tKhac_(s), 4).forEach(r => { if (r[0] >= gan) khac[r[1] + '|' + r[0]] = Object.assign(JSON.parse(r[2]), { luc: r[3] }); });
  return { khac: khac, dem: tomDem_(s), cong: cong, congLuc: congLuc, gio: gio, nguoiLa: nguoiLa, pc: pc, dc: dc, gps: { noi: !!tt_().getProperty('GPS_USER'), loi: tt_().getProperty('GPS_LOI') || '' } };
}

// ---------- web gọi ----------
function tai_(thang) { return khoa_(() => docHet_(so_(), thang)); }

// Đổi 1 ô rồi xếp lại cả dòng. loai: 'OFF' | 'Ô' | 'O' | 'ĐT' | '' (xoá). "cu" = loại web đang thấy ở ô đó;
// nếu trên Sheet đã khác (máy khác vừa sửa) thì không ghi đè, chỉ trả dòng thật về.
function tickOff_(thang, ms, ten, ngay, loai, cu) {
  ngay = +ngay; ms = chu_(ms); loai = loai_(loai);
  if (!(ngay >= 1 && ngay <= new Date(+thang.slice(0, 4), +thang.slice(5), 0).getDate())) throw new Error('Ngày không đúng');
  if (loai && loai !== 'OFF' && MA_OFF.indexOf(loai) < 0) throw new Error('Mã không đúng: ' + loai);
  return khoa_(() => {
    const t = tOff_(so_(), thang), d = doc_(t, 33), i = d.findIndex(r => r[0] === ms);
    let r = i < 0 ? [ms, chu_(ten)].concat(Array(31).fill('')) : d[i];
    const ok = loai_(r[ngay + 1]) === loai_(cu);
    if (ok) {
      r[ngay + 1] = loai === 'OFF' ? 'NT' : loai; r = xep_(r);
      if (i < 0) ghi_(t, d.concat([r]), 33); else t.getRange(i + 2, 1, 1, 33).setNumberFormat('@').setValues([r]);
    }
    return { ok: ok, ma: r[ngay + 1], off: ngayCua_(r) };
  });
}

// Ghi NT một lần cho nhiều người (nút Tự xếp ngày nghỉ). ds = [[mã NV, tên, [các ngày]]]; chỉ điền ô trống, rồi xếp lại NT, P, Ro.
function offNhieu_(thang, ds) {
  const n = new Date(+thang.slice(0, 4), +thang.slice(5), 0).getDate(); if (!Array.isArray(ds) || ds.length > 200 || ds.some(x => !/^\d{3,}$/.test(x[0]) || !Array.isArray(x[2]) || x[2].some(d => !Number.isInteger(d) || d < 1 || d > n))) throw new Error('Dữ liệu không đúng');
  return khoa_(() => {
    const t = tOff_(so_(), thang), d = doc_(t, 33).filter(r => r[0]), kq = {};
    ds.forEach(x => { let r = d.find(y => y[0] === String(x[0])); if (!r) { r = [String(x[0]), chu_(x[1])].concat(Array(31).fill('')); d.push(r); } x[2].forEach(k => { if (!r[k + 1]) r[k + 1] = 'NT'; }); const m = xep_(r); m.forEach((v, i) => { r[i] = v; }); kq[r[0]] = ngayCua_(r); });
    ghi_(t, d, 33); return kq;
  });
}

// Nạp từ Excel: thêm/sửa người theo (mã NV + tuyến); ô off chỉ điền vào chỗ trống, không đè ô đã có.
function nhap_(goi, thangXem) {
  return khoa_(() => {
    const s = so_(), tn = tNs_(s), ds = doc_(tn, 8).filter(r => r[0]), vt = {};
    ds.forEach((r, i) => { vt[r[0] + '|' + r[3]] = i; });
    (goi.nhanSu || []).forEach(p => {
      const r = [p.ms, p.ten, p.chuc, p.tuyen, p.sdt, p.dau, p.cn].map(chu_).concat([CA_.indexOf(p.ca) > 0 ? p.ca : '']), k = r[0] + '|' + r[3];
      if (!/^\d+$/.test(r[0]) || !r[1] || !r[3]) return;
      if (vt[k] == null) { vt[k] = ds.length; ds.push(r); }
      else ds[vt[k]] = ds[vt[k]].map((v, c) => c === 5 || c === 7 ? v || r[c] : r[c] || v); // đầu bến, ca đã ghi trên web thì giữ
    });
    ghi_(tn, ds, 8);
    const lech = [];
    Object.keys(goi.off || {}).forEach(thang => {
      const t = tOff_(s, thang), d = doc_(t, 33).filter(r => r[0]), v2 = {};
      d.forEach((r, i) => { v2[r[0]] = i; });
      Object.keys(goi.off[thang]).forEach(ms => {
        if (v2[ms] == null) { v2[ms] = d.length; d.push([ms, (ds.find(r => r[0] === ms) || [])[1] || ''].concat(Array(31).fill(''))); }
        const r = d[v2[ms]], o = goi.off[thang][ms];
        Object.keys(o).forEach(n => {
          if (MA_OFF.indexOf(o[n]) < 0) return;
          if (!r[+n + 1]) r[+n + 1] = o[n]; else if (r[+n + 1] !== o[n]) lech.push(r[1] + ' ngày ' + n);
        });
      });
      ghi_(t, d, 33);
    });
    Object.keys(goi.xe || {}).forEach(k => datXe_(s, k, goi.xe[k]));
    if (goi.mau && Object.keys(goi.mau).length) {
      const tm = tMau_(s), m = doc_(tm, 3).filter(r => r[0]);
      Object.keys(goi.mau).forEach(k => {
        const i = m.findIndex(x => x[0] === tuyen_(k)), cu = i < 0 ? {} : JSON.parse(m[i][1]);
        if (!goi.mau[k].chay && cu.chay) goi.mau[k].chay = cu.chay; // giờ chạy lấy từ Citybus, file Excel không có
        const r = [tuyen_(k), json_(goi.mau[k]), luc_()]; if (i < 0) m.push(r); else m[i] = r; });
      ghi_(tm, m, 3);
      const tb = tBang_(s), b = doc_(tb, 5).filter(r => r[0]), vb = {}; b.forEach((r, i) => { vb[r[0] + '|' + r[1]] = i; });
      Object.keys(goi.lich || {}).forEach(k => Object.keys(goi.lich[k]).forEach(ngay => { // ngày đã lưu trên web thì không đè
        const r = [ngay_(ngay), tuyen_(k), 'excel', json_(goi.lich[k][ngay].lot), luc_()], i = vb[r[0] + '|' + r[1]];
        if (i == null) { vb[r[0] + '|' + r[1]] = b.length; b.push(r); } else if (b[i][2] === 'excel') b[i] = r;
      }));
      b.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : 1);
      ghi_(tb, b, 5);
    }
    return Object.assign(docHet_(s, thangXem), { lech: lech });
  });
}
function tuyen_(t) { t = String(t); if (!/^\d{1,3}[A-Za-z]?$/.test(t)) throw new Error('Tuyến không đúng'); return t; }
function ngay_(n) { n = String(n); if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(n)) throw new Error('Ngày không đúng'); return n; }
function json_(o) { const j = JSON.stringify(o); if (j.length > 45000) throw new Error('Dữ liệu quá lớn'); return j; }
// Cột Dữ liệu: mảng lốt, hoặc { lot, cx } khi có rút / thêm xe giữa ngày
function moBang_(x) { const d = JSON.parse(x.lot); if (Array.isArray(d)) x.lot = d; else { x.lot = d.lot; if (d.cx) x.cx = d.cx; if (d.sua) x.sua = d.sua; if (d.a != null) x.a = d.a; } return x; }
// Lưu bảng tài 1 ngày. "cu" = lúc lưu mà web đang thấy ('' = chưa có); khác thì người khác vừa lưu, không đè.
function luuBang_(ngay, tuyen, lot, cu, cx, sua, a, tu) { // a: số xe ở bến đầu khi điều độ chia khác mặc định; tu: web tự chốt, không phải điều độ bấm Lưu
  ngay = ngay_(ngay); tuyen = tuyen_(tuyen);
  if (!Array.isArray(lot) || !lot.length || lot.length > 40) throw new Error('Bảng tài trống');
  const chu = v => { v = String(v || ''); if (!/^[0-9A-Z]{0,12}$/.test(v)) throw new Error('Dữ liệu không đúng'); return v; };
  const doi = v => [chu((v || [])[0]), chu((v || [])[1])];
  const so = (v, a, b) => { if (!Number.isInteger(v) || v < a || v > b) throw new Error('Dữ liệu không đúng'); return v; };
  const ds = lot.map(l => {
    const o = { to: Number.isInteger(l.to) ? l.to : -1, xe: chu(l.xe), lx: doi(l.lx), tv: doi(l.tv) };
    if (l.them) o.them = 1; if (l.rut != null) o.rut = so(l.rut, 0, 1600); if (l.doi) o.doi = [].concat(l.doi).slice(0, 20).map(d => ({ t: so(d.t, 0, 1600), xe: chu(d.xe) }));
    return o;
  });
  if (cx != null && (!Array.isArray(cx) || cx.length > 600)) throw new Error('Dữ liệu không đúng');
  let sr = null; // người chạy riêng từng chuyến
  if (sua && Object.keys(sua).length) { sr = {}; Object.keys(sua).slice(0, 600).forEach(k => { if (!/^[01]_\d{1,4}$/.test(k)) throw new Error('Dữ liệu không đúng'); const e = { c: so(sua[k].c, 0, 1) }; ['lx', 'tv'].forEach(r => { if (sua[k][r] != null) e[r] = chu(sua[k][r]); }); sr[k] = e; }); }
  const goi = { lot: ds }; if (sr) goi.sua = sr; if (a != null) goi.a = so(a, 0, 40);
  const j = json_(cx ? Object.assign(goi, { cx: cx.map(c => [so(c[0], 0, 1600), so(c[1], 0, 1), so(c[2], -1, 40)]) }) : sr || a != null ? goi : ds);
  return khoa_(() => {
    const t = tBang_(so_()), d = doc_(t, 5), i = d.findIndex(r => r[0] === ngay && r[1] === tuyen);
    if ((i < 0 ? '' : d[i][4]) !== (cu || '')) throw new Error('Người khác vừa lưu bảng tài ngày này, tải lại trang để xem');
    const r = [ngay, tuyen, tu ? 'tu' : 'web', j, luc_()];
    if (i < 0) ghi_(t, d.filter(x => x[0]).concat([r]), 5); else t.getRange(i + 2, 1, 1, 5).setNumberFormat('@').setValues([r]);
    return moBang_({ ngay: ngay, tuyen: tuyen, nguon: r[2], lot: j, luc: r[4] });
  });
}
// Đổi 1 người trong bảng bàn giao phương tiện. Người đó đang ôm chỗ khác thì 2 người đổi chỗ cho nhau.
// Ghi chú lưu ngay từng ô, không cần bấm Lưu bảng tài
function luuGhiChu_(ngay, tuyen, o, nd, cu) {
  ngay = ngay_(ngay); tuyen = tuyen_(tuyen); o = String(o); nd = o[0] === 't' ? note_(nd) : chu_(nd).slice(0, 200);
  if (!/^([pv]\d{3,}|t\d{1,4}|x[0-9A-Z]{6,12}_\d{1,4})$/.test(o)) throw new Error('Ô không đúng');
  return khoa_(() => {
    const t = tGc_(so_()), d = doc_(t, 4), i = d.findIndex(r => r[0] === ngay && r[1] === tuyen && r[2] === o), that = i < 0 ? '' : d[i][3];
    if (that !== (cu || '')) return { ok: false, nd: that };
    if (i >= 0) t.getRange(i + 2, 4).setNumberFormat('@').setValue(nd); else if (nd) ghi_(t, d.filter(r => r[0]).concat([[ngay, tuyen, o, nd]]), 4);
    return { ok: true, nd: nd };
  });
}
// Số chuyến chạy thật: ds = [{ ngay, tuyen, c: { mã NV: số chuyến } }], đưa lên bằng lay-cong.js (mỗi đêm) hoặc cong-cu/lay-cong.py. Ngày đã có thì thay bằng số mới.
// ten = { mã NV: [tên, chức] } của những người có chạy; chỉ giữ lại ai không có trong Nhân sự.
// Bảng phân công lấy từ 3 giờ sáng của chính ngày đó thì chốt làm lịch gốc: sau đó ai bận, ai chạy thay đều là thay đổi so với lịch, không được đè lên. Còn trống nhiều người thì chưa chốt.
const daChotPc_ = r => { if (!(Date.parse(r[3]) >= Date.parse(r[0] + 'T03:00:00+07:00'))) return false; const c = JSON.parse(r[2]).c; return c.filter(x => !x[3] || !x[4]).length < c.length * 0.1; };
function luuCong_(ds, ten) {
  if (!Array.isArray(ds) || ds.length > 400) throw new Error('Dữ liệu không đúng');
  const moi = ds.map(x => { const c = {}; Object.keys(x.c || {}).forEach(k => { const n = x.c[k]; if (!/^\d{3,}$/.test(k) || !Number.isInteger(n) || n < 0 || n > 60) throw new Error('Số chuyến không đúng'); c[k] = n; }); const g = x.g ? {} : null; if (g) Object.keys(x.g).forEach(k => { const v = x.g[k]; if (!/^\d{3,}$/.test(k) || !Array.isArray(v) || v.length !== 3 || v.some(n => !Number.isInteger(n) || n < 0 || n > 2000)) throw new Error('Giờ chạy không đúng'); g[k] = v; }); return [ngay_(x.ngay), tuyen_(x.tuyen), json_(c), luc_(), g ? json_(g) : null]; });
  const pc = ds.filter(x => x.p).map(x => { const m = x.p; if (!Array.isArray(m.l) || !Array.isArray(m.c) || m.c.length > 600 || m.c.some(c => !Number.isInteger(c[0]) || !Number.isInteger(c[1]) || !/^[0-9A-Z]{1,12}$/.test(c[2]) || !/^\d*$/.test(c[3] + c[4]))) throw new Error('Bảng phân công không đúng'); return [ngay_(x.ngay), tuyen_(x.tuyen), json_({ l: m.l.map(chu_), c: m.c }), luc_()]; });
  return khoa_(() => {
    if (pc.length) { const tp = tPc_(so_()), gan = congNgay_(new Date().toISOString().slice(0, 10), -14), cu = doc_(tp, 4).filter(r => r[0] >= gan), chot = {}, moiK = {}; cu.forEach(r => { if (daChotPc_(r)) chot[r[0] + r[1]] = 1; }); const them = pc.filter(r => !chot[r[0] + r[1]]); them.forEach(r => { moiK[r[0] + r[1]] = 1; }); if (them.length) ghi_(tp, cu.filter(r => !moiK[r[0] + r[1]]).concat(them), 4); }
    const t = tCong_(so_()), d = doc_(t, 5).filter(r => r[0]), vt = {}; d.forEach((r, i) => { vt[r[0] + '|' + r[1]] = i; });
    moi.forEach(r => { const i = vt[r[0] + '|' + r[1]]; if (r[4] == null) r[4] = i == null ? '' : d[i][4]; if (i == null) { vt[r[0] + '|' + r[1]] = d.length; d.push(r); } else d[i] = r; });
    d.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : 1); ghi_(t, d, 5);
    const coTen = {}, tl = tLa_(so_()), la = {}; doc_(tNs_(so_()), 8).forEach(r => { coTen[r[0]] = 1; }); doc_(tl, 3).forEach(r => { if (r[0] && !coTen[r[0]]) la[r[0]] = r; });
    Object.keys(ten || {}).forEach(k => { const x = ten[k]; if (/^\d{3,}$/.test(k) && !coTen[k] && Array.isArray(x)) la[k] = [k, chu_(x[0]).slice(0, 60), x[1] === 'TV' ? 'TV' : 'LX']; });
    ghi_(tl, Object.keys(la).map(k => la[k]), 3); return moi.length;
  });
}
function luuTo_(tuyen, i, vai, k, ms, cu) { // tuyến 2 xe 3 lái thì sửa trong nhom, còn lại sửa trong to
  tuyen = tuyen_(tuyen); ms = String(ms || ''); if (vai !== 'lx' && vai !== 'tv' || !Number.isInteger(k) || k < 0 || k > 2 || !/^\d*$/.test(ms)) throw new Error('Dữ liệu không đúng');
  return khoa_(() => {
    const t = tMau_(so_()), n = doc_(t, 3).findIndex(r => r[0] === tuyen); if (n < 0) throw new Error('Tuyến này chưa có bảng tài mẫu');
    const m = JSON.parse(t.getRange(n + 2, 2).getDisplayValue()), bo = m.nhom || m.to, o = bo[i]; if (!o || k >= o[vai].length) throw new Error('Không có xe này');
    if ((o[vai][k] || '') !== (cu || '')) throw new Error('Người khác vừa đổi chỗ này, tải lại trang để xem');
    if (ms) bo.forEach(x => x[vai].forEach((p, j) => { if (p === ms) x[vai][j] = cu || ''; }));
    o[vai][k] = ms;
    t.getRange(n + 2, 1, 1, 3).setNumberFormat('@').setValues([[tuyen, json_(m), luc_()]]);
    return bo;
  });
}
function luuCa_(ms, tuyen, ca) {
  if (CA_.indexOf(ca) < 1) throw new Error('Ca không đúng');
  return khoa_(() => {
    const t = tNs_(so_()), i = doc_(t, 8).findIndex(r => r[0] === String(ms) && r[3] === String(tuyen));
    if (i < 0) throw new Error('Người này không còn trong tuyến ' + tuyen);
    t.getRange(i + 2, 8).setNumberFormat('@').setValue(ca); return ca;
  });
}
function datXe_(s, tuyen, so) {
  const t = tXe_(s), d = doc_(t, 2).filter(r => r[0]), i = d.findIndex(r => r[0] === String(tuyen)), v = so === '' || so == null ? '' : String(Math.max(0, Math.round(+so)));
  if (i < 0) d.push([String(tuyen), v]); else d[i][1] = v;
  ghi_(t, d, 2);
}
function luuXe_(tuyen, so) { return khoa_(() => { datXe_(so_(), tuyen, so); return true; }); }

// Thêm 1 người vào 1 tuyến. Mã NV đã là của người khác thì không cho, vì off và công đi theo mã.
function themNguoi_(p) {
  const r = [p.ms, p.ten, p.chuc, p.tuyen, p.sdt, p.dau, p.cn].map(chu_);
  if (!/^\d{3,}$/.test(r[0])) throw new Error('Mã NV phải là số');
  if (!r[1]) throw new Error('Chưa có tên');
  if (r[2] !== 'LX' && r[2] !== 'TV') throw new Error('Chưa chọn lái xe hay tiếp viên');
  if (!/^\d{1,3}[A-Za-z]?$/.test(r[3])) throw new Error('Tuyến không đúng');
  if (!/^0\d{9}$/.test(r[4])) throw new Error('SĐT phải đủ 10 số, bắt đầu bằng 0');
  return khoa_(() => {
    const t = tNs_(so_()), d = doc_(t, 8).filter(x => x[0]), cung = d.filter(x => x[0] === r[0]);
    const khac = cung.find(x => x[1].toLowerCase() !== r[1].toLowerCase());
    if (khac) throw new Error('Mã ' + r[0] + ' đang là ' + khac[1] + ' (tuyến ' + khac[3] + ')');
    if (cung.some(x => x[3] === r[3])) throw new Error(r[1] + ' đã có trong tuyến ' + r[3]);
    ghi_(t, d.concat([r.concat(['-'])]), 8);
    return { ms: r[0], ten: r[1], chuc: r[2], tuyen: r[3], sdt: r[4], dau: r[5], cn: r[6], ca: '-' };
  });
}
// Ghi đầu bến của 1 người ở 1 tuyến (cột "Đầu tài").
function luuBen_(ms, tuyen, ben) {
  ben = chu_(ben).slice(0, 60);
  return khoa_(() => {
    const t = tNs_(so_()), i = doc_(t, 7).findIndex(r => r[0] === String(ms) && r[3] === String(tuyen));
    if (i < 0) throw new Error('Người này không còn trong tuyến ' + tuyen);
    t.getRange(i + 2, 6).setNumberFormat('@').setValue(ben);
    return ben;
  });
}
// Bỏ người khỏi 1 tuyến. Off đã đăng ký vẫn giữ (người đó có thể còn ở tuyến khác).
function boNguoi_(ms, tuyen) {
  return khoa_(() => {
    const t = tNs_(so_()), d = doc_(t, 8);
    ghi_(t, d.filter(r => r[0] && !(r[0] === String(ms) && r[3] === String(tuyen))), 8);
    // bỏ luôn khỏi tổ ôm xe của tuyến đó, không thì xe vẫn báo đủ người
    const tm = tMau_(so_()), n = doc_(tm, 2).findIndex(r => r[0] === String(tuyen)); if (n < 0) return true;
    const m = JSON.parse(tm.getRange(n + 2, 2).getDisplayValue()); let co = false; (m.nhom || m.to).forEach(o => ['lx', 'tv'].forEach(v => (o[v] || []).forEach((p, j) => { if (p === String(ms)) { o[v][j] = ''; co = true; } })));
    if (co) tm.getRange(n + 2, 1, 1, 3).setNumberFormat('@').setValues([[String(tuyen), json_(m), luc_()]]);
    return true;
  });
}
