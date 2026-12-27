# Điều độ: nhân sự, đăng ký off, xem công, bảng tài

Web cho điều độ xe buýt (nhiều tuyến). Việc chính: xem danh sách nhân sự, nhân sự đăng ký lịch làm,
điều độ **duyệt phép off sao cho công bằng về công**. Bảng tài và bảng công là dữ liệu đi kèm.

Trả lời bằng tiếng Việt có dấu, gọi người dùng là "anh", xưng "em". Nói ngắn, việc gì cần anh quyết thì hỏi rõ.

## Đọc trước khi làm
- `tai-lieu/nghiep-vu.md`: luật quay xe, đổi ca, suất off, mã chấm công. Đã kiểm trên file Excel thật.
- `mau/tuyen-157.json` (2 đầu bến), `mau/tuyen-158.json` (1 đầu bến): biểu đồ giờ, vòng xe từng ngày
  và số ca từng người trong tháng 12/2026. Tên người đã thay bằng mã LX01, TV01…
- `tai-lieu/logic-sap-lich.md`: logic tự sắp lịch viết cho anh đọc. Đổi luật sắp thì sửa luôn trang này.

## Chỗ để
- Web: https://enbucune.github.io/dieudo/ (GitHub Pages, file `index.html` ở gốc repo). **Repo CÔNG KHAI**, ai cũng đọc được.
- Máy chủ: Google Apps Script trong `appscript/` (mã dự án ở `.clasp.json`), trang web gọi bằng `fetch` POST.
- Đưa máy chủ lên bằng `clasp` trên máy Mac của anh. Phiên Claude trên web không có đăng nhập đó.

## Luật cứng
- KHÔNG đưa tên, số điện thoại, mã nhân viên thật lên GitHub. File Excel thật để ở máy hoặc Google Sheet.
- Một người = một mã nhân viên, tính công theo mã, không theo tên. **Bảng công tuyến nào chỉ đếm chuyến chạy trên tuyến đó** (anh chốt 25/12/2026):
  người đi tăng cường thì công nằm ở tuyến họ chạy, ghi rõ tăng cường tuyến nào mấy chuyến. Tổng mọi tuyến chỉ dùng để xếp off và chọn người lót cho công bằng.
  Không tự thêm người chạy trên Citybus vào Nhân sự; họ nằm ở trang "Người ngoài danh sách" và hiện ở phần tăng cường của bảng công.
- Số xe, số người, suất off khác nhau theo tuyến và theo ngày: tính từ dữ liệu, không viết cứng trong code.

## Anh đã chốt (25/12/2026)
- Điều độ tự bấm ô off, nhân viên không đăng nhập. Mã off web tự xếp theo số ngày nghỉ trong tháng của mỗi người:
  4 ngày đầu `NT`, ngày thứ 5 `P`, từ ngày thứ 6 `Ro`. Thêm hay xoá 1 ngày thì xếp lại cả dòng
  (nghỉ 6, xoá 1 ngày NT thì còn 4 NT + 1 P). Thứ tự tính theo ngày trong tháng, không theo thứ tự bấm.
- `ĐT` = ngày đi học đào tạo: tính vào số người vắng trong ngày, không tính vào 4 NT + 1 P của người đó, **không tính công**.
- **Công = số chuyến chạy thực tế trong ngày**, không phải 1 ngày = 1 công. Anh sẽ gửi link dữ liệu chạy sau.

