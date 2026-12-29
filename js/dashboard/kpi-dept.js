// ===================================================================
// KPI DEPARTMENTS — 5 KPIs for Transport Dep, 5 KPIs for Automobile Dep
//   Transport : KPI 01 Trips Completion Rate · 02 Trips per Driver · 03 Fuel Efficiency (built-in) · 04 Booking Approval Rate · 05 Fuel Cost per Km
//   Automobile: KPI 06 Preventive Maintenance Compliance · 07 Average Repair Turnaround Time · 08 Repeat Repair Rate (official)
//               KPI 09 Job Completion Rate · 10 Mechanic Attendance Rate
// KPI 04–10 use the formula engine of the KPI Builder (kpi-builder.js), so cards, detail view and the "KPI Status"
// sheet work for them automatically (06–08 have their own calc functions at the bottom). Each KPI also logs its
// monthly result to its own Google Sheet tab ("KPI 01" … "KPI 10").
// ===================================================================
const KPI_DEPT_OF_ = { kpi1: "Transport", kpi2: "Transport", kpi3: "Transport", kpi4: "Transport", kpi5: "Transport",
                       kpi6: "Automobile", kpi7: "Automobile", kpi8: "Automobile", kpi9: "Automobile", kpi10: "Automobile" };
const KPI_DEPT_COLOR_ = { Transport: "#3B82F6", Automobile: "#F59E0B" };

const KPI_BUILTIN_DEFS_ = [
  { n: 4, short: { a: "Approved Bookings", b: "Total Bookings" }, name: "Booking Approval Rate", purpose: "Share of vehicle bookings that were approved", unit: "%", standard: 90, dir: "higher", icon: "✅",
    formula: { op: "ratio100",
      a: { tab: "Vehicle Booking", agg: "count", field: "", filters: [{ field: "Status", op: "=", value: "Approved" }] },
      b: { tab: "Vehicle Booking", agg: "count", field: "", filters: [] } } },
  { n: 5, short: { a: "Fuel Cost", b: "Total Km" }, name: "Fuel Cost per Km", purpose: "Fuel money spent for every kilometre travelled", unit: "Rs/Km", standard: 40, dir: "lower", icon: "💰",
    formula: { op: "ratio",
      a: { tab: "Fuel Management", agg: "sum", field: "Cost", filters: [] },
      b: { tab: "Trip Information", agg: "sum", field: "Total Trip (Km)", filters: [] } } },
  // ----- Automobile Dep: the 3 official KPIs first (calc functions below), then 2 more from the system data -----
  { n: 6, short: { a: "Jobs Completed On Time", b: "Jobs Due for Return" }, name: "Preventive Maintenance Compliance", purpose: "Job cards completed on or before the vehicle return date", unit: "%", standard: 90, dir: "higher", icon: "🗓️",
    calc: (p) => kpiCalcOnTime_(p),
    formula: { op: "ratio100", a: { tab: "Workshop Jobs", agg: "count", field: "", filters: [] }, b: { tab: "Workshop Jobs", agg: "count", field: "", filters: [] } } },
  { n: 7, short: { a: "Total Repair Hours", b: "Completed Repairs" }, name: "Average Repair Turnaround Time", purpose: "Average hours a completed repair job took (start to finish)", unit: "Hrs", standard: 48, dir: "lower", icon: "⏱️",
    calc: (p) => kpiCalcTurnaround_(p),
    formula: { op: "ratio", a: { tab: "Workshop Jobs", agg: "count", field: "", filters: [] }, b: { tab: "Workshop Jobs", agg: "count", field: "", filters: [] } } },
  { n: 8, short: { a: "Vehicles with Repeat Repair", b: "Vehicles Repaired" }, name: "Repeat Repair Rate", purpose: "Vehicles repaired again for the same fault within 30 days", unit: "%", standard: 5, dir: "lower", icon: "🔁",
    calc: (p) => kpiCalcRepeat_(p),
    formula: { op: "ratio100", a: { tab: "Repair Records", agg: "count", field: "", filters: [] }, b: { tab: "Repair Records", agg: "count", field: "", filters: [] } } },
  { n: 9, short: { a: "Completed Jobs", b: "Total Jobs" }, name: "Job Completion Rate", purpose: "Share of workshop job cards that were completed", unit: "%", standard: 85, dir: "higher", icon: "🛠️",
    formula: { op: "ratio100",
      a: { tab: "Workshop Jobs", agg: "count", field: "", filters: [{ field: "Status", op: "=", value: "Completed" }] },
      b: { tab: "Workshop Jobs", agg: "count", field: "", filters: [] } } },
  { n: 10, short: { a: "Present", b: "Total Marked" }, name: "Mechanic Attendance Rate", purpose: "Automobile Dep employees present, out of all marked", unit: "%", standard: 95, dir: "higher", icon: "👷",
    formula: { op: "ratio100",
      a: { tab: "Attendance", agg: "count", field: "", filters: [{ field: "Department", op: "=", value: "Automobile" }, { field: "Status", op: "=", value: "Present" }] },
      b: { tab: "Attendance", agg: "count", field: "", filters: [{ field: "Department", op: "=", value: "Automobile" }] } } },
].map((d) => ({ ...d, id: "kpi" + d.n, no: "KPI " + String(d.n).padStart(2, "0"), dept: KPI_DEPT_OF_["kpi" + d.n], builtin: true }));

