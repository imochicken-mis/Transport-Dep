// ===================================================================
// KPI BUILDER — admins create new KPIs from inside the system
// Sheet "KPI Defs": KPI No | KPI Name | Purpose | Unit | Standard | Direction | Formula | Status
// "Formula" holds JSON: { op, a: metric, b: metric }  metric = { tab, agg, field, filters[] }
// ===================================================================
const KPI_DATA_TABS_ = {
  "Vehicle Master":   { sheet: "Vehicles", dateField: null, fields: [["Vehicle No","Vehicle No","text"],["Type","Type","text"],["Model","Model","text"],["Make","Make","text"],["Year","Year","num"],["FuelType","Fuel Type","text"],["Department","Department","text"],["Purpose","Purpose","text"],["Username","User/Driver","text"],["Status","Status","text"]] },
  "Drivers":          { sheet: "Drivers", dateField: null, fields: [["Name","Driver Name","text"],["Position","Position","text"],["Department","Department","text"],["Status","Status","text"],["AssignedVehicle","Assigned Plate No","text"]] },
  "Fuel Management":  { sheet: "FuelLogs", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["Fueltype","Fuel Type","text"],["Fuelcategory","Fuel Category","text"],["Liters","Quantity (Ltr)","num"],["Cost","Cost (Rs.)","num"],["Odometer","Odometer (km)","num"],["Location","Location","text"]] },
  "Lubricant":        { sheet: "Lubricant", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["Category","Category","text"],["Model","Model","text"],["Quantity","Quantity (Ltr)","num"],["Cost","Cost (Rs.)","num"],["Odometer","Odometer","num"]] },
  "Service Records":  { sheet: "Maintenance", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["ServiceType","Service Type","text"],["Cost","Cost (Rs.)","num"],["NextDueKM","Next Due (Km)","num"]] },
  "Repair Records":   { sheet: "Repair", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["RepairArea","Repair Area","text"],["Repair","Repair","text"],["Cost","Cost (Rs.)","num"]] },
  "License":          { sheet: "License", dateField: "ToDate", fields: [["VehicleID","Vehicle No","text"],["License","License checked","text"],["Emission","Emission checked","text"],["Fitness","Fitness checked","text"],["LicenseExpiry","Days to Expiry","num"]] },
  "Insurance":        { sheet: "Insurance", dateField: "ToDate", fields: [["VehicleID","Vehicle No","text"],["InsuranceCompany","Insurance Co.","text"],["Type","Type","text"],["Cost","Cost (Rs.)","num"],["InsuranceExpiry","Days to Expiry","num"]] },
  "Accident Recorder":{ sheet: "Accident", dateField: "AccidentDate", fields: [["VehicleID","Vehicle No","text"],["Driver","Driver","text"],["AccidentType","Accident Type","text"],["Severity","Severity","text"],["DamageCost","Damage Cost (Rs.)","num"],["Status ","Status","text"]] },
  "Vehicle Booking":  { sheet: "Bookings", dateField: "From Date", fields: [["Vehicle No","Vehicle No","text"],["Transport Type","Transport Type","text"],["Driver Name","Driver Name","text"],["Department","Department","text"],["Status","Status","text"],["Requested By","Requested By","text"]] },
  "Trip Information": { sheet: "TripInfo", dateField: "Date", fields: [["Vehicle Number","Vehicle No","text"],["Driver Name","Driver Name","text"],["Helper Name","Helper Name","text"],["Trip Type","Trip Type","text"],["Total Trip (Km)","Total Trip (Km)","num"],["Fuel Quantity","Fuel Quantity","num"],["Inspected","Inspected By","text"],["External damage","External damage","text"],["Mechanical defects","Mechanical defects","text"],["Accidents","Accidents","text"]] },
  "Workshop Jobs":    { sheet: "JobCards", dateField: "Date", fields: [["Vehicle No","Vehicle No","text"],["Job Type","Job Type","text"],["Priority","Priority","text"],["Status","Status","text"],["Requested By","Requested By","text"],["Assigned To","Mechanic","text"],["Final Cost","Final Cost (Rs.)","num"],["Department","Department","text"]] },
  "Attendance":       { sheet: "Attendance", dateField: "Date", fields: [["Department","Department","text"],["Employee Name","Employee","text"],["Status","Status","text"]] },
};
const KPI_DEFS_SHEET = "KPI Defs";
const KPI_OPS_ = {
  ratio100: { label: "A ÷ B × 100  (percentage)", needsB: true },
  ratio:    { label: "A ÷ B  (ratio / average)", needsB: true },
  single:   { label: "A only", needsB: false },
  diff:     { label: "A − B", needsB: true },
  sum:      { label: "A + B", needsB: true },
};
let kpiCustomDefs_ = [];
let kpiChartLowerIsBetter_ = false;

