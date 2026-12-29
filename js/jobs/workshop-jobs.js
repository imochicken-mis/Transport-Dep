// ===================================================================
// 23. WORKSHOP JOBS (KANBAN BOARD)
// ===================================================================
function renderJobBoardFromCache_() {
  const board = document.getElementById("kanbanBoard"); if (!board) return;
  const jobs = cache.JobCards || [];
  updateJobNotifBadge();
  const pending = jobs.filter(j => !j.Status || j.Status === "Pending");
  const inProgress = jobs.filter(j => j.Status === "In Progress");
  const completed = jobs.filter(j => j.Status === "Completed");
  board.innerHTML = `${renderKanbanColumn_("Pending", "pending", pending)}${renderKanbanColumn_("In Progress", "progress", inProgress)}${renderKanbanColumn_("Completed", "completed", completed)}`;
}

async function loadJobCardsView() {
  const board = document.getElementById("kanbanBoard"); if (!board) return;
  const hasBoard = !!board.querySelector(".kanban-col");
  if (!hasBoard) board.innerHTML = `<div class="hint" style="padding:20px;">Loading Jobs...</div>`;   // only on the very first load
  try {
    cache.JobCards = await Api.list("JobCards");
    renderJobBoardFromCache_();
  } catch (err) {
    if (!hasBoard) board.innerHTML = `<div class="hint" style="padding:20px; color:red;">Failed to load jobs: ${err.message}</div>`;
  }
}


function openJobReportModal() {
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("jobReportFromDate").value = today; document.getElementById("jobReportToDate").value = today;
  document.getElementById("jobReportStatus").value = "All"; document.getElementById("jobReportPriority").value = "All";
  jobReportState_ = null;
  const res = document.getElementById("jobReportResult"); if (res) { res.style.display = "none"; res.innerHTML = ""; }
  document.getElementById("jobReportModal").classList.remove("wide");
  document.getElementById("jobReportModal").classList.add("open");
}

// ---- Workshop Jobs report: filters → "Run Report" → preview (Download Excel / PDF sit above the report) ----
// ---- shared "Run Report → preview" helpers (Trip / Attendance / generic tab reports) ----
function reportPreviewReset_(modalId) { const r = document.getElementById(modalId + "Result"); if (r) { r.style.display = "none"; r.innerHTML = ""; } }
function reportPreviewEmpty_(modalId, msg) {
  const r = document.getElementById(modalId + "Result"); if (!r) return;
  r.style.display = "flex"; r.innerHTML = `<div class="hint" style="padding:24px; text-align:center;">${msg}</div>`;
}
function showReportPreview_(modalId, o) {
  const r = document.getElementById(modalId + "Result"); if (!r) return;
  const dd = (rp, cls, label, cb) => o.dropdown
    ? `<div class="rep-dd"><button type="button" class="btn ${cls}" data-rp="${rp}">${label} ▾</button><div class="rep-dd-menu"><button type="button" data-rp="${rp}-s">Summary</button><button type="button" data-rp="${rp}-d">Detail</button><button type="button" data-rp="${rp}-b">Bills Only</button></div></div>`
    : `<button type="button" class="btn ${cls}" data-rp="${rp}">${label}</button>`;
  r.style.display = "flex";
  r.innerHTML = `
    <div class="rep-toolbar">
      <div class="rep-title"><b>${o.title}</b><span>${o.meta}</span></div>
      <div class="rep-actions">
        ${dd("excel", "btn-primary", "Download Excel")}
        ${dd("pdf", "btn-amber", "Download PDF")}
      </div>
    </div>
    <div class="table-scroll rep-table"><table><thead><tr>${o.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${o.tableRows}</tbody></table></div>`;
  if (o.dropdown) {
    r.querySelector('[data-rp="excel-s"]').onclick = () => o.onExcel("summary"); r.querySelector('[data-rp="excel-d"]').onclick = () => o.onExcel("detail");
    r.querySelector('[data-rp="excel-b"]').onclick = () => o.onExcel("bills"); r.querySelector('[data-rp="pdf-b"]').onclick = () => o.onPdf("bills");
    r.querySelector('[data-rp="pdf-s"]').onclick = () => o.onPdf("summary"); r.querySelector('[data-rp="pdf-d"]').onclick = () => o.onPdf("detail");
    r.querySelector('[data-rp="excel"]').onclick = (e) => e.preventDefault(); r.querySelector('[data-rp="pdf"]').onclick = (e) => e.preventDefault();
  } else {
  r.querySelector('[data-rp="excel"]').onclick = o.onExcel;
  r.querySelector('[data-rp="pdf"]').onclick = o.onPdf;
  }
  // if a filter is changed after the report was run, the downloads are switched off until it is run again
  const modal = document.getElementById(modalId);
  const stale = () => {
    r.querySelectorAll("[data-rp]").forEach((b) => { b.disabled = true; });
    const t = r.querySelector(".rep-title span");
    if (t && !t.dataset.stale) { t.dataset.stale = "1"; t.textContent += " · filters changed, press Run Report again"; }
  };
  modal.querySelectorAll(".rep-filter-row input, .rep-filter-row select").forEach((el) => { el.onchange = stale; el.oninput = stale; });
}

let jobReportState_ = null;   // the filters of the report that is currently on screen

function jobReportRows_(fromDate, toDate, statusFilter, prioFilter = "All") {
  return (cache.JobCards || []).filter(j => { const d = j["Date"] || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || j.Status === statusFilter; const pMatch = prioFilter === "All" || j.Priority === prioFilter; return dMatch && sMatch && pMatch; })
    .sort((a, b) => String(a["Date"]).localeCompare(String(b["Date"])));
}