// ---------- which department is on screen ----------
let kpiDept_ = (function () { try { return localStorage.getItem("kpiDept") === "Automobile" ? "Automobile" : "Transport"; } catch (e) { return "Transport"; } })();
function kpiDeptOfId_(id) { return KPI_DEPT_OF_[id] || ""; }   // "" = KPI made in the KPI Builder: shown in both departments
function kpiShownInDept_(id) { const d = kpiDeptOfId_(id); return !d || d === kpiDept_; }
function kpiAllIds_() { return ["kpi1", "kpi2", "kpi3"].concat(kpiCustomDefs_.map((d) => d.id)); }
function kpiIdsOfDept_() { return kpiAllIds_().filter(kpiShownInDept_); }
kpiOrderIds_ = function () { return kpiIdsOfDept_(); };   // detail view next / previous stays inside the department

// ---------- who may see which department's KPIs (Settings: "Dashboard KPI > Transport Dep / Automobile Dep") ----------
function kpiDeptAccess_() {
  const allowed = ((currentUser && currentUser.allowedTabs) || []).map((t) => String(t).toLowerCase());
  const all = allowed.length === 0 || allowed.includes("dashboard") || allowed.includes("dashboard_kpi");   // full access / old single KPI permission
  return { Transport: all || allowed.includes("dashboard_kpi_transport"), Automobile: all || allowed.includes("dashboard_kpi_automobile") };
}
function kpiEnforceDeptAccess_() {
  const acc = kpiDeptAccess_();
  document.querySelectorAll("#kpiDeptBtns .kpi-dept-btn").forEach((b) => { b.style.display = acc[b.dataset.dept] ? "" : "none"; });
  if (!acc[kpiDept_]) { const ok = ["Transport", "Automobile"].find((d) => acc[d]); if (ok) kpiDept_ = ok; }
}

function setKpiDept_(dept) {
  if (!kpiDeptAccess_()[dept]) return;
  kpiDept_ = dept === "Automobile" ? "Automobile" : "Transport";
  try { localStorage.setItem("kpiDept", kpiDept_); } catch (e) {}
  applyKpiDeptCards_();
  const y = document.getElementById("kpiFilterYear")?.value, m = document.getElementById("kpiFilterMonth")?.value;
  if (y !== undefined && m !== undefined) renderAllKpiCharts_(y, m);
}

function applyKpiDeptCards_() {
  kpiEnforceDeptAccess_();
  document.querySelectorAll("#kpiDeptBtns .kpi-dept-btn").forEach((b) => b.classList.toggle("active", b.dataset.dept === kpiDept_));
  document.querySelectorAll("#kpiCardsContainer .kpi-card-pro").forEach((card) => {
    const id = (card.querySelector(".kpi-value-pro")?.id || "").replace("-value", "");
    card.classList.toggle("dept-hidden", !kpiShownInDept_(id));
  });
  document.querySelectorAll("#kpiFilterNameWrap .kpi-ms-dropdown label").forEach((l) => {
    const id = l.querySelector("input")?.value || "";
    l.style.display = kpiShownInDept_(id) ? "" : "none";
  });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("#kpiDeptBtns .kpi-dept-btn");
  if (b) setKpiDept_(b.dataset.dept);
});