function kpiDefById_(id) { return kpiCustomDefs_.find((d) => d.id === id) || null; }
function kpiMeets_(v, standard) { return kpiChartLowerIsBetter_ ? v <= standard : v >= standard; }
function kpiSign_() { return kpiChartLowerIsBetter_ ? "≤" : "≥"; }   // shown in front of a standard on the charts
function isKpiAdmin_() { return String((currentUser && currentUser.role) || "").toLowerCase() === "admin"; }
function kpiOrderIds_() { return ["kpi1", "kpi2", "kpi3"].concat(kpiCustomDefs_.map((d) => d.id)); }
function kpiIsPercent_(id) { const d = kpiDefById_(id); return id === "kpi1" || (d && d.unit.trim() === "%"); }

// ---------- data engine ----------
function kpiNum_(v) { const n = parseFloat(String(v === undefined || v === null ? "" : v).replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; }

function kpiFilterPass_(row, f) {
  const raw = row[f.field]; const a = String(raw === undefined || raw === null ? "" : raw).trim().toLowerCase(); const b = String(f.value || "").trim().toLowerCase();
  switch (f.op) {
    case "=": return a === b;
    case "!=": return a !== b;
    case "contains": return a.includes(b);
    case ">": return kpiNum_(raw) > kpiNum_(f.value);
    case "<": return kpiNum_(raw) < kpiNum_(f.value);
    default: return true;
  }
}

// Rows of a tab that fall in the period {year, month, day?, week?} (tabs without a date are not period-based)
function kpiRowsInPeriod_(src, rows, p) {
  if (!src.dateField) return rows;
  if (p.from) return rows.filter((r) => { const d = String(r[src.dateField] || "").slice(0, 10); return d >= p.from && d <= p.to; });
  const ym = `${p.year}-${String(Number(p.month) + 1).padStart(2, "0")}`;
  return rows.filter((r) => {
    const d = String(r[src.dateField] || "").slice(0, 10);
    if (!d.startsWith(ym)) return false;
    if (p.day) return d === `${ym}-${String(p.day).padStart(2, "0")}`;
    if (p.week !== undefined && p.week !== null) return Math.floor((Number(d.slice(8, 10)) - 1) / 7) === p.week;
    return true;
  });
}

function kpiEvalMetric_(m, p) {
  const src = KPI_DATA_TABS_[m.tab]; if (!src) return { value: 0, count: 0 };
  let rows = kpiRowsInPeriod_(src, cache[src.sheet] || [], p);
  (m.filters || []).forEach((f) => { if (f.field) rows = rows.filter((r) => kpiFilterPass_(r, f)); });
  const count = rows.length;
  if (m.agg === "count") return { value: count, count };
  if (m.agg === "distinct") return { value: new Set(rows.map((r) => String(r[m.field] || "").trim()).filter(Boolean)).size, count };
  const nums = rows.map((r) => kpiNum_(r[m.field]));
  const total = nums.reduce((s, n) => s + n, 0);
  return { value: m.agg === "avg" ? (count ? total / count : 0) : total, count };
}

function kpiEvalDef_(def, p) {
  if (def.calc) {                         // KPIs with their own calculation (kpi-dept.js)
    const r = def.calc(p), hasData = r.b > 0;
    return { a: r.a, b: r.b, value: hasData ? (r.a / r.b) * (def.formula.op === "ratio100" ? 100 : 1) : 0, hasData };
  }
  const f = def.formula; const A = kpiEvalMetric_(f.a, p); const B = f.b ? kpiEvalMetric_(f.b, p) : { value: 0, count: 0 };
  let value = 0, hasData = false;
  if (f.op === "single") { value = A.value; hasData = A.count > 0; }
  else if (f.op === "ratio100" || f.op === "ratio") { hasData = B.value > 0; value = hasData ? (A.value / B.value) * (f.op === "ratio100" ? 100 : 1) : 0; }
  else if (f.op === "diff") { value = A.value - B.value; hasData = A.count > 0 || B.count > 0; }
  else if (f.op === "sum") { value = A.value + B.value; hasData = A.count > 0 || B.count > 0; }
  return { a: A.value, b: f.b ? B.value : null, value, hasData };
}

function kpiStatusOf_(def, res) {
  if (!res.hasData) return "No Data";
  const ok = def.dir === "lower" ? res.value <= def.standard : res.value >= def.standard;
  return ok ? "Achieved" : "Not Achieved";
}

function kpiMetricText_(m) {
  const src = KPI_DATA_TABS_[m.tab]; if (!src) return "?";
  const fl = (src.fields.find((x) => x[0] === m.field) || [])[1] || m.field;
  let t = m.agg === "count" ? `Number of ${m.tab} records` : (m.agg === "sum" ? `Total ${fl}` : (m.agg === "avg" ? `Average ${fl}` : `Number of different ${fl}`));
  t += ` (${m.tab})`;
  const fs = (m.filters || []).filter((f) => f.field).map((f) => {
    const lbl = (src.fields.find((x) => x[0] === f.field) || [])[1] || f.field;
    const op = { "=": "is", "!=": "is not", "contains": "contains", ">": ">", "<": "<" }[f.op] || f.op;
    return `${lbl} ${op} "${f.value}"`;
  });
  return fs.length ? `${t} where ${fs.join(" and ")}` : t;
}
// Short names for the two parts of a formula: "Approved Bookings ÷ Total Bookings" instead of the long sentences
function kpiAutoShort_(m) {
  if (!m) return "";
  const src = KPI_DATA_TABS_[m.tab] || { fields: [] };
  const fl = (src.fields.find((x) => x[0] === m.field) || [])[1] || m.field;
  const vals = (m.filters || []).filter((f) => f.field && f.op === "=").map((f) => f.value).join(" ");
  if (m.agg === "count") return `${vals ? vals + " " : "Total "}${m.tab}`;
  return (m.agg === "sum" ? "Total " : (m.agg === "avg" ? "Avg " : "Distinct ")) + fl;
}
function kpiShortName_(def, k) { return (def.short && def.short[k]) || kpiAutoShort_(def.formula[k]); }
function kpiFormulaText_(def) {
  const f = def.formula; const a = kpiShortName_(def, "a"), b = f.b ? kpiShortName_(def, "b") : "";
  if (f.op === "single") return `= ${a}`;
  if (f.op === "ratio100") return `= (${a} ÷ ${b}) × 100`;
  if (f.op === "ratio") return `= ${a} ÷ ${b}`;
  if (f.op === "diff") return `= ${a} − ${b}`;
  return `= ${a} + ${b}`;
}

function kpiCustomDayCounts_(def, year, month) {
  const y = Number(year), m = Number(month); const now = new Date();
  const dim = new Date(y, m + 1, 0).getDate();
  let lastDay = 0;
  if (y === now.getFullYear() && m === now.getMonth()) lastDay = now.getDate();
  else if (y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth())) lastDay = dim;
  const counts = { achieved: 0, notAchieved: 0, noData: 0, total: 0 };
  for (let day = 1; day <= lastDay; day++) {
    if (new Date(y, m, day).getDay() === 0) continue; // Sundays excluded
    const st = kpiStatusOf_(def, kpiEvalDef_(def, { year: y, month: m, day }));
    counts.total++;
    if (st === "Achieved") counts.achieved++; else if (st === "Not Achieved") counts.notAchieved++; else counts.noData++;
  }
  return counts;
}

