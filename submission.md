# PHIẾU NỘP BÀI – HACKATHON 01 (150 PHÚT)

- **Mã đề:** 01
- **Họ và tên:** Lê Toàn
- **Lớp:** AIDD
- **Link repository GitHub:** https://github.com/letoan0902/AIDriven-Session09-Hackathon01
- **Hệ điều hành:** Windows 11
- **Phiên bản Java, Gradle, Node:** Java 17.0.17 (Temurin) · Gradle 8.14.3 · Node v26.4.0 (npm 11.4.2) · MySQL 8.0.43

---

## 1. Tóm tắt quy trình AI-Driven & Tài liệu trong repository
Liệt kê đường dẫn các tệp quy ước, phân tích/đặc tả và kế hoạch bạn đã tạo trong repository:

```text
Quy ước cho agent : AGENTS.md
                    (lệnh chạy/kiểm kèm kết quả mong đợi, cấu trúc thư mục, quy ước code, điều cấm — dòng nào cũng kiểm được)
Đặc tả yêu cầu    : docs/requirements.md
                    (7 giả định đã chốt G1–G7, hợp đồng API, luật nghiệp vụ Vấn đề 1–3,
                     bảng trường hợp biên + kết quả mong đợi, mục "Ngoài phạm vi")
Kế hoạch          : docs/plan.md (Bước 0–8, mỗi bước có tệp chạm tới + lệnh kiểm + kết quả mong đợi)
Kiểm chứng        : pawcare-clinic/scripts/evidence.mjs  — 58 bước gọi API thật, tự so với kỳ vọng (mục 2–4)
                    pawcare-clinic/backend/src/test/...   — PricingPolicyTest (8), DateParserTest (3): gradle test
                    docs/evidence/ui-01..07                — ảnh thao tác thật trên React UI
Quy trình         : commit gốc → tài liệu (AGENTS/spec/plan) → backend nền + unit test → backend Vấn đề 1–3
                    → chạy evidence.mjs trên MySQL thật → frontend → thao tác UI + npm run build → phiếu nộp.
                    Mỗi bước một commit (mục 6). Agent làm theo AGENTS.md; mọi kết quả ghi ở đây là output chạy
                    thật, không chép lời báo của agent. evidence.mjs chạy lại 2 lần trên DB vừa nạp: kết quả giống hệt.
An toàn bí mật    : không mở, không commit pawcare-clinic/.env (git check-ignore ở mục 6). Backend đọc
                    DB_USERNAME/DB_PASSWORD từ biến môi trường; dùng tài khoản MySQL riêng cho app (chỉ quyền trên pawcare_db).
API đã làm        : GET /api/stays?petName=&status= · GET /api/stays/{id} · POST /api/stays
                    POST /api/stays/{id}/cancel · POST /api/stays/{id}/reschedule {newDate} · GET /api/stays/{id}/reschedules
                    POST /api/stays/{id}/complete {loyaltyCode?} · GET /api/reports/daily?date=   (lỗi luôn { "error": "..." })
MySQL mở rộng     : stays + reschedule_count, total_fee, discount, final_amount, loyalty_code; bảng mới reschedule_logs
                    (old_date, new_date, notice_days, fee, performed_on) — trong pawcare-clinic/database/init.sql,
                    9 dòng INSERT mẫu giữ nguyên.
```

---

## 2. Bằng chứng chạy thật – Vấn đề 1 (Quản lý đơn cốt lõi: Danh sách, Lọc, Tạo đơn, Huỷ đơn)
Dán đầu vào và kết quả chạy thực tế (cả ca thành công lẫn ca lỗi biên như tìm `" milo "`, trạng thái sai, đầy 4 chuồng, huỷ đơn đã huỷ):

Cách chạy lại đúng các kết quả dưới đây (TODAY mặc định `2026-12-20`):
1. `Get-Content pawcare-clinic/database/init.sql | mysql -u <user> -p` (nạp lại 9 đơn mẫu)
2. `cd pawcare-clinic/backend; $env:PAWCARE_TODAY="2026-12-20"; gradle bootRun`
3. `node pawcare-clinic/scripts/evidence.mjs` → in đúng các dòng dưới (mục 2–4), kết thúc `58/58 bước khớp kỳ vọng`.

Trên giao diện React: `docs/evidence/ui-01-danh-sach-tu-mysql.jpg`, `ui-02-loc-ten-milo-co-khoang-trang.jpg`, `ui-03-tao-don-thanh-cong.jpg`, `ui-04-tao-don-day-cho-409.png`.

