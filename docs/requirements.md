# Đặc tả yêu cầu – PawCare (Hackathon 01, Đề 01)

Nguồn: đề `AIDD_Hackathon01_Exam01`, dữ liệu `pawcare-clinic/database/init.sql`. TODAY = `2026-12-20` (biến `PAWCARE_TODAY`).

## 1. Phạm vi và giả định đã chốt
| # | Điểm cần làm rõ | Quyết định |
|---|---|---|
| G1 | "Mỗi ngày tối đa 4 đơn BOOKED" tính theo ngày nào? | Theo `checkInDate` (ngày nhận chuồng) + `kennelType`. Không tính chồng đêm. Báo cáo công suất dùng cùng cách đếm. |
| G2 | Giá trị `status`, `kennelType`, mã ưu đãi có phân biệt hoa thường? | Có. Cắt khoảng trắng hai đầu rồi so khớp chính xác `BOOKED`/`CANCELLED`/`COMPLETED`, `SMALL`/`LARGE`, `PAW10`. |
| G3 | Tham số lọc rỗng (`petName=`, `status=`) | Coi như không lọc. |
| G4 | Ngày thực hiện đổi lịch | Lưu `performedOn` = TODAY của hệ thống (ngày nghiệp vụ). |
| G5 | Thứ tự kiểm khi đổi lịch | 404 → trạng thái (409) → ngày mới (400) → đã đổi 2 lần (409) → quá ngày nhận cũ (409) → đầy chỗ (409). |
| G6 | `finalAmount` của đơn chưa hoàn tất | `null`; `discount` mặc định 0. |
| G7 | `nights` gửi dạng chuỗi số (`"2"`) | Chấp nhận nếu là số nguyên; `2.5`, `"abc"`, `true` → 400. |

## 2. Hợp đồng API (mọi lỗi trả `{ "error": "..." }`)
| Phương thức | Đường dẫn | Thân yêu cầu | Thành công | Lỗi |
|---|---|---|---|---|
| GET | `/api/stays?petName=&status=` | | 200, mảng đơn tăng dần theo `id` | 400 status sai |
| GET | `/api/stays/{id}` | | 200, một đơn | 404 |
| POST | `/api/stays` | `petName`, `ownerName`, `kennelType`, `checkInDate`, `nights` | 201, đơn vừa tạo | 400, 409 đầy |
| POST | `/api/stays/{id}/cancel` | | 200, đơn `CANCELLED` | 404, 409 |
| POST | `/api/stays/{id}/reschedule` | `newDate` | 200, `{ stay, fee, history }` | 400, 404, 409 |
| GET | `/api/stays/{id}/reschedules` | | 200, lịch sử đổi lịch | 404 |
| POST | `/api/stays/{id}/complete` | `loyaltyCode` (tuỳ chọn) | 200, đơn `COMPLETED` có `discount`, `finalAmount` | 400, 404, 409 |
| GET | `/api/reports/daily?date=` | | 200, công suất + doanh thu | 400 |

Một đơn: `id, petName, ownerName, kennelType, checkInDate, nights, totalPrice, status, rescheduleCount, totalFee, discount, finalAmount, loyaltyCode`.

## 3. Luật nghiệp vụ
**Vấn đề 1.** Danh sách tăng dần theo `id`; `petName` tìm gần đúng, không phân biệt hoa thường, cắt khoảng trắng hai đầu. Tạo đơn: `petName`, `ownerName` không rỗng (≤ 100 ký tự), `kennelType` ∈ {SMALL 200.000, LARGE 250.000}/đêm, `checkInDate` đúng `YYYY-MM-DD`, ngày lịch có thật, ≥ TODAY, `nights` nguyên 1–30; `totalPrice = pricePerNight × nights`; trạng thái `BOOKED`. Huỷ chỉ từ `BOOKED`, giữ dòng dữ liệu.