// ---------- load definitions + the sheets they need ----------
async function loadKpiDefs_() {
  try { cache[KPI_DEFS_SHEET] = await Api.list(KPI_DEFS_SHEET); } catch (e) { cache[KPI_DEFS_SHEET] = cache[KPI_DEFS_SHEET] || []; }
  kpiCustomDefs_ = (cache[KPI_DEFS_SHEET] || []).filter((r) => String(r.Status || "Active") !== "Retired").map((r) => {
    let f = null; try { f = JSON.parse(r.Formula); } catch (e) {}
    if (!f || !f.a) return null;
    const n = parseInt(String(r["KPI No"]).replace(/\D/g, ""), 10); if (isNaN(n)) return null;
    return { id: "kpi" + n, n, no: String(r["KPI No"]), name: String(r["KPI Name"] || ""), purpose: String(r.Purpose || ""), unit: String(r.Unit || ""),
             standard: Number(r.Standard) || 0, dir: String(r.Direction || "Higher").toLowerCase().startsWith("l") ? "lower" : "higher", formula: f };
  }).filter((d) => d && d.n > 10).sort((a, b) => a.n - b.n);   // KPI 01-10 are built in (kpi-dept.js)
  kpiCustomDefs_ = (typeof KPI_BUILTIN_DEFS_ !== "undefined" ? KPI_BUILTIN_DEFS_.slice() : []).concat(kpiCustomDefs_);
  kpiCustomDefs_.forEach((d) => { KPI_META_[d.id] = { no: d.no, name: d.name }; });
  await kpiEnsureSheets_(kpiCustomDefs_.flatMap((d) => [d.formula.a, d.formula.b].filter(Boolean).map((m) => m.tab)));
}
async function kpiEnsureSheets_(tabs) {
  const need = [...new Set(tabs)].map((t) => KPI_DATA_TABS_[t] && KPI_DATA_TABS_[t].sheet).filter((s) => s && !cache[s]);
  await Promise.all(need.map(async (s) => { try { cache[s] = await Api.list(s); } catch (e) { cache[s] = []; } }));
}

