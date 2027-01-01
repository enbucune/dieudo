# Nghiệp vụ bảng tài và công

Rút ra ngày 25/12/2026 từ: bảng tài 157 (30/07–26/12), bảng tài 158 (01–26/12, thiếu ngày 15),
bảng công tuyến 30 và 55 tháng 12. Chỗ nào là suy luận thì ghi rõ.

## 1. Từ dùng
- **Lốt**: chuỗi chuyến của một xe trong ngày. Giờ của các lốt cố định, chỉ có xe đổi lốt.
- **Vòng xe**: thứ tự các xe theo giờ ra bến đầu ngày, mỗi đầu bến một vòng.
- **Tổ ôm xe**: 2 lái xe + 2 tiếp viên đi theo một xe (LX1/TV1 một ca, LX2/TV2 ca kia).
- **Lót off / cơ động**: người không ôm xe, chạy thay khi người ôm xe nghỉ.
- **Xuống ca**: người nghỉ ngày hôm đó.
- **Xe định biên**: số xe chạy theo biểu đồ. Ngoài ra có xe dự phòng và xe mượn tuyến khác;
  xe thay thì nhận nguyên lốt của xe nghỉ.

## 2. Hai kiểu tuyến
| | 157 | 158 |
|---|---|---|
| Đầu bến | 2 (Văn Thánh, Trương Gia Mô) | 1 (Văn Thánh, chạy vòng) |
| Chuyến/ngày | 158 | 79 |
| Xe chạy | 13 (có ngày 11 hoặc 12) | 4 |
| Vòng xe | 7 xe VT + 6 xe TGM | 4 xe |
| Chuyến/xe | 12–13 | 19–20 |

## 3. Quay xe
1. **Mỗi ngày xoay 1 nấc**: xe chạy lốt đầu hôm nay thì mai xuống lốt cuối, các xe khác lên 1 lốt.
   Tuyến 2 đầu bến thì mỗi đầu xoay riêng.
   Kiểm tháng 12, tuyến 157 đúng 306/313 chỗ (chỗ lệch chủ yếu do thay xe); tuyến 158 đúng hết,
   trừ ngày 10/12 không xoay và ngày 11/12 nhảy 2 nấc để bù.
2. **Thứ Hai đổi ca**: tổ ca sáng sang ca chiều và ngược lại. Ai ghi (s)/(c) sau tên thì giữ nguyên ca.
3. **Tuyến 2 đầu bến: cứ 2 tuần, vào thứ Hai, đảo đầu bến**. Các lần đã đảo: 10/08, 24/08, 07/09, 21/09, 05/10,
   19/10, 02/11, 16/11, 30/11, 14/12. Lần tới theo nhịp này: 28/12/2026.
   Cách làm: xoay 1 nấc như thường, rồi hai vòng đổi chỗ cho nhau. Khi 7 + 6 xe thì 1 xe ở lại đầu Văn Thánh
   (30/11 và 14/12 là hai vị trí khác nhau, nên để điều độ chọn).

### Mỗi tuyến một khung
| Tuyến | Xe | Quay xe | Đổi ca | Người cần/ngày |
|---|---|---|---|---|
| 157 | 13 | 1 nấc/ngày, đảo đầu bến 2 tuần/lần | thứ Hai | 26 + 26 |
| 158 | 4 | 1 nấc/ngày | thứ Hai | 8 + 8 |
| 30 | 13 hoặc 12, đều 154 chuyến | 1 nấc/ngày, mỗi bến một vòng, không đảo bến | **Chủ nhật** | 2 lái, 2 tiếp viên mỗi xe |
| 55 | 16 (từ 18/12; trước đó 17), 216 chuyến | **2 nấc/ngày** (nguyên cặp xe), mỗi bến một vòng, không đảo bến | xoay từng ngày, xem dưới | 24 + 24 |

Tuyến 30 và 55 lấy từ chuyến chạy thật tháng 12/2026 trên Citybus, vì file bảng tài có sẵn đã cũ (tuyến 55 tháng 11 chạy 17 xe, xoay 1 nấc).