// re-apply the department filter every time the KPI dashboard is drawn
(function () {
  const orig = renderKpiDashboard_;
  renderKpiDashboard_ = function () {
    const r = orig.apply(this, arguments);
    applyKpiDeptCards_();
    return r && r.then ? r.then((v) => { applyKpiDeptCards_(); return v; }) : r;
  };
})();

// ---------- charts: one panel per KPI of the chosen department ----------
function kpiChartTitle_(id) {
  if (id === "kpi1") return "KPI 01: Trips Completion Rate";
  if (id === "kpi2") return "KPI 02: Trips per Driver";
  if (id === "kpi3") return "KPI 03: Fuel Efficiency (P-Transport)";
  const d = kpiDefById_(id); return d ? `${kpiShownNo_(d)}: ${d.name}` : id;
}
function kpiChartSetup_(id) {
  if (id === "kpi1") return { std: 95, unit: "%", lower: false };
  if (id === "kpi2") return { std: 5, unit: "", lower: false };
  if (id === "kpi3") return { std: 10, unit: "Km/L", lower: false };
  const d = kpiDefById_(id); return { std: d.standard, unit: d.unit.trim() === "%" ? "%" : (d.unit ? " " + d.unit : ""), lower: d.dir === "lower" };
}
function kpiEnsureChartState_(id) {
  if (kpiChartState_[id]) return;
  kpiChartState_[id] = { view: document.getElementById("kpiAllChartView")?.value || "monthly", type: document.getElementById("kpiAllChartType")?.value || "line" };
}

// values of a Builder-engine KPI for every month / week / quarter of the year
function kpiDefChartData_(def, view, year) {
  const y = Number(year), pad = (n) => String(n).padStart(2, "0");
  const val = (from, to) => { const r = kpiEvalDef_(def, { year: y, month: 0, from, to }); return r.hasData ? r.value : 0; };
  const labels = [], dataPoints = [];
  if (view === "weekly") {
    for (let w = 0; w < 53; w++) {
      const s = new Date(Date.UTC(y, 0, 1 + w * 7)), e = new Date(Date.UTC(y, 0, 7 + w * 7));
      if (s.getUTCFullYear() !== y) break;
      const endD = e.getUTCFullYear() !== y ? new Date(Date.UTC(y, 11, 31)) : e;
      labels.push(`W${w + 1}`); dataPoints.push(val(s.toISOString().slice(0, 10), endD.toISOString().slice(0, 10)));
    }
  } else if (view === "quarterly") {
    for (let q = 0; q < 4; q++) { labels.push(`Q${q + 1}`); dataPoints.push(val(`${y}-${pad(q * 3 + 1)}-01`, `${y}-${pad(q * 3 + 3)}-31`)); }
  } else {
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].forEach((n, m) => { labels.push(n); dataPoints.push(val(`${y}-${pad(m + 1)}-01`, `${y}-${pad(m + 1)}-31`)); });
  }
  return { labels, dataPoints };
}

const kpiOrigGetChartData_ = getChartData_;
getChartData_ = function (kpiId, year, month, bookings, trips, fuel, pVeh) {
  const d = kpiDefById_(kpiId);
  return d ? kpiDefChartData_(d, kpiChartState_[kpiId].view, year) : kpiOrigGetChartData_(kpiId, year, month, bookings, trips, fuel, pVeh);
};

