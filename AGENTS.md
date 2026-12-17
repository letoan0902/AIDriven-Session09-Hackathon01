# Quy ước dự án PawCare (đọc trước mỗi phiên agent)

Ứng dụng nội bộ `pawcare-clinic`: Backend Java 17 + Spring Boot 3.3 (Gradle) + MySQL 8 ở cổng 8080, Frontend React + Vite ở cổng 5173.
Đặc tả: `docs/requirements.md` · Kế hoạch: `docs/plan.md` · Phiếu nộp: `submission.md`.

## Lệnh
- Nạp/làm mới dữ liệu mẫu: `Get-Content pawcare-clinic/database/init.sql | mysql -u <user> -p` (macOS: `mysql -u <user> -p < pawcare-clinic/database/init.sql`).
- Chạy backend: `cd pawcare-clinic/backend; $env:PAWCARE_TODAY="2026-12-20"; gradle bootRun` (tài khoản DB lấy từ biến môi trường `DB_USERNAME`, `DB_PASSWORD`).
- Kiểm backend sống: `curl http://localhost:8080/api/health` → `{"ok":true,"today":"2026-12-20"}`.
- Test đơn vị (không cần DB): `cd pawcare-clinic/backend; gradle test` → BUILD SUCCESSFUL.
- Frontend: `cd pawcare-clinic/frontend; npm install; npm run dev`; trước khi báo xong phải chạy `npm run build` không lỗi.
- Bằng chứng chạy thật (DB vừa nạp lại, backend đang chạy): `node pawcare-clinic/scripts/evidence.mjs`.

## Cấu trúc thư mục (backend: `pawcare-clinic/backend/src/main/java/com/pawcare/`)
- `entity/`: `Stay`, `RescheduleLog`, enum `StayStatus`, `KennelType` (giá/đêm nằm trong enum).
- `repository/`: Spring Data JPA (`StayRepository`, `RescheduleLogRepository`).
- `service/`: nghiệp vụ (`StayService`, `ReportService`), luật tính phí/giảm giá thuần (`PricingPolicy`), đọc ngày chặt (`DateParser`).
- `controller/`: REST, chỉ nhận/trả DTO, không chứa nghiệp vụ. `dto/`: record request/response.
- `config/`: `CorsConfig`, `BusinessClock` (ngày TODAY). `exception/`: `ApiException`, `GlobalExceptionHandler`.
- Frontend: `pawcare-clinic/frontend/src/api.js` (gọi API), `App.jsx` (giao diện). SQL: `pawcare-clinic/database/init.sql`.

## Quy ước code
- Tên tệp, lớp, biến, hàm, cột mới bằng tiếng Anh có nghĩa; cột MySQL viết `snake_case`, JSON viết `camelCase`.
- Ngày hôm nay chỉ lấy từ `BusinessClock.today()` (đọc `pawcare.today` ← `PAWCARE_TODAY`, mặc định `2026-12-20`); cấm `LocalDate.now()` trong nghiệp vụ.
- Ngày nhập vào luôn đọc bằng `DateParser.parseStrict` (`uuuu-MM-dd`, `ResolverStyle.STRICT`): `2026-02-31`, `2026-2-3` → 400.
- Mọi lỗi nghiệp vụ ném `ApiException(status, message)`; phản hồi lỗi luôn có dạng `{ "error": "..." }` (400 dữ liệu sai, 404 không thấy đơn, 409 xung đột trạng thái/sức chứa/giới hạn).
- Tiền là số nguyên VND (`int`); phần trăm làm tròn bằng `Math.round`. Sức chứa: tối đa 4 đơn `BOOKED` cùng `checkInDate` **và cùng** `kennelType`.
- Huỷ/hoàn tất/đổi lịch chỉ đổi trạng thái/cột, không bao giờ xoá dòng `stays`. Mỗi lần đổi lịch ghi một dòng `reschedule_logs`.

## Không được làm
- Không mở, không in, không commit `pawcare-clinic/.env` (bí mật); cấu hình mẫu nằm ở `.env.example`.
- Không đổi mốc TODAY mặc định `2026-12-20` trong mã hay cấu hình (chỉ đặt qua biến môi trường khi cần thử).
- Không sửa `sample-agent.diff` (đề bài dùng để phản biện) và không đổi 9 dòng `INSERT` mẫu trong `init.sql` (dữ liệu chấm bài).
- Không commit `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`: `git status` phải sạch trước mỗi commit.
- Không ghi kết quả vào `submission.md` nếu chưa chạy thật: chỉ dán output của `evidence.mjs`/lệnh đã chạy, không dán lời báo của agent.
