// PHƯƠNG TIỆN: từ số liệu GPS3, TMS, Citybus kết luận mỗi xe đang thế nào và có việc gì phải làm. Không đụng giao diện, chạy được bằng Node (thu/phuong-tien.js).
// GPS3 là chuẩn: xe ở xưởng hay không, vào ra lúc nào đều theo GPS. TMS chỉ cho biết sửa gì, duyệt tới đâu.
const PT = (function () {
  const TT_DON = { 1: 'mới tạo', 3: 'chờ chi nhánh duyệt', 5: 'chờ pháp chế duyệt', 9: 'pháp chế từ chối', 17: 'chờ xưởng duyệt', 33: 'xưởng từ chối', 65: 'đã duyệt, chờ lập lệnh', 129: 'đã có lệnh sửa', 257: 'đã sửa xong' };
  const CHO = [1, 3, 5, 17, 65], TU_CHOI = [9, 33], GHI = { hu: 'Hư, không chạy được', pt: 'Chờ phụ tùng', dp: 'Để dự phòng', '': 'Bình thường' };
  const BAO_GIAY = 30, GAP_GIAY = 7, BAO_KM = 2000, CHO_LAU = 14;   // báo trước 30 ngày giấy tờ, 2.000 km bảo dưỡng; đề xuất chờ quá 14 ngày coi như bỏ
  const cachKm = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 109.3), soN = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
  const cat = (s, n = 90) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
  const cach = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5), phut = (a, b) => (Date.parse(b + ':00Z') - Date.parse(a + ':00Z')) / 6e4;
  const ngan = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', gioNgan = (s, homNay) => s.slice(11, 16) + (s.slice(0, 10) === homNay ? '' : ' ngày ' + ngan(s)), ngayDu = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '';

  function giayTo(hs, homNay) { // [{ ten, d, con: số ngày còn lại, muc }]
    return [['Đăng kiểm', hs.dk], ['Bảo hiểm', hs.bh], ['Phù hiệu', hs.ph]].map(([ten, d]) => { const con = d ? cach(homNay, d) : null; return { ten, d: d || '', con, muc: con == null ? '' : con <= GAP_GIAY ? 'do' : con <= BAO_GIAY ? 'cam' : '' }; });
  }
  // Mốc bảo dưỡng xe điện theo lịch sử TMS của 47 xe: 10.000, 20.000, 40.000, 80.000, 120.000 rồi cứ thêm 40.000
  const mocKe = m => [1e4, 2e4, 4e4, 8e4].find(x => x > m) || (Math.floor(m / 4e4) + 1) * 4e4;
  // Trả { n: km hiện tại, xong: mốc đã làm, ngay, luc: km lúc làm, ke: mốc tới, con: km còn lại (âm = quá), du: ngày dự kiến tới mốc, ngayNua, muc: 'do' quá mốc | 'cam' sắp tới | '', chu }; chưa biết km thì null
  // Km lúc này = km tới hết ngày hs.km.den + các ngày máy chủ chưa kịp lấy (theo trung bình) + km hôm nay trên GPS; xưởng mới ghi hôm nay thì chỉ cộng phần chạy sau giờ ghi
  function kmNay(hs, homNay, g, now) {
    const k = hs.km, goc = String(k.goc || ''), nay = g && g[7] && String(g[3]).slice(0, 10) === homNay ? g[7] : 0; if (!homNay) return k.n; if (goc.slice(0, 10) === homNay) { const p = +goc.slice(11, 13) * 60 + +goc.slice(14, 16); return Math.round(k.n + nay * Math.min(1, Math.max(0, (now - p) / Math.max(1, now - 300)))); }
    return Math.round(k.n + (k.den ? k.tb * Math.max(0, cach(k.den, homNay) - 1) : 0) + nay);
  }
  function baoDuong(hs, homNay, g, now) {
    if (!hs.km || !hs.km.n) return null; const n = kmNay(hs, homNay, g, now), tb = hs.km.tb, moc = hs.moc || {}, M = Object.keys(moc).map(Number).sort((a, b) => b - a), cao = M[0] || 0, k0 = cao ? moc[cao][1] : 0;
    const thay = cao > n + 1e4 && k0 > 0 && k0 <= n + 2000 && n - k0 < 6e4, m = thay ? cao : M.find(x => x <= n + 1e4) || 0, luc = m ? moc[m][1] || 0 : 0, ke = mocKe(m), con = thay ? k0 + ke - m - n : ke - n;   // thay: đồng hồ xe đã thay, chạy lại từ số nhỏ (50H89415 làm mốc 120.000 lúc đồng hồ 73.013) thì tính từ lần làm đó
    const nua = tb > 0 ? Math.ceil(con / tb) : null, du = nua != null && homNay ? new Date(Date.parse(homNay + 'T00:00Z') + nua * 864e5).toISOString().slice(0, 10) : '', ra = { n, xong: m, ngay: m ? moc[m][0] : '', luc, ke, con, ngayNua: nua, du, thay };
    if (!m) return Object.assign(ra, { muc: n > 12000 ? 'do' : con <= BAO_KM ? 'cam' : '', chu: `Chưa thấy ghi bảo dưỡng lần nào, đã chạy ${soN(n)} km` });
    return Object.assign(ra, { muc: con <= 0 ? 'do' : con <= BAO_KM ? 'cam' : '', chu: con <= 0 ? `Quá mốc ${soN(ke)} km: ${soN(-con)} km${luc > m + 3000 ? ` (mốc ${soN(m)} làm lúc ${soN(luc)})` : ''}` : `Mốc ${soN(ke)}: còn ${soN(con)} km${nua != null && nua <= 60 ? `, khoảng ${nua} ngày` : ''}` });
  }
  // o xưởng nào theo GPS: g = [vĩ độ, kinh độ, km/h, 'yyyy-mm-dd hh:mm', phút đứng yên, tên, địa chỉ]
  const taiXuong = (g, xuong) => g ? Object.keys(xuong || {}).find(x => cachKm(g, xuong[x].p) < xuong[x].r) || '' : '';

  // q = { hs: hồ sơ, g: vị trí GPS, xuong: { mã: { ten, p, r, sac } }, chay: kết quả tinhXe của web { muc, chu, nay, ke }, homNay, now: phút trong ngày }
  // Trả { loai: 'xuong' | 'hu' | 'cho' | 'chay' | 'ranh', muc: 'do' | 'cam' | '' | 'mo', chu, phu, don: đề xuất đang nói tới, viec: [{ loai: 'xe' | 'xuong' | 'giay' | 'bd', muc, chu }] }
  function xet(q) {
    const hs = q.hs || {}, don = hs.don || [], luot = hs.luot || [], ghi = hs.ghi || {}, c = q.chay || { muc: '', chu: '' }, viec = [], them = (loai, muc, chu) => viec.push({ loai, muc, chu }), gio = p => String(Math.floor(p / 60) % 24).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0'), ten = x => (q.xuong[x] || {}).ten || x || 'xưởng';
    const song = don.filter(d => !TU_CHOI.includes(d.tt)), tuoi = d => cach(d.ngay.slice(0, 10), q.homNay), x = taiXuong(q.g, q.xuong), X = q.xuong && q.xuong[x], cuoi = luot[luot.length - 1], nayGio = q.homNay + 'T' + gio(q.now);
    // Bình Triệu là chỗ sạc điện: ban ngày + có đề xuất gửi xưởng đó trong 3 ngày (hoặc lượt vào xưởng còn đang mở) mới là đi sửa
    const mo = cuoi && cuoi.x === x && q.g && phut(cuoi.ra, nayGio) - q.g[4] <= 45, o = x && (!X.sac || mo || q.g[2] < 8 && q.now >= 390 && q.now <= 1290 && song.some(d => d.noi === x && tuoi(d) <= 3 && d.tt !== 257)) ? x : '';
    const choD = song.find(d => CHO.includes(d.tt) && tuoi(d) <= CHO_LAU), chuaDi = song.find(d => d.tt === 129 && tuoi(d) <= 7 && !luot.some(l => l.x === d.noi && phut(d.ngay, l.ra) >= -60));
    let kq;
    if (o) {
      const d = song.find(d => d.noi === o && tuoi(d) <= 30), dung = new Date(Date.parse(nayGio + ':00Z') - q.g[4] * 6e4).toISOString().slice(0, 16), tu = mo && cuoi.vao < dung ? cuoi.vao : dung;
      kq = { loai: 'xuong', muc: 'cam', chu: `Đang ở xưởng ${ten(o)} từ ${gioNgan(tu, q.homNay)}`, phu: d ? `${cat(d.nd)} (${TT_DON[d.tt] || d.tt}${d.xong ? ', hẹn xong ' + ngan(d.xong) : ''})` : '', don: d, mo: mo ? cuoi : null };
      if (c.ke || c.nay) { const ph = c.ke ? c.ke.p - q.now : 0; them('xuong', ph < 90 ? 'do' : 'cam', c.ke ? `Đang ở xưởng mà Citybus còn chuyến ${gio(c.ke.p)}, cần đổi xe` : `Đang ở xưởng mà Citybus còn ghi chuyến ${gio(c.nay.p)}`); }
      if (!d) them('xuong', 'cam', `Đang ở xưởng ${ten(o)} mà TMS chưa có đề xuất sửa`); else if (d.xong && d.tt !== 257 && d.xong < q.homNay) them('xuong', 'cam', `Quá hẹn xong ngày ${ngan(d.xong)}, xe còn ở xưởng`);
    } else if (ghi.tt === 'hu' || ghi.tt === 'pt') {
      kq = { loai: 'hu', muc: 'cam', chu: GHI[ghi.tt], phu: ghi.gc || '' };
      if (c.nay && q.g && q.g[2] > 5) them('xe', 'cam', `Đang ghi "${GHI[ghi.tt].toLowerCase()}" mà xe vẫn chạy chuyến ${gio(c.nay.p)}`); else if (c.ke) them('xe', c.ke.p - q.now < 90 ? 'do' : 'cam', `${GHI[ghi.tt]} mà Citybus còn chuyến ${gio(c.ke.p)}, cần đổi xe`);
    } else if (choD || chuaDi) {
      const d = choD || chuaDi, n = tuoi(d); kq = { loai: 'cho', muc: 'cam', chu: choD ? `Chờ đi xưởng ${ten(d.noi)}: ${TT_DON[d.tt]}${n > 0 ? ` ${n} ngày` : ' từ ' + d.ngay.slice(11, 16)}` : `Có lệnh sửa ở ${ten(d.noi)} ngày ${ngan(d.ngay)}, GPS chưa thấy vào xưởng`, phu: cat(d.nd), don: d };
      them('xuong', n >= 3 ? 'cam' : '', kq.chu);
    } else kq = c.muc === 'mo' || !c.nay && !c.ke ? { loai: 'ranh', muc: 'mo', chu: c.chu, phu: ghi.tt === 'dp' ? 'Điều độ để dự phòng' : '' } : { loai: 'chay', muc: c.muc, chu: c.chu, phu: '' };
    if (kq.loai !== 'xuong' && kq.loai !== 'hu' && (c.muc === 'do' || c.muc === 'cam')) them('xe', c.muc, c.chu);
    if (kq.loai !== 'xuong' && kq.loai !== 'cho' && cuoi && cuoi.ra.slice(0, 10) === q.homNay) { const d = song.find(d => d.noi === cuoi.x && phut(d.ngay, cuoi.ra) >= -60); kq.phu = [kq.phu, `Rời xưởng ${ten(cuoi.x)} lúc ${cuoi.ra.slice(11)}` + (d ? ': ' + cat(d.nd) : '')].filter(Boolean).join('. '); }
    if (ghi.gc && kq.loai !== 'hu') kq.phu = [kq.phu, 'Ghi chú: ' + ghi.gc].filter(Boolean).join('. ');
    giayTo(hs, q.homNay).forEach(z => { if (z.muc) them('giay', z.muc, z.con < 0 ? `${z.ten} đã hết hạn ${ngayDu(z.d)}` : `${z.ten} hết hạn ${ngayDu(z.d)}, còn ${z.con} ngày`); });
    const b = baoDuong(hs, q.homNay, q.g, q.now); if (b && b.muc) them('bd', 'cam', b.chu);   // ở màn chung chỉ để ý, đỏ dành cho việc phải làm ngay trong ngày
    kq.viec = viec.filter(v => v.muc); kq.gap = kq.viec.some(v => v.muc === 'do') ? 'do' : kq.viec.length ? 'cam' : ''; return kq;
  }
  return { TT_DON, CHO, GHI, giayTo, baoDuong, mocKe, taiXuong, xet, soN, ngan, ngayDu, gioNgan };
})();
if (typeof module !== 'undefined') module.exports = PT;