// ---------- dashboard cards for custom KPIs ----------
// Number printed on screen: each department counts 01–05. d.no stays unique (06–10 for Automobile) because
// the Google Sheet tabs and the "KPI Status" rows are found by it.
function kpiShownNo_(d) { return d.builtin && d.dept === "Automobile" ? "KPI " + String(d.n - 5).padStart(2, "0") : d.no; }
function kpiCustomCardHtml_(d) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const titleJs = esc(`${kpiShownNo_(d)}: ${d.name}`).replace(/'/g, "\\'");
  return `<div class="kpi-card-pro" data-custom="1" onclick="openKpiDetail_('${d.id}', '${titleJs}')" style="cursor: pointer;">
    <div class="kpi-top-row"><span class="kpi-icon">${d.icon || "📊"}</span><div class="kpi-label-number">${esc(kpiShownNo_(d))}</div><div class="kpi-toggle"></div></div>
    <div class="kpi-title-pro">${esc(d.name)}</div>
    <div class="kpi-value-row"><span class="kpi-value-pro" id="${d.id}-value">0.00</span><span class="kpi-unit">${esc(d.unit)}</span></div>
    <div class="kpi-badge-row">
      <div class="kpi-badge-standard">STANDARD: <span>${d.dir === "lower" ? "≤" : "≥"} ${d.standard.toFixed(2)}${esc(d.unit.trim() === "%" ? "%" : "")}</span></div>
      <div class="kpi-status-badge" id="${d.id}-status" style="background:#e2e8f0; color:#64748b;">⚪ No Data</div>
    </div>
    <div class="kpi-progress-line"></div>
    <div class="kpi-donut-wrap">
      <div class="kpi-donut">
        <svg viewBox="0 0 120 120"><circle class="bg-circle" cx="60" cy="60" r="50"></circle><circle class="progress-circle" id="${d.id}-donut" cx="60" cy="60" r="50"></circle></svg>
        <div class="kpi-donut-text"><div class="kpi-donut-value" id="${d.id}-days">0</div><div class="kpi-donut-label">Days</div></div>
      </div>
    </div>
  </div>`;
}

