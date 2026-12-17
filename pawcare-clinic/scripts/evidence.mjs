// Chay kich ban kiem chung that cho Van de 1, 2, 3 va so voi ket qua mong doi.
// Dieu kien: vua nap lai database/init.sql (9 don mau) va backend dang chay voi PAWCARE_TODAY=2026-12-20.
//   node pawcare-clinic/scripts/evidence.mjs            (API mac dinh http://localhost:8080)
//   $env:PAWCARE_API="http://localhost:8080"; node pawcare-clinic/scripts/evidence.mjs
// In ra: dau vao (phuong thuc, duong dan, than), ma HTTP, than phan hoi that, va dong "khop/KHONG khop".

const API = process.env.PAWCARE_API || 'http://localhost:8080';
let passed = 0;
let failed = 0;
let step = 0;

async function call(method, path, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await fetch(API + path, init);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json };
}

function show(value) {
  if (Array.isArray(value)) {
    return value.length === 0 ? '[]' : '[\n' + value.map((v) => '  ' + JSON.stringify(v)).join(',\n') + '\n]';
  }
  return JSON.stringify(value);
}

async function check(title, method, path, body, expectStatus, verify, note) {
  step += 1;
  const r = await call(method, path, body);
  let ok = r.status === expectStatus;
  let why = '';
  if (ok && verify) {
    const result = verify(r.body);
    if (result !== true) { ok = false; why = ' — ' + result; }
  }
  if (!ok && r.status !== expectStatus) why = ` — mong đợi HTTP ${expectStatus}`;
  ok ? passed++ : failed++;
  console.log(`\n[${String(step).padStart(2, '0')}] ${title}`);
  const query = path.includes('?') ? path.slice(path.indexOf('?') + 1) : '';
  const params = query ? `   params=${JSON.stringify(Object.fromEntries(new URLSearchParams(query)))}` : '';
  console.log(`> ${method} ${path}${params}${body !== undefined ? '  ' + (typeof body === 'string' ? body : JSON.stringify(body)) : ''}`);
  console.log(`< HTTP ${r.status}`);
  console.log(show(r.body));
  console.log(ok ? `✔ khớp kỳ vọng${note ? ' (' + note + ')' : ''}` : `✘ KHÔNG khớp${why}`);
  return r.body;
}

const ids = (list) => (Array.isArray(list) ? list.map((s) => s.id).join(',') : 'not a list');
const expectIds = (want) => (list) => ids(list) === want || `id nhận được ${ids(list)}, mong đợi ${want}`;
const fields = (want) => (obj) => {
  for (const [k, v] of Object.entries(want)) {
    const got = k.split('.').reduce((o, key) => (o == null ? undefined : o[key]), obj);
    if (got !== v) return `${k} = ${JSON.stringify(got)}, mong đợi ${JSON.stringify(v)}`;
  }
  return true;
};
const hasError = (body) => (body && typeof body.error === 'string') || 'thiếu trường "error"';
const q = (params) => '?' + new URLSearchParams(params).toString();

