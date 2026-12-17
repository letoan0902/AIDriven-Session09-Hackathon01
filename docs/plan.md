# Kế hoạch triển khai – PawCare

Spec: `docs/requirements.md` · Quy ước: `AGENTS.md`. Mỗi bước kết thúc bằng một lệnh kiểm và kết quả mong đợi; xong bước nào mới commit bước đó (`git diff --stat` chỉ được chạm tệp ghi trong bước).

### Bước 0: Commit gốc
- Việc: `git init`, commit nguyên starter-kit (không có `.env`).
- Kiểm: `git ls-files | Select-String "\.env$"` → không in gì; `git log --oneline` → 1 commit "Base".

### Bước 1: Tài liệu trước khi code
- Tệp: `AGENTS.md`, `docs/requirements.md`, `docs/plan.md`.
- Kiểm: `git diff --stat HEAD~1` → chỉ 3 tệp tài liệu.

### Bước 2: Lược đồ MySQL và entity
- Tệp: `database/init.sql` (thêm cột `reschedule_count`, `total_fee`, `discount`, `final_amount`, `loyalty_code` và bảng `reschedule_logs`; giữ nguyên 9 dòng INSERT), `entity/*`, `repository/*`.
- Kiểm: nạp `init.sql` rồi `SELECT COUNT(*) FROM stays` → 9; `gradle compileJava` → BUILD SUCCESSFUL.

### Bước 3: Nền chung
- Tệp: `config/BusinessClock`, `service/DateParser`, `service/PricingPolicy`, `exception/*`, test `PricingPolicyTest`, `DateParserTest`.
- Kiểm: `gradle test` → BUILD SUCCESSFUL (phí 0/15/30%, `d < 0` bị chặn, trần 100.000, `2026-02-31` sai).

### Bước 4: Vấn đề 1 (danh sách, lọc, tạo, huỷ)
- Tệp: `StayService`, `StayController`, `dto/*`.
- Kiểm: `curl "http://localhost:8080/api/stays?petName=%20milo%20"` → 200, chỉ id 1; `?status=DONE` → 400; tạo SMALL `2026-12-26` → 409; huỷ #4 → 409.

### Bước 5: Vấn đề 2 (đổi lịch + lịch sử)
- Tệp: `StayService.reschedule`, `RescheduleLog*`, endpoint `/reschedule`, `/reschedules`.
- Kiểm: #1 → `2026-12-27` fee 0; #2 → `2026-12-29` fee 90000; #3 → `2026-12-26` fee 150000; #1 → `2026-12-26` 409; lần 3 → 409; `GET /api/stays/1/reschedules` → 2 dòng.

### Bước 6: Vấn đề 3 (hoàn tất + báo cáo)
- Tệp: `StayService.complete`, `ReportService`, `ReportController`.
- Kiểm: hoàn tất #2 `PAW10` → discount 60000, finalAmount 630000; `SALE50` → 400; báo cáo `2026-12-29` → 1 đơn, 600000/90000/60000/630000; `2026-12-26` → SMALL 4/0, LARGE 1/3.

### Bước 7: Ghép nối React
- Tệp: `frontend/src/api.js`, `App.jsx`, `styles.css`.
- Kiểm: thao tác tạo/lọc/huỷ/đổi lịch/lịch sử/hoàn tất/báo cáo trên `http://localhost:5173`, F5 dữ liệu còn; `npm run build` → "built in", không lỗi; console trình duyệt không lỗi.

### Bước 8: Bằng chứng và phản biện
- Tệp: `scripts/evidence.mjs`, `submission.md` (bằng chứng, bảng 3 lỗi `sample-agent.diff`, git log/diff/status, build).
- Kiểm: nạp lại `init.sql`, chạy `node pawcare-clinic/scripts/evidence.mjs` → kết quả khớp bảng mục 4 của spec; `git status` sạch.