**Lịch chạy** (giờ xuất bến - giờ về bến) theo Citybus: 157 mỗi chuyến 55 phút, 30 là 50, 55 là 45, 158 là 25 (có 28 chuyến ghi 30).

**Tuyến 55 chạy "2 xe 3 lái"** (file Excel cũng ghi vậy). Hai xe đi cặp với 3 lái xe và 3 tiếp viên cố định:
- Xe 1: lái ca gãy chạy 4 chuyến đầu, lái ca chiều chạy phần còn lại; 1 tiếp viên cả ngày.
- Xe 2: lái ca sáng chạy 8 chuyến đầu, lái ca gãy chạy phần còn lại; tiếp viên sáng 6 chuyến, tiếp viên chiều phần còn lại.
- Mỗi ngày mỗi người chuyển một bước: lái xe sáng → gãy → chiều → sáng; tiếp viên sáng → cả ngày → chiều → sáng.
- Khi chạy 17 xe thì xe thứ 17 không có người ôm, chạy bằng người lót. Kiểu ca đi theo xe.
- Đối chiếu 17–29/11: đúng người đúng ca 95%; vòng xe tính từ 28/11 tới 7/12 đúng từng xe.

### Giao ca và chọn người lót
- **Giao ca cố định theo lốt**, không theo xe: tuyến 157 lốt Văn Thánh giao sau 6 chuyến, lốt Trương Gia Mô sau 5 chuyến; tuyến 158 sau 10 chuyến.
- **Biểu đồ giờ cố định theo số xe**: 157 có sẵn bản 13, 12 và 11 xe, đều đủ 158 chuyến.
- **Từ 25/12/2026 web sắp theo luật công bằng của anh**, không theo đúng nhịp "thứ Hai đổi ca" của bảng tài cũ nữa:
  - Ai đăng ký off thì chắc chắn nghỉ. Phần dư người còn lại cho người nhiều chuyến nghỉ, người ít chuyến chạy.
  - Người ôm xe vẫn chạy xe mình (giả lập tháng 1: 95–100%), chỉ nhường khi đã nhiều hơn người lót khoảng 2–3 ca.
  - Không để ai về tối rồi sáng sớm đi lại (nghỉ dưới 10 tiếng). Bảng tài cũ tuyến 157 mỗi thứ Hai có khoảng 2/3 người ca sáng bị vậy, vì cả tuyến đổi ca cùng ngày.
    Nên từng cặp ôm xe đổi ca lúc người ca chiều được nghỉ, sau khoảng 4–7 ngày.
  - **Anh chốt 01/01/2027, thay cách trên:** xe xoay hết 1 vòng thì 2 người ôm xe đổi ca cho nhau. Cách cũ né lật ca quá nên khi không có người dư thì không ai đổi: để web sắp tới 28/02/2027, có người 58 ngày liền toàn ca 1, có người toàn ca 2.
    Luật mới: ca 1 và ca 2 mỗi người chênh trung bình 2–4 ngày (trước khoảng 30). Đổi lại, tuyến nào không có người dư thì người từ chiều lên sáng nghỉ 7–9 tiếng vào hôm đổi; có đủ người lót (thử với 7 người ở tuyến 157) thì gần như không còn.
  - Tuyến 55 (2 xe 3 lái) không tránh hết được: mỗi nhóm mỗi ngày có 2 người về muộn mà chỉ 1 việc đi trễ, nên ngày nào cũng ít nhất 1 người lật ca, trừ khi người đó được nghỉ.
  - **Tuyến 55, anh chốt 27/12/2026:** tài xế ôm xe vì có trách nhiệm với xe, tài lót off đi thay khi tài ôm nghỉ (24 tài ôm 8 cặp xe, 5 tài lót). Tiếp viên không ôm xe.
    Giả lập tháng 1: tài ôm chạy xe mình 100%; mỗi ngày 3,2–3,9 lái và khoảng 3 tiếp viên nghỉ dưới 10 tiếng (bảng tài thật 25–27/12: 8 lái, 7–9 tiếp viên); số chuyến tiếp viên chênh 13 thay vì 31–41.
  - Vì sao tuyến 55 luôn có người nghỉ ngắn: mỗi ngày cần 16 lái đi sớm (8 sáng, 8 gãy) mà hôm trước 16 lái về tối (8 gãy, 8 chiều). Ngày nghỉ đặt sau ca chiều hoặc gãy thì đỡ, đặt sau ca sáng thì không.
  - Chạy liền quá 6 ngày thì web ưu tiên cho nghỉ.
  - Sáng qua chiều không cần nghỉ ở giữa. Chiều lên sáng mới cần ngày nghỉ.
  - **Tháng chạy mấy xe thì ngày nào cũng đủ mấy xe, và đủ người cho số xe đó.** Xe hư thì xe dự phòng vào thay. Off quá suất thì có người chạy 2 ca: người chạy sáng làm luôn ca chiều.
    Không còn cách nào khác mới có người lật ca. Lái xe tuyến 55 không ghép 2 ca được, nên thiếu người thì 2 lái còn lại của cặp xe chạy xe mình cả ngày.
  - Giả lập cả tháng 1 so với cách cũ, mỗi người không hoặc có 3 ngày off: lật ca 157 từ 93–96 lượt còn 0–3, tuyến 30 từ 93–96 còn 0–3, 158 từ 26–27 còn 0, 55 từ 434–479 còn 246–315.
  - **Chạy lại bằng chuyến thật 01/11–25/12/2026** (đúng những người có mặt từng ngày, đúng số xe), thật → web sắp:
    | Tuyến | Lật ca | Nghỉ dưới 8 tiếng | Chạy 2 ca | 2 ca hai ngày liền |
    |---|---|---|---|---|
    | 157 | 269 → 28 | 217 → 18 | 138 → 136 | 11 → 0 |
    | 158 | 77 → 8 | 72 → 8 | 20 → 22 | 3 → 0 |
    | 30 | 383 → 68 | 229 → 20 | 226 → 250 | 37 → 10 |
    | 55 | 858 → 671 | 413 → 124 | 75 → 60 | 2 → 0 |
  - Tuyến 55 không giảm thêm được: tính theo số người có mặt thì ít nhất cũng khoảng 610 lượt trong 55 ngày. Muốn hết phải có 2 lái xe, 2 tiếp viên cho mỗi xe (32 + 32 người).
  - Người thật sự đi làm ít hơn danh sách: tuyến 157 có 33 lái xe nhưng mỗi ngày khoảng 25 người đi, cần 26. Tuyến 30 khoảng 23 người đi, cần 26 (13 xe). Nên tháng nào cũng phải có người chạy 2 ca.
  - Nếu 30% số người nghỉ chỉ báo bận sau khi chốt lịch: web vẫn đủ người, lật ca tuyến 157 T11 là 39 lượt; quên ghi thay người lên web thì thành 85, có số Citybus thì còn 45.