async function main() {
  const health = await call('GET', '/api/health');
  console.log(`PawCare evidence — API ${API} — health: ${JSON.stringify(health.body)}`);
  const all = await call('GET', '/api/stays');
  if (!Array.isArray(all.body) || ids(all.body) !== '1,2,3,4,5,6,7,8,9') {
    console.log('Dữ liệu chưa ở trạng thái mẫu: hãy nạp lại database/init.sql rồi chạy lại.');
    process.exit(2);
  }
  const create = (petName, kennelType, checkInDate, nights, ownerName = 'Khach Kiem Thu') =>
    ({ petName, ownerName, kennelType, checkInDate, nights });

  console.log('\n==================== VẤN ĐỀ 1: DANH SÁCH, LỌC, TẠO, HUỶ ====================');
  await check('Danh sách đầy đủ, tăng dần theo id', 'GET', '/api/stays', undefined, 200, expectIds('1,2,3,4,5,6,7,8,9'));
  await check('Lọc tên " milo " (khoảng trắng 2 đầu, chữ thường)', 'GET', '/api/stays' + q({ petName: ' milo ' }), undefined, 200, expectIds('1'));
  await check('Lọc tên "MI" + trạng thái BOOKED', 'GET', '/api/stays' + q({ petName: 'MI', status: 'BOOKED' }), undefined, 200, expectIds('1'));
  await check('Lọc trạng thái CANCELLED', 'GET', '/api/stays' + q({ status: 'CANCELLED' }), undefined, 200, expectIds('4'));
  await check('Lọc trạng thái sai "DONE" → 400', 'GET', '/api/stays' + q({ status: 'DONE' }), undefined, 400, hasError);
  await check('Tạo đơn LARGE 3 đêm → 201, totalPrice = 250.000 × 3', 'POST', '/api/stays', create('Coco', 'LARGE', '2026-12-24', 3), 201,
    fields({ id: 10, totalPrice: 750000, status: 'BOOKED', rescheduleCount: 0, totalFee: 0 }));
  await check('Tạo đơn SMALL 2 đêm → 201, totalPrice = 200.000 × 2', 'POST', '/api/stays', create('Tom', 'SMALL', '2026-12-24', 2), 201,
    fields({ id: 11, totalPrice: 400000, status: 'BOOKED' }));
  await check('Tạo đơn LARGE 5 đêm (dùng cho trần PAW10)', 'POST', '/api/stays', create('Rex', 'LARGE', '2026-12-24', 5), 201,
    fields({ id: 12, totalPrice: 1250000 }));
  await check('Tạo đơn SMALL 1 đêm ngày 21/12 (dùng cho phí 15% báo trước 1 ngày)', 'POST', '/api/stays', create('Pi', 'SMALL', '2026-12-21', 1), 201,
    fields({ id: 13, totalPrice: 200000 }));
  await check('Đầy 4 chuồng SMALL ngày 26/12 → 409', 'POST', '/api/stays', create('Full', 'SMALL', '2026-12-26', 1), 409, hasError);
  await check('Ngày không có thật 2026-02-31 → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '2026-02-31', 1), 400, hasError);
  await check('Sai định dạng ngày 26-12-2026 → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '26-12-2026', 1), 400, hasError);
  await check('Ngày nhận trước TODAY (2026-12-19) → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '2026-12-19', 1), 400, hasError);
  await check('Số đêm 0 → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '2026-12-24', 0), 400, hasError);
  await check('Số đêm 31 → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '2026-12-24', 31), 400, hasError);
  await check('Số đêm 2.5 (không nguyên) → 400', 'POST', '/api/stays', create('Bad', 'SMALL', '2026-12-24', 2.5), 400, hasError);
  await check('Tên thú cưng rỗng → 400', 'POST', '/api/stays', create('   ', 'SMALL', '2026-12-24', 1), 400, hasError);
  await check('Loại chuồng sai "MEDIUM" → 400', 'POST', '/api/stays', create('Bad', 'MEDIUM', '2026-12-24', 1), 400, hasError);
  await check('Huỷ đơn #10 đang BOOKED → 200 CANCELLED', 'POST', '/api/stays/10/cancel', undefined, 200, fields({ id: 10, status: 'CANCELLED' }));
  await check('Đơn #10 vẫn còn trong MySQL sau khi huỷ', 'GET', '/api/stays' + q({ petName: 'coco' }), undefined, 200,
    (l) => (ids(l) === '10' && l[0].status === 'CANCELLED') || 'không thấy dòng #10 CANCELLED');
  await check('Huỷ lại đơn đã huỷ #10 → 409', 'POST', '/api/stays/10/cancel', undefined, 409, hasError);
  await check('Huỷ đơn CANCELLED #4 → 409', 'POST', '/api/stays/4/cancel', undefined, 409, hasError);
  await check('Huỷ đơn COMPLETED #5 → 409', 'POST', '/api/stays/5/cancel', undefined, 409, hasError);
  await check('Huỷ đơn không tồn tại #999 → 404', 'POST', '/api/stays/999/cancel', undefined, 404, hasError);

  console.log('\n==================== VẤN ĐỀ 2: ĐỔI NGÀY NHẬN CHUỒNG & LỊCH SỬ ====================');
  await check('#1 SMALL sang 26/12 (đã đủ 4 SMALL) → 409', 'POST', '/api/stays/1/reschedule', { newDate: '2026-12-26' }, 409, hasError);
  await check('#1 (25/12, báo trước 5 ngày) → 27/12: miễn phí', 'POST', '/api/stays/1/reschedule', { newDate: '2026-12-27' }, 200,
    fields({ fee: 0, 'stay.checkInDate': '2026-12-27', 'stay.rescheduleCount': 1, 'stay.totalFee': 0, 'history.length': 1 }));
  await check('#2 (22/12, báo trước 2 ngày, 600.000) → 29/12: phí 15% = 90.000', 'POST', '/api/stays/2/reschedule', { newDate: '2026-12-29' }, 200,
    fields({ fee: 90000, 'stay.rescheduleCount': 1, 'stay.totalFee': 90000 }));
  await check('#13 (21/12, báo trước 1 ngày, 200.000) → 23/12: phí 15% = 30.000', 'POST', '/api/stays/13/reschedule', { newDate: '2026-12-23' }, 200,
    fields({ fee: 30000, 'stay.totalFee': 30000 }));
  await check('#3 LARGE (20/12 = TODAY, 500.000) → 26/12 (đủ 4 SMALL nhưng LARGE còn chỗ): phí 30% = 150.000', 'POST', '/api/stays/3/reschedule', { newDate: '2026-12-26' }, 200,
    fields({ fee: 150000, 'stay.kennelType': 'LARGE', 'stay.checkInDate': '2026-12-26', 'stay.totalFee': 150000 }));
  await check('#1 lần đổi thứ 2 (27/12 → 28/12, báo trước 7 ngày): miễn phí', 'POST', '/api/stays/1/reschedule', { newDate: '2026-12-28' }, 200,
    fields({ fee: 0, 'stay.rescheduleCount': 2, 'history.length': 2 }));
  await check('#1 lần đổi thứ 3 → 409', 'POST', '/api/stays/1/reschedule', { newDate: '2026-12-30' }, 409, hasError);
  await check('Đổi đơn CANCELLED #4 → 409', 'POST', '/api/stays/4/reschedule', { newDate: '2026-12-30' }, 409, hasError);
  await check('Đổi đơn COMPLETED #5 → 409', 'POST', '/api/stays/5/reschedule', { newDate: '2026-12-30' }, 409, hasError);
  await check('Đổi đơn không tồn tại #999 → 404', 'POST', '/api/stays/999/reschedule', { newDate: '2026-12-30' }, 404, hasError);
  await check('Ngày mới trùng ngày cũ (#6 đang 26/12) → 400', 'POST', '/api/stays/6/reschedule', { newDate: '2026-12-26' }, 400, hasError);
  await check('Ngày mới trước TODAY (2026-12-19) → 400', 'POST', '/api/stays/6/reschedule', { newDate: '2026-12-19' }, 400, hasError);
  await check('Ngày mới không có thật (2026-02-30) → 400', 'POST', '/api/stays/6/reschedule', { newDate: '2026-02-30' }, 400, hasError);
  await check('Thiếu newDate → 400', 'POST', '/api/stays/6/reschedule', {}, 400, hasError);
  await check('Lịch sử đổi lịch của #1 (lưu bền vững MySQL)', 'GET', '/api/stays/1/reschedules', undefined, 200,
    (l) => (Array.isArray(l) && l.length === 2 && l[0].oldDate === '2026-12-25' && l[1].newDate === '2026-12-28') || 'lịch sử #1 không đúng');
  await check('Lịch sử đổi lịch của #2', 'GET', '/api/stays/2/reschedules', undefined, 200,
    (l) => (Array.isArray(l) && l.length === 1 && l[0].fee === 90000 && l[0].noticeDays === 2) || 'lịch sử #2 không đúng');
  await check('Lịch sử của đơn không tồn tại #999 → 404', 'GET', '/api/stays/999/reschedules', undefined, 404, hasError);

  console.log('\n==================== VẤN ĐỀ 3: HOÀN TẤT ĐƠN & BÁO CÁO NGÀY ====================');
  await check('Hoàn tất #2 với PAW10: discount 60.000, finalAmount = 600.000 + 90.000 − 60.000', 'POST', '/api/stays/2/complete', { loyaltyCode: 'PAW10' }, 200,
    fields({ status: 'COMPLETED', totalPrice: 600000, totalFee: 90000, discount: 60000, finalAmount: 630000 }));
  await check('Mã sai "SALE50" → 400', 'POST', '/api/stays/1/complete', { loyaltyCode: 'SALE50' }, 400, hasError);
  await check('Đơn #1 vẫn BOOKED sau khi bị từ chối', 'GET', '/api/stays/1', undefined, 200, fields({ status: 'BOOKED' }));
  await check('PAW10 cho đơn 1 đêm (#6) → 400', 'POST', '/api/stays/6/complete', { loyaltyCode: 'PAW10' }, 400, hasError);
  await check('Hoàn tất #11 không nhập mã: discount 0', 'POST', '/api/stays/11/complete', undefined, 200,
    fields({ status: 'COMPLETED', discount: 0, finalAmount: 400000 }));
  await check('Hoàn tất #12 (1.250.000) với PAW10: giảm tối đa 100.000', 'POST', '/api/stays/12/complete', { loyaltyCode: 'PAW10' }, 200,
    fields({ discount: 100000, finalAmount: 1150000 }));
  await check('Đổi lịch #2 sau COMPLETED → 409', 'POST', '/api/stays/2/reschedule', { newDate: '2026-12-30' }, 409, hasError);
  await check('Huỷ #2 sau COMPLETED → 409', 'POST', '/api/stays/2/cancel', undefined, 409, hasError);
  await check('Hoàn tất lại #2 → 409', 'POST', '/api/stays/2/complete', { loyaltyCode: 'PAW10' }, 409, hasError);
  await check('Hoàn tất đơn CANCELLED #4 → 409', 'POST', '/api/stays/4/complete', undefined, 409, hasError);
  await check('Hoàn tất đơn không tồn tại #999 → 404', 'POST', '/api/stays/999/complete', undefined, 404, hasError);
  await check('Báo cáo 2026-12-29', 'GET', '/api/reports/daily' + q({ date: '2026-12-29' }), undefined, 200,
    fields({ 'capacity.SMALL.used': 0, 'capacity.SMALL.available': 4, 'capacity.LARGE.used': 0, 'capacity.LARGE.available': 4,
      'revenue.completedCount': 1, 'revenue.grossRevenue': 600000, 'revenue.totalRescheduleFee': 90000,
      'revenue.totalDiscount': 60000, 'revenue.netRevenue': 630000 }));
  await check('Báo cáo 2026-12-26', 'GET', '/api/reports/daily' + q({ date: '2026-12-26' }), undefined, 200,
    fields({ 'capacity.SMALL.used': 4, 'capacity.SMALL.available': 0, 'capacity.LARGE.used': 1, 'capacity.LARGE.available': 3,
      'revenue.completedCount': 0, 'revenue.grossRevenue': 0, 'revenue.netRevenue': 0 }));
  await check('Báo cáo 2026-12-24 (2 đơn hoàn tất)', 'GET', '/api/reports/daily' + q({ date: '2026-12-24' }), undefined, 200,
    fields({ 'capacity.SMALL.used': 0, 'capacity.LARGE.used': 0, 'revenue.completedCount': 2, 'revenue.grossRevenue': 1650000,
      'revenue.totalRescheduleFee': 0, 'revenue.totalDiscount': 100000, 'revenue.netRevenue': 1550000 }));
  await check('Báo cáo thiếu ngày → 400', 'GET', '/api/reports/daily', undefined, 400, hasError);
  await check('Báo cáo ngày sai 2026-13-01 → 400', 'GET', '/api/reports/daily' + q({ date: '2026-13-01' }), undefined, 400, hasError);
  await check('Báo cáo sai định dạng 2026/12/26 → 400', 'GET', '/api/reports/daily' + q({ date: '2026/12/26' }), undefined, 400, hasError);

  console.log(`\n==================== TỔNG KẾT: ${passed}/${passed + failed} bước khớp kỳ vọng ====================`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('Không gọi được API:', e.message);
  process.exit(2);
});
