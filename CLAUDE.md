# Điều độ: nhân sự, đăng ký off, xem công, bảng tài

Web cho điều độ xe buýt (nhiều tuyến). Việc chính: xem danh sách nhân sự, nhân sự đăng ký lịch làm,
điều độ **duyệt phép off sao cho công bằng về công**. Bảng tài và bảng công là dữ liệu đi kèm.

Trả lời bằng tiếng Việt có dấu, gọi người dùng là "anh", xưng "em". Nói ngắn, việc gì cần anh quyết thì hỏi rõ.

## Đọc trước khi làm
- `tai-lieu/nghiep-vu.md`: luật quay xe, đổi ca, suất off, mã chấm công. Đã kiểm trên file Excel thật.
- `mau/tuyen-157.json` (2 đầu bến), `mau/tuyen-158.json` (1 đầu bến): biểu đồ giờ, vòng xe từng ngày
  và số ca từng người trong tháng 12/2026. Tên người đã thay bằng mã LX01, TV01…

## Chỗ để
- Repo này để riêng tư. Phần máy chủ là Google Apps Script, mã dự án nằm ở `appscript/.clasp.json`.
- Đưa code lên Apps Script bằng `clasp` trên máy Mac của anh. Phiên Claude trên web không có đăng nhập đó.

## Luật cứng
- KHÔNG đưa tên, số điện thoại, mã nhân viên thật lên GitHub. File Excel thật để ở máy hoặc Google Sheet.
- Một người = một mã nhân viên. Có người chạy lót ở tuyến khác, nên công phải cộng mọi tuyến theo mã,
  không theo tên và không theo từng tuyến riêng.
- Số xe, số người, suất off khác nhau theo tuyến và theo ngày: tính từ dữ liệu, không viết cứng trong code.

## Anh đã chốt (25/12/2026)
- Điều độ tự bấm ô off, nhân viên không đăng nhập. Mỗi người mỗi tháng: 4 lần bấm đầu là `NT`, lần thứ 5 là `P`
  (theo thứ tự bấm, không theo ngày). Bấm lại ô đã có thì xoá.
- `ĐT` = ngày đi học đào tạo: tính vào số người vắng trong ngày, không tính vào 4 NT + 1 P của người đó.
- **Công = số chuyến chạy thực tế trong ngày**, không phải 1 ngày = 1 công. Anh sẽ gửi link dữ liệu chạy sau.

## Đang có
- `appscript/index.html`: cả trang web (lưới off theo tháng, danh sách nhân sự có thêm/bỏ người và ghi đầu bến, nạp Excel). Đọc Excel ngay trên trình duyệt.
- `appscript/may-chu.js`: lưu vào 1 Google Sheet tự tạo. Off đi theo mã NV nên dùng chung cho mọi tuyến.
- Bản chạy thật là web app Apps Script, chỉ tài khoản của anh mở được (`access: MYSELF`).
  Đổi code thì `clasp push` rồi `clasp create-deployment -i <mã bản đang chạy>` để giữ nguyên link.
- Chạy thử không cần Google: `node thu/chay.js`, mở http://localhost:5310 (dữ liệu chỉ nằm trong bộ nhớ).

## Chưa chốt (hỏi anh, đừng tự đoán)
1. Lần bấm thứ 6 trở đi trong tháng ghi mã gì? Hiện web mở bảng cho chọn mã khác (Ô, O, Ro…).
2. Ngày đi đào tạo (`ĐT`) có được tính công không, vì hôm đó không có chuyến nào?