## Đang có
- `index.html`: giao diện (đăng nhập, lưới off theo tháng, bảng tài, nhân sự).
- `sap-lich.js`: phần tính sắp lịch (xoay xe, đổi ca, đảo bến, chọn người lót, soát lỗi). Không đụng giao diện, chạy được bằng Node.
- `doc-excel.js`: đọc bảng công và bảng tài Excel ngay trên trình duyệt, tự rút ra biểu đồ giờ, tổ ôm xe, ca cố định, kỳ đảo bến.
- Sửa `sap-lich.js` hay `doc-excel.js` thì tăng `?v=` trong `index.html`, không thì máy người dùng còn giữ bản cũ.
- Bảng tài: ngày đã lưu thì hiện bản lưu, ngày chưa lưu thì web tự sắp nối tiếp từ ngày trước. Chỉ khi bấm Lưu mới ghi vào Sheet.
- **Sắp lịch công bằng** (anh yêu cầu 25/12/2026): theo off đã đăng ký, ai ít chuyến trong tháng được chạy trước, tránh lật ca (tối về khuya, sáng sớm đi lại). Chênh ít thì được, đừng quá chênh.
  Mỗi ngày `sap` ghép cả tuyến một lượt theo "giá" (`GIA` trong `sap-lich.js`), không còn cho người ôm xe chạy cứng rồi mới tới người lót. Đổi ca **không còn cả tuyến cùng thứ Hai**:
  từng cặp ôm xe đổi vào lúc người ca chiều được nghỉ. Lật ca = nghỉ dưới 10 tiếng (`NGHI_IT`). Sáng qua chiều đi thẳng, không cần nghỉ ở giữa; ngày nghỉ dành cho người chiều sắp lên sáng (`giuSang`). Sửa `GIA` thì phải giả lập lại cả tháng cho 4 tuyến rồi mới đưa lên.
  Tuyến 2 xe 3 lái (`mau.nhom`): tài ôm xe không sang cặp xe khác (`GIA.omCung`), tiếp viên không ôm xe (`viec().om = null`). Cột **Ôm xe** ở màn Nhân sự ghi qua `luuTo`.
  Kiểm logic: `node thu/ep-logic.js <tuyến>` chạy 14 tình huống xấu x 60 ngày bằng người giả trên khung thật (lấy khung bằng lệnh `lay`, xem đầu tệp). Sửa `sap-lich.js` thì chạy đủ 4 tuyến trước khi đưa lên.
- **Luôn đủ xe, đủ người** (anh chốt 25/12/2026): tháng đặt mấy xe thì ngày nào cũng phải chạy đủ mấy xe, xe hư cũng phải có xe khác vào. `soXe(t, tháng)` đọc `S.xe`, khoá `tuyến|yyyy-mm` (tháng sau theo tháng trước tới khi đổi)
  hoặc khoá `tuyến` (số ban đầu). `duXe` tự thêm xe dự phòng hoặc bớt xe; hết xe dự phòng thì lốt vẫn có, biển số để trống, báo đỏ CHƯA CÓ XE. Hết người rảnh thì `lap` xếp người chạy 2 ca,
  ưu tiên người ít chuyến, không để trống. Ai đăng ký off thì vẫn luôn được nghỉ. Người mượn tuyến khác web không tự lấy.
- **Thực tế luôn khác dự tính** (anh nhắc 26/12/2026): có người báo bận sau khi chốt lịch thì `SL.thayNguoi` thay người đó, ai không liên quan giữ chỗ (nút Báo bận, hoặc bấm dòng đỏ "đã off mà còn lịch").
  Lịch ngày sau nối theo **người chạy thật trên Citybus**, không theo lịch trên web: `congMoi_` (web mở ra thì hỏi hôm qua, hôm nay, 30 phút/lần) và lịch 3 giờ sáng lưu `gio` = [phút đi, phút về, số chuyến] từng người.
  Trong bộ sắp, `o.gioQua` và `lichSu[].ca` là số thật; thiếu thì mới dùng lịch trên web.
- **Mục tiêu: hệ thống tự động sắp lịch cho nhân viên** (anh nói 26/12/2026), điều độ chỉ xem lại. Không cần bấm Lưu mỗi ngày: máy chủ lấy **bảng phân công trên Citybus** (`phanCong_`, trang "Phân công Citybus")
  lúc 3 giờ sáng hoặc khi mở web, chỉ khi ≥ 60% chuyến chưa chạy, vì trong ngày xe bị dồn đổi nên không còn đúng thứ tự gốc. `SL.tuPhanCong` dựng lại thành lịch, `duKien` lấy đó làm mốc cho ngày sau.
  Thứ tự ưu tiên của 1 ngày: bản đang sửa, bản đã lưu, phân công Citybus, rồi mới tới web tự sắp.