function renderCustomKpiCards_(year, month, selectedKpis, selectedStatuses) {
  const container = document.getElementById("kpiCardsContainer"); if (!container) return;
  // remove cards of KPIs that no longer exist
  container.querySelectorAll('.kpi-card-pro[data-custom="1"]').forEach((c) => {
    const idm = c.querySelector(".kpi-value-pro")?.id.replace("-value", "");
    if (!kpiDefById_(idm)) c.remove();
  });
  // keep the "All KPIs" filter list in step
  const dd = document.querySelector("#kpiFilterNameWrap .kpi-ms-dropdown");
  if (dd) {
    dd.querySelectorAll('label[data-custom-kpi]').forEach((l) => { if (!kpiDefById_(l.dataset.customKpi)) l.remove(); });
    kpiCustomDefs_.forEach((d) => {
      if (dd.querySelector(`label[data-custom-kpi="${d.id}"]`)) return;
      const lab = document.createElement("label"); lab.className = "kpi-ms-item"; lab.dataset.customKpi = d.id;
      lab.innerHTML = `<input type="checkbox" value="${d.id}" checked onchange="updateKpiMultiSelect('kpiFilterNameWrap')"> ${d.name.replace(/</g, "&lt;")}`;
      dd.appendChild(lab);
    });
  }

  selectedKpis = getSelectedKpiValues_("kpiFilterNameWrap");   // the list may just have gained the new KPIs' checkboxes

  kpiCustomDefs_.forEach((d) => {
    let card = document.querySelector(`#${d.id}-value`)?.closest(".kpi-card-pro");
    if (!card) { container.insertAdjacentHTML("beforeend", kpiCustomCardHtml_(d)); card = document.querySelector(`#${d.id}-value`).closest(".kpi-card-pro"); }

    const res = kpiEvalDef_(d, { year, month });
    const status = kpiStatusOf_(d, res);
    if (selectedKpis.includes(d.id) && selectedStatuses.includes(status)) card.classList.remove("hidden"); else card.classList.add("hidden");

    setKpiCardState_(card, status);
    updateKpiDayDonut_(d.id, year, month);
    const dc = kpiCustomDayCounts_(d, year, month);
    const daysEl = document.getElementById(d.id + "-days"); if (daysEl) daysEl.textContent = dc.total;
    const valEl = document.getElementById(d.id + "-value"); if (valEl) valEl.textContent = res.value.toFixed(2);

    const statusEl = document.getElementById(d.id + "-status");
    if (statusEl) {
      statusEl.className = "kpi-status-badge"; statusEl.style = "";
      if (status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = "⚪ No Data"; }
      else if (status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = "✅ Achieved"; }
      else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = "❌ Not Achieved"; }
    }
  });
  applyKpiToggleStates_();
}

// ---------- individual (detail) view for a custom KPI ----------
function renderCustomKpiDetail_(year, month, content) {
  const d = kpiDefById_(currentKpiDetailId_); if (!d) return;
  const res = kpiEvalDef_(d, { year, month });
  const status = kpiStatusOf_(d, res);
  const statusClass = status === "Achieved" ? "achieved" : (status === "Not Achieved" ? "not-achieved" : "no-data");
  const statusIcon = status === "Achieved" ? "✅" : (status === "Not Achieved" ? "❌" : "⚪");
  const op = d.formula.op;
  const calc = op === "single" ? `= ${res.a.toLocaleString()}` :
    `= ${res.a.toLocaleString()} ${op === "diff" ? "−" : (op === "sum" ? "+" : "÷")} ${Number(res.b).toLocaleString()}${op === "ratio100" ? " × 100" : ""} = ${res.value.toFixed(2)}${d.unit}`;
  const unitTxt = d.unit ? (d.unit.trim() === "%" ? "%" : " " + d.unit) : "";

  content.innerHTML = `
    ${renderNewKpiHeader({
      title: `${kpiShownNo_(d)} — ${d.name}`,
      subtitle: d.purpose || "Custom KPI",
      statusClass, statusText: status, statusIcon,
      overall: res.value.toFixed(2), standard: (d.dir === "lower" ? "≤ " : "≥ ") + d.standard.toFixed(2), unit: unitTxt,
      formulaText: kpiFormulaText_(d), formulaCalc: calc,
      progressPercent: Math.min((res.value / ((d.standard || 1) * 2)) * 100, 100), standardPercent: 50,
      year, month
    })}
    <div class="kpi-chart-controls">
      <div class="kpi-view-toggles">
        <button id="kpiChartDailyBtn" class="kpi-toggle-btn active" onclick="toggleKpiChartView('daily')">Daily</button>
        <button id="kpiChartWeeklyBtn" class="kpi-toggle-btn" onclick="toggleKpiChartView('weekly')">Weekly</button>
      </div>
      <select id="kpiChartTypeSelect" class="kpi-filter-select" onchange="renderKpiTrendChart_()">
        <option value="line">📈 Line Chart</option>
        <option value="column">📊 Column Chart</option>
      </select>
    </div>
    <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>`;
  renderKpiTrendChart_();
}

// ===================================================================
// KPI MANAGER (admin): list + builder form
// ===================================================================
function kpiMgrEls_() { return { bd: document.getElementById("kpiBuilderBackdrop"), body: document.getElementById("kpiBuilderBody"), title: document.getElementById("kpiBuilderTitle") }; }
function openKpiManager_() { const e = kpiMgrEls_(); if (!e.bd) return; renderKpiManagerList_(); e.bd.classList.add("open"); }
function closeKpiManager_() { document.getElementById("kpiBuilderBackdrop")?.classList.remove("open"); }