- Cách cũ, để đối chiếu: **Chủ xe nghỉ thì người lót vào thay.** Web chọn theo thứ tự: không off, không đang chạy tuyến khác, đúng ca nếu người đó cố định ca;
  tránh người vừa chạy ca 2 chiều hôm trước vào ca 1 sáng nay; ưu tiên người ít chuyến trong tháng; chủ xe nghỉ nhiều ngày thì giữ người lót cũ.
- Trước 25/12/2026, hết người lót thì web để "Thiếu". **Nay web tự xếp người chạy 2 ca cho đủ** (xem trên), điều độ đổi lại thành tăng cường nếu mượn được.
- Đối chiếu 24/11–26/12 (máy chỉ biết dữ liệu tới hôm trước và ai nghỉ): tuyến 157 xe đúng lốt 97% ngày thường, chủ xe đúng xe đúng ca 95%;
  tuyến 158 lần lượt 100% và 98%. Số chỗ máy báo thiếu bằng đúng số lượt chạy 2 ca thật. Người lót cụ thể chỉ trùng 53% và 67%.

### Rút xe, thêm xe
- **Giờ xuất bến không đổi.** Xe nào về bến trước thì chạy trước (đôn xe). Chia theo luật này, tuyến 157 chạy 11, 12, 13 xe
  ra trùng từng chuyến với bảng tài thật, nên số xe chưa có bảng tài sẵn thì web cũng chia như vậy.
