// ===================================================================
// MONTHLY KPI STATUS → Google Sheet tabs "TRP KPI_Status" and "ATM KPI_Status"
// Columns: Department Name | Month | KPI No | KPI Name | Value | Standard | Status | Days (data) | Completed At
// One row per KPI per month. Current and previous month are refreshed; missing earlier months of this year are added.
// Runs only for an Admin (a limited user cannot read every sheet, so would write wrong numbers).
// ===================================================================
const KPI_MONTH_TABS_ = { Transport: "TRP KPI_Status", Automobile: "ATM KPI_Status" };
let kpiMonthBusy_ = false, kpiMonthLastRun_ = 0;

const kpiMonthLabel_ = (y, m) => new Date(y, m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

// fresh copy of every sheet the KPIs read; if one fails nothing is written
async function kpiMonthLoadData_() {
  const extra = kpiCustomDefs_.flatMap((d) => [d.formula.a, d.formula.b].filter(Boolean).map((m) => KPI_DATA_TABS_[m.tab]?.sheet)).filter(Boolean);
  const names = [...new Set(["Vehicles", "Bookings", "TripInfo", "FuelLogs", "Maintenance", "Repair", "JobCards", "Attendance", ...extra])];
  const data = await Promise.all(names.map((n) => Api.list(n)));
  names.forEach((n, i) => { cache[n] = data[i]; });
}

// months (of this year) that have any record, up to the current month
function kpiMonthsWithData_() {
  const now = new Date(), y = now.getFullYear();
  const dates = [["Bookings", "From Date"], ["TripInfo", "Date"], ["FuelLogs", "Date"], ["Maintenance", "Date"], ["Repair", "Date"], ["JobCards", "Date"], ["Attendance", "Date"]]
    .flatMap(([s, k]) => (cache[s] || []).map((r) => new Date(r[k]))).filter((d) => d.getFullYear() === y && d.getMonth() <= now.getMonth());
  const first = dates.length ? Math.min(...dates.map((d) => d.getMonth())) : now.getMonth();
  return Array.from({ length: now.getMonth() - first + 1 }, (_, i) => [y, first + i]);
}

function kpiMonthRow_(id, dept, year, month) {
  const d = kpiDefById_(id);
  const evalDay = (day) => (d ? kpiEvalDef_(d, { year, month, day }) : kpiFxBasic_(id, year, month, day));
  const res = d ? kpiEvalDef_(d, { year, month }) : kpiFxBasic_(id, year, month);
  const meta = d ? { no: kpiShownNo_(d), key: d.no, name: d.name, std: d.standard, unit: d.unit }
    : { no: res.no, key: res.no, name: res.name, std: res.std, unit: res.unit };

  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), end = new Date(year, month + 1, 0);
  const lastDay = end < today ? end.getDate() : (year === now.getFullYear() && month === now.getMonth() ? now.getDate() : 0);
  let days = 0;
  for (let day = 1; day <= lastDay; day++) if (evalDay(day).hasData) days++;

  const toggle = (cache[KPI_STATUS_SHEET] || []).find((r) => String(r["KPI No"]) === meta.key);
  const decimals = id === "kpi2" ? 0 : 2;       // Trips per Driver is shown without decimals
  return {
    department: `${dept} Department`, month: kpiMonthLabel_(year, month), no: meta.no, name: meta.name,
    value: res.hasData ? Number(res.value.toFixed(decimals)) : "", standard: meta.std,
    lower: !!(d && d.dir === "lower"),     // Standard is shown as ≤ (lower is better) or ≥
    percent: String(meta.unit || "").trim() === "%", decimals, status: (toggle && toggle.Status) || "Active", days,
    completedAt: end < today && days > 0 ? `${year}-${String(month + 1).padStart(2, "0")}-${end.getDate()}` : "",
  };
}

async function syncKpiMonthStatus_() {
  if (String(currentUser?.role || "").toLowerCase() !== "admin") return;
  if (kpiMonthBusy_ || Date.now() - kpiMonthLastRun_ < 10 * 60 * 1000) return;
  kpiMonthBusy_ = true;
  try {
    await kpiMonthLoadData_();
    const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const refresh = [[prev.getFullYear(), prev.getMonth()], [now.getFullYear(), now.getMonth()]];
    for (const [dept, tab] of Object.entries(KPI_MONTH_TABS_)) {
      let old = [];
      try { old = await Api.list(tab); } catch (e) { /* tab not there yet: the script creates it */ }
      const have = new Set(old.map((r) => String(r.Month)));
      const months = kpiMonthsWithData_().filter(([y, m]) => !have.has(kpiMonthLabel_(y, m)));
      refresh.forEach(([y, m]) => { if (!months.some(([a, b]) => a === y && b === m)) months.push([y, m]); });
      months.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

      const ids = kpiAllIds_().filter((id) => !kpiDeptOfId_(id) || kpiDeptOfId_(id) === dept);
      const rows = [];
      for (const [y, m] of months) {
        ids.forEach((id) => rows.push(kpiMonthRow_(id, dept, y, m)));
        await new Promise((r) => setTimeout(r, 0));     // keep the screen responsive
      }
      await Api._post({ sheet: tab, action: "syncKpiStatus", data: { rows } });
    }
    kpiMonthLastRun_ = Date.now();
  } catch (err) { console.warn("Monthly KPI status sync failed:", err.message); }
  finally { kpiMonthBusy_ = false; }
}

(function () {
  const orig = syncKpiStatusSheet_;
  syncKpiStatusSheet_ = async function () { await orig.apply(this, arguments); syncKpiMonthStatus_(); };
})();