function renderKpiManagerList_() {
  const e = kpiMgrEls_(); e.title.textContent = "Manage KPIs";
  const rows = (cache[KPI_DEFS_SHEET] || []);
  const body = rows.length ? `<div class="table-scroll"><table class="kpi-mgr-table"><thead><tr><th>KPI No</th><th>Name</th><th>Standard</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map((r) => {
      const retired = String(r.Status || "Active") === "Retired";
      return `<tr><td><b>${r["KPI No"]}</b></td><td>${r["KPI Name"] || ""}<div class="kpi-mgr-sub">${r.Purpose || ""}</div></td>
        <td>${String(r.Direction || "Higher").toLowerCase().startsWith("l") ? "≤" : "≥"} ${r.Standard}${r.Unit ? " " + r.Unit : ""}</td>
        <td><span class="kpi-mgr-pill ${retired ? "off" : "on"}">${retired ? "Retired" : "Active"}</span></td>
        <td class="kpi-mgr-actions"><button type="button" class="btn" data-act="toggle" data-no="${r["KPI No"]}">${retired ? "Activate" : "Retire"}</button>
        <button type="button" class="btn" data-act="delete" data-no="${r["KPI No"]}">Delete</button></td></tr>`;
    }).join("")}</tbody></table></div>` : `<p class="hint" style="padding:6px 0 14px;">No custom KPIs yet. KPI 01 to KPI 10 are built into the system.</p>`;
  e.body.innerHTML = `<p class="form-intro">Create KPIs without any coding. A new KPI appears on the dashboard as soon as you save it.</p>
    ${body}<div style="margin-top:14px;"><button type="button" class="btn btn-primary" id="kpiMgrNewBtn">+ Create New KPI</button></div>`;
  document.getElementById("kpiMgrNewBtn").onclick = () => renderKpiBuilderForm_();
  e.body.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => kpiMgrAction_(b.dataset.act, b.dataset.no)));
}

async function kpiMgrAction_(act, no) {
  const username = (currentUser && currentUser.username) || "";
  try {
    if (act === "delete") { if (!confirm(`Delete ${no} permanently? Its card disappears from the dashboard.`)) return; await Api.remove(KPI_DEFS_SHEET, no); }
    else { const row = (cache[KPI_DEFS_SHEET] || []).find((r) => String(r["KPI No"]) === no); const retired = String((row && row.Status) || "Active") === "Retired"; await Api.update(KPI_DEFS_SHEET, { "KPI No": no, Status: retired ? "Active" : "Retired" }, username); }
    await loadKpiDefs_(); renderKpiManagerList_(); renderKpiDashboard_();
  } catch (err) { alert("⚠️ " + err.message); }
}

const kbOptions_ = (arr, sel) => arr.map(([v, l]) => `<option value="${String(v).replace(/"/g, "&quot;")}" ${v === sel ? "selected" : ""}>${l}</option>`).join("");

function kbMetricHtml_(k, title) {
  return `<div class="kb-metric" id="kb-${k}">
    <div class="kb-metric-title">${title}</div>
    <div class="kb-row"><label>Data source (tab)<select class="kb-tab"><option value="">Select a tab…</option>${Object.keys(KPI_DATA_TABS_).map((t) => `<option>${t}</option>`).join("")}</select></label>
      <label>Measure<select class="kb-agg"><option value="count">Count of records</option><option value="sum">Sum of a field</option><option value="avg">Average of a field</option><option value="distinct">Count of different values</option></select></label>
      <label class="kb-field-wrap" style="display:none;">Field<select class="kb-field"></select></label></div>
    <div class="kb-filters"></div>
    <button type="button" class="kb-add-filter">+ Add filter</button>
  </div>`;
}

