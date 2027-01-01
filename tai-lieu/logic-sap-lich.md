# Logic tự sắp lịch

## Một ngày của điều độ trên web
Mở web là vào màn **Hôm nay**. Mỗi hàng là một việc, mỗi cột là một tuyến. Đỏ là làm ngay, cam là cần xem, không màu là ổn. Bấm vào ô thì tới đúng chỗ để xử lý.

| Lúc | Việc | Web làm sẵn | Điều độ làm |
|---|---|---|---|
| Đầu ngày, trong ngày | 1. Xe | Báo xe sắp trễ, chưa rời bến, mất GPS | Gọi lái xe, hoặc Rút xe rồi đưa xe khác vào |
| Trong ngày | 2. Người | Báo thiếu người, đã off mà còn lịch | Bấm Báo bận, gọi người trong ô người nghỉ |
| Sáng | 3. Tên tài xế hôm qua | So Citybus với GPS3 | Sửa tên trên Citybus |
| Chiều | 4. Lịch ngày mai | Tự sắp đủ xe, đủ người | Xem lại, đưa lên Citybus |
| Chiều | 5. Off 7 ngày tới | Báo ngày quá suất | Dời ngày nghỉ hoặc gọi người |
| Mỗi ngày | 7. Phương tiện | Báo xe đang ở xưởng (theo GPS), chờ đi xưởng (theo TMS), sắp hết giấy tờ, tới kỳ bảo dưỡng | Đổi xe khác vào thay, xếp xe đi đăng kiểm, đi bảo dưỡng |

**Xe sắp trễ** tính thế nào: lấy chỗ xe đang đứng trên GPS3, tính giờ chạy tới đầu bến của chuyến kế theo lịch chạy. Không kịp thì báo.

Web tự sắp lịch cho lái xe và tiếp viên của 4 tuyến 30, 55, 157, 158. Điều độ xem lại, xử lý người nghỉ gấp, rồi đưa lịch lên Citybus.
Web chỉ **đọc** Citybus, không tự ghi lên đó.

## Mỗi ngày web làm gì

### 1. Nối từ bảng tài hôm qua
- **Bảng tài hôm nay luôn nối từ bảng tài hôm qua** trên web: xe xoay tiếp, ai đang ca nào, ai về khuya. Điều độ sửa bảng hôm nay rồi Lưu thì mai nối theo bản đã sửa.
- Bảng hôm nay đứng yên: qua ngày mới, ai mở web đầu tiên thì web **tự chốt** bảng của ngày đó. Bấm **Chép sang Excel** thì bảng đó cũng được lưu luôn.
- **Citybus chỉ để đếm** mỗi người đã đi bao nhiêu chuyến trong tháng, tính mọi tuyến, tên tài xế thì dò lại bằng GPS3. **Ai đi ít được ưu tiên lên ca, ai đi nhiều được nghỉ trước.** Phân công trên Citybus không làm đổi bảng tài.
- Ai vắng, ai chạy thay hôm qua cũng lấy từ số chuyến đó, để người chạy thay về khuya không bị xếp đi sớm.

Số chuyến lấy lúc 3 giờ sáng và khi có người mở web, 30 phút mới hỏi lại một lần.

### 2. Xếp xe
- Giờ xuất bến giữ nguyên theo khung của tuyến.
- Xe xoay mỗi ngày 1 nấc, tuyến 55 là 2 nấc. Tuyến 157 cứ 2 tuần đảo đầu bến vào thứ Hai.
- Tháng đặt mấy xe thì ngày nào cũng phải đủ mấy xe. Thiếu thì đưa xe dự phòng vào. Hết xe dự phòng thì báo đỏ "CHƯA CÓ XE" để điều độ gõ biển số.

### 3. Loại người không đi được
- Người đã đăng ký off: luôn được nghỉ.
- Người đang chạy tuyến khác ngày đó.
- Người 5 ngày liền không chạy và không đăng ký off (đo 56 ngày thật: nghỉ tới 5 ngày thì 2/3 hôm sau vẫn chưa đi làm). Có tên trên Citybus lại, hoặc điều độ bấm "Cho chạy lại", thì xếp như thường.
- Người điều độ đặt "Tạm không sắp".

### 4. Chọn người cho từng ca
Web cân tất cả các điều dưới đây cùng một lúc cho cả tuyến, rồi chọn cách xếp tốt nhất:

