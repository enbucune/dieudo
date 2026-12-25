// SẮP LỊCH CHẠY: chia xe + lái xe + tiếp viên cho 1 ngày của 1 tuyến. Chỉ tính toán, không đụng giao diện hay máy chủ.
//
// Từ dùng (chi tiết ở tai-lieu/nghiep-vu.md):
//   lốt  = chuỗi chuyến cố định của 1 xe trong ngày. Biểu đồ mẫu.bd[số xe] = [{ b: bến đầu, g: [[phút, bến], ...], gc: chuyến giao ca }]
//          xếp theo bến rồi theo giờ. Ca 1 = chuyến 0..gc-1, ca 2 = từ gc.
//   tổ   = nhóm ôm xe: mẫu.to[i] = { xe, lx: [sáng, chiều], tv: [sáng, chiều] } theo tuần của ngày mốc. Tổ đi theo xe; xe hư thì tổ sang xe thay.
//   Tuyến "2 xe 3 lái" (55): mẫu.nhom[g] = { xe: [tổ xe gãy-chiều, tổ xe sáng-gãy], lx: [3 người], tv: [3 người] }, mỗi ngày mỗi người
//          chuyển 1 bước: lái xe sáng → gãy → chiều, tiếp viên sáng → cả ngày → chiều. mẫu.to[i].k = 'A' | 'B' | 'X' (xe lẻ, chạy bằng người lót),
//          mẫu.chia[k][vai] = chuyến đổi người.
//   ngày = { lot: [{ to, xe, lx: [ca1, ca2], tv: [ca1, ca2] }] }, cùng thứ tự với biểu đồ. Người ghi bằng mã NV, '' = thiếu.
const SL = (function () {
  const VAI = ['lx', 'tv'], CHUC = { lx: 'LX', tv: 'TV' };
  const utc = iso => { const p = iso.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 864e5; };
  const congNgay = (iso, n) => new Date((utc(iso) + n) * 864e5).toISOString().slice(0, 10);
  const cach = (a, b) => utc(b) - utc(a);
  const tuan = (iso, cn) => Math.floor((utc(iso) + 3 + (cn ? 1 : 0)) / 7);   // tuần bắt đầu thứ Hai; cn: bắt đầu Chủ nhật (tuyến 30 đổi ca Chủ nhật)
  const thuHai = iso => (utc(iso) + 3) % 7 === 0;
  const doiCaNgay = (mau, iso) => !mau.nhom && (utc(iso) + 3 + (mau.doiCa === 'CN' ? 1 : 0)) % 7 === 0;
  const gio = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const sucChua = bd => { const n = [0, 0]; bd.forEach(l => n[l.b]++); return n; };
  const xoay = v => v.slice(1).concat(v.slice(0, 1));

  function laNgayDao(mau, iso) { const k = mau.dao ? cach(mau.dao.moc, iso) : 0; return !!mau.dao && (k === 0 || k % mau.dao.chuKy === 0); }

  // Vòng xe của ngày hôm sau: mỗi bến xoay 1 nấc; đúng kỳ thì 2 bến đổi xe cho nhau, bến dư xe thì xe cuối vòng ở lại đúng chỗ.
  function sangNgay(mau, vong, iso) {
    const v = vong.map(xoay);
    if (!laNgayDao(mau, iso) || !v[0].length || !v[1].length) return v;
    const dai = v[0].length >= v[1].length ? 0 : 1, du = v[dai].length - v[1 - dai].length;
    const o = v[dai].slice(v[dai].length - du), moi = []; moi[dai] = v[1 - dai].concat(o); moi[1 - dai] = v[dai].slice(0, v[dai].length - du);
    return moi;
  }
  const vongCua = (mau, ngay) => { const bd = mau.bd[ngay.lot.length], v = [[], []]; ngay.lot.forEach((l, i) => v[bd[i].b].push({ to: l.to, xe: l.xe })); return v; };
  // Thêm bớt xe: chia lại cho khớp số lốt mỗi bến của biểu đồ, xe cuối vòng dài sang cuối vòng kia.
  function khopBien(mau, vong) {
    const n = vong[0].length + vong[1].length, bd = mau.bd[n];
    if (!bd) return null;
    const c = sucChua(bd), v = vong.map(x => x.slice());
    while (v[0].length > c[0]) v[1].push(v[0].pop());
    while (v[1].length > c[1]) v[0].push(v[1].pop());
    return v;
  }

  // Ai ôm xe ca nào hôm nay: đổi ca mỗi thứ Hai; ai cố định ca thì người kia chạy ca còn lại.
  function chuXe(mau, to, vai, iso, caCua) {
    const t = mau.to[to]; if (!t) return ['', ''];
    const a = t[vai][0] || '', b = t[vai][1] || '', fa = caCua(a), fb = caCua(b);
    if (fa === 'S' || fb === 'C') return [a, b];
    if (fa === 'C' || fb === 'S') return [b, a];
    return Math.abs(tuan(iso, mau.doiCa === 'CN') - tuan(mau.moc, mau.doiCa === 'CN')) % 2 ? [b, a] : [a, b];
  }

  // Chuyến đổi người của 1 lốt (lái xe và tiếp viên có thể đổi ở chuyến khác nhau)
  const chia = (mau, l, b, r) => { const t = mau.nhom && mau.to[l.to]; return t ? Math.min(mau.chia[t.k][r], b.g.length) : b.gc; };
  // Mã ca của chuyến trên bảng tài tuyến 55: S sáng, G gãy, C chiều, SC cả ngày
  const maCa = (mau, l, k) => { const t = mau.nhom && mau.to[l.to]; return t ? { A: 'GC', B: 'SG' }[t.k] ? { A: 'GC', B: 'SG' }[t.k][k] : 'SC' : 'SC'[k]; };

  // Danh sách "phần việc" trong ngày của 1 vai: mỗi phần do 1 người làm. cho = các ô [lốt, ca] của phần đó.
  // kip: S sáng, C chiều, G gãy (2 đầu ngày trên 2 xe), N cả ngày. khoa: giống nhau qua các ngày = cùng 1 chỗ của cùng 1 chủ.
  function viec(mau, lot, r, iso, caCua) {
    if (!mau.nhom) return lot.flatMap((l, i) => chuXe(mau, l.to, r, iso, caCua).map((ms, k) => ({ cho: [[i, k]], chu: ms, kip: 'SC'[k], khoa: l.to + '|' + k, om: (mau.to[l.to] || {})[r] || [] })));
    const o = {}, kq = [], xong = new Set(), n = ((cach(mau.moc, iso) % 3) + 3) % 3; lot.forEach((l, i) => { if (l.to >= 0) o[l.to] = i; });
    mau.nhom.forEach((g, gi) => {
      const a = o[g.xe[0]], b = o[g.xe[1]], cho = r === 'lx' ? [[[b, 0]], [[a, 0], [b, 1]], [[a, 1]]] : [[[b, 0]], [[a, 0], [a, 1]], [[b, 1]]];
      cho.forEach((c, j) => { const co = c.filter(x => x[0] != null), goc = ((j - n) % 3 + 3) % 3; if (co.length) kq.push({ cho: co, chu: g[r][goc] || '', kip: r === 'lx' ? 'SGC'[j] : 'SNC'[j], khoa: gi + '|' + goc, om: g[r], nhom: gi, goc }); });
      [a, b].forEach(i => { if (i != null) xong.add(i); });
    });
    lot.forEach((l, i) => { if (!xong.has(i)) (r === 'lx' ? [[[i, 0], [i, 1]]] : [[[i, 0]], [[i, 1]]]).forEach((c, j) => kq.push({ cho: c, chu: '', kip: r === 'lx' ? 'N' : 'SC'[j], khoa: 'x' + l.to + '|' + j, om: [] })); });
    return kq;
  }
  const can = (mau, r) => viec(mau, mau.goc.lot, r, mau.goc.ngay, () => '').length;   // số người cần 1 ngày
  // 2 phần việc có đè giờ nhau không (1 người không làm được cả hai)
  function deGio(mau, lot, bd, r, x, y) {
    if (!mau.nhom) return x.kip === y.kip;
    const gioO = ([i, k]) => { const g = bd[i].g, c = chia(mau, lot[i], bd[i], r), d = k ? g.slice(c) : g.slice(0, c); return d.length ? [d[0][0], d[d.length - 1][0]] : [0, 0]; };
    return x.cho.some(a => y.cho.some(b => { const p = gioO(a), q = gioO(b); return Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 30; }));
  }

  // Ghép người với chỗ trống, tổng "giá" nhỏ nhất (Hungary). gia[chỗ][người]; trả về chỉ số người của từng chỗ, -1 = không có.
  function ghep(gia, soNguoi) {
    const n = gia.length; if (!n) return [];
    const m = soNguoi + n, X = 1e7, G = (i, j) => j < soNguoi ? gia[i][j] : 1e5;   // cột ảo: để trống chỗ i
    const u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const min = Array(m + 1).fill(Infinity), da = Array(m + 1).fill(false);
      do {
        da[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0;
        for (let j = 1; j <= m; j++) if (!da[j]) {
          const c = Math.min(G(i0 - 1, j - 1), X) - u[i0] - v[j];
          if (c < min[j]) { min[j] = c; way[j] = j0; }
          if (min[j] < d) { d = min[j]; j1 = j; }
        }
        for (let j = 0; j <= m; j++) if (da[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const kq = Array(n).fill(-1);
    for (let j = 1; j <= m; j++) if (p[j] && j <= soNguoi && gia[p[j] - 1][j - 1] < X) kq[p[j] - 1] = j - 1;
    return kq;
  }

  // Số chuyến từng người từ các ngày đã sắp. ds = [{ mau, ngay }]
  function demChuyen(ds) {
    const c = {};
    ds.forEach(x => {
      const bd = x.mau.bd[x.ngay.lot.length]; if (!bd) return;
      x.ngay.lot.forEach((l, i) => VAI.forEach(r => [chia(x.mau, l, bd[i], r), bd[i].g.length - chia(x.mau, l, bd[i], r)].forEach((n, k) => { const p = l[r][k]; if (p) c[p] = (c[p] || 0) + n; })));
    });
    return c;
  }
  const caTrongNgay = (ngay, r) => { const o = {}; if (ngay) ngay.lot.forEach(l => [0, 1].forEach(k => { if (l[r][k]) (o[l[r][k]] = o[l[r][k]] || []).push(k); })); return o; };

  // o = { mau, ngay: 'yyyy-mm-dd', truoc: { ngay, lot } | null, homQua: { lot } | null, nhanSu: [{ ms, chuc, ca }], vang: {ms: mã off},
  //       ban: {ms: tuyến khác đang chạy hôm đó}, chuyen: {ms: số chuyến trong tháng}, vong: vòng xe đã sửa tay (không có thì tự tính) }
  function sap(o) {
    const mau = o.mau, nguoi = {}; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const caCua = ms => (nguoi[ms] || {}).ca || '';
    let v = o.vong;
    if (!v) {
      const goc = o.truoc || mau.goc; v = vongCua(mau, goc);
      for (let d = congNgay(goc.ngay, 1); d <= o.ngay; d = congNgay(d, 1)) v = sangNgay(mau, v, d);
    }
    v = khopBien(mau, v); if (!v) return null;
    const bd = mau.bd[v[0].length + v[1].length], dem = [0, 0];
    const lot = bd.map(l => { const x = v[l.b][dem[l.b]++]; return { to: x.to, xe: x.xe, lx: ['', ''], tv: ['', ''] }; });
    const diDuoc = (ms, r) => ms && nguoi[ms] && nguoi[ms].chuc === CHUC[r] && caCua(ms) !== 'X' && !o.vang[ms] && !(o.ban || {})[ms];
    VAI.forEach(r => {
      const dung = new Set(), trong = [], dat = (v, ms) => v.cho.forEach(([i, k]) => { lot[i][r][k] = ms; });
      viec(mau, lot, r, o.ngay, caCua).forEach(v => { if (diDuoc(v.chu, r) && !dung.has(v.chu)) { dat(v, v.chu); dung.add(v.chu); } else trong.push(v); });
      const lo = o.nhanSu.filter(p => diDuoc(p.ms, r) && !dung.has(p.ms) && !(o.omKhac || {})[p.ms]);   // người ôm xe tuyến khác: không tự lấy làm người lót ở đây
      const qua = caTrongNgay(o.homQua, r), coCa = bd.reduce((a, l) => a + l.g.length, 0) / bd.length / 2, choQua = {};
      if (o.homQua) viec(mau, o.homQua.lot, r, congNgay(o.ngay, -1), caCua).forEach(v => { choQua[v.khoa] = o.homQua.lot[v.cho[0][0]][r][v.cho[0][1]]; });
      const kq = ghep(trong.map(v => lo.map(p => {
        const f = caCua(p.ms); if (f && f !== v.kip) return 1e7;                             // cố định ca khác: không xếp
        const q = qua[p.ms] || [];
        let g = 100 + (o.chuyen[p.ms] || 0) / coCa;                                           // ai ít chuyến trong tháng được chạy trước
        if (!mau.nhom && v.kip === 'S' && q.includes(1)) g += 50;                             // chiều qua chạy ca 2: tránh cho chạy sáng
        if (q.length && !doiCaNgay(mau, o.ngay)) {
          if (!mau.nhom && q.includes(v.cho[0][1])) g -= 0.7;                                 // giữ ca như hôm qua
          if (choQua[v.khoa] === p.ms) g -= 1.5;                                              // chủ xe nghỉ nhiều ngày: vẫn người lót đó
        }
        return g;
      })), lo.length);
      kq.forEach((j, x) => { if (j >= 0) dat(trong[x], lo[j].ms); });
    });
    return { lot };
  }

  // Soát 1 ngày (tự sắp hay sửa tay đều dùng). Trả về lỗi từng ô + danh sách người dư.
  function soat(o, ngay) {
    const nguoi = {}, oLoi = {}, dem = { thieu: { lx: 0, tv: 0 }, hai: [], gap: [], vang: [], ban: [], trungXe: [] }; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const ghi = (i, r, k, m) => { (oLoi[i + r + k] = oLoi[i + r + k] || []).push(m); }, du = {};
    const bd = o.mau.bd[ngay.lot.length], caCua = ms => (nguoi[ms] || {}).ca || ''; dem.can = {};
    VAI.forEach(r => {
      const nay = caTrongNgay(ngay, r), qua = caTrongNgay(o.homQua, r), vs = viec(o.mau, ngay.lot, r, o.ngay, caCua), lam = {};
      dem.can[r] = vs.length;
      vs.forEach(v => new Set(v.cho.map(([i, k]) => ngay.lot[i][r][k])).forEach(ms => { if (ms) (lam[ms] = lam[ms] || []).push(v); }));
      vs.forEach(v => {
        if (v.cho.some(([i, k]) => !ngay.lot[i][r][k])) dem.thieu[r]++;
        v.cho.forEach(([i, k]) => {
          const ms = ngay.lot[i][r][k]; if (!ms) { ghi(i, r, k, 'thieu'); return; }
          const chu = v.om.includes(ms), khac = lam[ms].filter(x => x !== v);
          if (!chu) ghi(i, r, k, 'lot');
          if (khac.length) { ghi(i, r, k, khac.some(x => deGio(o.mau, ngay.lot, bd, r, v, x)) ? 'trung' : 'hai'); if (!dem.hai.includes(ms)) dem.hai.push(ms); }
          if (o.vang[ms]) { ghi(i, r, k, 'vang'); if (!dem.vang.includes(ms)) dem.vang.push(ms); }
          if ((o.ban || {})[ms]) { ghi(i, r, k, 'ban'); if (!dem.ban.includes(ms)) dem.ban.push(ms); }
          if (!o.mau.nhom && k === 0 && (qua[ms] || []).includes(1) && !(chu && doiCaNgay(o.mau, o.ngay))) { ghi(i, r, k, 'gap'); if (!dem.gap.includes(ms)) dem.gap.push(ms); }
        });
      });
      du[r] = o.nhanSu.filter(p => p.chuc === CHUC[r] && p.ca !== 'X' && !nay[p.ms] && !o.vang[p.ms] && !(o.ban || {})[p.ms] && !(o.omKhac || {})[p.ms]).map(p => p.ms);
    });
    const xe = {}; ngay.lot.forEach(l => { if (l.xe) xe[l.xe] = (xe[l.xe] || 0) + 1; }); dem.trungXe = Object.keys(xe).filter(x => xe[x] > 1);
    return { o: oLoi, du, dem };
  }

  return { VAI, CHUC, congNgay, cach, tuan, thuHai, gio, laNgayDao, doiCaNgay, sangNgay, vongCua, khopBien, chuXe, viec, can, chia, maCa, deGio, demChuyen, caTrongNgay, sap, soat };
})();
if (typeof module !== 'undefined') module.exports = SL;
