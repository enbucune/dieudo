// Thử bộ soát Citybus (soCb_ trong appscript/ebms.js) bằng chuyến giả: gài từng kiểu lỗi, xem có gọi đúng tên không.   node thu/soat.js
const fs = require('fs'), path = require('path'), vm = require('vm'), G = path.join(__dirname, '..', 'appscript'), c = vm.createContext({ console });
vm.runInContext('const trang_ = () => {};' + ['lay-cong.js', 'doi-chieu.js', 'ebms.js'].map(f => fs.readFileSync(path.join(G, f), 'utf8')).join('\n') + ';this.so = soCb_;', c);
const TEN = ['An', 'Bình', 'Cường', 'Dũng', 'Giang', 'Hải'], KD = ['AN', 'BINH', 'CUONG', 'DUNG', 'GIANG', 'HAI'], ho = ['Trần', 'TRAN'];
function dung() { // 6 xe, mỗi xe 1 tài xế, 10 chuyến 45 phút, so le 10 phút
  const tho = [], eb = [], gps = {};
  for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) { const p = 300 + i * 10 + k * 70, b = (i + k) % 2, xe = 'XE' + i; tho.push({ t: '55', p, q: p + 45, l: b ? 'B - A' : 'A - B', xe, ms: '10' + i, ten: ho[0] + ' Văn ' + TEN[i], msv: '20' + i, tv: 'TV', st: 'FINISHED', di: p, ve: p + 47, bam: p + 47, ma: 'M' + i + k }); eb.push({ ben: b ? 'Bến B' : 'Bến A', p, q: p + 45, xe, di: p + 1, ve: p + 46 }); (gps[xe] = gps[xe] || []).push([p - 2, p + 49, ho[1] + ' VAN ' + KD[i], 11]); }
  return { tho, eb, gps };
}
let hong = 0; const thu = (ten, mong, gai, chua) => { const d = dung(), x = d.tho.find(y => y.ma === 'M23'), e = d.eb.find(y => y.p === x.p && y.xe === x.xe), z = d.gps[x.xe].find(y => y[0] === x.p - 2); gai(x, e, z, d); const r = c.so(d.tho, d.eb, d.gps, chua == null ? null : chua), y = r.find(q => q.ma === 'M23') || r.find(q => !q.ma) || {}, khac = r.filter(q => q !== y && q.k && q.k !== 'CHO').length, ok = y.k === mong && !khac; if (!ok) hong++; console.log(ok ? 'ĐẠT ' : 'HỎNG', ten, ok ? '' : `ra "${y.k}", chuyến khác bị báo ${khac}`); };
thu('mọi thứ khớp', '', () => {});
thu('EBMS sót chuyến', 'EB', (x, e) => { e.xe = ''; e.di = e.ve = null; });
thu('EBMS ghi nhầm xe', 'EB', (x, e) => { e.xe = 'XE9'; });
thu('kẹt xe: EBMS sót, thẻ mở dài mà GPS3 không ghi km', 'EB', (x, e, z) => { e.xe = ''; e.di = e.ve = null; x.ve += 60; x.bam += 60; z[1] += 60; z[3] = 0; });
thu('Citybus ghi sai xe', 'XE', x => { x.xe = 'XE7'; });
thu('Citybus ghi sai tài xế', 'LAI', x => { x.ten = 'Trần Văn Khánh'; x.ms = '999'; });
thu('ghi mất chuyến mà xe có chạy', 'MAT', x => { x.st = 'IDLE'; x.ten = x.ms = ''; x.di = x.ve = x.bam = null; });
thu('mất chuyến thật', '', (x, e, z, d) => { x.st = 'IDLE'; x.ten = x.ms = ''; x.di = x.ve = x.bam = null; e.xe = ''; e.di = e.ve = null; d.gps[x.xe] = d.gps[x.xe].filter(y => y !== z); });
thu('giờ về bị sửa trễ 12 phút', 'GIO', x => { x.ve += 12; });
thu('tiếp viên bấm trễ, điều độ sửa lại đúng', '', x => { x.bam += 15; });
thu('ghi có chạy mà không nơi nào thấy', 'KHONG', (x, e, z, d) => { e.xe = ''; e.di = e.ve = null; d.gps[x.xe] = d.gps[x.xe].filter(y => y !== z); });
thu('lịch lệch 5 phút', 'LICH', x => { x.p += 5; x.q += 5; });
thu('thiếu hẳn chuyến', 'LICH', (x, e, z, d) => { d.tho.splice(d.tho.indexOf(x), 1); });
thu('đề xuất mất chuyến thì không liệt kê', undefined, x => { x.st = 'PROPOSE_LOST_TRIP'; });
thu('ngày đã qua mà chuyến chưa kết thúc', 'TREO', x => { x.st = 'IN_PROGRESS'; x.ve = x.bam = null; });
thu('hôm nay chuyến chưa xong thì để đó', 'CHO', (x, e) => { x.st = 'IN_PROGRESS'; x.ve = x.bam = null; e.ve = null; }, 560);
console.log(hong ? hong + ' HỎNG' : 'Tất cả đạt'); process.exit(hong ? 1 : 0);