| Điều kiện | Cách làm |
|---|---|
| Tránh lật ca | Lật ca là nghỉ dưới 10 tiếng giữa 2 ca. Đây là điều nặng nhất, nghỉ càng ít càng tránh. |
| Chiều lên sáng | Để người chạy chiều nghỉ một ngày rồi mới lên sáng. |
| Sáng qua chiều | Đi thẳng, không cần nghỉ ở giữa. |
| Công bằng | Ai ít chuyến trong tháng chạy trước, ai nhiều chuyến nghỉ trước. |
| Ôm xe | Người ôm xe chạy xe mình, chỉ nhường khi đã hơn người lót khoảng 2 đến 3 ca. Người lót off đi thay khi họ nghỉ. |
| Tuyến 55 | Tài xế ôm theo cặp xe và chỉ chạy cặp xe đó. Tiếp viên không ôm xe, chia theo công cho đều. |
| Đầu bến | Ai cũng bắt đầu ca ở bến của mình, theo ô Đầu bến trong Nhân sự. Người lót thì linh hoạt hơn, để trống hoặc ghi "2 đầu" thì bến nào cũng được. |
| Đổi ca (anh chốt 01/01/2027) | Xe xoay hết 1 vòng (từ lốt đầu về lốt cuối) thì 2 người ôm xe đổi ca cho nhau, để không ai ôm mãi giờ xấu. Tuyến 30 và 157 là 6 hoặc 7 ngày, tuyến 158 là 4 ngày. Xe nào hết vòng ngày nào thì cặp đó đổi ngày đó, không dồn cả tuyến. Hôm đổi, web ưu tiên cho người đang ca chiều nghỉ; hết người dư thì vẫn đổi và báo cam Lật ca. Đổi mà làm hụt người thì dời sang hôm sau. Tuyến 55 đã xoay sáng, gãy, chiều mỗi ngày nên giữ nguyên. Người lót: chạy một ca quá 4 ngày thì tìm lúc đổi. |
| 1 người 1 xe (anh chốt 01/01/2027) | Không xếp 1 người đi 2 xe trong cùng 1 ca. Xếp tay mà bị vậy thì báo đỏ. Không tính xe hư có xe rảnh vào thay, và ca gãy tuyến 55 (sáng 1 xe, chiều 1 xe của cặp). |
| Nghỉ đều | Chạy liền 6 ngày thì ưu tiên cho nghỉ, càng lâu càng ưu tiên. |
| Mai xin nghỉ | Hôm nay ưu tiên chạy ca chiều. |
| Cố định ca | Ai cố định sáng hoặc chiều thì chỉ xếp đúng ca đó. |

Chọn ai ôm xe, ai lót off ở màn **Nhân sự**, cột **Ôm xe**. Xe đã đủ người thì web hỏi ai nhường chỗ.

### 5. Thiếu người vẫn phải đủ xe
Làm lần lượt, hết cách này mới tới cách sau:
1. Lấy người dư của chính tuyến đó.
2. Người ca sáng làm luôn ca chiều **trên chính xe đó**, ưu tiên người ít chuyến. Chỗ thiếu nằm ở xe khác thì người ca chiều của xe này sang xe kia. Tuyến 55 thiếu lái thì bỏ ca gãy trước, 2 lái còn lại chạy xe mình cả ngày; cặp xe nào thiếu tới 2 lái thì mới mượn tài ôm cặp khác.
3. Có người phải lật ca, chọn người được nghỉ lâu nhất.
4. Báo đỏ THIẾU để điều độ gọi người.

Web **không** tự lấy người đang off, cũng không tự lấy người tuyến khác. Hai việc đó do điều độ quyết.

## Ngày nghỉ
- Ở màn Đăng ký off, ô có dấu "–" là ngày **nên nghỉ**: web đang cho người đó nghỉ sẵn, đủ người và hợp lúc chuyển từ chiều lên sáng. Đầu cột cam là vừa kín suất, đỏ là quá suất.
- Nút **Tự xếp ngày nghỉ**: web chọn cho mỗi người đủ 4 ngày NT trong tháng từ các ngày nên nghỉ, cách nhau ít nhất 3 ngày. Điều độ xem danh sách rồi mới bấm ghi. Ngày đã đăng ký giữ nguyên.

## Có người bận đột xuất
1. So **bảng tài đã lưu** của ngày đó với số chuyến mỗi người chạy thật (Citybus, tài xế dò lại bằng GPS3).
2. Web chỉ ra ai vắng, ai bớt chuyến, ai chạy thay, ai không có trong bảng mà có chạy. Xem ở Bảng tài của ngày đó, màn Hôm nay cũng báo.
3. **Sắp ngày mai, ngày mốt:** người chạy thay nhiều chuyến thì được nghỉ trước, người vắng tính là đã nghỉ, ai về khuya thì tránh xếp ca sáng.
4. Người đó mai còn bận thì bấm **Mai nghỉ** ngay trong bảng, web tự sắp người khác.

- Bảng tài trên web mà trùng dưới 85% số người đang chạy thật thì web chỉ báo là bảng chưa đúng, không kể tên từng người.
- GPS3 sai thẻ thì bấm **Citybus đúng**, chuyến trả về cho người Citybus ghi. Thẻ chỉ khớp một phần chuyến thì web ghi "chưa chắc" và không tự chuyển.
- Đi trễ dưới 60 phút vẫn coi là sẽ chạy, chưa tính mất chuyến.