function runJobReport_() {
  const fromDate = document.getElementById("jobReportFromDate").value; const toDate = document.getElementById("jobReportToDate").value;
  const statusFilter = document.getElementById("jobReportStatus").value;
  const out = document.getElementById("jobReportResult");
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }
  const prioFilter = document.getElementById("jobReportPriority").value;
  const jobs = jobReportRows_(fromDate, toDate, statusFilter, prioFilter);
  jobReportState_ = { fromDate, toDate, statusFilter, prioFilter };
  document.getElementById("jobReportModal").classList.add("wide");

  const headers = ["S/No", "Job No", "Date", "Vehicle No", "Job Type", "Requested By", "Mechanic", "Status", "Cost"];
  let totalCost = 0;
  const rows = jobs.map((j, i) => {
    const jobNo = String(j.ID).startsWith("AMJ-") ? j.ID : `AMJ-${String(j.ID).padStart(6, "0")}`;
    const costVal = Number(j["Final Cost"]) || 0; totalCost += costVal;
    const cols = [i + 1, jobNo, j["Date"] || "-", j["Vehicle No"] || "-", j["Job Type"] || "-", j["Requested By"] || "-", j["Assigned To"] || "-", j.Status || "Pending", costVal > 0 ? `Rs. ${costVal.toLocaleString()}` : "-"];
    return `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  }).join("");

  out.style.display = "flex";
  out.innerHTML = `
    <div class="rep-toolbar">
      <div class="rep-title"><b>Workshop Jobs Report</b><span>${fromDate} to ${toDate} · Status: ${statusFilter}${prioFilter !== "All" ? " · Priority: " + prioFilter : ""} · ${jobs.length} job${jobs.length === 1 ? "" : "s"}${jobs.length ? ` · Total Rs. ${totalCost.toLocaleString()}` : ""}</span></div>
      <div class="rep-actions">
        <button type="button" class="btn btn-primary" id="downloadJobExcelBtn" ${jobs.length ? "" : "disabled"}>Download Excel</button>
        <button type="button" class="btn btn-amber" id="downloadJobPdfBtn" ${jobs.length ? "" : "disabled"}>Download PDF</button>
      </div>
    </div>
    ${jobs.length ? `<div class="table-scroll rep-table"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}
      <tr style="background:#fffbeb; font-weight:bold;"><td colspan="8" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td></tr></tbody></table></div>`
      : `<div class="hint" style="padding:24px; text-align:center;">No job records found for the selected filters.</div>`}`;
  document.getElementById("downloadJobExcelBtn")?.addEventListener("click", () => generateJobReport_("excel"));
  document.getElementById("downloadJobPdfBtn")?.addEventListener("click", () => generateJobReport_("pdf"));
}

// Downloads the report that was run (same filters as the preview on screen)
function generateJobReport_(format) {
  if (!jobReportState_) { runJobReport_(); if (!jobReportState_) return; }
  generateJobReportFile_(format, jobReportState_.fromDate, jobReportState_.toDate, jobReportState_.statusFilter, jobReportState_.prioFilter);
}

function generateJobReportFile_(format, fromDate, toDate, statusFilter, prioFilter = "All") {  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }
  const jobs = (cache.JobCards || []).filter(j => { const d = j["Date"] || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || j.Status === statusFilter; const pMatch = prioFilter === "All" || j.Priority === prioFilter; return dMatch && sMatch && pMatch; }).sort((a, b) => String(a["Date"]).localeCompare(String(b["Date"])));
  if (!jobs.length) { alert("No job records found for the selected filters."); return; }

  const headers = ["S/No", "Job No", "Date", "Vehicle No", "Job Type", "Requested By", "Mechanic", "Status", "Cost"];
  let tableRows = ""; let totalCost = 0;

  jobs.forEach((j, i) => {
    const jobNo = String(j.ID).startsWith("AMJ-") ? j.ID : `AMJ-${String(j.ID).padStart(6, '0')}`;
    const costVal = Number(j["Final Cost"]) || 0; totalCost += costVal; const costStr = costVal > 0 ? `Rs. ${costVal.toLocaleString()}` : "-";
    const cols = [i + 1, jobNo, j["Date"] || "-", j["Vehicle No"] || "-", j["Job Type"] || "-", j["Requested By"] || "-", j["Assigned To"] || "-", j.Status || "Pending", costStr];
    tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  });

  tableRows += `<tr style="background:#fffbeb; font-weight:bold;"><td colspan="8" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td></tr>`;

  if (format === "pdf") {
    const printContent = `<html><head><title>Workshop Jobs Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>Workshop Jobs Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter} | Priority: ${prioFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>Workshop Jobs Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `Workshop_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

// Searchable vehicle picker used by the Fuel / Lubricant / Service / Repair reports.
// The chosen value lives in the hidden input #genRepVehicle ("All" or a vehicle number).
function setupVehicleSearch_(vehicleNos) {
  const text = document.getElementById("genRepVehicleText"), hidden = document.getElementById("genRepVehicle"), list = document.getElementById("genRepVehicleList");
  const norm = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  let hi = -1, shown = [];
  hidden.value = "All"; text.value = "";

  const commit = (v) => {
    hidden.value = v; text.value = v === "All" ? "" : v; list.style.display = "none"; hi = -1;
    hidden.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const render = () => {
    const q = norm(text.value);
    shown = vehicleNos.filter((v) => !q || norm(v).includes(q));
    const items = [`<div class="vs-item vs-all" data-v="All">All Vehicles</div>`].concat(
      shown.map((v, i) => `<div class="vs-item ${i === hi ? "on" : ""}" data-v="${v}">${v}</div>`));
    if (!shown.length && q) items.push(`<div class="vs-empty">No vehicle matches “${text.value.replace(/</g, "&lt;")}”</div>`);
    list.innerHTML = items.join(""); list.style.display = "block";
  };
  text.oninput = () => { hi = -1; render(); };
  text.onfocus = () => { text.select(); render(); };
  text.onclick = () => render();
  text.onkeydown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hi + 1, shown.length - 1); render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); hi = Math.max(hi - 1, 0); render(); }
    else if (e.key === "Enter") { e.preventDefault(); const pick = shown[hi >= 0 ? hi : 0]; if (pick) commit(pick); else if (!text.value.trim()) commit("All"); }
    else if (e.key === "Escape") { list.style.display = "none"; }
  };
  list.onmousedown = (e) => { const it = e.target.closest(".vs-item"); if (it) { e.preventDefault(); commit(it.dataset.v); } };
  text.onblur = () => {
    list.style.display = "none";
    const t = text.value.trim();
    if (!t) { if (hidden.value !== "All") commit("All"); return; }
    const exact = vehicleNos.filter((v) => norm(v) === norm(t));
    const part = vehicleNos.filter((v) => norm(v).includes(norm(t)));
    const pick = exact[0] || (part.length === 1 ? part[0] : "");
    if (pick) { if (hidden.value !== pick) commit(pick); else text.value = pick; }
    else text.value = hidden.value === "All" ? "" : hidden.value;      // no clear match → keep the last valid choice
  };
}
function openGenericReportModal(key, title) {
  reportPreviewReset_("genericReportModal");
  activeModuleKey = key; document.getElementById("genericReportTitle").textContent = `📄 Download ${title} Report`;
  const today = new Date().toISOString().split("T")[0]; document.getElementById("genRepFromDate").value = today; document.getElementById("genRepToDate").value = today;
  const empFiltersDiv = document.getElementById("genRepEmpFilters"); const posSelect = document.getElementById("genRepPosition"); const statSelect = document.getElementById("genRepStatus");

  if (key === "drivers" || key === "mechanics") {
    empFiltersDiv.style.display = "contents";
    const dept = key === "drivers" ? "Transport" : "Automobile"; const empData = (cache.Drivers || []).filter(r => String(r.Department || "").trim() === dept);
    const positions = [...new Set(empData.map(r => r.Position).filter(Boolean))].sort(); const statuses = [...new Set(empData.map(r => r.Status).filter(Boolean))].sort();
    posSelect.innerHTML = `<option value="All">All Positions</option>` + positions.map(p => `<option value="${p}">${p}</option>`).join("");
    statSelect.innerHTML = `<option value="All">All Status</option>` + statuses.map(s => `<option value="${s}">${s}</option>`).join("");
  } else { empFiltersDiv.style.display = "none"; }

  // Vehicle filter for the cost / history tabs: searchable list (All Vehicles or one vehicle number)
  const vehField = document.getElementById("genRepVehicleBox").closest(".vsearch-field");
  if (["fuel", "Lubricant", "Tyre", "Battery", "serviceRecords", "repairParts"].includes(key)) {
    const rowsForTab = cache[MODULES[key].sheet] || [];
    setupVehicleSearch_([...new Set(rowsForTab.map(r => String(r.VehicleID || "").trim()).filter(Boolean))].sort());
    vehField.style.display = "";
  } else { setupVehicleSearch_([]); vehField.style.display = "none"; }

  // Extra filter (Fuel Type / Lubricant Type / Service Type / Repair Area / License & Insurance status)
  const extraField = document.getElementById("genRepExtraField"), extraSel = document.getElementById("genRepExtra");
  const cfg = GEN_REP_EXTRA_[key];
  if (cfg) {
    document.getElementById("genRepExtraLabel").textContent = cfg.label;
    let opts;
    if (cfg.status) opts = [["Updated", "Updated (valid)"], ["Soon", "Expiring in 7 days"], ["Expired", "Expired"]];
    else {
      const fromData = (cache[MODULES[key].sheet] || []).map(r => String(r[cfg.field] || "").trim());
      const fromForm = ((MODULES[key].fields.find(f => f.key === cfg.field) || {}).options || []);
      opts = [...new Set([...fromForm, ...fromData].filter(v => v && v !== "-"))].sort().map(v => [v, v]);
    }
    extraSel.innerHTML = `<option value="All">${cfg.all}</option>` + opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
    extraField.style.display = "";
  } else { extraSel.innerHTML = `<option value="All">All</option>`; extraField.style.display = "none"; }
  document.getElementById("genericReportModal").classList.add("open");
}

// Which extra filter each report gets: label, "All" text and the column it filters
const GEN_REP_EXTRA_ = {
  fuel:           { label: "Fuel Type",       all: "All Fuel Types",       field: "Fueltype" },
  Lubricant:      { label: "Lubricant Type",  all: "All Lubricant Types",  field: "Category" },
  Tyre:           { label: "Tyre Position",   all: "All Positions",        field: "Position" },
  Battery:        { label: "Battery Brand",   all: "All Brands",           field: "Brand" },
  serviceRecords: { label: "Service Type",    all: "All Service Types",    field: "ServiceType" },
  repairParts:    { label: "Repair Area",     all: "All Repair Areas",     field: "RepairArea" },
  License:        { label: "Status",          all: "All Status",           status: true },
  Insurance:      { label: "Status",          all: "All Status",           status: true }
};
// License / Insurance status from the latest record of each vehicle: Updated (> 7 days left), Soon (0–7 days), Expired
function licenseStatusMap_(sheet) {
  const latest = {};
  (cache[sheet] || []).forEach(r => { const v = r.VehicleID; if (v && r.ToDate && (!latest[v] || String(r.ToDate) > String(latest[v].ToDate))) latest[v] = r; });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return (r) => {
    if (!r.VehicleID || latest[r.VehicleID] !== r) return "Old";        // an older record that was renewed later
    const d = new Date(r.ToDate); d.setHours(0, 0, 0, 0);
    const days = Math.round((d - today) / 86400000);
    return days < 0 ? "Expired" : days <= 7 ? "Soon" : "Updated";
  };
}

function generateGenericReport_(format, mode) {
  const key = activeModuleKey; const fromDate = document.getElementById("genRepFromDate").value; const toDate = document.getElementById("genRepToDate").value;
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }

  const mod = MODULES[key]; let rows = cache[mod.sheet] || [];
  const dateKeyMap = { fuel: "Date", Lubricant: "Date", Tyre: "Date", Battery: "Date", serviceRecords: "Date", repairParts: "Date", Accident: "AccidentDate", License: "ToDate", Insurance: "ToDate", drivers: "Enterd Date & Time", mechanics: "Enterd Date & Time" };
  const dateKey = dateKeyMap[key] || "Date";

  rows = rows.filter(r => { const d = String(r[dateKey] || "").slice(0, 10); return d >= fromDate && d <= toDate; }).sort((a, b) => String(a[dateKey]).localeCompare(String(b[dateKey])));
  if (key === "iou" && mode === "bills") rows = (cache["IOU 2"] || []).filter(b => { const d = String(b.Date || "").slice(0, 10); return d >= fromDate && d <= toDate; }).map(b => ({ ...b, Date: String(b.Date || "").slice(0, 10) })).sort((a, b) => String(a.Date).localeCompare(String(b.Date)));
  else if (key === "iou") rows = rows.map(r => { const t = iouTotalBills_(r["IOU No"]); return { ...r, "Date": String(r.Date || "").slice(0, 10), "IOU Amount": iouMoney_(r["IOU Amount"]), TotalBill: iouMoney_(t), Balance: iouMoney_(iouNum_(r["IOU Amount"]) - t) }; });
  const vehKey = ["fuel", "Lubricant", "Tyre", "Battery", "serviceRecords", "repairParts"].includes(key) ? (document.getElementById("genRepVehicle").value || "All") : "All";
  if (vehKey !== "All") rows = rows.filter(r => String(r.VehicleID || "").trim() === vehKey);
  let vehTxt = vehKey !== "All" ? ` | Vehicle: ${vehKey}` : "";
  // extra filter (type / area / expiry status)
  const extraCfg = GEN_REP_EXTRA_[key]; const extraVal = extraCfg ? (document.getElementById("genRepExtra").value || "All") : "All";
  let extraMeta = "";
  if (extraCfg && extraVal !== "All") {
    if (extraCfg.status) { const st = licenseStatusMap_(mod.sheet); rows = rows.filter(r => st(r) === extraVal); extraMeta = " · " + ({ Updated: "Updated (valid)", Soon: "Expiring in 7 days", Expired: "Expired" })[extraVal]; }
    else { rows = rows.filter(r => String(r[extraCfg.field] || "").trim() === extraVal); extraMeta = " · " + extraVal; }
    vehTxt += ` | ${extraCfg.label}: ${extraMeta.slice(3)}`;
  }
  if (!rows.length) { if (format === "preview") { reportPreviewEmpty_("genericReportModal", "No records found for the selected date range."); return; } alert("No records found for the selected date range."); return; }

  let headers = []; let colKeys = []; let costKey = "";

  if (key === "fuel") { headers = ["S/No", "Date", "Vehicle No", "Fuel Type", "Category", "Quantity (Ltr)", "Cost (Rs.)", "Odometer", "Location"]; colKeys = ["S/No", "Date", "VehicleID", "Fueltype", "Fuelcategory", "Liters", "Cost", "Odometer", "Location"]; costKey = "Cost"; }
  else if (key === "Lubricant") { headers = ["S/No", "Date", "Vehicle No", "Category", "Model", "Quantity (Ltr)", "Cost (Rs.)", "Odometer"]; colKeys = ["S/No", "Date", "VehicleID", "Category", "Model", "Quantity", "Cost", "Odometer"]; costKey = "Cost"; }
  else if (key === "Tyre") { headers = ["S/No", "Date", "Vehicle No", "Job Card No", "Position", "Brand", "Size", "Quantity", "Cost (Rs.)", "Odometer"]; colKeys = ["S/No", "Date", "VehicleID", "JobCardNo", "Position", "Brand", "Size", "Quantity", "Cost", "Odometer"]; costKey = "Cost"; }
  else if (key === "Battery") { headers = ["S/No", "Date", "Vehicle No", "Job Card No", "Brand", "Model / Capacity", "Quantity", "Cost (Rs.)", "Odometer"]; colKeys = ["S/No", "Date", "VehicleID", "JobCardNo", "Brand", "Model", "Quantity", "Cost", "Odometer"]; costKey = "Cost"; }
  else if (key === "serviceRecords") { headers = ["S/No", "Date", "Vehicle No", "Service Type", "Cost (Rs.)", "Next Due Date", "Next Due (Km)"]; colKeys = ["S/No", "Date", "VehicleID", "ServiceType", "Cost", "NextDueDate", "NextDueKM"]; costKey = "Cost"; }
  else if (key === "repairParts") { headers = ["S/No", "Date", "Vehicle No", "Job Card No", "Repair Area", "Repair", "Cost (Rs.)", "Remarks"]; colKeys = ["S/No", "Date", "VehicleID", "JobCardNo", "RepairArea", "Repair", "Cost", "Remarks"]; costKey = "Cost"; }
  else if (key === "Accident") { headers = ["S/No", "Accident Date", "Vehicle No", "Driver", "Location", "Type", "Severity", "Damage Cost (Rs.)", "Status", "Police No"]; colKeys = ["S/No", "AccidentDate", "VehicleID", "Driver", "AccidentLocation", "AccidentType", "Severity", "DamageCost", "Status ", "PoliceReportNo"]; costKey = "DamageCost"; }
  else if (key === "License") { headers = ["S/No", "Vehicle No", "User/Driver", "License", "Emission", "Fitness", "From Date", "To Date", "Days to Expiry", "Cost (Rs.)"]; colKeys = ["S/No", "VehicleID", "User", "License", "Emission", "Fitness", "FromDate", "ToDate", "LicenseExpiry", "Cost"]; costKey = "Cost"; }
  else if (key === "Insurance") { headers = ["S/No", "Vehicle No", "User/Driver", "Company", "Type", "Policy No", "From Date", "To Date", "Days to Expiry", "Cost (Rs.)"]; colKeys = ["S/No", "VehicleID", "User", "InsuranceCompany", "Type", "PolicyNo", "FromDate", "ToDate", "InsuranceExpiry", "Cost"]; costKey = "Cost"; }
  else if (key === "iou" && mode === "bills") { headers = ["S/No", "Date", "IOU No", "Description", "Bill No", "MG No", "Bill Amount (Rs.)", "Location", "Department", "Project"]; colKeys = ["S/No", "Date", "IOU No", "Description", "Bill No", "MG No", "Bill Amount", "Location", "Department", "Project"]; costKey = "Bill Amount"; }
  else if (key === "iou") { headers = ["S/No", "Date", "IOU No", "Description", "IOU Amount (Rs.)", "Total Bill Amount (Rs.)", "Balance Amount (Rs.)", "Status", "Settle Date"]; colKeys = ["S/No", "Date", "IOU No", "Description", "IOU Amount", "TotalBill", "Balance", "Status", "Settle Date"]; }
  else if (key === "jobrequests") { headers = ["S/No", "Job No", "Date", "Vehicle No", "Requested By", "Job Type", "Description", "Priority", "Required By", "Status"]; colKeys = ["S/No", "ID", "Date", "Vehicle No", "Requested By", "Job Type", "Description", "Priority", "Required By", "Status"]; costKey = ""; }
  else if (key === "drivers") { headers = ["S/No", "Driver Name", "MPL No", "NIC No", "Phone", "Position", "Assigned Vehicle", "License Expiry", "Status"]; colKeys = ["S/No", "Name", "MPLNO", "NICNO", "Phone", "Position", "AssignedVehicle", "LicenseExpiryDate", "Status"]; costKey = ""; }
  else if (key === "mechanics") { headers = ["S/No", "Mechanic Name", "NIC No", "Phone", "Specialization", "Status"]; colKeys = ["S/No", "Name", "NICNO", "Phone", "License", "Status"]; costKey = ""; }

  let tableRows = ""; let totalCost = 0; let costColIndex = -1;

  rows.forEach((r, i) => {
    let cols = colKeys.map((k, idx) => {
      if (k === "S/No") return i + 1;
      let val = r[k] || "-";
      if (key === "jobrequests" && k === "ID") val = String(r.ID).startsWith("AMJ-") ? r.ID : `AMJ-${String(r.ID).padStart(6, "0")}`;
      if (k === costKey) {
        costColIndex = idx; const num = Number(val);
        if (!isNaN(num)) { totalCost += num; return num.toLocaleString(); }
      }
      return val;
    });
    tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  });

  if (costColIndex !== -1 && key !== "Accident") {
    const emptyCellsBefore = costColIndex; const emptyCellsAfter = headers.length - costColIndex - 1;
    tableRows += `<tr style="font-weight:bold; background:#fffbeb;"><td colspan="${emptyCellsBefore}" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td><td colspan="${emptyCellsAfter}"></td></tr>`;
  }

  // IOU "Detail" report: every IOU row is followed by its bills (IOU 2)
  if (key === "iou" && mode === "detail" && format !== "preview") {
    const bh = ["Date", "Description", "Bill No", "MG No", "Bill Amount", "Location", "Department", "Project"];
    tableRows = rows.map((r, i) => {
      const bills = iouBillsOf_(r["IOU No"]);
      const head = `<tr style="font-weight:bold;background:#eef2ff;">${colKeys.map((k) => `<td>${k === "S/No" ? i + 1 : (r[k] || "-")}</td>`).join("")}</tr>`;
      const inner = bills.length
        ? `<table style="width:100%;border-collapse:collapse;font-size:10px;"><thead><tr>${bh.map((h) => `<th style="background:#e2e8f0;color:#000;border:1px solid #ccc;padding:3px 5px;">${h}</th>`).join("")}</tr></thead><tbody>${bills.map((b) => `<tr>${bh.map((c) => `<td style="border:1px solid #ccc;padding:3px 5px;${c === "Bill Amount" ? "text-align:right;" : ""}">${c === "Bill Amount" ? iouMoney_(b[c]) : iouEsc_(c === "Date" ? String(b[c] || "").slice(0, 10) : (b[c] || "-"))}</td>`).join("")}</tr>`).join("")}</tbody><tfoot><tr style="font-weight:bold;background:#f1f5f9;"><td colspan="4" style="border:1px solid #ccc;padding:3px 5px;text-align:right;">Sub Total (IOU ${iouEsc_(r["IOU No"])})</td><td style="border:1px solid #ccc;padding:3px 5px;text-align:right;">${iouMoney_(bills.reduce((s, b) => s + iouNum_(b["Bill Amount"]), 0))}</td><td colspan="3" style="border:1px solid #ccc;"></td></tr></tfoot></table>`
        : `<i>No bills recorded</i>`;
      return head + `<tr><td></td><td colspan="${colKeys.length - 1}">${inner}</td></tr>`;
    }).join("");
  }

  if (format === "preview") {
    showReportPreview_("genericReportModal", {
      title: `${mod.title} Report`,
      meta: `${fromDate} to ${toDate}${["fuel", "Lubricant", "Tyre", "Battery", "serviceRecords", "repairParts"].includes(key) ? (vehKey !== "All" ? " · " + vehKey : " · All vehicles") : ""}${extraMeta} · ${rows.length} record${rows.length === 1 ? "" : "s"}${costKey ? ` · Total Rs. ${totalCost.toLocaleString()}` : ""}`,
      headers, tableRows,
      dropdown: key === "iou",
      onExcel: (m) => generateGenericReport_("excel", m), onPdf: (m) => generateGenericReport_("pdf", m)
    });
    return;
  }
  if (format === "pdf") {
    const printContent = `<html><head><title>${mod.title} Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>${mod.title} Report</h2><p>From ${fromDate} To ${toDate}${vehTxt}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>${mod.title} Report</h2><p>From ${fromDate} To ${toDate}${vehTxt}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${mod.title.replace(/\s/g, '_')}_Report${vehKey !== "All" ? "_" + vehKey.replace(/[^A-Za-z0-9]/g, "") : ""}_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

// Priority filter for the Pending and In Progress columns (All / High / Medium / Low)
const kanbanPrioFilter_ = { pending: "All", progress: "All" };
document.addEventListener("click", (e) => {
  const b = e.target.closest(".kb-prio-btn"); if (!b) return;
  kanbanPrioFilter_[b.dataset.col] = b.dataset.p;
  renderJobBoardFromCache_();
});
function kanbanPrioBar_(type, items) {
  const cur = kanbanPrioFilter_[type] || "All";
  const prioOf = (j) => (["High", "Medium", "Low"].includes(j.Priority) ? j.Priority : "Medium");
  const cnt = (p) => p === "All" ? items.length : items.filter(j => prioOf(j) === p).length;
  return `<div class="kb-prio-filter">${["All", "High", "Medium", "Low"].map(p =>
    `<button type="button" class="kb-prio-btn p-${p.toLowerCase()} ${cur === p ? "on" : ""}" data-col="${type}" data-p="${p}">${p}<i>${cnt(p)}</i></button>`).join("")}</div>`;
}

// Completed column: period filter (default = completed in the last 7 days)
const kanbanDoneFilter_ = { preset: "7d", from: "", to: "" };
const KANBAN_DONE_PRESETS_ = [["7d", "Last 7 days"], ["month", "Current month"], ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["year", "Current year"], ["3y", "Last 3 years"], ["all", "All days"], ["custom", "Custom range"]];
const kbYmd_ = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function filterRangeOf_(f) {
  const n = new Date(); const t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const back = (fn) => { const d = new Date(t); fn(d); return kbYmd_(d); };
  switch (f.preset) {
    case "7d": return { from: back(d => d.setDate(d.getDate() - 7)), to: "" };
    case "month": return { from: kbYmd_(new Date(t.getFullYear(), t.getMonth(), 1)), to: "" };
    case "3m": return { from: back(d => d.setMonth(d.getMonth() - 3)), to: "" };
    case "6m": return { from: back(d => d.setMonth(d.getMonth() - 6)), to: "" };
    case "year": return { from: `${t.getFullYear()}-01-01`, to: "" };
    case "3y": return { from: back(d => d.setFullYear(d.getFullYear() - 3)), to: "" };
    case "custom": return { from: f.from, to: f.to };
    default: return { from: "", to: "" };     // all days
  }
}
function kanbanDoneRange_() { return filterRangeOf_(kanbanDoneFilter_); }
function kanbanDoneRows_(items) {
  const r = kanbanDoneRange_();
  const dateOf = (j) => String(j["Complete Date"] || j["Date"] || "").slice(0, 10);
  return items.filter(j => { const d = dateOf(j); if (!r.from && !r.to) return true; if (!d) return false; return (!r.from || d >= r.from) && (!r.to || d <= r.to); })
    .sort((a, b) => String(b["Complete Date"] || b["Date"] || "").localeCompare(String(a["Complete Date"] || a["Date"] || "")));   // newest first
}
function kanbanDoneBar_(shown, total) {
  const r = kanbanDoneRange_();
  return `<div class="kb-done-filter">
    <select class="kb-done-ctl" data-k="preset" title="Show jobs completed in">${KANBAN_DONE_PRESETS_.map(([v, l]) => `<option value="${v}" ${kanbanDoneFilter_.preset === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <input type="date" class="kb-done-ctl" data-k="from" title="From" value="${r.from || ""}">
    <input type="date" class="kb-done-ctl" data-k="to" title="To" value="${r.to || ""}">
  </div>`;
}
document.addEventListener("change", (e) => {
  const c = e.target.closest && e.target.closest(".kb-done-ctl"); if (!c) return;
  const bar = c.closest(".kb-done-filter");
  const from = bar.querySelector('[data-k="from"]').value, to = bar.querySelector('[data-k="to"]').value;
  if (c.dataset.k === "preset") {
    kanbanDoneFilter_.preset = c.value;
    if (c.value === "custom") { kanbanDoneFilter_.from = from; kanbanDoneFilter_.to = to; }
  } else { kanbanDoneFilter_.preset = "custom"; kanbanDoneFilter_.from = from; kanbanDoneFilter_.to = to; }   // picking a date = custom range
  renderJobBoardFromCache_();
});

function renderKanbanColumn_(title, type, items) {
  const allItems = items;
  const filterable = type === "pending" || type === "progress";
  const isDone = type === "completed";
  if (filterable) {
    const f = kanbanPrioFilter_[type] || "All";
    if (f !== "All") items = items.filter(j => (["High", "Medium", "Low"].includes(j.Priority) ? j.Priority : "Medium") === f);
  }
  if (isDone) items = kanbanDoneRows_(items);
  const cardsHtml = items.map(job => {
    const priorityClass = job.Priority === "High" ? "priority-high" : (job.Priority === "Low" ? "priority-low" : "priority-medium");
    const jobNo = String(job.ID).startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
    let actions = "";
    if (type === "pending") actions = `<button class="btn-start" onclick="openStartJobModal('${job.ID}')" style="flex: 1;">▶ Start</button>`;
    else if (type === "progress") actions = `<button class="btn-edit-job" onclick='openForm("jobcards", ${JSON.stringify(job).replace(/'/g, "&apos;")})'>✎ Edit</button><button class="btn-complete" onclick="moveJobStatus('${job.ID}', 'Completed')">✔ Complete</button>`;
    else {
      let durationText = "Done";
      if (job["Start Date"] && job["Complete Date"]) {
        const start = new Date(job["Start Date"].replace(" ", "T")); const end = new Date(job["Complete Date"].replace(" ", "T")); const diffMs = end - start;
        if (isNaN(diffMs) || diffMs < 0) durationText = "Done";
        else {
          // days / hours / minutes, so a quick repair shows "25m" or "1h 20m" instead of "0h"
          const diffDays = Math.floor(diffMs / 86400000); const diffHrs = Math.floor((diffMs % 86400000) / 3600000); const diffMins = Math.floor((diffMs % 3600000) / 60000);
          const parts = [];
          if (diffDays > 0) parts.push(`${diffDays}d`);
          if (diffHrs > 0) parts.push(`${diffHrs}h`);
          if (diffMins > 0 && diffDays === 0) parts.push(`${diffMins}m`);      // minutes only for jobs under a day
          durationText = `⏱ ${parts.length ? parts.join(" ") : "< 1m"}`;
        }
      }
      actions = `<button class="btn-edit-job" disabled style="flex:1; background:#e0e7ff; color:#3730a3;">${durationText}</button>`;
    }

    return `
      <div class="job-card ${priorityClass}">
        <div class="job-card-head"><span class="job-card-vno">🚗 ${job["Vehicle No"]}</span><span class="job-card-type">${jobNo}</span></div>
        <div class="job-card-details">
          <div class="detail-row"><span>Req:</span> ${job["Requested By"]}</div>
          <div class="detail-row"><span>Req. date:</span> ${job["Date"] || ""}</div>
          ${job["Required By"] ? `<div class="detail-row"><span>Needed by:</span> <b>${String(job["Required By"]).split("T")[0]}</b></div>` : ""}
          ${job.Inspection ? `<div class="detail-row"><span>Inspection:</span> <b>${job.Inspection}</b></div>` : ""}
          ${Number(job.Odometer) > 0 ? `<div class="detail-row"><span>Odometer:</span> ${Number(job.Odometer).toLocaleString()} km</div>` : ""}
          <div class="detail-row"><span>Job type:</span> ${job["Job Type"] || "Other"}</div>
          ${job.Type && (job["Job Type"] === "Repair" || job["Job Type"] === "Service") ? `<div class="detail-row"><span>${job["Job Type"] === "Service" ? "Service type" : "Repair area"}:</span> <b>${job.Type}</b></div>` : ""}
          <div class="detail-row"><span>Description:</span> ${job.Description || "No description"}</div>
          <div class="detail-row"><span>Priority:</span> ${job.Priority || "Medium"}</div>
          ${job["Remarks"] ? `<div class="detail-row"><span>Remark:</span> ${job["Remarks"]}</div>` : ""}
          ${job["Other Details"] ? `<div class="detail-row"><span>Other:</span> ${job["Other Details"]}</div>` : ""}
          ${(type === "progress" || type === "completed") && job["Assigned To"] ? `<div class="detail-row" style="margin-top:4px; border-top:1px dashed #eee; padding-top:4px;"><span>Mechanic:</span> <b>${job["Assigned To"]}</b></div>` : ""}
          ${(type === "progress" || type === "completed") && job["Start Date"] ? `<div class="detail-row"><span>Started:</span> ${job["Start Date"]}</div>` : ""}
          ${(type === "progress" || type === "completed") && job[RETURN_DATE_COL_] ? returnDateRow_(job, type) : ""}
          ${type === "completed" && job["Complete Date"] ? `<div class="detail-row"><span>Ended:</span> ${job["Complete Date"]}</div><div class="detail-row" style="margin-top:2px;"><span>Duration:</span> <b style="color:#b45309;">⏱️ ${calculateJobDuration_(job["Start Date"], job["Complete Date"])}</b></div>` : ""}
          ${type === "completed" && job["Feedback"] ? `<div class="detail-row feedback-row" style="margin-top:4px; border-top:1px dashed #eee; padding-top:4px;"><span>Feedback:</span> <span class="feedback-text">⭐ ${job["Feedback"]}</span></div>` : ""}
        </div>
        <div class="job-card-footer">
          <div class="job-card-actions">${actions}</div>
          <button class="btn-print-job" onclick='printJobCard(${JSON.stringify(job).replace(/'/g, "&apos;")})' title="Print Job Card">🖨️</button>
        </div>
      </div>`;
  }).join("");

  const emptyMsg = filterable && allItems.length && !items.length ? "No jobs with this priority." : (isDone && allItems.length && !items.length ? "No completed jobs in this period." : "No jobs here.");
  return `<div class="kanban-col"><div class="kanban-col-head ${type}">${title}<span class="badge">${items.length}</span></div>${filterable ? kanbanPrioBar_(type, allItems) : ""}${isDone ? kanbanDoneBar_() : ""}<div class="kanban-cards-wrap">${cardsHtml || `<div class="hint" style="text-align:center; margin-top:20px;">${emptyMsg}</div>`}</div></div>`;
}