function renderKpiBuilderForm_() {
  const e = kpiMgrEls_(); e.title.textContent = "Create a New KPI";
  e.body.innerHTML = `<form id="kbForm" class="kb-form" autocomplete="off">
    <div class="kb-section">1. Basics</div>
    <label class="field"><span>KPI Name *</span><input id="kb-name" required placeholder="e.g. Accident-Free Trips Rate"></label>
    <label class="field"><span>Purpose *</span><small class="field-hint">What does it measure, and what will it help us improve?</small><textarea id="kb-purpose" rows="2" required style="padding:10px;border:1px solid var(--line);border-radius:8px;font-family:var(--body);font-size:14px;resize:vertical;"></textarea></label>
    <div class="kb-row">
      <label>Unit<input id="kb-unit" list="kb-units" placeholder="%, Km/L, Rs., trips…"><datalist id="kb-units"><option value="%"><option value="Km/L"><option value="Rs."><option value="trips"><option value="days"><option value="count"></datalist></label>
      <label>Standard (target) *<input id="kb-standard" type="number" step="any" required placeholder="e.g. 95"></label>
      <label>Achieved when<select id="kb-dir"><option value="higher">Value is at or above the standard (≥)</option><option value="lower">Value is at or below the standard (≤)</option></select></label>
    </div>
    <div class="kb-section">2. Formula</div>
    <label class="field"><span>Calculation</span><select id="kb-op">${Object.entries(KPI_OPS_).map(([v, o]) => `<option value="${v}">${o.label}</option>`).join("")}</select></label>
    ${kbMetricHtml_("a", "Value A")}
    <div id="kb-b-wrap">${kbMetricHtml_("b", "Value B")}</div>
    <div class="kb-preview" id="kb-preview">Fill in the formula to see a preview for the current month.</div>
    <div class="kb-actions"><button type="button" class="btn" id="kb-cancel">Cancel</button><button type="submit" class="btn btn-primary" id="kb-save">Save KPI</button></div>
  </form>`;

  const form = document.getElementById("kbForm");
  const syncOp = () => { const needsB = KPI_OPS_[document.getElementById("kb-op").value].needsB; document.getElementById("kb-b-wrap").style.display = needsB ? "" : "none"; };
  document.getElementById("kb-op").addEventListener("change", () => { syncOp(); kbPreview_(); });
  syncOp();
  ["a", "b"].forEach((k) => kbWireMetric_(k));
  form.addEventListener("input", kbDebouncedPreview_); form.addEventListener("change", kbDebouncedPreview_);
  document.getElementById("kb-cancel").onclick = renderKpiManagerList_;
  form.addEventListener("submit", kbSave_);
}

function kbWireMetric_(k) {
  const box = document.getElementById("kb-" + k);
  const tabSel = box.querySelector(".kb-tab"), aggSel = box.querySelector(".kb-agg"), fieldSel = box.querySelector(".kb-field"), fieldWrap = box.querySelector(".kb-field-wrap"), filters = box.querySelector(".kb-filters");
  const fieldsOf = () => (KPI_DATA_TABS_[tabSel.value] || { fields: [] }).fields;
  const refresh = () => {
    const agg = aggSel.value; const needsField = agg !== "count";
    fieldWrap.style.display = needsField ? "" : "none";
    const list = fieldsOf().filter((f) => agg === "sum" || agg === "avg" ? f[2] === "num" : true);
    fieldSel.innerHTML = list.map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join("") || `<option value="">(no suitable field)</option>`;
    filters.querySelectorAll(".kb-filter-row select.kb-f-field").forEach((s) => { const cur = s.value; s.innerHTML = fieldsOf().map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join(""); if (cur) s.value = cur; });
  };
  tabSel.addEventListener("change", refresh); aggSel.addEventListener("change", refresh);
  box.querySelector(".kb-add-filter").addEventListener("click", () => {
    if (!tabSel.value) { alert("Select a data source tab first."); return; }
    if (filters.children.length >= 3) { alert("You can add up to 3 filters."); return; }
    const row = document.createElement("div"); row.className = "kb-filter-row";
    row.innerHTML = `<select class="kb-f-field">${fieldsOf().map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join("")}</select>
      <select class="kb-f-op"><option value="=">is</option><option value="!=">is not</option><option value="contains">contains</option><option value=">">greater than</option><option value="<">less than</option></select>
      <input class="kb-f-val" placeholder="value"><button type="button" class="kb-f-del" title="Remove">✕</button>`;
    row.querySelector(".kb-f-del").onclick = () => { row.remove(); kbDebouncedPreview_(); };
    filters.appendChild(row);
  });
  refresh();
}