```text
PawCare evidence — API http://localhost:8080 — health: {"ok":true,"today":"2026-12-20"}

==================== VẤN ĐỀ 1: DANH SÁCH, LỌC, TẠO, HUỶ ====================

[01] Danh sách đầy đủ, tăng dần theo id
> GET /api/stays
< HTTP 200
[
  {"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-22","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":3,"petName":"Lucky","ownerName":"Le Thu Ha","kennelType":"LARGE","checkInDate":"2026-12-20","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":4,"petName":"Kiki","ownerName":"Pham Gia Huy","kennelType":"SMALL","checkInDate":"2026-12-28","nights":1,"totalPrice":200000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":5,"petName":"Max","ownerName":"Do Hai Nam","kennelType":"LARGE","checkInDate":"2026-12-15","nights":2,"totalPrice":500000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":6,"petName":"Su","ownerName":"Vo Lan Chi","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":7,"petName":"Bi","ownerName":"Hoang Duc Anh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":8,"petName":"Na","ownerName":"Bui Thanh Mai","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},
  {"id":9,"petName":"Xoai","ownerName":"Dang Quang Vinh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
]
✔ khớp kỳ vọng

[02] Lọc tên " milo " (khoảng trắng 2 đầu, chữ thường)
> GET /api/stays?petName=+milo+   params={"petName":" milo "}
< HTTP 200
[
  {"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
]
✔ khớp kỳ vọng

[03] Lọc tên "MI" + trạng thái BOOKED
> GET /api/stays?petName=MI&status=BOOKED   params={"petName":"MI","status":"BOOKED"}
< HTTP 200
[
  {"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
]
✔ khớp kỳ vọng

[04] Lọc trạng thái CANCELLED
> GET /api/stays?status=CANCELLED   params={"status":"CANCELLED"}
< HTTP 200
[
  {"id":4,"petName":"Kiki","ownerName":"Pham Gia Huy","kennelType":"SMALL","checkInDate":"2026-12-28","nights":1,"totalPrice":200000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
]
✔ khớp kỳ vọng

[05] Lọc trạng thái sai "DONE" → 400
> GET /api/stays?status=DONE   params={"status":"DONE"}
< HTTP 400
{"error":"Invalid status 'DONE'. Allowed values: BOOKED, CANCELLED, COMPLETED"}
✔ khớp kỳ vọng

[06] Tạo đơn LARGE 3 đêm → 201, totalPrice = 250.000 × 3
> POST /api/stays  {"petName":"Coco","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":3}
< HTTP 201
{"id":10,"petName":"Coco","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":3,"totalPrice":750000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[07] Tạo đơn SMALL 2 đêm → 201, totalPrice = 200.000 × 2
> POST /api/stays  {"petName":"Tom","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2}
< HTTP 201
{"id":11,"petName":"Tom","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[08] Tạo đơn LARGE 5 đêm (dùng cho trần PAW10)
> POST /api/stays  {"petName":"Rex","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":5}
< HTTP 201
{"id":12,"petName":"Rex","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":5,"totalPrice":1250000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[09] Tạo đơn SMALL 1 đêm ngày 21/12 (dùng cho phí 15% báo trước 1 ngày)
> POST /api/stays  {"petName":"Pi","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-21","nights":1}
< HTTP 201
{"id":13,"petName":"Pi","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-21","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[10] Đầy 4 chuồng SMALL ngày 26/12 → 409
> POST /api/stays  {"petName":"Full","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1}
< HTTP 409
{"error":"No SMALL kennel available on 2026-12-26 (4/4 BOOKED)"}
✔ khớp kỳ vọng

[11] Ngày không có thật 2026-02-31 → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-02-31","nights":1}
< HTTP 400
{"error":"checkInDate is not a valid calendar date: 2026-02-31"}
✔ khớp kỳ vọng

[12] Sai định dạng ngày 26-12-2026 → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"26-12-2026","nights":1}
< HTTP 400
{"error":"checkInDate must use format YYYY-MM-DD, got: 26-12-2026"}
✔ khớp kỳ vọng

[13] Ngày nhận trước TODAY (2026-12-19) → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-19","nights":1}
< HTTP 400
{"error":"checkInDate must not be before today (2026-12-20)"}
✔ khớp kỳ vọng

[14] Số đêm 0 → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":0}
< HTTP 400
{"error":"nights must be between 1 and 30, got: 0"}
✔ khớp kỳ vọng

[15] Số đêm 31 → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":31}
< HTTP 400
{"error":"nights must be between 1 and 30, got: 31"}
✔ khớp kỳ vọng

[16] Số đêm 2.5 (không nguyên) → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2.5}
< HTTP 400
{"error":"nights must be an integer from 1 to 30, got: 2.5"}
✔ khớp kỳ vọng

[17] Tên thú cưng rỗng → 400
> POST /api/stays  {"petName":"   ","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":1}
< HTTP 400
{"error":"petName is required"}
✔ khớp kỳ vọng

[18] Loại chuồng sai "MEDIUM" → 400
> POST /api/stays  {"petName":"Bad","ownerName":"Khach Kiem Thu","kennelType":"MEDIUM","checkInDate":"2026-12-24","nights":1}
< HTTP 400
{"error":"Invalid kennelType 'MEDIUM'. Allowed values: SMALL, LARGE"}
✔ khớp kỳ vọng

[19] Huỷ đơn #10 đang BOOKED → 200 CANCELLED
> POST /api/stays/10/cancel
< HTTP 200
{"id":10,"petName":"Coco","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":3,"totalPrice":750000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[20] Đơn #10 vẫn còn trong MySQL sau khi huỷ
> GET /api/stays?petName=coco   params={"petName":"coco"}
< HTTP 200
[
  {"id":10,"petName":"Coco","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":3,"totalPrice":750000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
]
✔ khớp kỳ vọng

[21] Huỷ lại đơn đã huỷ #10 → 409
> POST /api/stays/10/cancel
< HTTP 409
{"error":"Only BOOKED stays can be cancelled (stay #10 is CANCELLED)"}
✔ khớp kỳ vọng

[22] Huỷ đơn CANCELLED #4 → 409
> POST /api/stays/4/cancel
< HTTP 409
{"error":"Only BOOKED stays can be cancelled (stay #4 is CANCELLED)"}
✔ khớp kỳ vọng

[23] Huỷ đơn COMPLETED #5 → 409
> POST /api/stays/5/cancel
< HTTP 409
{"error":"Only BOOKED stays can be cancelled (stay #5 is COMPLETED)"}
✔ khớp kỳ vọng

[24] Huỷ đơn không tồn tại #999 → 404
> POST /api/stays/999/cancel
< HTTP 404
{"error":"Stay #999 not found"}
✔ khớp kỳ vọng
```