function kpiDrawChartFor_(id, year) {
  kpiEnsureChartState_(id);
  const s = kpiChartSetup_(id), color = KPI_DEPT_COLOR_[kpiDeptOfId_(id) || kpiDept_];
  const bookings = cache.Bookings || [], trips = cache.TripInfo || [], fuel = cache.FuelLogs || [];
  const pVeh = (cache.Vehicles || []).filter((v) => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map((v) => String(v["Vehicle No"]).trim().toUpperCase());
  const data = getChartData_(id, String(year), 0, bookings, trips, fuel, pVeh);
  kpiChartLowerIsBetter_ = s.lower;
  drawKpiChartSVG_(id, data, color, s.std, s.unit);
  kpiChartLowerIsBetter_ = false;
}

renderAllKpiCharts_ = function (year, month) {
  kpiEnforceDeptAccess_();
  const container = document.getElementById("kpiChartsGrid"); if (!container) return;
  const ids = kpiIdsOfDept_();
  ids.forEach(kpiEnsureChartState_);
  container.innerHTML = ids.map((id) => buildChartPanel_(id, kpiChartTitle_(id))).join("");
  updateKpiChartsHeading_(kpiChartState_[ids[0]].view);
  ids.forEach((id) => kpiDrawChartFor_(id, year));
};

changeKpiChartState = function (kpiId, key, value) {
  kpiEnsureChartState_(kpiId); kpiChartState_[kpiId][key] = value;
  kpiDrawChartFor_(kpiId, document.getElementById("kpiFilterYear").value);
};
changeAllKpiChartState = function (key, value) {
  if (key === "view") updateKpiChartsHeading_(value);
  kpiAllIds_().forEach((id) => { if (kpiChartState_[id] || kpiShownInDept_(id)) changeKpiChartState(id, key, value); });
};

// ---------- one Google Sheet tab per KPI: monthly history ("KPI 01" … "KPI 10") ----------
// Columns (row 1 of each tab):  Month | KPI Name | Department | Value | Standard | Status | Updated
const KPI_HISTORY_HEADERS_ = ["Month", "KPI Name", "Department", "Value", "Standard", "Status", "Updated"];
let kpiHistoryBusy_ = false, kpiHistoryLastRun_ = 0, kpiHistoryMissing_ = [];

function kpiHistoryRecord_(id, year, month) {
  const d = kpiDefById_(id);
  const meta = d ? { no: d.no, name: d.name, std: d.standard, dir: d.dir } : { kpi1: { no: "KPI 01", name: "Trips Completion Rate", std: 95 }, kpi2: { no: "KPI 02", name: "Trips per Driver", std: 5 }, kpi3: { no: "KPI 03", name: "Fuel Efficiency", std: 10 } }[id];
  let value, status;
  if (d) { const r = kpiEvalDef_(d, { year, month }); value = r.value; status = kpiStatusOf_(d, r); }
  else { value = kpiMonthValues_(year, month)[id] || 0; status = value > 0 ? (value >= meta.std ? "Achieved" : "Not Achieved") : "No Data"; }
  return { sheet: meta.no, rec: { Month: `${year}-${String(month + 1).padStart(2, "0")}`, "KPI Name": meta.name, Department: kpiDeptOfId_(id) || "All",
    Value: Number(value.toFixed(2)), Standard: meta.std, Status: status, Updated: new Date().toISOString().slice(0, 16).replace("T", " ") } };
}

async function syncKpiHistoryTabs_() {
  if (kpiHistoryBusy_ || Date.now() - kpiHistoryLastRun_ < 10 * 60 * 1000) return;
  if (!cache.Bookings || !cache.TripInfo || !cache.Vehicles || !cache.FuelLogs) return;
  kpiHistoryBusy_ = true; kpiHistoryMissing_ = [];
  const username = (currentUser && currentUser.username) || "";
  const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  try {
    for (const id of kpiAllIds_()) {
      let rows;
      try { rows = await Api.list(kpiHistoryRecord_(id, now.getFullYear(), now.getMonth()).sheet); }
      catch (e) { kpiHistoryMissing_.push(kpiHistoryRecord_(id, now.getFullYear(), now.getMonth()).sheet); continue; }
      for (const [y, m] of [[prev.getFullYear(), prev.getMonth()], [now.getFullYear(), now.getMonth()]]) {
        const { sheet, rec } = kpiHistoryRecord_(id, y, m);
        const old = rows.find((r) => String(r.Month).slice(0, 7) === rec.Month);
        if (!old) await Api.add(sheet, rec, username);
        else if (Number(old.Value).toFixed(2) !== rec.Value.toFixed(2) || String(old.Status) !== rec.Status) await Api.update(sheet, rec, username);
      }
    }
    if (kpiHistoryMissing_.length) console.warn("KPI history tabs missing in the Google Sheet:", kpiHistoryMissing_.join(", "));
    kpiHistoryLastRun_ = Date.now();
  } catch (err) { console.warn("KPI history sync failed:", err.message); }
  finally { kpiHistoryBusy_ = false; }
}
(function () {
  const orig = syncKpiStatusSheet_;
  syncKpiStatusSheet_ = async function () { await orig.apply(this, arguments); syncKpiHistoryTabs_(); };
})();

// ---------- calculations of the 3 official Automobile KPIs ----------
// [from, to] (YYYY-MM-DD) of a period {year, month, day?, week?} or {from, to}
function kpiPeriodRange_(p) {
  if (p.from) return [p.from, p.to];
  const ym = `${p.year}-${String(Number(p.month) + 1).padStart(2, "0")}`;
  if (p.day) { const d = `${ym}-${String(p.day).padStart(2, "0")}`; return [d, d]; }
  if (p.week !== undefined && p.week !== null) { const s = p.week * 7 + 1; return [`${ym}-${String(s).padStart(2, "0")}`, `${ym}-${String(Math.min(s + 6, 31)).padStart(2, "0")}`]; }
  return [`${ym}-01`, `${ym}-31`];
}
const kpiD10_ = (v) => String(v || "").slice(0, 10);
function kpiTodayStr_() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function kpiDT_(s) {                       // "2026-12-05 14:30" / "2026-12-05" / ISO  →  ms  (NaN if empty)
  const t = String(s || "").trim(); if (!t) return NaN;
  return new Date(t.length <= 10 ? t + "T00:00:00" : t.replace(" ", "T")).getTime();
}

// 1. Preventive Maintenance Compliance = jobs completed by the return date ÷ jobs that had to be returned × 100
//    Every job type counts. The return date is the job card's "Expected Return Date" (set on Start Job). A job is
//    counted once that date has passed, or on the date itself if it is already completed.
function kpiCalcOnTime_(p) {
  const [from, to] = kpiPeriodRange_(p), today = kpiTodayStr_();
  let due = 0, onTime = 0;
  (cache.JobCards || []).forEach((j) => {
    const date = kpiD10_(j["Expected Return Date"]);
    if (!date || date < from || date > to || date > today) return;
    const done = j.Status === "Completed" ? kpiD10_(j["Complete Date"]) : "";
    if (date === today && !done) return;          // the day is not over yet
    due++;
    if (done && done <= date) onTime++;
  });
  return { a: onTime, b: due };
}

// 2. Average Repair Turnaround Time = total repair hours ÷ completed repairs
//    Repair job cards that are Completed in the period; hours = Complete Date − Start Date
//    (falls back to Accepted Date, then the job's own Date when a job was never "started").
function kpiCalcTurnaround_(p) {
  const [from, to] = kpiPeriodRange_(p);
  let hours = 0, n = 0;
  (cache.JobCards || []).forEach((j) => {
    if (String(j["Job Type"] || "").trim() !== "Repair" || String(j.Status || "").trim() !== "Completed") return;
    const c = kpiD10_(j["Complete Date"]); if (!c || c < from || c > to) return;
    const end = kpiDT_(j["Complete Date"]);
    let start = kpiDT_(j["Start Date"]); if (isNaN(start)) start = kpiDT_(j["Accepted Date"]); if (isNaN(start)) start = kpiDT_(j.Date);
    if (isNaN(end) || isNaN(start)) return;
    hours += Math.max(0, (end - start) / 3600000); n++;
  });
  return { a: hours, b: n };
}

// 3. Repeat Repair Rate = vehicles repaired again for the same fault within 30 days ÷ vehicles repaired × 100
//    "Same fault" = same vehicle and same Repair Area in the Repair Records.
function kpiCalcRepeat_(p) {
  const [from, to] = kpiPeriodRange_(p);
  const key = (v) => String(v || "").trim().toLowerCase();
  const all = (cache.Repair || []).filter((r) => key(r.VehicleID) && kpiD10_(r.Date));
  const inPeriod = all.filter((r) => kpiD10_(r.Date) >= from && kpiD10_(r.Date) <= to);
  const repaired = new Set(inPeriod.map((r) => key(r.VehicleID)));
  const repeat = new Set();
  inPeriod.forEach((r) => {
    const area = key(r.RepairArea); if (!area || area === "-") return;
    const d = kpiDT_(kpiD10_(r.Date));
    if (all.some((o) => o !== r && key(o.VehicleID) === key(r.VehicleID) && key(o.RepairArea) === area && kpiDT_(kpiD10_(o.Date)) < d && d - kpiDT_(kpiD10_(o.Date)) <= 30 * 86400000)) repeat.add(key(r.VehicleID));
  });
  return { a: repeat.size, b: repaired.size };
}
