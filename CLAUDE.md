# Điều độ: nhân sự, đăng ký off, xem công, bảng tài

Web cho điều độ xe buýt (nhiều tuyến). Việc chính: xem danh sách nhân sự, nhân sự đăng ký lịch làm,
điều độ **duyệt phép off sao cho công bằng về công**. Bảng tài và bảng công là dữ liệu đi kèm.

Trả lời bằng tiếng Việt có dấu, gọi người dùng là "anh", xưng "em". Nói ngắn, việc gì cần anh quyết thì hỏi rõ.

## Đọc trước khi làm
- `tai-lieu/nghiep-vu.md`: luật quay xe, đổi ca, suất off, mã chấm công. Đã kiểm trên file Excel thật.
- `mau/tuyen-157.json` (2 đầu bến), `mau/tuyen-158.json` (1 đầu bến): biểu đồ giờ, vòng xe từng ngày
  và số ca từng người trong tháng 12/2026. Tên người đã thay bằng mã LX01, TV01…

## Chỗ để
- Repo này để riêng tư. Phần máy chủ là Google Apps Script, mã dự án nằm ở `appscript/.clasp.json` (đang trống).
- Đưa code lên Apps Script bằng `clasp` trên máy Mac của anh. Phiên Claude trên web không có đăng nhập đó.

## Luật cứng
- KHÔNG đưa tên, số điện thoại, mã nhân viên thật lên GitHub. File Excel thật để ở máy hoặc Google Sheet.
- Một người = một mã nhân viên. Có người chạy lót ở tuyến khác, nên công phải cộng mọi tuyến theo mã,
  không theo tên và không theo từng tuyến riêng.
- Số xe, số người, suất off khác nhau theo tuyến và theo ngày: tính từ dữ liệu, không viết cứng trong code.

## Chưa chốt (hỏi anh, đừng tự đoán)
1. Nhân viên tự đăng ký off trên điện thoại, hay điều độ nhập hộ?
2. Chạy 2 ca trong một ngày tính 1 hay 2 công?
3. Mã "ĐT" trong bảng công nghĩa là gì, có tính công không?