---

## 3. Bằng chứng chạy thật – Vấn đề 2 (Đổi ngày nhận chuồng & Lịch sử đổi lịch)
Dán đầu vào và kết quả chạy thực tế (phí 0%, phí 15%, phí 30%, chặn lần 3, chặn đầy 4 chỗ cùng loại, lịch sử đổi):

Tóm tắt: phí 0% [26], [30] · phí 15% báo trước 2 ngày [27] và 1 ngày [28] · phí 30% trong ngày nhận + tách sức chứa SMALL/LARGE [29] · chặn lần 3 [31] · chặn đầy 4 SMALL [25] · sai trạng thái/không có [32]–[34] · ngày trùng/quá khứ/sai/thiếu [35]–[38] · lịch sử lưu MySQL [39]–[41]. Trên giao diện: `docs/evidence/ui-05-doi-lich-phi-15-va-lich-su.jpg`.

```text
==================== VẤN ĐỀ 2: ĐỔI NGÀY NHẬN CHUỒNG & LỊCH SỬ ====================

[25] #1 SMALL sang 26/12 (đã đủ 4 SMALL) → 409
> POST /api/stays/1/reschedule  {"newDate":"2026-12-26"}
< HTTP 409
{"error":"No SMALL kennel available on 2026-12-26 (4/4 BOOKED)"}
✔ khớp kỳ vọng

[26] #1 (25/12, báo trước 5 ngày) → 27/12: miễn phí
> POST /api/stays/1/reschedule  {"newDate":"2026-12-27"}
< HTTP 200
{"stay":{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-27","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":1,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},"fee":0,"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","noticeDays":5,"fee":0,"performedOn":"2026-12-20"}]}
✔ khớp kỳ vọng

[27] #2 (22/12, báo trước 2 ngày, 600.000) → 29/12: phí 15% = 90.000
> POST /api/stays/2/reschedule  {"newDate":"2026-12-29"}
< HTTP 200
{"stay":{"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":1,"totalFee":90000,"discount":0,"finalAmount":null,"loyaltyCode":null},"fee":90000,"history":[{"id":2,"stayId":2,"oldDate":"2026-12-22","newDate":"2026-12-29","noticeDays":2,"fee":90000,"performedOn":"2026-12-20"}]}
✔ khớp kỳ vọng

[28] #13 (21/12, báo trước 1 ngày, 200.000) → 23/12: phí 15% = 30.000
> POST /api/stays/13/reschedule  {"newDate":"2026-12-23"}
< HTTP 200
{"stay":{"id":13,"petName":"Pi","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-23","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":1,"totalFee":30000,"discount":0,"finalAmount":null,"loyaltyCode":null},"fee":30000,"history":[{"id":3,"stayId":13,"oldDate":"2026-12-21","newDate":"2026-12-23","noticeDays":1,"fee":30000,"performedOn":"2026-12-20"}]}
✔ khớp kỳ vọng

[29] #3 LARGE (20/12 = TODAY, 500.000) → 26/12 (đủ 4 SMALL nhưng LARGE còn chỗ): phí 30% = 150.000
> POST /api/stays/3/reschedule  {"newDate":"2026-12-26"}
< HTTP 200
{"stay":{"id":3,"petName":"Lucky","ownerName":"Le Thu Ha","kennelType":"LARGE","checkInDate":"2026-12-26","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":1,"totalFee":150000,"discount":0,"finalAmount":null,"loyaltyCode":null},"fee":150000,"history":[{"id":4,"stayId":3,"oldDate":"2026-12-20","newDate":"2026-12-26","noticeDays":0,"fee":150000,"performedOn":"2026-12-20"}]}
✔ khớp kỳ vọng

[30] #1 lần đổi thứ 2 (27/12 → 28/12, báo trước 7 ngày): miễn phí
> POST /api/stays/1/reschedule  {"newDate":"2026-12-28"}
< HTTP 200
{"stay":{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-28","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null},"fee":0,"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","noticeDays":5,"fee":0,"performedOn":"2026-12-20"},{"id":5,"stayId":1,"oldDate":"2026-12-27","newDate":"2026-12-28","noticeDays":7,"fee":0,"performedOn":"2026-12-20"}]}
✔ khớp kỳ vọng

[31] #1 lần đổi thứ 3 → 409
> POST /api/stays/1/reschedule  {"newDate":"2026-12-30"}
< HTTP 409
{"error":"Stay #1 has already been rescheduled 2 times (limit reached)"}
✔ khớp kỳ vọng

[32] Đổi đơn CANCELLED #4 → 409
> POST /api/stays/4/reschedule  {"newDate":"2026-12-30"}
< HTTP 409
{"error":"Only BOOKED stays can be rescheduled (stay #4 is CANCELLED)"}
✔ khớp kỳ vọng

[33] Đổi đơn COMPLETED #5 → 409
> POST /api/stays/5/reschedule  {"newDate":"2026-12-30"}
< HTTP 409
{"error":"Only BOOKED stays can be rescheduled (stay #5 is COMPLETED)"}
✔ khớp kỳ vọng

[34] Đổi đơn không tồn tại #999 → 404
> POST /api/stays/999/reschedule  {"newDate":"2026-12-30"}
< HTTP 404
{"error":"Stay #999 not found"}
✔ khớp kỳ vọng

[35] Ngày mới trùng ngày cũ (#6 đang 26/12) → 400
> POST /api/stays/6/reschedule  {"newDate":"2026-12-26"}
< HTTP 400
{"error":"newDate must be different from the current checkInDate (2026-12-26)"}
✔ khớp kỳ vọng

[36] Ngày mới trước TODAY (2026-12-19) → 400
> POST /api/stays/6/reschedule  {"newDate":"2026-12-19"}
< HTTP 400
{"error":"newDate must not be before today (2026-12-20)"}
✔ khớp kỳ vọng

[37] Ngày mới không có thật (2026-02-30) → 400
> POST /api/stays/6/reschedule  {"newDate":"2026-02-30"}
< HTTP 400
{"error":"newDate is not a valid calendar date: 2026-02-30"}
✔ khớp kỳ vọng

[38] Thiếu newDate → 400
> POST /api/stays/6/reschedule  {}
< HTTP 400
{"error":"newDate is required (format YYYY-MM-DD)"}
✔ khớp kỳ vọng

[39] Lịch sử đổi lịch của #1 (lưu bền vững MySQL)
> GET /api/stays/1/reschedules
< HTTP 200
[
  {"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","noticeDays":5,"fee":0,"performedOn":"2026-12-20"},
  {"id":5,"stayId":1,"oldDate":"2026-12-27","newDate":"2026-12-28","noticeDays":7,"fee":0,"performedOn":"2026-12-20"}
]
✔ khớp kỳ vọng

[40] Lịch sử đổi lịch của #2
> GET /api/stays/2/reschedules
< HTTP 200
[
  {"id":2,"stayId":2,"oldDate":"2026-12-22","newDate":"2026-12-29","noticeDays":2,"fee":90000,"performedOn":"2026-12-20"}
]
✔ khớp kỳ vọng

[41] Lịch sử của đơn không tồn tại #999 → 404
> GET /api/stays/999/reschedules
< HTTP 404
{"error":"Stay #999 not found"}
✔ khớp kỳ vọng
```