- Người 5 ngày liền không chạy tuyến nào và không đăng ký off (`nghiDai`, `NGHI_DAI`) thì web tạm không xếp: đo 56 ngày thật, nghỉ 5 ngày liền thì chỉ 35% hôm sau đi lại. Có tên trên Citybus lại hoặc bấm "Cho chạy lại" thì xếp như thường.
- Ngày mai ai đã xin nghỉ thì hôm nay ưu tiên cho chạy ca chiều (`GIA.maiNghi`), để ngày nghỉ rơi đúng lúc chiều lên sáng.
- Sửa bộ sắp thì thử lại bằng chuyến thật 1–2 tháng gần nhất (cho đúng những người có mặt từng ngày rồi so lật ca, 2 ca, lệch công với thực tế), đừng chỉ thử với ngày nghỉ bịa.
- Màn **Sắp lịch** (`veKeHoach`): lưới người × ngày của tháng, ngày qua là số chuyến thật, ngày tới là lịch web sắp. Bấm ô để cho nghỉ, bấm ngày để mở bảng tài, "Lưu lịch…" lưu nhiều ngày.
- **Nền sáng, nền tối** (anh yêu cầu 27/12/2026): `data-mau` trên thẻ html, nút `#doiMau`, nhớ ở `dd_mau`, chưa chọn thì theo máy. Thêm màu mới thì khai cả 2 bộ. Chữ trên nền `--xanh`, `--do` dùng `--trenxanh`; chữ đậm trên `--xanhvua` dùng `--damchu`. "Chép sang Excel" luôn lấy màu nền sáng.
- **Chuột trên bảng tài:** lăn = lên xuống, Shift + lăn = qua lại, Ctrl/⌘ + lăn = phóng to thu nhỏ tại chỗ trỏ (`datZoom(z, e)`), nhấn giữ nút lăn hoặc nắm chỗ trống = kéo bảng.
- Màn Bảng tài giữ **bố cục** như file Excel của anh (tiêu đề, cột, bảng bàn giao, danh sách xuống ca); tuyến 55 có cột CA.
  Khung giờ, cách xoay xe, đổi ca đều theo bảng tài có sẵn của anh, đừng tự bày luật mới.
- **Màu thống nhất cả web** (anh yêu cầu): chỉ dùng các biến ở đầu `<style>`, mỗi màu một nghĩa. Xanh dương các mức = khung, nút, bình thường, chuyến đầu ca;
  đỏ = chỉ cảnh báo (chạm giờ, thiếu người, quá suất); vàng = chỉ giao ca đổi người; cam = lưu ý (2 ca, đi nhiều, Ro); xám = phụ. Đừng thêm màu viết cứng.
- Số chuyến từng lốt luôn lấy qua `SL.khung(mau, ngay)`, đừng đọc thẳng `mau.bd`: ngày có rút / thêm xe giữa chừng thì chuyến nằm ở `ngay.cx`.
- `mau.chay` = số phút mỗi chuyến lấy từ Citybus (chỉ đọc), dùng cho cột Lịch chạy. `mau.buoc` = số nấc xoay mỗi ngày (tuyến 55 là 2). File Excel không có 2 thông tin này, máy chủ tự giữ lại `chay` khi nạp lại.
- Ghi chú: anh KHÔNG muốn cột ghi chú trong lịch làm việc, muốn dạng **tờ note** (giấy nhớ) ở bên phải, gõ tự do nhiều dòng. Ngoài ra có cột nhỏ cạnh người xuống ca.
  Tự lưu vào trang "Ghi chú", không đi theo nút Lưu của bảng tài. Khoá ô: `t<số>` = 1 tờ note, `p<mã NV>` = người xuống ca. Hai người sửa cùng tờ thì chữ gõ sau thành tờ mới.
