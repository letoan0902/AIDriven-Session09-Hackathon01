import { useCallback, useEffect, useState } from "react";
import { api, formatMoney } from "./api.js";

const INITIAL_FORM = {
  petName: "",
  ownerName: "",
  kennelType: "SMALL",
  checkInDate: "2026-12-24",
  nights: 2,
};

const STATUS_LABEL = { BOOKED: "Đã đặt", CANCELLED: "Đã huỷ", COMPLETED: "Hoàn tất" };

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [reportDate, setReportDate] = useState("2026-12-26");
  const [report, setReport] = useState(null);
  const [banner, setBanner] = useState(null);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [newDate, setNewDate] = useState("");
  const [loyaltyCode, setLoyaltyCode] = useState("");
  const [lastFee, setLastFee] = useState(null);

  const showError = (err) => setBanner({ type: "err", text: `Lỗi ${err.status || ""}: ${err.message}` });

  const loadStays = useCallback(async (petName, status) => {
    try {
      setStays(await api.listStays(petName, status));
    } catch (err) {
      showError(err);
    }
  }, []);

  const loadReport = useCallback(async (date) => {
    try {
      setReport(await api.dailyReport(date));
    } catch (err) {
      setReport(null);
      showError(err);
    }
  }, []);

  useEffect(() => {
    api
      .health()
      .then((data) => setToday(data.today || "2026-12-20"))
      .catch(() => setBanner({ type: "err", text: "Chưa kết nối được Backend tại cổng 8080." }));
    loadStays("", "");
    loadReport("2026-12-26");
  }, [loadStays, loadReport]);

  async function refreshAfterChange(stayId) {
    await loadStays(petNameFilter, statusFilter);
    if (stayId) {
      const [stay, logs] = await Promise.all([api.getStay(stayId), api.getHistory(stayId)]);
      setSelected(stay);
      setHistory(logs);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const created = await api.createStay({ ...form, nights: Number(form.nights) });
      setBanner({
        type: "ok",
        text: `Đã tạo đơn #${created.id} (${created.petName}) — tổng tiền ${formatMoney(created.totalPrice)}.`,
      });
      setForm({ ...INITIAL_FORM, kennelType: form.kennelType, checkInDate: form.checkInDate });
      await loadStays(petNameFilter, statusFilter);
    } catch (err) {
      showError(err);
    }
  }

  async function handleSelect(stay) {
    setSelected(stay);
    setNewDate("");
    setLoyaltyCode("");
    setLastFee(null);
    try {
      setHistory(await api.getHistory(stay.id));
    } catch (err) {
      showError(err);
    }
  }

  async function handleCancel(stay) {
    try {
      const updated = await api.cancelStay(stay.id);
      setBanner({ type: "ok", text: `Đã huỷ đơn #${updated.id} — dữ liệu vẫn được giữ trong MySQL.` });
      await refreshAfterChange(selected && selected.id === stay.id ? stay.id : null);
    } catch (err) {
      showError(err);
    }
  }

  async function handleReschedule(e) {
    e.preventDefault();
    try {
      const result = await api.rescheduleStay(selected.id, newDate);
      setLastFee(result.fee);
      setSelected(result.stay);
      setHistory(result.history);
      setBanner({
        type: "ok",
        text: `Đã đổi đơn #${result.stay.id} sang ${result.stay.checkInDate} — phí lần này ${formatMoney(
          result.fee
        )} (đã đổi ${result.stay.rescheduleCount}/2 lần).`,
      });
      setNewDate("");
      await loadStays(petNameFilter, statusFilter);
    } catch (err) {
      showError(err);
    }
  }

  async function handleComplete(e) {
    e.preventDefault();
    try {
      const done = await api.completeStay(selected.id, loyaltyCode.trim());
      setSelected(done);
      setBanner({
        type: "ok",
        text: `Đã hoàn tất đơn #${done.id} — giảm ${formatMoney(done.discount)}, thực thu ${formatMoney(
          done.finalAmount
        )}.`,
      });
      setLoyaltyCode("");
      await loadStays(petNameFilter, statusFilter);
    } catch (err) {
      showError(err);
    }
  }

  const isBooked = selected && selected.status === "BOOKED";

  return (
    <div>
      <h1>PawCare - Quản lý lịch lưu trú thú cưng</h1>
      <div className="meta">Ngày hệ thống (TODAY): {today}</div>

      {banner && (
        <div className={`banner ${banner.type}`} role="status">
          {banner.text}
          <button type="button" className="link" onClick={() => setBanner(null)}>
            ✕
          </button>
        </div>
      )}

      <div className="card">
        <h3>Tạo đơn lưu trú mới</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <input
            placeholder="Tên thú cưng"
            value={form.petName}
            onChange={(e) => setForm({ ...form, petName: e.target.value })}
            required
          />
          <input
            placeholder="Tên chủ nuôi"
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            required
          />
          <select value={form.kennelType} onChange={(e) => setForm({ ...form, kennelType: e.target.value })}>
            <option value="SMALL">Chuồng SMALL (200.000/đêm)</option>
            <option value="LARGE">Chuồng LARGE (250.000/đêm)</option>
          </select>
          <input
            type="date"
            value={form.checkInDate}
            onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
            required
          />
          <input
            type="number"
            min="1"
            max="30"
            value={form.nights}
            onChange={(e) => setForm({ ...form, nights: e.target.value })}
            required
          />
          <button type="submit">Đặt lịch</button>
        </form>
      </div>

      <div className="card">
        <h3>Danh sách đơn lưu trú</h3>
        <form
          className="filter-row"
          onSubmit={(e) => {
            e.preventDefault();
            loadStays(petNameFilter, statusFilter);
          }}
        >
          <input
            placeholder="Tìm theo tên thú cưng..."
            value={petNameFilter}
            onChange={(e) => setPetNameFilter(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="BOOKED">BOOKED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
          <button type="submit">Lọc</button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setPetNameFilter("");
              setStatusFilter("");
              loadStays("", "");
            }}
          >
            Bỏ lọc
          </button>
        </form>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Thú cưng</th>
              <th>Chủ nuôi</th>
              <th>Chuồng</th>
              <th>Ngày nhận</th>
              <th>Số đêm</th>
              <th>Tổng tiền</th>
              <th>Phí đổi</th>
              <th>Số lần đổi</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {stays.length === 0 ? (
              <tr>
                <td colSpan="11">Không có đơn nào khớp bộ lọc.</td>
              </tr>
            ) : (
              stays.map((stay) => (
                <tr key={stay.id} className={selected && selected.id === stay.id ? "selected" : ""}>
                  <td>{stay.id}</td>
                  <td>{stay.petName}</td>
                  <td>{stay.ownerName}</td>
                  <td>{stay.kennelType}</td>
                  <td>{stay.checkInDate}</td>
                  <td>{stay.nights}</td>
                  <td>{formatMoney(stay.totalPrice)}</td>
                  <td>{formatMoney(stay.totalFee || 0)}</td>
                  <td>{stay.rescheduleCount || 0}</td>
                  <td>
                    <span className={`badge ${stay.status.toLowerCase()}`}>{STATUS_LABEL[stay.status]}</span>
                  </td>
                  <td className="actions">
                    <button type="button" className="secondary" onClick={() => handleSelect(stay)}>
                      Chi tiết
                    </button>
                    {stay.status === "BOOKED" && (
                      <button type="button" onClick={() => handleCancel(stay)}>
                        Huỷ
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="card">
          <h3>
            Đơn #{selected.id} — {selected.petName} ({selected.kennelType}, {selected.nights} đêm)
          </h3>
          <div className="detail-grid">
            <div>Ngày nhận: <b>{selected.checkInDate}</b></div>
            <div>Trạng thái: <b>{selected.status}</b></div>
            <div>Tổng tiền: <b>{formatMoney(selected.totalPrice)}</b></div>
            <div>Tổng phí đổi lịch: <b>{formatMoney(selected.totalFee)}</b></div>
            <div>Số lần đổi: <b>{selected.rescheduleCount}/2</b></div>
            <div>Giảm giá: <b>{formatMoney(selected.discount)}</b></div>
            <div>Thực thu: <b>{formatMoney(selected.finalAmount)}</b></div>
            {lastFee !== null && <div>Phí lần đổi vừa rồi: <b>{formatMoney(lastFee)}</b></div>}
          </div>

          {isBooked ? (
            <div className="action-row">
              <form className="inline-form" onSubmit={handleReschedule}>
                <label>
                  Đổi sang ngày{" "}
                  <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
                </label>
                <button type="submit">Đổi lịch</button>
              </form>
              <form className="inline-form" onSubmit={handleComplete}>
                <label>
                  Mã ưu đãi{" "}
                  <input
                    placeholder="VD: PAW10 (bỏ trống nếu không có)"
                    value={loyaltyCode}
                    onChange={(e) => setLoyaltyCode(e.target.value)}
                  />
                </label>
                <button type="submit">Hoàn tất & thanh toán</button>
              </form>
            </div>
          ) : (
            <div className="meta">Đơn đang {selected.status}: không thể đổi lịch, huỷ hay hoàn tất.</div>
          )}

          <h4>Lịch sử đổi lịch</h4>
          {history.length === 0 ? (
            <div className="meta">Chưa đổi lịch lần nào.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Lần</th>
                  <th>Ngày cũ</th>
                  <th>Ngày mới</th>
                  <th>Số ngày báo trước</th>
                  <th>Phí</th>
                  <th>Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {history.map((log, index) => (
                  <tr key={log.id}>
                    <td>{index + 1}</td>
                    <td>{log.oldDate}</td>
                    <td>{log.newDate}</td>
                    <td>{log.noticeDays}</td>
                    <td>{formatMoney(log.fee)}</td>
                    <td>{log.performedOn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="card">
        <h3>Báo cáo công suất và doanh thu theo ngày</h3>
        <form
          className="filter-row"
          onSubmit={(e) => {
            e.preventDefault();
            loadReport(reportDate);
          }}
        >
          <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
          <button type="submit">Xem báo cáo</button>
        </form>

        {report && (
          <div className="report">
            <div>
              <h4>Công suất chuồng BOOKED ngày {report.date}</h4>
              <table>
                <thead>
                  <tr>
                    <th>Loại chuồng</th>
                    <th>Đã dùng</th>
                    <th>Còn trống</th>
                    <th>Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(report.capacity).map(([type, cap]) => (
                    <tr key={type}>
                      <td>{type}</td>
                      <td>{cap.used}</td>
                      <td>{cap.available}</td>
                      <td>{cap.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h4>Doanh thu đơn COMPLETED nhận chuồng ngày {report.date}</h4>
              <table>
                <tbody>
                  <tr><td>Số đơn hoàn tất</td><td>{report.revenue.completedCount}</td></tr>
                  <tr><td>Doanh thu gốc (Σ totalPrice)</td><td>{formatMoney(report.revenue.grossRevenue)}</td></tr>
                  <tr><td>Tổng phí đổi lịch (Σ totalFee)</td><td>{formatMoney(report.revenue.totalRescheduleFee)}</td></tr>
                  <tr><td>Tổng giảm giá (Σ discount)</td><td>{formatMoney(report.revenue.totalDiscount)}</td></tr>
                  <tr><td>Doanh thu thực thu (Σ finalAmount)</td><td><b>{formatMoney(report.revenue.netRevenue)}</b></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
