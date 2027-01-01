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
//          Rút / thêm xe giữa ngày: ngày.cx = [[phút, bến, lốt]] ghi rõ từng chuyến do lốt nào chạy (-1 = không có xe); lốt thêm giữa ngày nằm
//          cuối mảng, có them: 1. lot.doi = [{ t, xe }]: từ phút t đổi sang xe khác, người giữ nguyên.
//          ngày.sua = { 'bến_phút': { lx, tv, c } }: người chạy riêng chuyến đó khác với người của cả ca (c = ca 0/1, '' = bỏ trống).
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
  const xoay = (v, n) => { const k = v.length ? (n || 1) % v.length : 0; return v.slice(k).concat(v.slice(0, k)); };   // n nấc; mẫu.buoc: tuyến 55 xoay 2 nấc (nguyên cặp xe)
  // Giờ về bến của 1 chuyến theo lịch chạy trên Citybus: mẫu.chay = { mac: số phút, rieng: { 'bến_phút': số phút } }
  const gioVe = (mau, t, b) => { const c = mau.chay; return c ? t + ((c.rieng || {})[b + '_' + t] || c.mac) : null; };
  const lichChay = (mau, t, b) => { const v = gioVe(mau, t, b); return gio(t) + (v == null ? '' : ' - ' + gio(v)); };

  // Phút tối thiểu từ lúc xe rời bến này tới lúc rời bến kia. 30, 55, 157 lấy theo số ghi trong file của điều độ; tuyến khác lấy khoảng ngắn nhất đang chạy.
  const PHUT = { 30: 50, 55: 45, 157: 55 };
  const khoangNganNhat = bd => Math.min(...bd.map(l => Math.min(...l.g.slice(1).map((x, i) => x[0] - l.g[i][0]))));
  const phutToiThieu = mau => PHUT[mau.so] || Math.min(...Object.values(mau.bd).map(khoangNganNhat));
  // Biểu đồ khi chạy n xe: có sẵn trong bảng tài thì dùng; chưa có thì chia đúng các giờ đó cho n xe, xe nào về bến trước đi trước.
  // a = số xe ở bến 0 khi muốn chia khác mặc định (thêm xe vào đúng bến của nó, 27/12/2026). Cách chia đó mà xe không kịp quay đầu thì trả null.
  function bieuDo(mau, n, a) {
    const nho = nhoBd.get(mau) || nhoBd.set(mau, {}).get(mau), goc = mau.bd[mau.goc.lot.length] || Object.values(mau.bd)[0];
    const macDinh = () => {
      if (mau.bd[n]) return mau.bd[n]; if (n in nho) return nho[n]; if (n < 2 || n > 40) return (nho[n] = null);
      const hai = goc.some(l => l.g.some(c => c[1] === 1)); let tot = null;
      for (let x = hai ? 1 : n; x <= (hai ? n - 1 : n); x++) { const lot = chiaLot(goc, n, x, hai); if (!lot) continue; const k = khoangNganNhat(lot), lech = Math.abs(2 * x - n); if (!tot || k > tot.k || (k === tot.k && lech < tot.lech)) tot = { k, lech, lot }; }
      return (nho[n] = tot && giaoCa(goc, tot.lot));
    };
    const md = macDinh(); if (a == null || !md || md.filter(l => l.b === 0).length === a) return md;
    const kh = n + '|' + a; if (kh in nho) return nho[kh]; const lot = a > 0 && a < n ? chiaLot(goc, n, a, true) : null, kip = lot && lot.every(l => l.g.every((x, i) => !i || x[0] > (gioVe(mau, l.g[i - 1][0], l.g[i - 1][1]) || l.g[i - 1][0] + phutToiThieu(mau) - 1)));
    return (nho[kh] = kip ? giaoCa(goc, lot) : null);
  }
  function chiaLot(goc, n, a, hai) { // chia mọi giờ xuất bến cho n xe, a xe đầu ở bến 0: xe nào về bến trước đi trước
    const cx = goc.flatMap(l => l.g).sort((x, y) => x[0] - y[0] || x[1] - y[1]), lot = Array.from({ length: n }, (_, i) => ({ b: i < a ? 0 : 1, g: [] })), cho = [lot.slice(0, a), lot.slice(a)];
    for (const [t, b] of cx) { const l = cho[b].shift(); if (!l) return null; l.g.push([t, b]); cho[hai ? 1 - b : b].push(l); }
    return lot.some(l => l.g.length < 2) ? null : lot;
  }
  function giaoCa(goc, lot) { // giao ca: gần giữa lốt nhất, tại đúng bến mà các lốt cùng loại vẫn giao
    lot.forEach(l => { const m = goc.find(x => x.b === l.b) || goc[0], ben = m.g[m.gc][1], giua = l.g.length / 2; l.gc = l.g.map((x, i) => i).filter(i => i && l.g[i][1] === ben).sort((x, y) => Math.abs(x - giua) - Math.abs(y - giua) || x - y)[0] || Math.floor(giua); });
    return lot;
  }
  const nhoBd = new WeakMap();
  const lotChinh = ngay => ngay.lot.filter(l => !l.them);
  // Từng lốt của 1 ngày chạy những chuyến nào: [{ b, g, gc, c: { lx, tv } }], c = chuyến đổi người
  function khung(mau, ngay) {
    const n = lotChinh(ngay).length, goc = bieuDo(mau, n, ngay.a) || bieuDo(mau, n); if (!goc) return null;
    const kq = goc.map((l, i) => ({ b: l.b, g: l.g, gc: l.gc, c: { lx: chia(mau, ngay.lot[i], l, 'lx'), tv: chia(mau, ngay.lot[i], l, 'tv') } }));
    if (!ngay.cx) return kq;
    const g = ngay.lot.map(() => []); ngay.cx.forEach(([t, b, i]) => { if (i >= 0 && g[i]) g[i].push([t, b]); });
    return ngay.lot.map((l, i) => {
      if (l.them) { const c = g[i].findIndex(x => x[0] >= 800), k = c < 0 ? g[i].length : c; return { b: g[i].length ? g[i][0][1] : 0, g: g[i], gc: k, c: { lx: k, tv: k } }; }
      const doi = r => { const m = kq[i].g[kq[i].c[r]]; if (!m) return g[i].length; let j = g[i].findIndex(x => x[0] >= m[0] - 10 && x[1] === m[1]); if (j < 0) j = g[i].findIndex(x => x[0] >= m[0]); return j < 0 ? g[i].length : j; };
      const c = { lx: doi('lx'), tv: doi('tv') }; return { b: kq[i].b, g: g[i], gc: c.lx, c };
    });
  }
  // Rút 1 xe hoặc thêm 1 xe từ phút T: giờ xuất bến giữ nguyên, xe nào về bến trước thì đôn lên chạy trước.
  // o = { rut: chỉ số lốt } hoặc { them: { xe, to, b } }. Trả về { ngay, thieu: số chuyến không có xe, tre: số chuyến xe quay đầu quá gấp }
  function don(mau, ngay, T, o) {
    const moi = JSON.parse(JSON.stringify(ngay)), k = khung(mau, ngay), hai = mau.ben.length > 1, toi = phutToiThieu(mau);
    const cu = ngay.cx || k.flatMap((l, i) => l.g.map(([t, b]) => [t, b, i])); cu.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    if (o.rut != null) moi.lot[o.rut].rut = T;
    if (o.them) moi.lot.push({ to: o.them.to == null ? -1 : o.them.to, xe: o.them.xe, lx: ['', ''], tv: ['', ''], them: 1 });
    const xe = moi.lot.map((l, i) => {
      if (l.them && i === moi.lot.length - 1 && o.them) return { b: o.them.b, t: T - toi };
      const g = (k[i] || { g: [] }).g, c = g.filter(x => x[0] < T), s = c[c.length - 1]; if (l.them && !s && g.length) return { b: g[0][1], t: g[0][0] - toi, tu: g[0][0] }; return s ? { b: hai ? 1 - s[1] : s[1], t: s[0] } : g.length ? { b: g[0][1], t: g[0][0] - 1440 } : { b: 0, t: 1e9 };
    });
    let thieu = 0, tre = 0;
    moi.cx = cu.map(([t, b, i]) => {
      if (t < T) return [t, b, i]; let j = -1;
      xe.forEach((x, n) => { if (x.b === b && x.t < t && !(x.tu > t) && !(moi.lot[n].rut <= t) && (j < 0 || x.t < xe[j].t)) j = n; });
      if (j < 0) { thieu++; return [t, b, -1]; }
      if (t - xe[j].t < toi) tre++; xe[j] = { b: hai ? 1 - b : b, t }; return [t, b, j];
    });
    if (moi.sua) { const c0 = {}; cu.forEach(([t, b, i]) => { c0[b + '_' + t] = i; }); moi.cx.forEach(([t, b, i]) => { if (c0[b + '_' + t] !== i) delete moi.sua[b + '_' + t]; }); }
    return { ngay: moi, thieu, tre, toi };
  }
  // Chạm giờ: chuyến sau phải xuất bến SAU giờ về bến của chuyến trước (bằng cũng là chạm). Xét từng xe, và từng người khi người đó đổi xe.
  // Trả về [{ loai: 'xe'|'lx'|'tv', ai, truoc, sau }], truoc/sau = { t, b, i, ve, xe }
  function chamGio(mau, ngay) {
    const k = khung(mau, ngay), xe = {}, ng = {}, kq = []; if (!mau.chay || !k) return kq;
    ngay.lot.forEach((l, i) => k[i].g.forEach(([t, b], j) => {
      const c = { t, b, i, ve: gioVe(mau, t, b), xe: bienSo(l, t) }; if (c.xe) (xe[c.xe] = xe[c.xe] || []).push(c);
      VAI.forEach(r => { const p = nguoiChuyen(ngay, k, i, j, r); if (p) (ng[r + p] = ng[r + p] || []).push(c); });
    }));
    const xet = (ds, loai, ai) => { ds.sort((x, y) => x.t - y.t); ds.forEach((c, n) => { const a = ds[n - 1]; if (a && c.t <= a.ve && (loai === 'xe' || a.xe !== c.xe)) kq.push({ loai, ai, truoc: a, sau: c }); else if (a && loai === 'xe' && mau.ben.length > 1 && a.b === c.b) kq.push({ loai: 'ben', ai, truoc: a, sau: c }); }); };   // ben: xe vừa rời bến này lại xuất phát từ chính bến này
    Object.keys(xe).forEach(x => xet(xe[x], 'xe', x)); Object.keys(ng).forEach(x => xet(ng[x], x.slice(0, 2), x.slice(2)));
    return kq.sort((x, y) => x.sau.t - y.sau.t);
  }
  const quayGap = (mau, k) => { if (mau.chay) return k.reduce((a, l) => a + l.g.slice(1).filter((x, i) => x[0] <= gioVe(mau, l.g[i][0], l.g[i][1])).length, 0); const m = phutToiThieu(mau); return k.reduce((a, l) => a + l.g.slice(1).filter((x, i) => x[0] - l.g[i][0] < m).length, 0); };
  const dsDoi = l => !l.doi ? [] : Array.isArray(l.doi) ? l.doi : [l.doi];
  const bienSo = (l, t) => dsDoi(l).reduce((xe, d) => t >= d.t ? d.xe : xe, l.xe);
  const xeCuoi = l => bienSo(l, 1e9);
  // Người chạy chuyến thứ j của lốt i (k = khung của ngày)
  const nguoiChuyen = (ngay, k, i, j, r) => { const [t, b] = k[i].g[j], s = ngay.sua && ngay.sua[b + '_' + t]; return s && s[r] != null ? s[r] : ngay.lot[i][r][j >= k[i].c[r] ? 1 : 0]; };

  function laNgayDao(mau, iso) { const k = mau.dao ? cach(mau.dao.moc, iso) : 0; return !!mau.dao && (k === 0 || k % mau.dao.chuKy === 0); }

  // Vòng xe của ngày hôm sau: mỗi bến xoay 1 nấc; đúng kỳ thì 2 bến đổi xe cho nhau, bến dư xe thì xe cuối vòng ở lại đúng chỗ.
  function sangNgay(mau, vong, iso) {
    const v = vong.map(x => xoay(x, mau.buoc));
    if (!laNgayDao(mau, iso) || !v[0].length || !v[1].length) return v;
    return doiBen(v);
  }
  function doiBen(v) {
    const dai = v[0].length >= v[1].length ? 0 : 1, du = v[dai].length - v[1 - dai].length;
    const o = v[dai].slice(v[dai].length - du), moi = []; moi[dai] = v[1 - dai].concat(o); moi[1 - dai] = v[dai].slice(0, v[dai].length - du);
    return moi;
  }
  // Xoay tay: huong 1 = tới 1 nấc như sang ngày mai, -1 = lùi, 0 = đảo đầu bến. ben null = cả hai bến. Người đi theo xe.
  // Xe nào xoay hết vòng (lốt đầu về lốt cuối, hoặc lùi ngược lại) thì 2 người ôm xe đổi ca cho nhau, như khi sang ngày mai. coDinh(mã NV) = người cố định ca: không đổi.
  function xoayTay(mau, ngay, huong, ben, coDinh) {
    const doiCa = l => { if (mau.nhom || l.to < 0) return l; const m = Object.assign({}, l); VAI.forEach(r => { const [a, b] = l[r]; if (!(coDinh && mau.to[l.to][r].concat(a, b).some(p => p && coDinh(p)))) m[r] = [b, a]; }); return m; };
    const bd = bieuDo(mau, ngay.lot.length, ngay.a) || bieuDo(mau, ngay.lot.length); let v = [[], []]; ngay.lot.forEach((l, i) => { const m = Object.assign({}, l); delete m.doi; v[bd[i].b].push(m); });   // xe đổi giữa ngày: giờ đổi là của lốt cũ, sang lốt khác thì sai nên bỏ (web hỏi trước khi xoay)
    v = huong === 0 ? doiBen(v) : v.map((x, b) => { if (ben != null && b !== ben || x.length < 2) return x; const n = (mau.buoc || 1) % x.length; return xoay(x.map((l, i) => (huong > 0 ? i < n : i >= x.length - n) ? doiCa(l) : l), huong > 0 ? n : x.length - n); });
    const dem = [0, 0], moi = { lot: bd.map(l => v[l.b][dem[l.b]++]) }; if (ngay.a != null) moi.a = ngay.a; return moi;
  }
  // Xe của từng lốt ngày mai. Xe từ ngoài vào thay thì giữ luôn lốt của xe bị thay; 2 xe đang chạy đổi cho nhau giữa ngày thì mai về như cũ. Xét từng lần đổi theo giờ.
  function vongCua(mau, ngay) {
    const lot = lotChinh(ngay), bd = bieuDo(mau, lot.length, ngay.a) || bieuDo(mau, lot.length), v = [[], []], nha = lot.map(l => l.xe);
    lot.flatMap((l, i) => { let tu = l.xe; return dsDoi(l).map(d => { const x = { t: d.t, i, tu, xe: d.xe }; tu = d.xe; return x; }); }).sort((a, b) => a.t - b.t).forEach(x => { if (!x.xe || nha.includes(x.xe)) return; const j = nha[x.i] === x.tu ? x.i : nha.indexOf(x.tu); nha[j < 0 ? x.i : j] = x.xe; });
    lot.forEach((l, i) => v[bd[i].b].push({ to: l.to, xe: nha[i] })); return v;
  }
  // Thêm bớt xe: xe nào ở yên bến đó nếu giờ chạy cho phép. Không kịp giờ mới chia lại theo biểu đồ, xe cuối vòng dài sang cuối vòng kia.
  function khopBien(mau, vong) {
    const n = vong[0].length + vong[1].length, bd = bieuDo(mau, n);
    if (!bd) return null; if (bieuDo(mau, n, vong[0].length)) return vong.map(x => x.slice());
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
  const chia = (mau, l, b, r) => { if (b.c) return b.c[r]; const t = mau.nhom && mau.to[l.to]; return t ? Math.min(mau.chia[t.k][r], b.g.length) : b.gc; };
  // Mã ca của chuyến trên bảng tài tuyến 55: S sáng, G gãy, C chiều, SC cả ngày
  const maCa = (mau, l, k) => { const t = mau.nhom && mau.to[l.to]; return t ? { A: 'GC', B: 'SG' }[t.k] ? { A: 'GC', B: 'SG' }[t.k][k] : 'SC' : 'SC'[k]; };

  // Danh sách "phần việc" trong ngày của 1 vai: mỗi phần do 1 người làm. cho = các ô [lốt, ca] của phần đó.
  // om = người ôm xe của phần đó; null = vai này không ôm xe (tiếp viên tuyến 2 xe 3 lái).
  // kip: S sáng, C chiều, G gãy (2 đầu ngày trên 2 xe), N cả ngày. khoa: giống nhau qua các ngày = cùng 1 chỗ của cùng 1 chủ.
  function viec(mau, ngay, r, iso, caCua) {
    const v = viecDu(mau, ngay.lot, r, iso, caCua); if (!ngay.cx) return v;
    const k = khung(mau, ngay), co = ([i, c]) => c ? k[i].g.length > k[i].c[r] : k[i].c[r] > 0;   // xe rút giữa ngày: ca nào không còn chuyến thì không cần người
    return v.map(x => Object.assign(x, { cho: x.cho.filter(co) })).filter(x => x.cho.length);
  }
  function viecDu(mau, lot, r, iso, caCua) {
    if (!mau.nhom) return lot.flatMap((l, i) => chuXe(mau, l.to, r, iso, caCua).map((ms, k) => ({ cho: [[i, k]], chu: ms, kip: 'SC'[k], khoa: l.to + '|' + k, om: (mau.to[l.to] || {})[r] || [] })));
    const o = {}, kq = [], xong = new Set(), n = ((cach(mau.moc, iso) % 3) + 3) % 3; lot.forEach((l, i) => { if (l.to >= 0) o[l.to] = i; });
    mau.nhom.forEach((g, gi) => {
      const a = o[g.xe[0]], b = o[g.xe[1]], cho = r === 'lx' ? [[[b, 0]], [[a, 0], [b, 1]], [[a, 1]]] : [[[b, 0]], [[a, 0], [a, 1]], [[b, 1]]];
      cho.forEach((c, j) => { const co = c.filter(x => x[0] != null), goc = ((j - n) % 3 + 3) % 3; if (co.length) kq.push({ cho: co, chu: r === 'lx' ? g.lx[goc] || '' : '', kip: r === 'lx' ? 'SGC'[j] : 'SNC'[j], khoa: gi + '|' + goc, om: r === 'lx' ? g.lx : null, nhom: gi, goc }); });
      [a, b].forEach(i => { if (i != null) xong.add(i); });
    });
    lot.forEach((l, i) => { if (!xong.has(i)) (r === 'lx' ? [[[i, 0], [i, 1]]] : [[[i, 0]], [[i, 1]]]).forEach((c, j) => kq.push({ cho: c, chu: '', kip: r === 'lx' ? 'N' : 'SC'[j], khoa: 'x' + l.to + '|' + j, om: r === 'lx' ? [] : null })); });
    return kq;
  }
  const can = (mau, r) => viec(mau, mau.goc, r, mau.goc.ngay, () => '').length;   // số người cần 1 ngày
  // 2 phần việc có đè giờ nhau không (1 người không làm được cả hai)
  function deGio(mau, lot, bd, r, x, y) { // bd = khung(mau, ngay)
    if (!mau.nhom) return x.kip === y.kip;
    const gioO = ([i, k]) => { const g = bd[i].g, c = chia(mau, lot[i], bd[i], r), d = k ? g.slice(c) : g.slice(0, c); return d.length ? [d[0][0], d[d.length - 1][0]] : [0, 0]; };
    return x.cho.some(a => y.cho.some(b => { const p = gioO(a), q = gioO(b); return Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 30; }));
  }

  // 1 người làm 2 phần việc trên 2 xe khác nhau: xe trước chưa về bến mà xe sau đã xuất phát
  function vuongXe(mau, bd, r, x, y) {
    const gioO = ([i, k]) => { const g = k ? bd[i].g.slice(bd[i].c[r]) : bd[i].g.slice(0, bd[i].c[r]), z = g[g.length - 1]; return z && [g[0][0], gioVe(mau, z[0], z[1]) || z[0] + phutToiThieu(mau)]; };
    return x.cho.some(a => y.cho.some(b => { if (a[0] === b[0]) return false; const p = gioO(a), q = gioO(b); return !!p && !!q && Math.max(p[0], q[0]) <= Math.min(p[1], q[1]); }));
  }

  // Ghép người với chỗ trống, tổng "giá" nhỏ nhất (Hungary). gia[chỗ][người]; trả về chỉ số người của từng chỗ, -1 = không có.
  function ghep(gia, soNguoi, bot) { // bot[i] = bớt giá khi để trống chỗ i (chỗ nào nên trống trước)
    const n = gia.length; if (!n) return [];
    const m = soNguoi + n, X = 1e7, G = (i, j) => j < soNguoi ? gia[i][j] : 1e5 - (bot ? bot[i] : 0);   // cột ảo: để trống chỗ i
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
      const bd = khung(x.mau, x.ngay); if (!bd) return;
      x.ngay.lot.forEach((l, i) => VAI.forEach(r => bd[i].g.forEach((_, j) => { const p = nguoiChuyen(x.ngay, bd, i, j, r); if (p) c[p] = (c[p] || 0) + 1; })));
    });
    return c;
  }
  const caTrongNgay = (ngay, r) => { const o = {}; if (ngay) ngay.lot.forEach(l => [0, 1].forEach(k => { if (l[r][k]) (o[l[r][k]] = o[l[r][k]] || []).push(k); })); if (ngay && ngay.sua) Object.values(ngay.sua).forEach(e => { if (e[r]) { const x = o[e[r]] = o[e[r]] || []; if (!x.includes(e.c)) x.push(e.c); } }); return o; };

  // Ai thật sự có chuyến, ở ca nào, tính cả chuyến đổi riêng: { mã NV: [0|1] }
  const caThuc = (ngay, k, r) => { const o = {}; ngay.lot.forEach((l, i) => k[i].g.forEach((_, j) => { const p = nguoiChuyen(ngay, k, i, j, r), c = j >= k[i].c[r] ? 1 : 0; if (p && !(o[p] = o[p] || []).includes(c)) o[p].push(c); })); return o; };

  // ---- Chọn người ----
  // Sắp cả tuyến 1 lượt mỗi ngày: chọn cách xếp có tổng "giá" nhỏ nhất. Giá tính bằng ca: 1 = chênh 1 ca công.
  //   công      người nhiều chuyến trong tháng thì đắt, người ít thì rẻ; lốt nhiều chuyến ưu tiên người ít công
  //   ôm xe     người ôm xe chạy xe mình là rẻ nhất; chỉ khi đã dư công quá GIA.lot ca so với người lót thì mới cho nghỉ, đưa người lót lên
  //             tuyến 2 xe 3 lái: tài ôm xe chỉ chạy cặp xe của mình (GIA.omCung), tài lót off đi thay khi họ nghỉ; tiếp viên không ôm xe, ai đi xe nào cũng được
  //   đầu bến   ai cũng bắt đầu ca ở bến của mình (đo 01-26/12/2026 tuyến 55: 99%). Người lót có ghi bến thì linh hoạt hơn, không ghi bến thì bến nào cũng được
  //   lật ca    về tối rồi sáng sớm đi lại: rất đắt, nghỉ càng ít giờ càng đắt
  //   đổi ca    người ôm xe: xe xoay hết 1 vòng thì 2 người đổi ca (caVong), sai ca của vòng thì đắt (GIA.saiVong). Ngày đổi, web ưu tiên cho người đang ca chiều nghỉ.
  //             người lót: chạy 1 ca đủ GIA.tuan ngày thì tới lượt đổi, càng trễ càng đắt
  //   nghỉ      sáng qua chiều không cần nghỉ ở giữa, nên ngày nghỉ dành cho người đang chạy chiều để hôm sau lên sáng
  //   liền ngày chạy quá GIA.lien ngày không nghỉ thì đắt dần
  const GIA = { lot: 2.5, xeKhac: 6, nghi: 660, moiGio: 6, tuan: 4, tre: 0.5, treMax: 4, som: 1.5, giuSang: 1.6, haiCa: 8, giuCho: 14, maiNghi: 3, lien: 6, lienThem: 6, tran: 6, omCung: 60, vuong: 200, khacXe: 500, saiVong: 15, saiBen: 30, saiBenLot: 6 };
  const NGHI_IT = 600;   // nghỉ dưới 10 tiếng giữa 2 ca = lật ca
  // Giờ đi sớm nhất và về muộn nhất của từng người trong 1 ngày: { mã NV: [đi, về, số chuyến] }
  function gioNguoi(mau, ngay, r) {
    const k = ngay && khung(mau, ngay), o = {}; if (!k) return o;
    ngay.lot.forEach((l, i) => k[i].g.forEach(([t, b], j) => { const p = nguoiChuyen(ngay, k, i, j, r); if (!p) return; const v = gioVe(mau, t, b) || t + phutToiThieu(mau), x = o[p] = o[p] || [t, v, 0]; x[0] = Math.min(x[0], t); x[1] = Math.max(x[1], v); x[2]++; }));
    return o;
  }
  // Giờ chạy hôm trước của từng người: số thật trên Citybus (o.gioQua) nếu có, không thì theo lịch
  const gioHomQua = (o, r) => o.gioQua || gioNguoi(o.mau, o.homQua, r);
  const gioViec = (bd, r, v) => { let a = 1e9, z = 0, n = 0, b = null; v.cho.forEach(([i, k]) => { const g = k ? bd[i].g.slice(bd[i].c[r]) : bd[i].g.slice(0, bd[i].c[r]); n += g.length; if (g.length) { if (g[0][0] < a) b = g[0][1]; a = Math.min(a, g[0][0]); z = Math.max(z, g[g.length - 1][0]); } }); return { di: a, cuoi: z, n, b }; };
  // Đang chạy ca nào, được mấy ngày rồi. lichSu = [{ ngay, lot, ... }] mới nhất trước; trước đó thì coi như đổi ca đúng thứ của tuyến.
  function caDangChay(mau, lichSu, r, iso) {
    const o = {}; if (mau.nhom) return o; const xong = {};
    (lichSu || []).forEach(x => { const c = x.ca || caTrongNgay(x, r); for (const p in c) { if (xong[p]) continue; const k = c[p].length > 1 ? null : c[p][0]; if (!o[p]) { if (k == null) continue; o[p] = { k, tu: x.ngay }; } else if (k != null && k !== o[p].k) xong[p] = 1; else o[p].tu = x.ngay; } });
    const cuoi = lichSu && lichSu.length ? lichSu[lichSu.length - 1].ngay : iso;
    for (const p in o) { let tu = o[p].tu; if (!xong[p] && cach(cuoi, tu) < 3) for (let n = 0; n < 7 && !doiCaNgay(mau, tu); n++) tu = congNgay(tu, -1); o[p].n = cach(tu, iso); }
    return o;
  }
  // Anh chốt 01/01/2027: xe xoay hết 1 vòng (chạy xong lốt đầu, về lốt cuối) thì 2 người ôm xe đổi ca cho nhau, để không ai ôm mãi giờ xấu.
  // Trả về { mã NV: ca hôm nay (0|1) } của người ôm xe. Nhìn vòng vừa xong: đi ca nào nhiều hơn thì vòng này đi ca kia, nên nghỉ, chạy thay, sửa tay vài ngày không làm lệch vòng.
  // Ai cố định ca thì người kia chạy ca còn lại. Tuyến 2 xe 3 lái (55) đã xoay sáng → gãy → chiều mỗi ngày nên không dùng.
  const VONG_TU = '2027-01-02';   // chỉ tính các vòng xe hết từ ngày này, để hôm đầu không dồn nhiều cặp đổi ca cùng lúc
  function caVong(mau, lichSu, ngay, r, caCua) {
    const kq = {}, ls = lichSu || []; if (mau.nhom) return kq;
    const ca = ls.map(x => x.ca || caTrongNgay(x, r)), cho = [ngay].concat(ls).map(n => { const k = n.lot && khung(mau, n), dem = [0, 0], o = {}; if (k) n.lot.forEach((l, i) => { if (l.them) return; const p = dem[k[i].b]++; if (l.to >= 0) o[l.to] = p; }); return o; });   // cho[0] = hôm nay: mỗi tổ đang ở chỗ thứ mấy trong vòng
    mau.to.forEach((t, to) => {
      const [a, b] = [t[r][0] || '', t[r][1] || ''], fa = caCua(a), fb = caCua(b); if (cho[0][to] == null) return;
      if (fa === 'S' || fa === 'C' || fb === 'S' || fb === 'C') { if (fa !== 'S' && fa !== 'C' && a) kq[a] = fb === 'S' ? 1 : 0; if (fb !== 'S' && fb !== 'C' && b) kq[b] = fa === 'S' ? 1 : 0; return; }
      const hetVong = n => { if (cho[n][to] == null) return false; let m = n + 1; while (m < cho.length && cho[m][to] == null) m++; return m < cho.length && cho[n][to] > cho[m][to]; }, diem = i => { const mot = p => p && ca[i][p] && ca[i][p].length === 1 ? (ca[i][p][0] ? -1 : 1) : 0; return mot(a) - mot(b); };   // điểm > 0: a đi ca 1
      let w = 0; while (w < cho.length && !hetVong(w)) w++; if (w < cho.length && (ls[w] || {}).ngay && congNgay(ls[w].ngay, 1) < VONG_TU) w = cho.length;
      let tong = 0; if (w < cho.length) { tong = diem(w); for (let i = w + 1; i < ca.length && !hetVong(i); i++) tong += diem(i); }
      let k = tong ? (tong > 0 ? 1 : 0) : null; if (k == null) { const i = ca.findIndex((_, n) => diem(n)); if (i < 0) return; k = diem(i) > 0 ? 0 : 1; }   // chưa biết vòng trước: giữ ca đang chạy
      if (a) kq[a] = k; if (b) kq[b] = 1 - k;
    });
    return kq;
  }
  // Hàm giá của 1 vai trong 1 ngày: (phần việc, người) => giá
  function lapGia(o, ngay, r, vs) {
    const mau = o.mau, bd = khung(mau, ngay), nguoi = {}; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const coCa = bd.reduce((a, l) => a + l.g.length, 0) / (mau.nhom ? vs.length : bd.length * 2), qua = gioHomQua(o, r), dang = caDangChay(mau, o.lichSu, r, o.ngay), vong = o.boVong || o.giu ? {} : caVong(mau, o.lichSu, ngay, r, ms => (nguoi[ms] || {}).ca || ''), lien = o.lien || {}, chuyen = o.chuyen || {};
    const ds = o.nhanSu.filter(p => p.chuc === CHUC[r] && p.ca !== 'X' && !p.tc).map(p => chuyen[p.ms] || 0).sort((a, b) => a - b), giua = ds.length ? ds[ds.length >> 1] : 0;
    const cua = {}; viec(mau, ngay, r, o.ngay, ms => (nguoi[ms] || {}).ca || '').forEach(v => (v.om || []).forEach(p => { if (p) cua[p] = (cua[p] || []).concat(v.khoa); }));
    const choQua = {}; if (o.homQua) viec(mau, o.homQua, r, congNgay(o.ngay, -1), ms => (nguoi[ms] || {}).ca || '').forEach(v => { choQua[v.khoa] = o.homQua.lot[v.cho[0][0]][r][v.cho[0][1]]; });
    const gv = new Map(vs.map(v => [v, gioViec(bd, r, v)])), oCu = (v, ms) => o.giu && v.cho.every(([i, k]) => o.giu.lot[i] && o.giu.lot[i][r][k] === ms);
    return (v, ms) => {
      const f = (nguoi[ms] || {}).ca, w = gv.get(v); if (f && f !== v.kip) return 1e7;                    // cố định ca khác: không xếp
      let g = 50 + Math.max(-GIA.tran, Math.min(GIA.tran, ((chuyen[ms] || 0) - giua) / coCa)) * (w.n / coCa);
      if (!v.om) ; else if (v.om.includes(ms)) { if (mau.nhom && v.chu !== ms) g += GIA.xeKhac / 2; } else g += !cua[ms] ? GIA.lot : mau.nhom ? GIA.omCung : GIA.xeKhac;
      const ben = (nguoi[ms] || {}).ben; if (ben != null && ben !== w.b && !(v.om && v.om.includes(ms))) g += nguoi[ms].lot ? GIA.saiBenLot : GIA.saiBen;   // người ôm xe thì đi theo xe
      if (qua[ms]) g += Math.max(0, GIA.nghi - (w.di + 1440 - qua[ms][1])) / 60 * GIA.moiGio * (!mau.nhom && qua[ms][1] - qua[ms][0] > 840 ? 1.5 : 1);   // lật ca, càng tránh nếu hôm qua chạy 2 ca
      const d = dang[ms], k = v.cho[0][1]; if (vong[ms] != null && !f) { if (k !== vong[ms]) g += GIA.saiVong; } else if (d && !f) { if (k === d.k) { if (d.n > GIA.tuan) g += Math.min(GIA.treMax, (d.n - GIA.tuan) * GIA.tre); } else if (d.n < GIA.tuan) g += (GIA.tuan - d.n) * GIA.som; }
      if (d && d.k === 0) g -= GIA.giuSang;                                                                 // ngày nghỉ quý: dành cho người đang chạy chiều sắp lên sáng, sáng qua chiều thì đi thẳng
      if (o.vangMai && o.vangMai[ms]) g += w.cuoi >= 1080 ? -GIA.maiNghi : GIA.maiNghi;                       // mai đã xin nghỉ: tối nay chạy muộn là hợp nhất, ngày kia lên sáng không bị lật ca
      if ((lien[ms] || 0) >= GIA.lien) g += GIA.lienThem * (lien[ms] - GIA.lien + 1);
      if (choQua[v.khoa] === ms) g -= 0.6;                                                                  // đang chạy xe đó thì giữ
      if (oCu(v, ms)) g -= GIA.giuCho;                                                                       // thay người bận: ai đang có chỗ thì giữ chỗ
      return g;
    };
  }

  // o = { mau, ngay: 'yyyy-mm-dd', truoc: { ngay, lot } | null, homQua: { lot } | null, nhanSu: [{ ms, chuc, ca, ben: đầu bến của người đó (số thứ tự trong mau.ben, null = không ghi), lot: người lót }], vang: {ms: mã off},
  //       ban: {ms: tuyến khác đang chạy hôm đó}, chuyen: {ms: số chuyến trong tháng}, lien: {ms: số ngày đã chạy liền tới hôm qua},
  //       lichSu: [các ngày trước, mới nhất trước; ca: { mã NV: [0|1] } nếu biết ca chạy thật], gioQua: { mã NV: [đi, về, số chuyến] } thật của hôm trước, vangMai: { mã NV: mã off của ngày hôm sau }, soXe: số xe phải chạy của tháng, duPhong: [biển số đang rảnh], vong: vòng xe đã sửa tay (không có thì tự tính) }
  function sap(o) {
    const mau = o.mau; let v = o.vong;
    if (!v) {
      const goc = o.truoc || mau.goc; v = vongCua(mau, goc);
      for (let d = congNgay(goc.ngay, 1); d <= o.ngay; d = congNgay(d, 1)) v = sangNgay(mau, v, d);
    }
    if (!o.vong && o.soXe) v = duXe(mau, v, o.soXe, o.duPhong || [], o.benXe || {});
    v = khopBien(mau, v); if (!v) return null;
    const so = v[0].length + v[1].length, bd = bieuDo(mau, so, v[0].length) || bieuDo(mau, so), dem = [0, 0], chia = v[0].length === sucChua(bieuDo(mau, so))[0] ? {} : { a: v[0].length };
    return lap(o, Object.assign(chia, { lot: bd.map(l => { const x = v[l.b][dem[l.b]++]; return { to: x.to, xe: x.xe, lx: ['', ''], tv: ['', ''] }; }) }));
  }
  // Tháng chạy bao nhiêu xe thì ngày nào cũng đủ bấy nhiêu. Dư: bớt xe không có người ôm trước, rồi xe cuối vòng dài.
  // Thiếu: đưa xe dự phòng vào (cho tổ đang không có xe trước), hết xe dự phòng thì xe của chính tổ đó; không còn xe nào thì để trống biển số, người vẫn xếp đủ.
  function duXe(mau, vong, n, duPhong, benXe) { // benXe: { biển số: đầu bến của xe }, xe dự phòng vào đúng bến của nó nếu kịp giờ
    const v = vong.map(x => x.slice()), tong = () => v[0].length + v[1].length; if (!bieuDo(mau, n)) return v;
    while (tong() > n) { let b = v[0].length >= v[1].length ? 0 : 1, i = v[b].map(x => x.to).lastIndexOf(-1); if (i < 0 && v[1 - b].some(x => x.to < 0)) { b = 1 - b; i = v[b].map(x => x.to).lastIndexOf(-1); } v[b].splice(i < 0 ? v[b].length - 1 : i, 1); }
    const co = new Set(v.flat().map(x => x.xe)), ranh = mau.to.map((_, i) => i).filter(i => !v.flat().some(x => x.to === i)), cuaTo = new Set(mau.to.map(x => x.xe)), dp = duPhong.filter(x => !co.has(x)).sort((a, b) => cuaTo.has(a) - cuaTo.has(b));
    while (tong() < n) { const to = ranh.length ? ranh.shift() : -1, xe = dp.shift() || '', b = (benXe || {})[xe]; v[b != null && bieuDo(mau, tong() + 1, v[0].length + (b === 0 ? 1 : 0)) ? b : v[1].length && v[1].length < v[0].length ? 1 : 0].push({ to, xe }); }
    return v;
  }
  const diDuoc = (o, nguoi, ms, r) => ms && nguoi[ms] && nguoi[ms].chuc === CHUC[r] && nguoi[ms].ca !== 'X' && !o.vang[ms] && !(o.ban || {})[ms];
  // Lấp các chỗ đang trống bằng người chưa có việc, không đụng chỗ đã có người. Người tăng cường (tc) không tự lấy, để điều độ quyết.
  function lap(o, ngay) {
    VAI.forEach(r => {
      const lay = () => ngay.lot.map(l => l[r].slice()), dat = a => ngay.lot.forEach((l, i) => { l[r] = a[i].slice(); }), trong = () => ngay.lot.reduce((s, l) => s + l[r].filter(x => !x).length, 0), cu = lay(); lapVai(o, ngay, r);
      const con = trong(); if (!con || o.mau.nhom) return; const a = lay(); dat(cu); lapVai(Object.assign({}, o, { boVong: 1 }), ngay, r); if (trong() >= con) dat(a);   // đổi ca theo vòng mà làm hụt người thì hôm đó chưa đổi, hôm sau đổi
    });
    return ngay;
  }
  function lapVai(o, ngay, r) {
    const mau = o.mau, nguoi = {}, lot = ngay.lot; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const nay = caTrongNgay(ngay, r), trong = viec(mau, ngay, r, o.ngay, ms => (nguoi[ms] || {}).ca || '').filter(v => v.cho.every(([i, k]) => !lot[i][r][k])); if (!trong.length) return;
    const lo = o.nhanSu.filter(p => !p.tc && diDuoc(o, nguoi, p.ms, r) && !nay[p.ms] && !(o.omKhac || {})[p.ms]);   // người ôm xe tuyến khác: không tự lấy
    const gia = lapGia(o, ngay, r, trong), kq = ghep(trong.map(v => lo.map(p => gia(v, p.ms))), lo.length, trong.map(v => v.kip === 'G' ? 300 : v.kip === 'C' ? 60 : 0));   // thiếu người thì để trống ca gãy, ca chiều trước: người chạy sáng làm luôn tới chiều được, còn ca sáng trống thì phải bắt người vừa về tối đi. Tuyến 2 xe 3 lái: thà cho tài ôm qua cặp xe khác còn hơn để 1 cặp trống 2 người
    kq.forEach((j, x) => { if (j >= 0) trong[x].cho.forEach(([i, k]) => { lot[i][r][k] = lo[j].ms; }); });
    // Xe vẫn phải chạy đủ nên hết người rảnh thì có người chạy 2 ca: ít chuyến trước, không trùng giờ, không lấy người đã phải lật ca sáng nay
    const con = trong.filter((_, x) => kq[x] < 0); if (!con.length) return;
    const caCua = ms => (nguoi[ms] || {}).ca || '', vs = viec(mau, ngay, r, o.ngay, caCua), bd = khung(mau, ngay), qua = gioHomQua(o, r), lam = {}, met = (ms, v) => qua[ms] && gioViec(bd, r, v).di + 1440 - qua[ms][1] < NGHI_IT;
    vs.forEach(v => { const p = lot[v.cho[0][0]][r][v.cho[0][1]]; if (p) (lam[p] = lam[p] || []).push(v); });
    const co = o.nhanSu.filter(p => !p.tc && diDuoc(o, nguoi, p.ms, r) && !caCua(p.ms) && lam[p.ms] && lam[p.ms].length === 1 && !met(p.ms, lam[p.ms][0])), gia2 = lapGia(o, ngay, r, vs);
    // Anh chốt 01/01/2027: không xếp 1 người đi 2 xe. Người chạy 2 ca ở nguyên 1 xe cả ngày: hoặc người ca kia của chính xe đang thiếu làm luôn,
    // hoặc người xe khác ở lại xe mình làm luôn, người ca sau của xe đó sang lấp chỗ thiếu. Không còn cách nào mới cho sang xe khác (GIA.khacXe).
    const cungXe = (a, b) => a.cho.every(([i]) => b.cho.some(([j]) => j === i)), ngoi = v => lot[v.cho[0][0]][r][v.cho[0][1]], xep = (v, ms) => v.cho.forEach(([i, k]) => { lot[i][r][k] = ms; });
    let cho = con.map(v => vs.find(w => w.cho[0][0] === v.cho[0][0] && w.cho[0][1] === v.cho[0][1]));
    const cach = (v, p) => { // { g: giá, u: ca người đó làm thêm trên xe mình, y: người nhường ca u để sang v }
      const w = lam[p][0]; if (lam[p].length > 1) return null;
      if (cungXe(v, w)) return deGio(mau, lot, bd, r, v, w) || met(p, v) ? null : { g: gia2(v, p) + GIA.haiCa };
      const u = vs.find(x => x !== w && x.kip === v.kip && cungXe(x, w)), y = u && ngoi(u);
      if (y && y !== p && !nay[y] && lam[y].length === 1 && !(nguoi[y] || {}).tc && !(o.omKhac || {})[y] && diDuoc(o, nguoi, y, r) && !deGio(mau, lot, bd, r, u, w) && !met(p, u) && (met(y, u) || !met(y, v)) && gia2(u, y) < 1e6) return { g: gia2(u, p) + GIA.haiCa + gia2(v, y) - gia2(u, y), u, y };
      return deGio(mau, lot, bd, r, v, w) || met(p, v) ? null : { g: gia2(v, p) + GIA.haiCa + GIA.khacXe + (vuongXe(mau, bd, r, v, w) ? GIA.vuong : 0) };
    };
    while (cho.length) {
      let tot = null; cho.forEach(v => co.forEach(({ ms }) => { const c = cach(v, ms); if (c && c.g < 1e6 && (!tot || c.g < tot.g)) tot = Object.assign(c, { v, ms }); })); if (!tot) break;
      if (tot.u) { xep(tot.v, tot.y); xep(tot.u, tot.ms); lam[tot.y] = [tot.v]; lam[tot.ms].push(tot.u); } else { xep(tot.v, tot.ms); lam[tot.ms].push(tot.v); }
      cho = cho.filter(v => v !== tot.v);
    }
    cho.forEach(v => { if (v.kip === 'G') v.cho.forEach(([i, k]) => { lot[i][r][k] = lot[i][r][1 - k]; }); });   // ca gãy không có người: 2 lái còn lại của cặp xe chạy xe mình cả ngày
  }

  // Có người báo bận sau khi đã chốt lịch: xe giữ nguyên, thay người bận, ai không liên quan thì giữ chỗ, chỉ dời khi không dời thì thiếu người
  // hoặc có người lật ca. Người mượn tuyến khác, người điều độ tự xếp ngoài danh sách thì không đụng.
  function thayNguoi(o, ngay) {
    const m = JSON.parse(JSON.stringify(ngay)), nguoi = {}; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const nghi = p => !!o.vang[p], sapDuoc = (p, r) => !(nguoi[p] || {}).tc && !(o.omKhac || {})[p] && diDuoc(o, nguoi, p, r);
    VAI.forEach(r => { if (ngay.lot.every(l => l[r].every(p => !p || !nghi(p)))) return;   // vai này không ai bận: để yên, kể cả chỗ điều độ đã sửa tay
      const caCua = ms => (nguoi[ms] || {}).ca || ''; viec(o.mau, ngay, r, o.ngay, caCua).forEach(v => { if (v.cho.every(([i, k]) => { const p = ngay.lot[i][r][k]; return !p || nghi(p) || sapDuoc(p, r); })) v.cho.forEach(([i, k]) => { m.lot[i][r][k] = ''; }); }); });
    if (m.sua) { Object.keys(m.sua).forEach(k => { const e = m.sua[k]; VAI.forEach(r => { if (e[r] && nghi(e[r])) delete e[r]; }); if (e.lx == null && e.tv == null) delete m.sua[k]; }); if (!Object.keys(m.sua).length) delete m.sua; }
    return lap(Object.assign({}, o, { giu: ngay }), m);
  }
  // Mỗi tên chiều trên Citybus xuất phát từ bến nào: so giờ với khung của tuyến. cot = cột ghi chiều trong từng chuyến
  const benChieu = (mau, pc, cot) => { const moi = (Object.values(mau.bd)[0] || []).flatMap(l => l.g); return pc.l.map((_, i) => { const g = new Set(pc.c.filter(x => x[cot] === i).map(x => x[0])), n = mau.ben.map((_, b) => moi.filter(y => y[1] === b && g.has(y[0])).length); return n.indexOf(Math.max(...n)); }); };
  // Bảng phân công thật trên Citybus -> lịch 1 ngày. pc = { l: [tên chiều], c: [[phút, chiều, xe, mã lái xe, mã tiếp viên]] }; xeTo = { biển số: tổ }.
  // Xe đi không theo khung của tuyến (khớp dưới 85%) thì trả về null, không đoán bừa.
  function tuPhanCong(mau, pc, xeTo) {
    const ben = benChieu(mau, pc, 1);
    const theo = {}; pc.c.forEach(x => { theo[ben[x[1]] + '_' + x[0]] = x; });
    const nhieu = a => { const c = {}; let t = ''; a.forEach(x => { if (x) { c[x] = (c[x] || 0) + 1; if (!t || c[x] > c[t]) t = x; } }); return t; };
    const so = new Set(pc.c.map(x => x[2]).filter(Boolean)).size; let tot = null;
    new Set([so, so - 1, mau.goc.lot.length].concat(Object.keys(mau.bd).map(Number))).forEach(n => {
      const md = n > 1 && bieuDo(mau, n); if (!md) return; const a0 = sucChua(md)[0]; [a0, a0 - 1, a0 + 1, a0 - 2, a0 + 2].forEach(a => { const bd = a === a0 ? md : mau.ben.length > 1 && bieuDo(mau, n, a); if (!bd) return; const ch = bd.map(l => l.g.map(([t, b]) => theo[b + '_' + t])), xe = ch.map(a => nhieu(a.map(x => x && x[2])));
      const khop = ch.reduce((s, a, i) => s + a.filter(x => x && x[2] === xe[i]).length, 0), tong = bd.reduce((s, l) => s + l.g.length, 0); if (new Set(xe).size === xe.length && khop >= 0.85 * Math.max(tong, pc.c.length) && (!tot || khop > tot.khop)) tot = { khop, bd, ch, xe, a: a === a0 ? null : a };
    }); });
    if (!tot) return null;
    const dung = new Set(), to = tot.xe.map(x => { const i = (xeTo || {})[x]; if (i == null || i < 0 || dung.has(i)) return -1; dung.add(i); return i; });
    to.forEach((x, i) => { // xe lạ (xe thay): tổ nào chưa có xe mà người của tổ đang chạy xe đó
      if (x >= 0) return; const ng = new Set(tot.ch[i].flatMap(y => y ? [y[3], y[4]] : [])), con = mau.to.map((_, k) => k).filter(k => !dung.has(k)); const diem = k => mau.nhom ? 0 : mau.to[k].lx.concat(mau.to[k].tv).filter(p => p && ng.has(p)).length;
      con.sort((a, b) => diem(b) - diem(a)); if (con.length) { to[i] = con[0]; dung.add(con[0]); }
    });
    const ngay = { lot: tot.bd.map((l, i) => ({ to: to[i], xe: tot.xe[i], lx: ['', ''], tv: ['', ''] })) }, k = (tot.a != null && (ngay.a = tot.a), khung(mau, ngay)), rieng = {};
    ngay.lot.forEach((l, i) => {
      let nay = l.xe; const doi = []; tot.ch[i].forEach((x, j) => { if (x && x[2] && x[2] !== nay) { nay = x[2]; doi.push({ t: k[i].g[j][0], xe: nay }); } }); if (doi.length) l.doi = doi;
      VAI.forEach((r, n) => { const c = k[i].c[r], a = tot.ch[i].map(x => x ? x[3 + n] : null); l[r] = [nhieu(a.slice(0, c)), nhieu(a.slice(c))]; a.forEach((p, j) => { const ca = j >= c ? 1 : 0; if (p != null && p !== l[r][ca]) { const [t, b] = k[i].g[j], e = rieng[b + '_' + t] = rieng[b + '_' + t] || { c: ca }; e[r] = p; } }); });
    });
    if (Object.keys(rieng).length) ngay.sua = rieng;
    return ngay;
  }
  // 1 người đi 2 xe trong cùng 1 ca (anh chốt 01/01/2027: không được). Tính cả chuyến đổi riêng và xe đổi giữa ca. Trả về [{ ms, r, xe: [biển số] }].
  // Không tính: xe hư có xe rảnh vào thay (xe đó hôm nay không chạy lốt nào khác), và ca gãy tuyến 2 xe 3 lái (sáng 1 xe, chiều 1 xe, nghỉ ở giữa).
  function haiXe(mau, ngay) {
    const k = khung(mau, ngay), kq = [], o = {}, lotCua = {}; if (!k) return kq;
    ngay.lot.forEach((l, i) => k[i].g.forEach(([t], j) => { const xe = bienSo(l, t); if (!xe) return; (lotCua[xe] = lotCua[xe] || new Set()).add(i); VAI.forEach(r => { const p = nguoiChuyen(ngay, k, i, j, r); if (p) (o[r + p] = o[r + p] || {})[i + '|' + (j >= k[i].c[r] ? 1 : 0) + '|' + xe] = [i, j >= k[i].c[r] ? 1 : 0, xe]; }); }));
    for (const q in o) {
      const r = q.slice(0, 2), a = Object.values(o[q]), xe = new Set();
      a.forEach((x, n) => a.slice(n + 1).forEach(y => { if (x[2] === y[2]) return; if (x[0] === y[0]) { if (x[1] !== y[1] || lotCua[y[2]].size === 1) return; } else if (!deGio(mau, ngay.lot, k, r, { cho: [[x[0], x[1]]], kip: x[1] }, { cho: [[y[0], y[1]]], kip: y[1] })) return; xe.add(x[2]).add(y[2]); }));
      if (xe.size) kq.push({ ms: q.slice(2), r, xe: [...xe] });
    }
    return kq;
  }
  // Soát 1 ngày (tự sắp hay sửa tay đều dùng). Trả về lỗi từng ô + danh sách người dư.
  function soat(o, ngay) {
    const nguoi = {}, oLoi = {}, dem = { thieu: { lx: 0, tv: 0 }, hai: [], gap: [], vang: [], ban: [], trungXe: [], saiBen: [] }; o.nhanSu.forEach(p => { nguoi[p.ms] = p; });
    const ghi = (i, r, k, m) => { (oLoi[i + r + k] = oLoi[i + r + k] || []).push(m); }, du = {};
    const bd = khung(o.mau, ngay), caCua = ms => (nguoi[ms] || {}).ca || ''; dem.can = {};
    dem.gapGio = {};
    VAI.forEach(r => {
      const nay = caThuc(ngay, bd, r), tua = gioNguoi(o.mau, ngay, r), qua = gioHomQua(o, r), vs = viec(o.mau, ngay, r, o.ngay, caCua), lam = {};
      dem.can[r] = vs.length;
      vs.forEach(v => new Set(v.cho.map(([i, k]) => ngay.lot[i][r][k])).forEach(ms => { if (ms) (lam[ms] = lam[ms] || []).push(v); }));
      const oCua = {}; vs.forEach(v => v.cho.forEach(([i, k]) => { const p = ngay.lot[i][r][k]; if (p) (oCua[p] = oCua[p] || []).push([i, k]); }));   // đúng những ô người đó đang đứng tên
      const deO = (a, b) => (a[0] !== b[0] || a[1] !== b[1]) && deGio(o.mau, ngay.lot, bd, r, { cho: [a], kip: a[1] }, { cho: [b], kip: b[1] });
      vs.forEach(v => {
        if (v.cho.some(([i, k]) => !ngay.lot[i][r][k])) dem.thieu[r]++;
        v.cho.forEach(([i, k]) => {
          const ms = ngay.lot[i][r][k]; if (!ms) { ghi(i, r, k, 'thieu'); return; }
          const chu = !v.om || v.om.includes(ms), khac = lam[ms].filter(x => x !== v);
          if (!chu) ghi(i, r, k, 'lot'); const cb = nguoi[ms] || {}; if (cb.ben != null && !cb.lot && !(v.om && chu) && v.cho[0][0] === i && v.cho[0][1] === k && cb.ben !== gioViec(bd, r, v).b && !dem.saiBen.includes(ms)) dem.saiBen.push(ms);
          if (khac.length) { ghi(i, r, k, oCua[ms].some(b => deO([i, k], b)) ? 'trung' : 'hai'); if (!dem.hai.includes(ms)) dem.hai.push(ms); }
          if (o.vang[ms]) { ghi(i, r, k, 'vang'); if (!dem.vang.includes(ms)) dem.vang.push(ms); }
          if ((o.ban || {})[ms]) { ghi(i, r, k, 'ban'); if (!dem.ban.includes(ms)) dem.ban.push(ms); }
          const nghi = qua[ms] && tua[ms] ? tua[ms][0] + 1440 - qua[ms][1] : 1e9; if (nghi < NGHI_IT) { ghi(i, r, k, 'gap'); if (!dem.gap.includes(ms)) { dem.gap.push(ms); dem.gapGio[ms] = nghi; } }
        });
      });
      if (!o.mau.nhom && ngay.sua) Object.keys(nay).forEach(p => { if (nay[p].length > 1 && !dem.hai.includes(p)) { dem.hai.push(p); (oCua[p] || []).forEach(([i, k]) => ghi(i, r, k, 'hai')); } });   // chạy thêm vài chuyến riêng ở ca kia cũng là 2 ca
      const trong = new Set(); if (ngay.sua) ngay.lot.forEach((l, i) => bd[i].g.forEach(([t, b], j) => { const k = j >= bd[i].c[r] ? 1 : 0; if ((ngay.sua[b + '_' + t] || {})[r] === '' && l[r][k]) trong.add(i + '|' + k); })); dem.thieu[r] += trong.size;   // để trống mấy chuyến của 1 ca thì thiếu 1 người
      du[r] = o.nhanSu.filter(p => p.chuc === CHUC[r] && p.ca !== 'X' && !p.tc && !nay[p.ms] && !o.vang[p.ms] && !(o.ban || {})[p.ms] && !(o.omKhac || {})[p.ms]).map(p => p.ms);
    });
    Object.values(ngay.sua || {}).forEach(e => VAI.forEach(r => { const p = e[r]; if (p && o.vang[p] && !dem.vang.includes(p)) dem.vang.push(p); else if (p && (o.ban || {})[p] && !dem.ban.includes(p)) dem.ban.push(p); }));
    const xe = {}; ngay.lot.forEach(l => { if (l.xe) xe[l.xe] = (xe[l.xe] || 0) + 1; }); dem.trungXe = Object.keys(xe).filter(x => xe[x] > 1); dem.thieuXe = (ngay.cx || []).filter(c => c[2] < 0).length; dem.trongXe = ngay.lot.filter(l => !xeCuoi(l)).length; dem.soXe = ngay.lot.filter(l => l.rut == null).length; dem.gapXe = o.mau.chay ? 0 : quayGap(o.mau, bd); dem.cham = chamGio(o.mau, ngay); dem.haiXe = haiXe(o.mau, ngay);
    return { o: oLoi, du, dem };
  }

  return { gioVe, lichChay, VAI, CHUC, congNgay, cach, tuan, thuHai, gio, laNgayDao, doiCaNgay, sangNgay, vongCua, khopBien, bieuDo, khung, don, quayGap, chamGio, haiXe, bienSo, dsDoi, xeCuoi, nguoiChuyen, gioNguoi, GIA, NGHI_IT, xoayTay, phutToiThieu, lap, thayNguoi, caVong, caThuc, benChieu, tuPhanCong, chuXe, viec, can, chia, maCa, deGio, demChuyen, caTrongNgay, sap, soat };
})();
if (typeof module !== 'undefined') module.exports = SL;