- Chạm giờ (`SL.chamGio`): chuyến sau phải xuất bến SAU giờ về của chuyến trước, bằng cũng là chạm. Xét từng xe và từng người khi đổi xe. Báo đỏ, có dấu ⚠.
  Loại `ben` = xe vừa rời bến này lại xuất phát từ chính bến này (chỉ gặp khi đổi xe tay ở tuyến 2 đầu bến).
- Tô vàng ô người ở chuyến giao ca khi ca sau là người khác; cùng một người chạy tiếp thì không tô.
- Trên bảng tài chỉ TÊN và số xe bấm được; MSNV, SĐT không gắn thao tác (anh yêu cầu).
- Kéo thả (`thaNguoi`): kéo tên từ bảng bên phải hoặc trong lịch, thả vào ô tên trong lịch. Kéo trong lịch = 2 người đổi chỗ. Khác vai hoặc đã off thì không cho.
- Đổi người, đổi xe ngay trên bảng: bấm vào ô thì hộp nhỏ hiện **cạnh ô** (`canhO`), không che bảng. Người: cả ca, từ chuyến này, hoặc chỉ chuyến này.
  Xe: cả ngày hoặc từ chuyến này; đổi cả ngày thì chọn người giữ nguyên hay đi theo xe. Kéo số xe thả lên số xe khác cũng được.
- Người chạy riêng 1 chuyến nằm ở `ngay.sua['bến_phút']`, xe đổi giữa ngày ở `lot.doi = [{ t, xe }]`. Muốn biết ai chạy, xe nào chạy một chuyến thì
  hỏi `SL.nguoiChuyen` và `SL.bienSo`, đừng đọc thẳng `lot.lx`, `lot.xe`. Xe rảnh vào thay giữa ngày thì mai chạy tiếp; 2 xe đổi cho nhau giữa ngày thì mai về như cũ.
- Công = số chuyến chạy thật trên Citybus, trang "Công" trong Sheet, đưa lên bằng `cong-cu/lay-cong.py` (chạy trên máy Mac của anh).
  Tự động: `appscript/lay-cong.js` chạy trên Google khoảng 3 giờ sáng mỗi đêm (`layCongDem`), xem lại 3 ngày và lấy bù ngày thiếu. Bật bằng `batTuLayCong`, tắt bằng `tatTuLayCong`,
  chạy tay trong trình soạn Apps Script. Đăng nhập Citybus nằm trong Thuộc tính tập lệnh, không ghi vào repo. Lịch chạy theo code mới nhất đã `clasp push`, không theo bản web đã deploy.
  Đổi cách đếm thì sửa cả `lay-cong.js` lẫn `lay-cong.py`. Quyền gọi mạng và đặt lịch anh đã cho phép ngày 25/12/2026. Sau này thêm quyền vào `appsscript.json` thì phải chạy 1 hàm trong trình soạn để cho phép TRƯỚC khi deploy, không thì web ngừng chạy.
  Ngày chưa lấy về thì tạm đếm theo bảng tài đã lưu. Web dùng số này để chọn người lót.
- Bảng **Người nghỉ trong ngày, tất cả các tuyến** (`bangNghi`, bên phải bảng tài; anh yêu cầu 26/12/2026): để điều độ gọi khi thiếu người. **Điều độ tự liên hệ rồi tự xếp**, web không tự lấy người đang off.
  Kéo tên từ bảng này hoặc chọn trong hộp chọn người; người đang off thì hỏi lại (`hoiOff`), đồng ý mới bỏ ngày off và xếp vào.