**Vấn đề 2.** Chỉ đổi đơn `BOOKED`, tối đa 2 lần/đơn. `newDate` hợp lệ, khác ngày hiện tại, ≥ TODAY. Số ngày báo trước `d = TODAY → checkInDate cũ`: `d ≥ 3` phí 0; `d = 1..2` phí `round(15% × totalPrice)`; `d = 0` phí `round(30% × totalPrice)`; `d < 0` → 409. Sức chứa xét trên `newDate` cùng `kennelType`. Thành công: cập nhật `checkInDate`, `rescheduleCount + 1`, `totalFee += fee`, ghi `reschedule_logs(old_date, new_date, notice_days, fee, performed_on)`.

**Vấn đề 3.** Hoàn tất chỉ từ `BOOKED`. `loyaltyCode` rỗng → `discount = 0`; `PAW10` và `nights ≥ 2` → `discount = min(round(10% × totalPrice), 100.000)`; mã khác hoặc `PAW10` với đơn < 2 đêm → 400. `finalAmount = totalPrice + totalFee − discount`, trạng thái `COMPLETED`. Báo cáo ngày: công suất `BOOKED` theo từng loại (đã dùng / còn trống / tổng 4) và trên các đơn `COMPLETED` có `checkInDate` = ngày báo cáo: số đơn, Σ`totalPrice`, Σ`totalFee`, Σ`discount`, Σ`finalAmount`.

## 4. Trường hợp biên và kết quả mong đợi (dữ liệu mẫu, TODAY = 2026-12-20)
| Tình huống | Đầu vào | Kết quả |
|---|---|---|
| Tìm có khoảng trắng, hoa thường | `petName=" milo "` | 200, chỉ đơn #1 Milo |
| Trạng thái sai | `status=DONE` | 400 |
| Ngày không có thật / sai dạng | `2026-02-31`, `26-12-2026` | 400 |
| Ngày trước TODAY | `checkInDate=2026-12-19` | 400 |
| Số đêm ngoài 1–30 / không nguyên | `0`, `31`, `2.5` | 400 |
| Đầy 4 chỗ SMALL ngày 26/12 | tạo SMALL `2026-12-26` | 409 |
| Huỷ đơn đã huỷ / đã hoàn tất / không có | #4, #5, #999 | 409, 409, 404 |
| Đổi lịch báo trước 5 ngày | #1 (25/12) → `2026-12-27` | 200, `fee = 0` |
| Đổi lịch báo trước 2 ngày | #2 (22/12, 600.000) → `2026-12-29` | 200, `fee = 90.000` |
| Đổi lịch trong ngày nhận, LARGE sang ngày đầy SMALL | #3 (20/12, LARGE 500.000) → `2026-12-26` | 200, `fee = 150.000` |
| Đổi SMALL sang ngày đầy SMALL | #1 → `2026-12-26` | 409 |
| Lần đổi thứ 3 | #1 sau 2 lần | 409 |
| Ngày mới trùng ngày cũ / trước TODAY / sai | #6 → `2026-12-26`, `2026-12-19`, `2026-02-30` | 400 |
| Hoàn tất #2 với PAW10 | 3 đêm, đã có phí 90.000 | `discount = 60.000`, `finalAmount = 630.000` |
| Trần giảm giá | đơn 1.250.000 + PAW10 | `discount = 100.000` |
| Mã sai / PAW10 cho đơn 1 đêm | `SALE50`, #6 + `PAW10` | 400 |
| Sau COMPLETED | đổi lịch, huỷ, hoàn tất lại #2 | 409 |
| Báo cáo thiếu ngày / sai ngày | `date` trống, `2026-13-01`, `2026/12/26` | 400 |

## 5. Ngoài phạm vi (không làm)
- Đăng nhập, phân quyền, nhiều chi nhánh; sửa thông tin đơn (tên, số đêm, loại chuồng).
- Hoàn tiền khi huỷ, phí huỷ, thanh toán trực tuyến, xuất hoá đơn.
- Sức chứa theo từng đêm lưu trú (chồng đêm), báo cáo theo tháng hay khoảng ngày.
- Mã ưu đãi khác `PAW10`, giới hạn số lần dùng mã.