Bổ sung – đơn `BOOKED` đã quá ngày nhận chuồng (số ngày báo trước < 0) → 409. TODAY giữ mặc định `2026-12-20`; API không cho tạo đơn ngày quá khứ nên chèn trực tiếp bằng SQL ngay sau khi chạy `evidence.mjs`:

```text
mysql> INSERT INTO pawcare_db.stays (pet_name, owner_name, kennel_type, check_in_date, nights, total_price, status)
       VALUES ('Mun', 'Khach Qua Han', 'SMALL', '2026-12-18', 1, 200000, 'BOOKED'); SELECT LAST_INSERT_ID() AS new_id;
new_id
14
> POST /api/stays/14/reschedule  {"newDate":"2026-12-24"}
< HTTP 409
{"error":"Check-in date 2026-12-18 has already passed; the stay can no longer be rescheduled"}
```
Cùng luật có unit test `PricingPolicyTest.passedCheckInDateCannotBeRescheduled` (mục 6: `gradle test`, 11/11 test qua).

---

## 4. Bằng chứng chạy thật – Vấn đề 3 (Hoàn tất đơn với PAW10 & Báo cáo theo ngày)
Dán đầu vào và kết quả chạy thực tế (hoàn tất đơn #2 có PAW10, từ chối mã sai/đơn 1 đêm, báo cáo ngày 2026-12-29 & 2026-12-26):

Tóm tắt: #2 PAW10 → discount 60.000, finalAmount = 600.000 + 90.000 − 60.000 = 630.000 [42] · mã sai [43] (đơn vẫn BOOKED [44]) · PAW10 đơn 1 đêm [45] · không mã [46] · trần 100.000 [47] · chặn đổi/huỷ/hoàn tất sau COMPLETED [48]–[50] · báo cáo 29/12 [53], 26/12 [54], 24/12 [55] · ngày thiếu/sai [56]–[58]. Trên giao diện: `docs/evidence/ui-06-hoan-tat-paw10-va-bao-cao-29-12.jpg`, tải lại trang dữ liệu còn: `ui-07-tai-lai-trang-du-lieu-con.jpg`.

```text
==================== VẤN ĐỀ 3: HOÀN TẤT ĐƠN & BÁO CÁO NGÀY ====================

[42] Hoàn tất #2 với PAW10: discount 60.000, finalAmount = 600.000 + 90.000 − 60.000
> POST /api/stays/2/complete  {"loyaltyCode":"PAW10"}
< HTTP 200
{"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"COMPLETED","rescheduleCount":1,"totalFee":90000,"discount":60000,"finalAmount":630000,"loyaltyCode":"PAW10"}
✔ khớp kỳ vọng

[43] Mã sai "SALE50" → 400
> POST /api/stays/1/complete  {"loyaltyCode":"SALE50"}
< HTTP 400
{"error":"Invalid loyaltyCode 'SALE50'"}
✔ khớp kỳ vọng

[44] Đơn #1 vẫn BOOKED sau khi bị từ chối
> GET /api/stays/1
< HTTP 200
{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-28","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":0,"discount":0,"finalAmount":null,"loyaltyCode":null}
✔ khớp kỳ vọng

[45] PAW10 cho đơn 1 đêm (#6) → 400
> POST /api/stays/6/complete  {"loyaltyCode":"PAW10"}
< HTTP 400
{"error":"PAW10 requires a stay of at least 2 nights (stay #6 has 1)"}
✔ khớp kỳ vọng

[46] Hoàn tất #11 không nhập mã: discount 0
> POST /api/stays/11/complete
< HTTP 200
{"id":11,"petName":"Tom","ownerName":"Khach Kiem Thu","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":400000,"loyaltyCode":null}
✔ khớp kỳ vọng

[47] Hoàn tất #12 (1.250.000) với PAW10: giảm tối đa 100.000
> POST /api/stays/12/complete  {"loyaltyCode":"PAW10"}
< HTTP 200
{"id":12,"petName":"Rex","ownerName":"Khach Kiem Thu","kennelType":"LARGE","checkInDate":"2026-12-24","nights":5,"totalPrice":1250000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":100000,"finalAmount":1150000,"loyaltyCode":"PAW10"}
✔ khớp kỳ vọng

[48] Đổi lịch #2 sau COMPLETED → 409
> POST /api/stays/2/reschedule  {"newDate":"2026-12-30"}
< HTTP 409
{"error":"Only BOOKED stays can be rescheduled (stay #2 is COMPLETED)"}
✔ khớp kỳ vọng

[49] Huỷ #2 sau COMPLETED → 409
> POST /api/stays/2/cancel
< HTTP 409
{"error":"Only BOOKED stays can be cancelled (stay #2 is COMPLETED)"}
✔ khớp kỳ vọng

[50] Hoàn tất lại #2 → 409
> POST /api/stays/2/complete  {"loyaltyCode":"PAW10"}
< HTTP 409
{"error":"Only BOOKED stays can be completed (stay #2 is COMPLETED)"}
✔ khớp kỳ vọng

[51] Hoàn tất đơn CANCELLED #4 → 409
> POST /api/stays/4/complete
< HTTP 409
{"error":"Only BOOKED stays can be completed (stay #4 is CANCELLED)"}
✔ khớp kỳ vọng

[52] Hoàn tất đơn không tồn tại #999 → 404
> POST /api/stays/999/complete
< HTTP 404
{"error":"Stay #999 not found"}
✔ khớp kỳ vọng

[53] Báo cáo 2026-12-29
> GET /api/reports/daily?date=2026-12-29   params={"date":"2026-12-29"}
< HTTP 200
{"date":"2026-12-29","capacity":{"SMALL":{"used":0,"available":4,"total":4},"LARGE":{"used":0,"available":4,"total":4}},"revenue":{"completedCount":1,"grossRevenue":600000,"totalRescheduleFee":90000,"totalDiscount":60000,"netRevenue":630000}}
✔ khớp kỳ vọng

[54] Báo cáo 2026-12-26
> GET /api/reports/daily?date=2026-12-26   params={"date":"2026-12-26"}
< HTTP 200
{"date":"2026-12-26","capacity":{"SMALL":{"used":4,"available":0,"total":4},"LARGE":{"used":1,"available":3,"total":4}},"revenue":{"completedCount":0,"grossRevenue":0,"totalRescheduleFee":0,"totalDiscount":0,"netRevenue":0}}
✔ khớp kỳ vọng

[55] Báo cáo 2026-12-24 (2 đơn hoàn tất)
> GET /api/reports/daily?date=2026-12-24   params={"date":"2026-12-24"}
< HTTP 200
{"date":"2026-12-24","capacity":{"SMALL":{"used":0,"available":4,"total":4},"LARGE":{"used":0,"available":4,"total":4}},"revenue":{"completedCount":2,"grossRevenue":1650000,"totalRescheduleFee":0,"totalDiscount":100000,"netRevenue":1550000}}
✔ khớp kỳ vọng

[56] Báo cáo thiếu ngày → 400
> GET /api/reports/daily
< HTTP 400
{"error":"date is required (format YYYY-MM-DD)"}
✔ khớp kỳ vọng

[57] Báo cáo ngày sai 2026-13-01 → 400
> GET /api/reports/daily?date=2026-13-01   params={"date":"2026-13-01"}
< HTTP 400
{"error":"date is not a valid calendar date: 2026-13-01"}
✔ khớp kỳ vọng

[58] Báo cáo sai định dạng 2026/12/26 → 400
> GET /api/reports/daily?date=2026%2F12%2F26   params={"date":"2026/12/26"}
< HTTP 400
{"error":"date must use format YYYY-MM-DD, got: 2026/12/26"}
✔ khớp kỳ vọng

==================== TỔNG KẾT: 58/58 bước khớp kỳ vọng ====================
```

---

## 5. Phản biện mã agent – Vấn đề 4 (`sample-agent.diff`)

Số dòng tính theo tệp `sample-agent.diff`; ví dụ dùng dữ liệu mẫu với TODAY = 2026-12-20.

| STT | Vị trí / Đoạn mã lỗi | Hậu quả khi chạy thực tế | Cách sửa đúng |
|---|---|---|---|
| 1 | Dòng 9–11, hàm `cancelStay`: agent **xoá** khối `if (stay.getStatus() != StayStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, ...) }`. | Huỷ được cả đơn đã `CANCELLED`/`COMPLETED`, luôn trả 200 thay vì 409. Ví dụ `POST /api/stays/5/cancel` biến đơn #5 Max (`COMPLETED`, đã thu tiền) thành `CANCELLED`: đơn rơi khỏi thống kê "đơn hoàn tất" của báo cáo ngày, doanh thu thực thu bị sai; huỷ lại #4 vẫn "thành công" nên lễ tân không biết mình thao tác nhầm. Vi phạm luật Vấn đề 1 và Vấn đề 3 (sau `COMPLETED` không được huỷ). | Giữ kiểm tra trạng thái trước khi đổi: `if (stay.getStatus() != StayStatus.BOOKED) throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled");`. Bài làm: `StayService.requireBooked(stay, "cancelled")`; bằng chứng [21]–[23], [49] trả 409. |
| 2 | Dòng 27: `stayRepository.countByCheckInDateAndStatus(newDate, StayStatus.BOOKED)` so với `MAX_CAPACITY_PER_TYPE`. | Đếm gộp SMALL + LARGE nhưng so với giới hạn 4 **mỗi loại** → từ chối sai, mất công suất. Ví dụ dời #3 Lucky (LARGE) sang 26/12: ngày đó có 4 SMALL, 0 LARGE → code agent đếm 4 → 409 "full" dù chuồng LARGE còn trống cả 4 chỗ. Cả ngày chỉ nhận tối đa 4 đơn cho cả hai loại thay vì 4 + 4, mất doanh thu. | Đếm theo đúng loại chuồng của đơn: `stayRepository.countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), StayStatus.BOOKED)`. Bằng chứng [29]: #3 LARGE sang 26/12 → 200; [25]: SMALL sang 26/12 → 409. |
| 3 | Dòng 32–35: `long daysBefore = ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate);` rồi tính phí theo `daysBefore`. | Tính "số ngày dời" (ngày cũ → ngày mới) thay vì "số ngày báo trước" (TODAY → ngày nhận cũ), nên phí sai và không chặn đơn quá hạn. Ví dụ: #2 Bong (22/12 → 29/12) phải trả 15% = 90.000 nhưng agent ra 7 ngày → 0 đ; #3 Lucky nhận chuồng hôm nay phải trả 30% = 150.000 nhưng agent ra 6 ngày → 0 đ; #1 Milo báo trước 5 ngày (miễn phí) dời 25/12 → 27/12 lại bị thu 15% = 60.000 (agent ra 2 ngày); dời sang ngày sớm hơn cho số âm → 0 đ (#2 22/12 → 21/12 lẽ ra 90.000); đơn đã quá ngày nhận (< 0) vẫn đổi được thay vì 409. | Tính trước khi đổi ngày: `long noticeDays = ChronoUnit.DAYS.between(clock.today(), stay.getCheckInDate());` (`clock.today()` đọc `PAWCARE_TODAY`). `noticeDays < 0` → 409; `>= 3` → 0; `1–2` → `Math.round(totalPrice * 0.15)`; `0` → `Math.round(totalPrice * 0.30)`. Bài làm: `StayService.rescheduleStay` + `PricingPolicy.rescheduleFee`; bằng chứng [26]–[30] và ca quá hạn bổ sung ở mục 3. |

Lỗi phụ thấy thêm (ngoài 3 lỗi chính):
- Dòng 41 `return new RescheduleResponse(stay, fee, List.of());`: không ghi bảng lịch sử và trả `history` rỗng, nên mất dấu vết từng lần đổi (vi phạm "lưu bền vững từng lần đổi"). Sửa: lưu `RescheduleLog(oldDate, newDate, noticeDays, fee, today)`, lấy `oldDate` trước khi gán ngày mới, rồi trả lịch sử đọc từ DB (bằng chứng [39], [40]).
- Không kiểm `newDate` khác ngày nhận hiện tại và không trước TODAY (`parseStrictDate` chỉ kiểm định dạng): dời về quá khứ vẫn được; "dời" sang đúng ngày cũ còn bị thu 30% vì `daysBefore = 0`. Sửa: trả 400 như bằng chứng [35], [36].

---

## 6. Rà soát thay đổi, Build React & Lịch sử Git
Dán kết quả `git log --oneline`, `git diff --stat` (hoặc `git log --stat -n 3`), `git status` và kết quả `npm run build` ở `frontend/`:

Rà soát phạm vi: so với commit gốc chỉ đổi tài liệu (`AGENTS.md`, `docs/`), mã backend mới trong `pawcare-clinic/backend/src`, frontend `src/`, `database/init.sql` (thêm cột và bảng, giữ 9 dòng INSERT) và `scripts/evidence.mjs`. Không chạm `sample-agent.diff`, `.env`, `.env.example`, `build.gradle`, `application.properties`, `CorsConfig`, `HealthController`. Kết quả dưới đây chụp ngay trước commit cuối; commit cuối chỉ thêm tệp `submission.md` này.

```text
PS> git log --oneline
499b420 Kiem chung: kich ban evidence.mjs (58 buoc goi API that, tu so ky vong) + anh thao tac React UI
6c78695 Frontend: ghep noi React voi API (loc, tao, huy, doi lich + lich su, hoan tat PAW10, bao cao ngay)
000d43d Backend Van de 1-3: danh sach/loc/tao/huy, doi lich co phi + lich su, hoan tat PAW10, bao cao ngay
785d3f5 Backend nen: mo rong MySQL (cot phi/giam gia, bang reschedule_logs), entity, repository, BusinessClock, DateParser, PricingPolicy + unit test
0c754d6 Docs: quy uoc agent (AGENTS.md), dac ta yeu cau va ke hoach truoc khi code
1e8a769 Base: starter-kit goc truoc khi chinh sua

PS> git diff --stat 1e8a769..HEAD      # so voi commit goc (starter-kit chua sua)
 AGENTS.md                                          |  35 +++
 docs/evidence/ui-01-danh-sach-tu-mysql.jpg         | Bin 0 -> 58416 bytes
 .../ui-02-loc-ten-milo-co-khoang-trang.jpg         | Bin 0 -> 29418 bytes
 docs/evidence/ui-03-tao-don-thanh-cong.jpg         | Bin 0 -> 29864 bytes
 docs/evidence/ui-04-tao-don-day-cho-409.png        | Bin 0 -> 32426 bytes
 docs/evidence/ui-05-doi-lich-phi-15-va-lich-su.jpg | Bin 0 -> 33157 bytes
 .../ui-06-hoan-tat-paw10-va-bao-cao-29-12.jpg      | Bin 0 -> 31758 bytes
 docs/evidence/ui-07-tai-lai-trang-du-lieu-con.jpg  | Bin 0 -> 28010 bytes
 docs/plan.md                                       |  39 +++
 docs/requirements.md                               |  63 ++++
 .../java/com/pawcare/config/BusinessClock.java     |  27 ++
 .../com/pawcare/controller/ReportController.java   |  24 ++
 .../com/pawcare/controller/StayController.java     |  66 +++++
 .../main/java/com/pawcare/dto/CompleteRequest.java |   5 +
 .../java/com/pawcare/dto/CreateStayRequest.java    |   5 +
 .../java/com/pawcare/dto/DailyReportResponse.java  |  22 ++
 .../com/pawcare/dto/RescheduleLogResponse.java     |  19 ++
 .../java/com/pawcare/dto/RescheduleRequest.java    |   4 +
 .../java/com/pawcare/dto/RescheduleResponse.java   |   7 +
 .../main/java/com/pawcare/dto/StayResponse.java    |  28 ++
 .../main/java/com/pawcare/entity/KennelType.java   |  17 ++
 .../java/com/pawcare/entity/RescheduleLog.java     |  64 ++++
 .../src/main/java/com/pawcare/entity/Stay.java     |  83 ++++++
 .../main/java/com/pawcare/entity/StayStatus.java   |   7 +
 .../java/com/pawcare/exception/ApiException.java   |  17 ++
 .../pawcare/exception/GlobalExceptionHandler.java  |  66 +++++
 .../repository/RescheduleLogRepository.java        |   9 +
 .../com/pawcare/repository/StayRepository.java     |  25 ++
 .../main/java/com/pawcare/service/DateParser.java  |  34 +++
 .../java/com/pawcare/service/PricingPolicy.java    |  51 ++++
 .../java/com/pawcare/service/ReportService.java    |  52 ++++
 .../main/java/com/pawcare/service/StayService.java | 258 ++++++++++++++++
 .../java/com/pawcare/service/DateParserTest.java   |  41 +++
 .../com/pawcare/service/PricingPolicyTest.java     |  56 ++++
 pawcare-clinic/database/init.sql                   |  21 +-
 pawcare-clinic/frontend/src/App.jsx                | 326 ++++++++++++++++++---
 pawcare-clinic/frontend/src/api.js                 |  48 +++
 pawcare-clinic/frontend/src/styles.css             |  14 +
 pawcare-clinic/scripts/evidence.mjs                | 169 +++++++++++
 39 files changed, 1663 insertions(+), 39 deletions(-)

PS> git status
On branch main
nothing to commit, working tree clean

PS> git ls-files | Select-String '\.env$|node_modules|backend/build/|\.gradle/'   # kiem khong commit bi mat/thu muc build
PS> git check-ignore -v pawcare-clinic/.env pawcare-clinic/backend/build pawcare-clinic/backend/.gradle pawcare-clinic/frontend/node_modules
pawcare-clinic/.gitignore:1:.env	pawcare-clinic/.env
pawcare-clinic/.gitignore:4:backend/build/	pawcare-clinic/backend/build
pawcare-clinic/.gitignore:5:backend/.gradle/	pawcare-clinic/backend/.gradle
pawcare-clinic/.gitignore:6:frontend/node_modules/	pawcare-clinic/frontend/node_modules

PS> cd pawcare-clinic/frontend; npm run build

> pawcare-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 32 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-93vPV8DU.css    1.76 kB │ gzip:  0.71 kB
dist/assets/index-DZJ9i3Gx.js   152.92 kB │ gzip: 49.05 kB
✓ built in 452ms

PS> cd pawcare-clinic/backend; gradle test
> Task :compileJava
> Task :processResources
> Task :classes
> Task :compileTestJava
> Task :processTestResources NO-SOURCE
> Task :testClasses
> Task :test
BUILD SUCCESSFUL in 9s
testsuite name="com.pawcare.service.DateParserTest" tests="3" skipped="0" failures="0" errors="0"
testsuite name="com.pawcare.service.PricingPolicyTest" tests="8" skipped="0" failures="0" errors="0"
```