- **Đối chiếu GPS3** (anh yêu cầu 26/12/2026, vì Citybus có thể quên chỉnh hoặc chỉnh nhầm): tài xế quẹt thẻ trên GPS3 mỗi lần lái. `appscript/doi-chieu.js` tự lấy lượt quẹt thẻ lúc 3 giờ sáng (tài khoản GPS3 ở Thuộc tính tập lệnh, nhập bằng nút Nối GPS3; dự phòng: `cong-cu/quet-the.py` trên máy Mac), so với người lái
  trên Citybus rồi lưu trang "Đối chiếu GPS3". Chỉ báo lệch, **không tự đổi** công hay lịch vì GPS cũng có lúc sai (quên đăng xuất thẻ). Sửa trên Citybus xong thì tự mất; bấm "Đã xem" thì hết nhắc. Tiếp viên không quẹt thẻ nên không so được.
  Tên GPS3 không dấu và có khi sai 1 chữ cái: `cungNguoi_` coi là cùng người nếu tên đó không phải của ai khác. So theo **Lịch chạy** (`schedule.start_time`, `finish_time`), không theo giờ bấm đi, về (anh dặn).
  Người Citybus ghi mà quẹt thẻ ngay sau đó trên chính xe ấy thì là người trước quên rút thẻ, Citybus vẫn đúng, không báo. Có chỗ Citybus sai thì **báo lại anh** (anh dặn 26/12/2026).
  Web chỉ cảnh báo **sai tên tài xế của đúng ngày đang xem** (anh dặn), không gom nhiều ngày, không báo mất chuyến. Mở ngày chưa soát thì web tự gọi `soNgay_`.
- Citybus giữ 2 dòng cùng lịch chạy khi đề xuất mất chuyến rồi ghi lại: `boTrung_` (và `bo_trung` trong lay-cong.py) bỏ dòng `PROPOSE_LOST_TRIP`, nếu không công bị đếm 2 lần.
- **Ngày nghỉ**: ô có dấu "–" ở màn Đăng ký off là ngày web đang cho nghỉ sẵn. Nút "Tự xếp ngày nghỉ" (`chonNghi`, `offNhieu_`) ghi NT cho đủ 4 ngày/người từ các ngày đó, có xem trước rồi mới ghi.
- **Màn Hôm nay** (`veHomNay`, mở web là vào đây; anh yêu cầu 26/12/2026: hoàn thiện theo workflow 1 điều độ): 7 việc x 4 tuyến theo thứ tự trong ngày: xe, người, ai chạy khác lịch, số chuyến hôm qua khớp GPS không, lịch ngày mai, off 7 ngày tới, giấy tờ và xưởng. Bấm ô nào thì tới đúng tuyến, đúng ngày (`toiMan`).
- **Bận đột xuất, chạy thay** (anh yêu cầu 27/12/2026: so Citybus và GPS3 xem ai chạy thật, ai nhiều ai ít, để sắp ngày mốt): `daChotPc_` giữ bảng phân công lấy từ 3 giờ sáng của chính ngày đó làm lịch gốc, không đè nữa;
  `khacLich_` so theo xe (không theo chuyến, vì mất chuyến là xe dồn lên nhau), ghi trang "Chạy khác lịch", web nhận ở `S.khac`, hiện bằng `chayKhac` / `bangKhac`. `S.congCb`, `S.gioCb` là số Citybus nguyên gốc; `S.cong`, `S.gio` là số đã sửa theo GPS3 (`tinhThat`, chạy trong `quenLich`), mọi chỗ tính công và sắp lịch dùng bản đã sửa.
  Thử: `node thu/ngay-gia.js`.
- **Màn Đối chiếu** (`veDoiChieu`; anh chốt 27/12/2026: chỉ quan tâm hôm đó tài xế, tiếp viên đi bao nhiêu chuyến và khớp GPS không, vì điều hành trực tuyến hay chỉnh nhầm tên tài xế; KHÔNG cần EBMS, bản có EBMS ở commit 4313c13): `appscript/dem-chuyen.js`.
  `demGps_` đếm từng người theo Citybus và GPS3 (thẻ quẹt + báo cáo ra vào trạm `stationsinout`, có tên tài xế lúc rời bến, vào bến). `soGpsKy_` dùng lịch sử chỉnh (`lichSu_`, `/assignment-history`) để tách "chỉnh nhầm" với "người trước quên rút thẻ". Mỗi đêm `demDem_` đếm hôm qua.
  Đo 23–26/12: 2.355 chuyến GPS đều thấy xe chạy, tên khớp trên 99%; gài 400 lần đổi nhầm tên thì 388 lần chỉ đúng người.
