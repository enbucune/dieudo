// Máy chủ web điều độ. Dữ liệu nằm trong 1 Google Sheet do script tự tạo ở Drive của anh (lần mở đầu tiên).
// Trang web (index.html) nằm ở GitHub Pages, gọi vào đây bằng doPost. Link này ai cũng gọi được nên MỌI việc đều phải qua
// xuLy_ (kiểm thẻ đăng nhập). Hàm nào không có dấu _ ở cuối tên là người lạ gọi được: chỉ để doGet và doPost.
// Sheet "Nhân sự": mỗi dòng = 1 người ở 1 tuyến. Sheet "Off yyyy-mm": mỗi dòng = 1 mã NV, cột 1..31.
// Off đi theo mã NV nên người chạy nhiều tuyến chỉ có 1 dòng off.
const COT_NS = ['Mã NV', 'Tên', 'Chức', 'Tuyến', 'SĐT', 'Đầu tài', 'Chi nhánh'];
const MA_OFF = ['NT', 'P', 'Ô', 'O', 'Ro', 'ĐT'];

// NT, P, Ro không chọn tay: đếm ngày nghỉ trong tháng từ đầu tháng, 4 ngày đầu NT, ngày thứ 5 P, từ ngày thứ 6 Ro.
// Thêm hay xoá 1 ngày thì cả dòng xếp lại. Ô, O, ĐT không nằm trong thứ tự này.
const laOff_ = m => m === 'NT' || m === 'P' || m === 'Ro';
const loai_ = m => laOff_(m) ? 'OFF' : m || '';
function xep_(r) { let n = 0; return r.map((m, i) => i < 2 || !laOff_(m) ? m : ++n <= 4 ? 'NT' : n === 5 ? 'P' : 'Ro'); }
const chu_ = v => String(v == null ? '' : v).normalize('NFC').replace(/\s+/g, ' ').trim().replace(/^[=+@-]+/, ''); // không cho thành công thức trong Sheet
const ngayCua_ = r => { const o = {}; for (let d = 1; d <= 31; d++) if (r[d + 1]) o[d] = r[d + 1]; return o; };

function doGet() { return HtmlService.createHtmlOutput('Mở web tại <a target="_top" href="https://enbucune.github.io/dieudo/">enbucune.github.io/dieudo</a>'); }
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
  const viec = { tai: tai_, tickOff: tickOff_, nhap: nhap_, luuXe: luuXe_, luuBen: luuBen_, themNguoi: themNguoi_, boNguoi: boNguoi_, doiMatKhau: doiMatKhau_ };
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
const tNs_ = s => trang_(s, 'Nhân sự', COT_NS);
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
  return {
    thang: thang, off: off, xe: xe, doi: doi,
    nhanSu: doc_(tNs_(s), 7).filter(r => r[0]).map(r => ({ ms: r[0], ten: r[1], chuc: r[2], tuyen: r[3], sdt: r[4], dau: r[5], cn: r[6] }))
  };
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

// Nạp từ Excel: thêm/sửa người theo (mã NV + tuyến); ô off chỉ điền vào chỗ trống, không đè ô đã có.
function nhap_(goi, thangXem) {
  return khoa_(() => {
    const s = so_(), tn = tNs_(s), ds = doc_(tn, 7).filter(r => r[0]), vt = {};
    ds.forEach((r, i) => { vt[r[0] + '|' + r[3]] = i; });
    (goi.nhanSu || []).forEach(p => {
      const r = [p.ms, p.ten, p.chuc, p.tuyen, p.sdt, p.dau, p.cn].map(chu_), k = r[0] + '|' + r[3];
      if (!/^\d+$/.test(r[0]) || !r[1] || !r[3]) return;
      if (vt[k] == null) { vt[k] = ds.length; ds.push(r); }
      else ds[vt[k]] = ds[vt[k]].map((v, c) => c === 5 ? v || r[c] : r[c] || v); // đầu bến đã ghi trên web thì giữ
    });
    ghi_(tn, ds, 7);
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
    return Object.assign(docHet_(s, thangXem), { lech: lech });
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
    const t = tNs_(so_()), d = doc_(t, 7).filter(x => x[0]), cung = d.filter(x => x[0] === r[0]);
    const khac = cung.find(x => x[1].toLowerCase() !== r[1].toLowerCase());
    if (khac) throw new Error('Mã ' + r[0] + ' đang là ' + khac[1] + ' (tuyến ' + khac[3] + ')');
    if (cung.some(x => x[3] === r[3])) throw new Error(r[1] + ' đã có trong tuyến ' + r[3]);
    ghi_(t, d.concat([r]), 7);
    return { ms: r[0], ten: r[1], chuc: r[2], tuyen: r[3], sdt: r[4], dau: r[5], cn: r[6] };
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
    const t = tNs_(so_()), d = doc_(t, 7);
    ghi_(t, d.filter(r => r[0] && !(r[0] === String(ms) && r[3] === String(tuyen))), 7);
    return true;
  });
}