- **Thời gian tối thiểu** từ lúc rời bến này tới lúc rời bến kia: 157 là 55 phút, 30 là 50, 55 là 45 (số ghi trong file của điều độ);
  158 là 40 phút (ngắn nhất đang chạy). Dưới mức này web báo dễ trễ.
- **Chạm giờ:** xe đi 05:00 - 05:50 thì chuyến sau phải sau 05:50. Khung đang chạy của 4 tuyến không chạm; 157 rút còn 12 xe thì có 15 chuyến sát giờ (về và đi cùng phút), 10 xe thì 48 chuyến.
- **Rút cả ngày:** xe ra khỏi vòng, các ngày sau cũng chạy ít xe hơn tới khi thêm lại.
- **Rút từ một chuyến** (xe hư giữa ngày) hoặc **thêm xe từ một giờ:** chỉ tính cho ngày đó. Có xe thay ngay thì người giữ nguyên.
- **Tăng cường:** người của tuyến khác được mượn sang. Không tính vào suất off, web chỉ gợi ý, điều độ tự chọn. Người đã cho mượn thì tuyến gốc không xếp nữa.

## 4. Suất off mỗi ngày
Mỗi xe cần 2 lái xe và 2 tiếp viên một ngày (ca sáng + ca chiều), nên:

    suất off trong ngày = số người của tuyến − 2 × số xe chạy

Riêng tuyến 55 thay "2 × số xe" bằng số người cần theo khung (16 xe cần 24 lái, 24 tiếp viên).

Tính riêng lái xe và tiếp viên. Duyệt quá số này thì phải có người chạy 2 ca hoặc bớt xe.

| Tháng 12 | Người | Cần/ngày | Suất off/ngày |
|---|---|---|---|
| 157 lái xe (13 xe) | 33 | 26 | 7 |
| 157 tiếp viên (13 xe) | 29 | 26 | 3 |
| 158 lái xe | 10 | 8 | 2 |
| 158 tiếp viên | 9 | 8 | 1 |

"Người" là ai có chạy ít nhất 1 ngày trong tháng, gồm cả người nghỉ dài và người đang chạy ở tuyến khác,
nên suất thật có thể thấp hơn. Trên web, người để "Tạm không sắp" không tính vào đây.

Từ 01 đến 26/12 tuyến 157 có 22 lượt lái xe và 28 lượt tiếp viên chạy 2 ca (đếm theo số chuyến:
từ 1,5 ca bình thường trở lên là 2 ca). Riêng 26/12 có 7 tiếp viên chạy 2 ca.

## 5. Bảng công
Mỗi tháng một bảng, mỗi tuyến một sheet, tách lái xe và tiếp viên. Cột: mã NV, tên, chi nhánh, SĐT,
đầu tài (bến của người đó, hoặc "Lót …"), ngày 1–31.

| Mã | Nghĩa | Công thức đang đếm |
|---|---|---|
| `1` | Ngày công | có |
| `NT` | Nghỉ tuần | có |
| `P` | Phép | có |
| `Ô` | Ốm hưởng BHXH | có |
| `O` | Vô kỷ luật | có |
| `Ro` | Không lương | có |
| `ĐT` | Đi học đào tạo, không tính công | **không** |

Chi nhánh `TC` có lẽ là tăng cường (suy luận). Có người ghi "HCM - 157" trong bảng công tuyến 55: người của
tuyến 157 sang chạy lót.

Anh chốt 25/12/2026: công tính bằng **số chuyến chạy thực tế** trong ngày (link dữ liệu gửi sau).
Bảng tài chỉ là kế hoạch, không dùng để chốt công.