- **Màn Xe** (`veXe`): xe của tuyến đang làm gì, ở đâu, bản đồ Leaflet + OpenStreetMap, hạn đăng kiểm, lần vào xưởng gần nhất. Vị trí từ GPS3 (`viTri_`, cả nhóm dùng chung 40 giây/lần, web hỏi lại 45 giây/lần khi đang mở màn Xe hoặc Hôm nay).
  Hạn giấy tờ từ Citybus, xưởng từ TMS (`appscript/xe.js`, mỗi đêm sau khi lấy công; TMS nối bằng nút Nối TMS, đã nối 27/12/2026). TMS chỉ mở cho mạng Việt Nam nên Google lúc gọi được lúc không: `xuongTuDong_` thử lại, hụt thì web gọi ngầm `xuongMoi_`. Trong ngày điều độ hay đổi xe nên màn Xe dùng lịch chạy **đang ghi trên Citybus** (`chuyenNay_`, 2 phút/lần), không dùng bảng phân công đầu ngày. `tinhXe` tính trễ theo lịch chạy + khoảng cách tới đầu bến (`BEN_GPS_`, thứ tự phải khớp `mau.ben`).
- Tăng cường = người có mặt ở 2 tuyến, dòng ở tuyến mượn ghi chi nhánh `TC`.
- **Xe của đầu bến nào** (anh yêu cầu 27/12/2026): `benXe(t, ngày)` = bến xuất phát của lốt xe đó; màn Xe chia nhóm theo bến, bấm để lọc cả bảng lẫn bản đồ. Thêm xe thì chọn được đầu bến, mặc định là bến quen của xe (`benCuXe`), xe khác ở yên. Cách chia bến khác mặc định lưu ở `ngay.a` = số xe ở `mau.ben[0]`; hàm nào dựng lại 1 ngày phải mang theo `a`. Thử: `node thu/them-xe.js`.
- **Đầu bến** (`benCua`, `GIA.saiBen`): mỗi người bắt đầu ca ở bến của mình (55: lái 99%, tiếp viên ôm xe 100% trên 26 ngày thật). Bỏ ôm xe cho ai thì vẫn phải giữ bến cho họ. Tuyến có đảo bến (157) thì không xét.
- Cuối tháng phải thấy lịch nghỉ tháng sau: `S.offSau`. Màn nào xem ngày của tháng khác thì dùng `offNgay(d)`, đừng đọc thẳng `S.off`.
- Mẫu tuyến 30 và 55 được dựng một lần từ file Excel của anh rồi nạp thẳng lên Sheet. `doc-excel.js` chưa đọc được file bảng tài tuyến 55
  (có cột CA, tên sheet `29-11-17`) và file biểu đồ `30+157`; muốn nạp lại thì phải viết thêm.
- `appscript/may-chu.js`: lưu vào 1 Google Sheet tự tạo. Off đi theo mã NV nên dùng chung cho mọi tuyến.
- Đăng nhập: 1 mật khẩu chung, thẻ 30 ngày. Máy chủ mở cho mọi người gọi nên mọi việc phải qua `xuLy_`;
  hàm mới phải có dấu `_` ở cuối tên, thêm vào bảng `viec`. Mã băm mật khẩu nằm trong Script Properties, không bao giờ ghi vào repo.
- Đổi máy chủ: `clasp push` rồi `clasp create-deployment -i <mã trong biến API của index.html>` để giữ nguyên link.
- Chạy thử không cần Google: `node thu/chay.js`, mở http://localhost:5310, mật khẩu `thu` (dữ liệu chỉ nằm trong bộ nhớ).