## Màn Đối chiếu: hôm đó ai đi bao nhiêu chuyến
Chọn ngày, chọn tuyến là thấy từng tài xế, tiếp viên: **Citybus ghi mấy chuyến, GPS thấy mấy chuyến**, khớp hay lệch. Ai lệch thì nằm trên cùng, tô đỏ.
- **Tài xế** dò theo tên người quẹt thẻ trên GPS3. Citybus ghi người này mà GPS là người khác thì web chỉ ra chuyến nào, xe nào, ai mới là người lái, và **ai đã chỉnh** trên Citybus, lúc mấy giờ.
- **Chỉnh nhầm** là tên vốn đúng như GPS rồi bị đổi sang người khác.
- **Quên rút thẻ:** người ca trước chưa đăng xuất nên GPS còn tên họ, mà Citybus không ai đổi tên. Web vẫn tính cho người ca sau.
- **Tiếp viên** không quẹt thẻ, GPS không có tên. Web dò xem chiếc xe họ đi có chạy chuyến đó không.
- Số chuyến để sắp lịch ngày sau tính theo người GPS thấy lái. GPS sai thì bấm **Citybus đúng**.
- Đêm nào web cũng tự đếm ngày hôm qua, lệch thì báo ở màn Hôm nay.

## Đối chiếu GPS3 với Citybus
- Tài xế quẹt thẻ trên GPS3 mỗi lần lái, nên so được người lái thật với người ghi trên Citybus.
- So theo cột **Lịch chạy** trên Citybus, không theo giờ bấm đi, về.
- Apps Script tự lấy cả Citybus lẫn GPS3 lúc 3 giờ sáng rồi so các ngày vừa qua. GPS3 đổi mật khẩu thì bấm **Nối lại** ở bảng đối chiếu.
- Web chỉ cảnh báo **sai tên tài xế của đúng ngày đang xem**. Xem ngày 25 thì chỉ soát ngày 25.
- Mở ngày nào chưa soát thì web tự soát, khoảng 10 giây. Bấm **Soát lại** sau khi sửa trên Citybus.
- Người trước quên rút thẻ khi giao ca thì Citybus vẫn đúng, web không báo.
- Web chỉ báo, không tự đổi trên Citybus. Điều độ xem lại, sửa trên Citybus thì chỗ đó tự mất.
- Tiếp viên không quẹt thẻ nên không đối chiếu được.

## Khi có người báo bận gấp
Bấm vào tên người đó, chọn **Báo bận**. Web ghi off, thay đúng người đó và báo ai vào thay.
Người khác giữ nguyên chỗ, chỉ dời khi không dời thì thiếu người hoặc có người bị lật ca.

## Ô người nghỉ trong ngày, tất cả các tuyến
Nằm bên phải bảng tài, để điều độ gọi khi thiếu người.

- **Ai có tên:** mọi người của 4 tuyến không có lịch chạy ngày đó.
- **Lý do:** Dư (không xin nghỉ, ngày đó đủ người), NT, P, Ro, ĐT, Ô, O (đã đăng ký), Tạm nghỉ, Nghỉ dài.
- **Thứ tự:** tuyến đang xem trước, trong mỗi tuyến người Dư đứng đầu. Tối qua về muộn thì chữ cam kèm giờ về, đừng xếp ca sáng.
- **Cách xếp:** gọi được thì kéo tên thả vào bảng tài. Người đang off thì web hỏi lại, đồng ý mới bỏ ngày off và xếp vào.
- **Công:** chạy tuyến nào thì tính công ở tuyến đó, ghi là tăng cường.

## Phần của điều độ
1. Đăng ký ngày nghỉ cho nhân viên, hoặc bấm Tự xếp ngày nghỉ.
2. Đặt số xe chạy mỗi ngày của từng tháng.
3. Bấm Báo bận khi có người nghỉ gấp, gọi người trong ô người nghỉ khi thiếu.
4. Xem lại rồi đưa lịch lên Citybus.

## Đã thử với chuyến thật
Chạy lại từ 01/11 đến 25/12/2026, đúng những người có mặt từng ngày (số thật → web sắp):

| Tuyến | Lật ca | Nghỉ dưới 8 tiếng | Chạy 2 ca |
|---|---|---|---|
| 157 | 269 → 28 | 217 → 18 | 138 → 136 |
| 158 | 77 → 8 | 72 → 8 | 20 → 22 |
| 30 | 383 → 68 | 229 → 20 | 226 → 250 |
| 55 | 858 → 671 | 413 → 124 | 75 → 60 |

Tuyến 55 chạy kiểu 2 xe 3 lái nên ngày nào cũng có người vừa về muộn phải đi sớm. Với số người hiện có, thấp nhất cũng khoảng 610 lượt.

Chi tiết nghiệp vụ ở [nghiep-vu.md](nghiep-vu.md). Các con số chỉnh được nằm ở `GIA` trong `sap-lich.js`.
