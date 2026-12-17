// Goi API backend qua proxy Vite (/api -> http://localhost:8080). Loi tra ve { error } duoc nem thanh Error co status.
async function request(method, path, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, init);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const error = new Error((data && data.error) || `HTTP ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  health: () => request("GET", "/health"),
  listStays: (petName, status) => {
    const params = new URLSearchParams();
    if (petName) params.set("petName", petName);
    if (status) params.set("status", status);
    const query = params.toString();
    return request("GET", `/stays${query ? `?${query}` : ""}`);
  },
  getStay: (id) => request("GET", `/stays/${id}`),
  createStay: (payload) => request("POST", "/stays", payload),
  cancelStay: (id) => request("POST", `/stays/${id}/cancel`),
  rescheduleStay: (id, newDate) => request("POST", `/stays/${id}/reschedule`, { newDate }),
  getHistory: (id) => request("GET", `/stays/${id}/reschedules`),
  completeStay: (id, loyaltyCode) =>
    request("POST", `/stays/${id}/complete`, loyaltyCode ? { loyaltyCode } : {}),
  dailyReport: (date) => request("GET", `/reports/daily?date=${encodeURIComponent(date)}`),
};

export function formatMoney(value) {
  if (value === null || value === undefined) return "-";
  return `${Number(value).toLocaleString("vi-VN")} đ`;
}