// ---- Vehicle Return Date: set when a job is started; the date Automobile Dep can give the vehicle back ----
const RETURN_DATE_COL_ = "Expected Return Date";   // JobCards sheet column
function todayColombo_() { return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Colombo" }); }
function returnDateRow_(job, type) {
  const date = String(job[RETURN_DATE_COL_]).slice(0, 10);
  const late = type === "progress" && date < todayColombo_();
  return `<div class="detail-row"><span>Return date:</span> <b${late ? ' style="color:#dc2626;"' : ""}>${date}${late ? " (overdue)" : ""}</b></div>`;
}

async function openStartJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("startJobNo").textContent = job.ID.startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  document.getElementById("startJobModal").classList.add("open");
  document.getElementById("submitStartJobBtn").onclick = () => submitJobStart(id);
  const returnDate = document.getElementById("startJobReturnDate");
  returnDate.min = todayColombo_();
  returnDate.value = String(job[RETURN_DATE_COL_] || "").slice(0, 10);

  // Assigned Mechanic = Active mechanics (Employees → Mechanics: Automobile department)
  const sel = document.getElementById("startJobMechanic");
  sel.innerHTML = `<option value="">Loading mechanics…</option>`;
  try { if (!cache.Drivers) cache.Drivers = await Api.list("Drivers"); } catch (e) { /* list stays empty */ }
  const names = [...new Set((cache.Drivers || [])
    .filter(d => String(d.Department || "").trim() === "Automobile" && String(d.Status || "Active").trim() === "Active")
    .map(d => String(d.Name || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const current = String(job["Assigned To"] || "").trim();
  if (current && !names.includes(current)) names.unshift(current);                 // keep an already assigned name even if now inactive
  sel.innerHTML = `<option value="">Select a mechanic…</option>` + names.map(n => `<option value="${n.replace(/"/g, "&quot;")}" ${n === current ? "selected" : ""}>${n}</option>`).join("");
  if (!names.length) sel.innerHTML = `<option value="">No active mechanics found</option>`;
}

async function submitJobStart(id) {
  const mechanic = document.getElementById("startJobMechanic").value.trim();
  if (!mechanic) { alert("Please select the mechanic to start the job."); return; }
  const returnInput = document.getElementById("startJobReturnDate"), returnDate = returnInput.value;
  if (!returnDate) { alert("Please enter the date the vehicle can be given back."); return; }
  if (returnDate < returnInput.min) { alert("Vehicle Return Date cannot be before today."); return; }
  const columnKnown = RETURN_DATE_COL_ in (cache.JobCards.find(j => String(j.ID) === String(id)) || {});   // every header of the sheet is a key
  const btn = document.getElementById("submitStartJobBtn"); const originalText = btn.textContent;
  btn.disabled = true; btn.textContent = "Starting...";
  try {
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16); 
    const payload = { ID: id, Status: "In Progress", "Assigned To": mechanic, "Start Date": now, [RETURN_DATE_COL_]: returnDate };
    await Api.update("JobCards", payload, currentUser.username);
    document.getElementById("startJobModal").classList.remove("open");
    updateJobCardIncremental_(payload);
    btn.disabled = false; btn.textContent = originalText;
    if (!columnKnown) warnIfReturnDateNotSaved_(id);
  } catch (err) { alert("Failed to start job: " + err.message); btn.disabled = false; btn.textContent = originalText; }
}

// The sheet only stores columns it has: tell the user if the return date was dropped
async function warnIfReturnDateNotSaved_(id) {
  try {
    const row = (await Api.list("JobCards")).find(j => String(j.ID) === String(id));
    if (row && !row[RETURN_DATE_COL_]) alert(`⚠️ The job was started, but the Vehicle Return Date was not saved.\n\nAdd a column named "${RETURN_DATE_COL_}" to the JobCards sheet, then set the date with the ✎ Edit button.`);
  } catch (e) { /* could not check; the job itself is saved */ }
}

function updateJobCardIncremental_(jobUpdate) {
  const idx = cache.JobCards.findIndex(j => String(j.ID) === String(jobUpdate.ID));
  if (idx !== -1) cache.JobCards[idx] = { ...cache.JobCards[idx], ...jobUpdate };
  else cache.JobCards.push(jobUpdate);
  const merged = idx !== -1 ? cache.JobCards[idx] : jobUpdate;
  const existingCard = document.querySelector(`.job-card[data-job-id="${merged.ID}"]`);
  if (!existingCard) { loadJobCardsView(); return; }

  const currentCol = existingCard.closest('.kanban-col'); const colHead = currentCol?.querySelector('.kanban-col-head');
  const currentType = colHead?.classList.contains('progress') ? 'progress' : colHead?.classList.contains('completed') ? 'completed' : 'pending';
  const targetType = (merged.Status === "Completed") ? "completed" : (merged.Status === "In Progress") ? "progress" : "pending";
  const newHtml = buildJobCardHtml_(merged, targetType);

  if (currentType === targetType) { existingCard.outerHTML = newHtml; }
  else {
    existingCard.remove();
    const targetColHead = document.querySelector(`.kanban-col-head.${targetType}`); const targetCol = targetColHead?.closest('.kanban-col');
    if (targetCol) { const wrap = targetCol.querySelector('.kanban-cards-wrap'); const hint = wrap.querySelector('.hint'); if (hint) hint.remove(); wrap.insertAdjacentHTML("afterbegin", newHtml); }
    refreshKanbanCounts_();
  }
}

function refreshKanbanCounts_() {
  document.querySelectorAll('.kanban-col').forEach(col => {
    const count = col.querySelectorAll('.job-card').length; const badge = col.querySelector('.kanban-col-head .badge'); if (badge) badge.textContent = count;
    const wrap = col.querySelector('.kanban-cards-wrap');
    if (count === 0 && !wrap.querySelector('.hint')) wrap.insertAdjacentHTML("beforeend", `<div class="hint" style="text-align:center; margin-top:20px;">No jobs here.</div>`);
  });
}

function openJobNotifModal() { renderJobNotifTable(); document.getElementById("jobNotifModal").classList.add("open"); }

function notifPriorityPill_(p) {
  const v = ["High", "Medium", "Low"].includes(p) ? p : "Medium";
  const c = { High: ["#fee2e2", "#b91c1c"], Medium: ["#fef3c7", "#b45309"], Low: ["#dcfce7", "#15803d"] }[v];
  return `<span style="display:inline-block; padding:2px 10px; border-radius:999px; font-size:12px; font-weight:700; background:${c[0]}; color:${c[1]};">${v}</span>`;
}
function renderJobNotifTable() {
  const body = document.getElementById("jobNotifBody"); const requested = (cache.JobCards || []).filter(j => j.Status === "Requested");
  if (!requested.length) { body.innerHTML = `<div class="hint" style="padding:20px; text-align:center;">No new job requests from Transport.</div>`; return; }
  body.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Vehicle</th><th>Req By</th><th>Description</th><th>Priority</th><th>Needed by</th><th>Date</th><th>Action</th></tr></thead><tbody>${requested.map(j => `<tr><td><b>${j["Vehicle No"]}</b></td><td>${j["Requested By"]}</td><td>${j["Description"]}</td><td>${notifPriorityPill_(j.Priority)}</td><td>${j["Required By"] ? String(j["Required By"]).split("T")[0] : "—"}</td><td>${j["Date"]}</td><td><button class="btn btn-primary" style="padding:4px 10px; font-size:12px;" onclick="openAcceptJobModal('${j.ID}')">Accept</button></td></tr>`).join("")}</tbody></table></div>`;
}

function openAcceptJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("acceptJobNo").textContent = job.ID.startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  document.getElementById("acceptJobOther").value = "";
  const ynGroup = document.getElementById("acceptJobInspection");
  const ynBoxes = ynGroup.querySelectorAll('input[type="checkbox"]');
  ynBoxes.forEach((b) => { b.checked = (b.value === job.Inspection); });
  ynBoxes.forEach((b) => { b.onchange = () => { if (b.checked) ynBoxes.forEach((o) => { if (o !== b) o.checked = false; }); }; });   // only one of Yes / No
  document.getElementById("acceptJobModal").classList.add("open"); document.getElementById("submitAcceptJobBtn").onclick = () => submitAcceptJob(id);
}

async function submitAcceptJob(id) {
  const btn = document.getElementById("submitAcceptJobBtn"); btn.disabled = true; btn.textContent = "Accepting...";
  const otherDetails = document.getElementById("acceptJobOther").value;
  const inspBox = document.querySelector('#acceptJobInspection input:checked');
  if (!inspBox) { alert("Please tick Yes or No for Inspection."); btn.disabled = false; btn.textContent = "Accept & Send to Pending"; return; }
  const inspection = inspBox.value;
  try {
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16);
    const payload = { ID: id, Status: "Pending", Inspection: inspection, "Other Details": otherDetails, "Accepted By": currentUser.username, "Accepted Date": now };
    await Api.update("JobCards", payload, currentUser.username);
    const idx = cache.JobCards.findIndex(j => String(j.ID) === String(id));
    if (idx !== -1) cache.JobCards[idx] = { ...cache.JobCards[idx], ...payload };
    document.getElementById("acceptJobModal").classList.remove("open");
    renderJobNotifTable(); loadJobCardsView(); updateJobNotifBadge();
    btn.disabled = false; btn.textContent = "Accept & Send to Pending";
  } catch (err) { alert("Failed to accept job: " + err.message); btn.disabled = false; btn.textContent = "Accept & Send to Pending"; }
}

function updateJobNotifBadge() {
  const badge = document.getElementById("jobNotifBadge"); if (!badge) return;
  const requestedCount = (cache.JobCards || []).filter(j => j.Status === "Requested").length;
  if (requestedCount > 0) { badge.textContent = requestedCount; badge.style.display = "block"; }
  else badge.style.display = "none";
}

async function moveJobStatus(id, newStatus) {
  if (newStatus === "In Progress") { openStartJobModal(id); return; }
  if (newStatus === "Completed") { openCompleteJobModal(id); return; }
  try { const payload = { ID: id, Status: newStatus }; await Api.update("JobCards", payload, currentUser.username); updateJobCardIncremental_(payload); }
  catch (err) { alert("Failed to update status: " + err.message); }
}

// ---- Complete Job: "Used Materials" table (S/No, Material, Qty, Unit price, Total cost) ----
let completeMatSaved_ = 0;   // rows already written to the Materials sheet (so a retry does not duplicate them)

function matAddRow_(v) {
  const body = document.getElementById("matBody"); if (!body) return;
  v = v || {};
  const tr = document.createElement("tr");
  tr.innerHTML = `<td class="mat-sno"></td>
    <td><input type="text" class="mat-name" placeholder="e.g. Brake pad" value="${String(v.material || "").replace(/"/g, "&quot;")}"></td>
    <td><input type="number" class="mat-qty" min="0" step="any" placeholder="0" value="${v.qty ?? ""}"></td>
    <td><input type="number" class="mat-price" min="0" step="any" placeholder="0.00" value="${v.price ?? ""}"></td>
    <td class="mat-total">0.00</td>
    <td><button type="button" class="mat-del" title="Remove this row">✕</button></td>`;
  tr.querySelector(".mat-qty").addEventListener("input", matRecalc_);
  tr.querySelector(".mat-price").addEventListener("input", matRecalc_);
  tr.querySelector(".mat-del").addEventListener("click", () => { if (body.children.length > 1) { tr.remove(); matRecalc_(); } else { tr.querySelectorAll("input").forEach(i => { i.value = ""; }); matRecalc_(); } });
  body.appendChild(tr);
  matRecalc_();
}
function matRecalc_() {
  const body = document.getElementById("matBody"); if (!body) return;
  let grand = 0;
  Array.from(body.children).forEach((tr, i) => {
    tr.querySelector(".mat-sno").textContent = i + 1;
    const q = Number(tr.querySelector(".mat-qty").value) || 0, p = Number(tr.querySelector(".mat-price").value) || 0;
    const t = q * p; grand += t;
    tr.querySelector(".mat-total").textContent = t.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    tr.querySelector(".mat-del").style.visibility = body.children.length > 1 ? "visible" : "hidden";
  });
  const g = document.getElementById("matGrand"); if (g) g.textContent = grand.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function matCollect_() {
  const rows = []; let problem = "";
  Array.from(document.getElementById("matBody").children).forEach((tr, i) => {
    const material = tr.querySelector(".mat-name").value.trim();
    const qtyRaw = tr.querySelector(".mat-qty").value, priceRaw = tr.querySelector(".mat-price").value;
    if (!material && qtyRaw === "" && priceRaw === "") return;                       // empty row → skipped
    if (!material) { problem = `Row ${i + 1}: please enter the material name.`; return; }
    const qty = Number(qtyRaw), price = Number(priceRaw);
    if (!(qty > 0)) { problem = `Row ${i + 1}: please enter the quantity.`; return; }
    if (priceRaw === "" || isNaN(price) || price < 0) { problem = `Row ${i + 1}: please enter the unit price.`; return; }
    rows.push({ material, qty, price, total: Math.round(qty * price * 100) / 100 });
  });
  return { rows, problem };
}

function openCompleteJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("completeJobNo").textContent = job.ID;
  document.getElementById("completeJobRemarks").value = ""; document.getElementById("completeJobFeedback").value = "";
  completeMatSaved_ = 0;
  document.getElementById("matBody").innerHTML = ""; matAddRow_();                    // one empty row to start with
  document.getElementById("matAddBtn").onclick = () => { matAddRow_(); const last = document.getElementById("matBody").lastElementChild; last?.querySelector(".mat-name")?.focus(); };
  // Next Due fields: Service jobs only; the date picker starts from tomorrow
  const dueDate = document.getElementById("completeNextDueDate");
  dueDate.value = ""; document.getElementById("completeNextDueKM").value = "";
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  dueDate.min = tomorrow.toLocaleDateString("sv-SE", { timeZone: "Asia/Colombo" });
  document.getElementById("completeNextDue").style.display = String(job["Job Type"] || "").trim() === "Service" ? "" : "none";
  document.getElementById("completeJobModal").classList.add("open");
  document.getElementById("submitCompleteJobBtn").onclick = () => submitJobCompletion(id);
}

// Completed job → Service Records (Job Type = Service) or Repair Records (Job Type = Repair)
async function createServiceRepairRecord_(job, jobNo, cost, remarks, dateStr, nextDue) {
  const type = String(job["Job Type"] || "").trim();
  const user = (currentUser && currentUser.username) || "";
  if (type === "Service") {
    const rec = { JobCardNo: jobNo, VehicleID: job["Vehicle No"], ServiceType: job.Type || "", Date: dateStr, Cost: cost,
      NextDueDate: nextDue?.date || "", NextDueKM: nextDue?.km || "" };
    const res = await Api.add("Maintenance", rec, user);
    if (cache.Maintenance) cache.Maintenance.push({ ID: res.id, ...rec });
    return "service";
  }
  if (type === "Repair") {
    const rec = { JobCardNo: jobNo, VehicleID: job["Vehicle No"], Date: dateStr, RepairArea: job.Type || "", Repair: job.Description || "", Cost: cost, Remarks: remarks || "" };
    const res = await Api.add("Repair", rec, user);
    if (cache.Repair) cache.Repair.push({ ID: res.id, ...rec });
    return "repair";
  }
  return "";   // Inspection / Other → nothing to record
}

async function submitJobCompletion(id) {
  const remarks = document.getElementById("completeJobRemarks").value; const feedback = document.getElementById("completeJobFeedback").value;
  const { rows, problem } = matCollect_();
  if (problem) { alert(problem); return; }
  // Next Due is read only when the fields are on screen (Service jobs)
  let nextDue = { date: "", km: "" };
  if (document.getElementById("completeNextDue").style.display !== "none") {
    const dueDate = document.getElementById("completeNextDueDate"), dueKm = document.getElementById("completeNextDueKM");
    nextDue = { date: dueDate.value, km: dueKm.value.trim() };
    if (dueDate.validity.badInput || (nextDue.date && nextDue.date < dueDate.min)) { alert("Next Due (Date) must be a date after today."); return; }
    if (dueKm.validity.badInput || (nextDue.km && !(Number(nextDue.km) > 0))) { alert("Please enter a valid Next Due (Km)."); return; }
  }
  const btn = document.getElementById("submitCompleteJobBtn"); const label = btn.textContent;
  btn.disabled = true; btn.textContent = "Saving…";
  try {
    const job = cache.JobCards.find(j => String(j.ID) === String(id)) || {};
    const jobNo = String(id).startsWith("AMJ-") ? String(id) : `AMJ-${String(id).padStart(6, "0")}`;
    // 1) materials → "Materials" sheet (one row per material)
    for (let i = completeMatSaved_; i < rows.length; i++) {
      const r = rows[i];
      await Api.add("Materials", { "S/No": i + 1, "Job No": jobNo, "Material": r.material, "Qty": r.qty, "Unit price": r.price, "Total cost": r.total }, currentUser.username);
      completeMatSaved_ = i + 1;
    }
    // 2) complete the job; Final Cost = sum of the materials (keeps the job report totals working)
    const grand = Math.round(rows.reduce((s, r) => s + r.total, 0) * 100) / 100;
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16);
    const payload = { ID: id, Status: "Completed", "Complete Date": now, "Final Cost": grand, "Remarks": remarks, "Feedback": feedback };
    await Api.update("JobCards", payload, currentUser.username);

    // a completed Service / Repair job is also written to the Service / Repair records (Service & Maintenance tab)
    let recordNote = "";
    try { recordNote = await createServiceRepairRecord_(job, jobNo, grand, remarks, now.slice(0, 10), nextDue); }
    catch (recErr) { recordNote = `The job is completed, but its Service / Repair record could not be saved: ${recErr.message}`; }

    document.getElementById("completeJobModal").classList.remove("open"); loadJobCardsView();
    if (recordNote && recordNote.startsWith("The job is completed")) alert("⚠️ " + recordNote);
  } catch (err) {
    alert("Failed to complete job: " + err.message + (completeMatSaved_ ? `\n\n${completeMatSaved_} material row(s) were already saved. Press the button again to continue.` : "\n\nCheck that the Google Sheet tab \"Materials\" exists with the correct headers."));
  } finally { btn.disabled = false; btn.textContent = label; }
}
async function printJobCard(job) {
  const jobNo = String(job.ID).startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  const printWindow = window.open('', '_blank');           // opened first, so the browser does not block it
  if (!printWindow) { alert("Please allow pop-ups for this site to print the job card."); return; }
  printWindow.document.write(`<p style="font-family:Arial,sans-serif; padding:30px; color:#555;">Preparing job card…</p>`);

  // Completed jobs: materials used (from the "Materials" sheet)
  let materials = [];
  if (job.Status === "Completed") {
    try { cache.Materials = await Api.list("Materials"); } catch (e) { /* sheet missing → print without materials */ }
    materials = (cache.Materials || []).filter(m => String(m["Job No"] || "").trim() === jobNo)
      .sort((a, b) => (Number(a["S/No"]) || 0) - (Number(b["S/No"]) || 0));
  }
  const esc = (t) => String(t === undefined || t === null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = (n) => (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const matTotal = materials.reduce((s, m) => s + (Number(m["Total cost"]) || 0), 0);
  const materialsHtml = materials.length ? `
      <div class="mat-block"><h3>Materials Used</h3>
        <table class="mat"><thead><tr><th style="width:50px;">S/No</th><th>Material</th><th style="width:70px;">Qty</th><th style="width:110px;">Unit price (Rs.)</th><th style="width:120px;">Total cost (Rs.)</th></tr></thead>
        <tbody>${materials.map((m, i) => `<tr><td style="text-align:center;">${m["S/No"] || i + 1}</td><td>${esc(m["Material"])}</td><td style="text-align:right;">${esc(m["Qty"])}</td><td style="text-align:right;">${money(m["Unit price"])}</td><td style="text-align:right;">${money(m["Total cost"])}</td></tr>`).join("")}
        <tr class="tot"><td colspan="4" style="text-align:right;">Total</td><td style="text-align:right;">${money(matTotal)}</td></tr></tbody></table></div>` : "";

  const fmtDT = (v) => String(v || "").replace("T", " ").slice(0, 16);
  const workItems = [
    job["Assigned To"] ? ["Mechanic", esc(job["Assigned To"])] : null,
    job["Start Date"] ? ["Started", esc(fmtDT(job["Start Date"]))] : null,
    job[RETURN_DATE_COL_] ? ["Return date", esc(String(job[RETURN_DATE_COL_]).slice(0, 10))] : null,
    job.Status === "Completed" && job["Complete Date"] ? ["Completed", esc(fmtDT(job["Complete Date"]))] : null
  ].filter(Boolean);
  const workHtml = workItems.length ? `<div class="work-strip">${workItems.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>` : "";

  const remarksHtml = job["Remarks"] ? `<div class="desc-box"><h3>Remarks</h3><p>${job["Remarks"]}</p></div>` : "";
  const feedbackHtml = job["Feedback"] ? `<div class="desc-box fb"><h3>Mechanic Feedback</h3><p>⭐ ${job["Feedback"]}</p></div>` : "";
  const remarksRow = (remarksHtml || feedbackHtml) ? `<div class="two-col"><div class="col-remarks">${remarksHtml}</div><div class="col-feedback">${feedbackHtml}</div></div>` : "";

  const printContent = `<html><head><title>Job Card - ${jobNo}</title><style>body { font-family: Arial, sans-serif; padding: 40px; color: #333; } .header { text-align: center; border-bottom: 2px solid #00245E; padding-bottom: 20px; margin-bottom: 20px; } .header h1 { margin: 0; color: #00245E; font-size: 24px; } .header p { margin: 5px 0 0; font-size: 14px; color: #666; } .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 30px; } .info-item { font-size: 14px; } .info-item b { display: inline-block; width: 120px; color: #555; } .desc-box { border: 1px solid #ddd; padding: 15px; border-radius: 8px; min-height: 100px; } .desc-box h3 { margin: 0 0 10px 0; font-size: 14px; color: #00245E; border-bottom: 1px solid #eee; padding-bottom: 5px; } .desc-box p { margin: 0; font-size: 14px; } .desc-box.fb { border-color: #fbbf24; background-color: #fffbeb; } .desc-box.fb h3 { color: #d97706; } .work-strip { display: flex; gap: 10px; margin-top: 15px; } .work-strip > div { flex: 1; border: 1px solid #ddd; border-radius: 8px; padding: 8px 12px; background: #f9fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; } .work-strip span { display: block; font-size: 10.5px; color: #6b7686; text-transform: uppercase; letter-spacing: .05em; font-weight: 700; } .work-strip b { font-size: 14px; color: #1b2430; } .mat-block { margin-top: 15px; } .mat-block h3 { margin: 0 0 8px; font-size: 14px; color: #00245E; } table.mat { width: 100%; border-collapse: collapse; font-size: 13px; } table.mat th { background: #00245E; color: #fff; padding: 7px 8px; text-align: left; border: 1px solid #00245E; -webkit-print-color-adjust: exact; print-color-adjust: exact; } table.mat td { padding: 6px 8px; border: 1px solid #ddd; } table.mat tr.tot td { font-weight: bold; background: #f4f7fb; -webkit-print-color-adjust: exact; print-color-adjust: exact; } .two-col { display: flex; gap: 15px; align-items: flex-start; margin-top: 15px; } .col-remarks { flex: 1; min-width: 0; } .col-feedback { flex: 0 0 25%; max-width: 25%; } .col-remarks .desc-box, .col-feedback .desc-box { min-height: 70px; } .signatures { display: flex; justify-content: space-between; margin-top: 60px; } .sig-line { border-top: 1px solid #333; width: 200px; text-align: center; padding-top: 5px; font-size: 12px; }</style></head>
    <body><div class="header"><h1>Imo Chicken & Agro (Pvt) Ltd</h1><p>Automobile Department - Job Card</p></div>
      <div class="info-grid"><div class="info-item"><b>Job No:</b> ${jobNo}</div><div class="info-item"><b>Date:</b> ${job.Date || ""}</div><div class="info-item"><b>Vehicle No:</b> ${job["Vehicle No"]}</div><div class="info-item"><b>Job Type:</b> ${job["Job Type"] || ""}</div>${job.Type && (job["Job Type"] === "Repair" || job["Job Type"] === "Service") ? `<div class="info-item"><b>${job["Job Type"] === "Service" ? "Service Type" : "Repair Area"}:</b> ${job.Type}</div>` : ""}<div class="info-item"><b>Requested By:</b> ${job["Requested By"]}</div><div class="info-item"><b>Priority:</b> ${job.Priority || ""}</div>${job.Inspection ? `<div class="info-item"><b>Inspection:</b> ${job.Inspection}</div>` : ""}${job["Required By"] ? `<div class="info-item"><b>Needed By:</b> ${String(job["Required By"]).split("T")[0]}</div>` : ""}</div>
      <div class="desc-box"><h3>Description / Issue</h3><p>${job.Description || "No description provided."}</p></div>
      ${job["Other Details"] ? `<div class="desc-box" style="margin-top: 15px;"><h3>Other repairs / issues after inspection</h3><p>${job["Other Details"]}</p></div>` : ""}
      ${workHtml}
      ${materialsHtml}
      ${remarksRow}
      <div class="signatures"><div class="sig-line">Transport Officer</div><div class="sig-line">Automobile Head</div><div class="sig-line">Mechanic</div></div>
    </body></html>`;
  printWindow.document.open(); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
  setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
}


async function openAttReportModal() {
  reportPreviewReset_("attReportModal");
  const empSelect = document.getElementById("attRepEmployee"); empSelect.innerHTML = `<option value="All">All Employees</option>`;
  try {
    const today = new Date().toISOString().split("T")[0]; document.getElementById("attRepFromDate").value = today; document.getElementById("attRepToDate").value = today; document.getElementById("attRepStatus").value = "All";
    const attendance = cache.Attendance || (await Api.list("Attendance")); cache.Attendance = attendance;
    // only the employees of the department that is open (Transport tab → Transport staff, Automobile tab → Automobile staff)
    const deptNow = String(attendanceDept_).trim();
    const fromRecords = attendance.filter(a => String(a.Department || "").trim() === deptNow).map(a => a["Employee Name"]);
    const fromStaff = (cache.Drivers || []).filter(d => String(d.Department || "").trim() === deptNow).map(d => d.Name);
    const uniqueEmployees = [...new Set([...fromRecords, ...fromStaff].filter(Boolean))].sort();
    empSelect.innerHTML += uniqueEmployees.map(e => `<option value="${e}">${e}</option>`).join("");
    document.getElementById("attReportModal").classList.add("open");
  } catch (err) { alert("Failed to load attendance data: " + err.message); }
}

function generateAttendanceReport_(format) {
  const fromDate = document.getElementById("attRepFromDate").value; const toDate = document.getElementById("attRepToDate").value;
  const statusFilter = document.getElementById("attRepStatus").value; const empFilter = document.getElementById("attRepEmployee").value;
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }

  const records = (cache.Attendance || []).filter(a => { const d = String(a.Date) || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || a.Status === statusFilter; const eMatch = empFilter === "All" || a["Employee Name"] === empFilter; const deptMatch = String(a.Department || "").trim() === String(attendanceDept_).trim(); return dMatch && sMatch && eMatch && deptMatch; }).sort((a, b) => { if (a.Date !== b.Date) return String(a.Date).localeCompare(String(b.Date)); return String(a["Employee Name"]).localeCompare(String(b["Employee Name"])); });
  if (!records.length) { if (format === "preview") { reportPreviewEmpty_("attReportModal", "No attendance records found for the selected filters."); return; } alert("No attendance records found for the selected filters."); return; }

  const headers = ["S/No", "Date", "Employee Name", "Department", "Status", "In Time", "Out Time"];
  let tableRows = "";
  records.forEach((r, i) => { const cols = [i + 1, r.Date || "-", r["Employee Name"] || "-", r.Department || "-", r.Status || "-", r["In Time"] || "-", r["Out Time"] || "-"]; tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`; });

  if (format === "preview") {
    showReportPreview_("attReportModal", {
      title: `${attendanceDept_} Department Attendance Report`,
      meta: `${fromDate} to ${toDate} · ${records.length} record${records.length === 1 ? "" : "s"}`,
      headers, tableRows,
      onExcel: () => generateAttendanceReport_("excel"), onPdf: () => generateAttendanceReport_("pdf")
    });
    return;
  }
  if (format === "pdf") {
    const printContent = `<html><head><title>${attendanceDept_} Attendance Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>${attendanceDept_} Department Attendance Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter} | Employee: ${empFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>${attendanceDept_} Department Attendance Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter} | Employee: ${empFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${attendanceDept_}_Attendance_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

