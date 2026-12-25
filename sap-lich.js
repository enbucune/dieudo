// SẮP LỊCH CHẠY: chia xe + lái xe + tiếp viên cho 1 ngày của 1 tuyến. Chỉ tính toán, không đụng giao diện hay máy chủ.
//
// Từ dùng (chi tiết ở tai-lieu/nghiep-vu.md):
//   lốt  = chuỗi chuyến cố định của 1 xe trong ngày. Biểu đồ mẫu.bd[số xe] = [{ b: bến đầu, g: [[phút, bến], ...], gc: chuyến giao ca }]
//          xếp theo bến rồi theo giờ. Ca 1 = chuyến 0..gc-1, ca 2 = từ gc.
//   tổ   = nhóm ôm xe: mẫu.to[i] = { xe, lx: [sáng, chiều], tv: [sáng, chiều] } theo tuần của ngày mốc. Tổ đi theo xe; xe hư thì tổ sang xe thay.
//   ngày = { lot: [{ to, xe, lx: [ca1, ca2], tv: [ca1, ca2] }] }, cùng thứ tự với biểu đồ. Người ghi bằng mã NV, '' = thiếu.
const SL = (function () {
  const VAI = ['lx', 'tv'], CHUC = { lx: 'LX', tv: 'TV' };
  const utc = iso => { const p = iso.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 864e5; };
  const congNgay = (iso, n) => new Date((utc(iso) + n) * 864e5).toISOString().slice(0, 10);
  const cach = (a, b) => utc(b) - utc(a);
  const tuan = iso => Math.floor((utc(iso) + 3) / 7);           // tuần bắt đầu thứ Hai
  const thuHai = iso => (utc(iso) + 3) % 7 === 0;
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
    return Math.abs(tuan(iso) - tuan(mau.moc)) % 2 ? [b, a] : [a, b];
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
      x.ngay.lot.forEach((l, i) => VAI.forEach(r => [bd[i].gc, bd[i].g.length - bd[i].gc].forEach((n, k) => { const p = l[r][k]; if (p) c[p] = (c[p] || 0) + n; })));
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
      const dung = new Set(), trong = [];
      lot.forEach((l, i) => chuXe(mau, l.to, r, o.ngay, caCua).forEach((ms, k) => {
        if (diDuoc(ms, r) && !dung.has(ms)) { l[r][k] = ms; dung.add(ms); } else trong.push({ i, k, chu: ms });
      }));
      const lo = o.nhanSu.filter(p => diDuoc(p.ms, r) && !dung.has(p.ms));
      const qua = caTrongNgay(o.homQua, r), coCa = bd.reduce((a, l) => a + l.g.length, 0) / bd.length / 2;
      const kq = ghep(trong.map(h => lo.map(p => {
        const f = caCua(p.ms); if (f && f !== 'SC'[h.k]) return 1e7;                         // cố định ca khác: không xếp
        const q = qua[p.ms] || [];
        let g = 100 + (o.chuyen[p.ms] || 0) / coCa;                                           // ai ít chuyến trong tháng được chạy trước
        if (h.k === 0 && q.includes(1)) g += 50;                                              // chiều qua chạy ca 2: tránh cho chạy sáng
        if (q.length && !thuHai(o.ngay)) {
          if (q.includes(h.k)) g -= 0.7;                                                      // giữ ca như hôm qua
          if (o.homQua.lot.some(l => l.to === lot[h.i].to && l[r][h.k] === p.ms)) g -= 1.5;   // chủ xe nghỉ nhiều ngày: vẫn người lót đó
        }
        return g;
      })), lo.length);
      kq.forEach((j, x) => { if (j >= 0) lot[trong[x].i][r][trong[x].k] = lo[j].ms; });
    });
    return { lot };
  }

  // Soát 1 ngày (tự sắp hay sửa tay đều dùng). Trả về lỗi từng ô + danh sách người dư.
  function soat(o, ngay) {
    const nguoi = {}, oLoi = {}, dem = { thieu: { lx: 0, tv: 0 }, hai: [], gap: [], vang: [], ban: [], trungXe: [] }; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const ghi = (i, r, k, m) => { (oLoi[i + r + k] = oLoi[i + r + k] || []).push(m); }, du = {};
    VAI.forEach(r => {
      const nay = caTrongNgay(ngay, r), qua = caTrongNgay(o.homQua, r);
      ngay.lot.forEach((l, i) => [0, 1].forEach(k => {
        const ms = l[r][k]; if (!ms) { dem.thieu[r]++; ghi(i, r, k, 'thieu'); return; }
        const chu = ((o.mau.to[l.to] || {})[r] || []).includes(ms);
        if (!chu) ghi(i, r, k, 'lot');
        if (nay[ms].length > 1) { ghi(i, r, k, nay[ms][0] === nay[ms][1] ? 'trung' : 'hai'); if (!dem.hai.includes(ms)) dem.hai.push(ms); }
        if (o.vang[ms]) { ghi(i, r, k, 'vang'); dem.vang.push(ms); }
        if ((o.ban || {})[ms]) { ghi(i, r, k, 'ban'); dem.ban.push(ms); }
        if (k === 0 && (qua[ms] || []).includes(1) && !(chu && thuHai(o.ngay))) { ghi(i, r, k, 'gap'); dem.gap.push(ms); }
      }));
      du[r] = o.nhanSu.filter(p => p.chuc === CHUC[r] && p.ca !== 'X' && !nay[p.ms] && !o.vang[p.ms] && !(o.ban || {})[p.ms]).map(p => p.ms);
    });
    const xe = {}; ngay.lot.forEach(l => { if (l.xe) xe[l.xe] = (xe[l.xe] || 0) + 1; }); dem.trungXe = Object.keys(xe).filter(x => xe[x] > 1);
    return { o: oLoi, du, dem };
  }

  return { VAI, CHUC, congNgay, cach, tuan, thuHai, gio, laNgayDao, sangNgay, vongCua, khopBien, chuXe, demChuyen, caTrongNgay, sap, soat };
})();
if (typeof module !== 'undefined') module.exports = SL;