function kbReadMetric_(k) {
  const box = document.getElementById("kb-" + k);
  const tab = box.querySelector(".kb-tab").value, agg = box.querySelector(".kb-agg").value, field = box.querySelector(".kb-field").value;
  const filters = Array.from(box.querySelectorAll(".kb-filter-row")).map((r) => ({ field: r.querySelector(".kb-f-field").value, op: r.querySelector(".kb-f-op").value, value: r.querySelector(".kb-f-val").value.trim() })).filter((f) => f.field && f.value !== "");
  return { tab, agg, field: agg === "count" ? "" : field, filters };
}
function kbReadSpec_() {
  const op = document.getElementById("kb-op").value; const needsB = KPI_OPS_[op].needsB;
  return { op, a: kbReadMetric_("a"), b: needsB ? kbReadMetric_("b") : undefined };
}
function kbSpecError_(spec) {
  const chk = (m, nm) => { if (!m.tab) return `Select a data source tab for ${nm}.`; if (m.agg !== "count" && !m.field) return `Select a field for ${nm}.`; return ""; };
  return chk(spec.a, "Value A") || (spec.b ? chk(spec.b, "Value B") : "");
}

let kbPreviewTimer_ = null;
function kbDebouncedPreview_() { clearTimeout(kbPreviewTimer_); kbPreviewTimer_ = setTimeout(kbPreview_, 350); }
async function kbPreview_() {
  const box = document.getElementById("kb-preview"); if (!box) return;
  const spec = kbReadSpec_(); const err = kbSpecError_(spec);
  if (err) { box.className = "kb-preview"; box.textContent = "Fill in the formula to see a preview for the current month."; return; }
  box.textContent = "Calculating…";
  await kpiEnsureSheets_([spec.a.tab].concat(spec.b ? [spec.b.tab] : []));
  const now = new Date();
  const def = { formula: spec, dir: document.getElementById("kb-dir").value, standard: Number(document.getElementById("kb-standard").value) || 0, unit: document.getElementById("kb-unit").value };
  const res = kpiEvalDef_(def, { year: now.getFullYear(), month: now.getMonth() });
  const st = document.getElementById("kb-standard").value === "" ? null : kpiStatusOf_(def, res);
  box.className = "kb-preview ok";
  box.innerHTML = `<b>Preview (this month):</b> A = ${res.a.toLocaleString()}${res.b !== null ? `, B = ${Number(res.b).toLocaleString()}` : ""} → <b>${res.hasData ? res.value.toFixed(2) + " " + def.unit : "No data yet"}</b>${st ? ` &nbsp;(${st})` : ""}<div class="kb-preview-sub">${kpiFormulaText_(def)}</div>`;
}

async function kbSave_(ev) {
  ev.preventDefault();
  const spec = kbReadSpec_(); const err = kbSpecError_(spec); if (err) { alert(err); return; }
  const std = document.getElementById("kb-standard").value;
  const saveBtn = document.getElementById("kb-save"); saveBtn.disabled = true; saveBtn.textContent = "Saving…";
  try {
    const rows = cache[KPI_DEFS_SHEET] || [];
    const maxNo = Math.max(10, ...rows.map((r) => parseInt(String(r["KPI No"]).replace(/\D/g, ""), 10) || 0));
    const no = "KPI " + String(maxNo + 1).padStart(2, "0");
    const rec = { "KPI No": no, "KPI Name": document.getElementById("kb-name").value.trim(), Purpose: document.getElementById("kb-purpose").value.trim(),
      Unit: document.getElementById("kb-unit").value.trim(), Standard: Number(std), Direction: document.getElementById("kb-dir").value === "lower" ? "Lower" : "Higher",
      Formula: JSON.stringify(spec), Status: "Active" };
    await Api.add(KPI_DEFS_SHEET, rec, (currentUser && currentUser.username) || "");
    await loadKpiDefs_(); renderKpiManagerList_(); renderKpiDashboard_();
    alert(`✅ ${no} created. It is now on the KPI dashboard.`);
  } catch (e2) {
    alert("⚠️ Could not save the KPI.\n\n" + e2.message + "\n\nCheck that the Google Sheet tab \"KPI Defs\" exists with the correct headers.");
    saveBtn.disabled = false; saveBtn.textContent = "Save KPI";
  }
}

(function setupKpiManagerModal_() {
  const bd = document.getElementById("kpiBuilderBackdrop"); if (!bd) return;
  document.getElementById("kpiBuilderClose")?.addEventListener("click", closeKpiManager_);
  bd.addEventListener("click", (e) => { if (e.target === bd) closeKpiManager_(); });
})();

