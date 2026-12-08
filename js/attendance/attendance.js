// ===================================================================
// 25. ATTENDANCE QUICK MARKING
// ===================================================================
async function loadAttendanceView() {
  const grid = document.getElementById("attendanceGrid"); const datePicker = document.getElementById("attendanceDate");
  if (!grid || !datePicker) return;
  datePicker.value = attendanceDate_;

  datePicker.addEventListener("change", (e) => { attendanceDate_ = e.target.value; renderAttendanceGrid(); });
  document.getElementById("prevDateBtn")?.addEventListener("click", () => { const d = new Date(attendanceDate_); d.setDate(d.getDate() - 1); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); attendanceDate_ = `${y}-${m}-${day}`; datePicker.value = attendanceDate_; renderAttendanceGrid(); });
  document.getElementById("nextDateBtn")?.addEventListener("click", () => { const d = new Date(attendanceDate_); d.setDate(d.getDate() + 1); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); attendanceDate_ = `${y}-${m}-${day}`; datePicker.value = attendanceDate_; renderAttendanceGrid(); });

  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("attendance");
  const allowedDepts = [];
  if (hasFull) { allowedDepts.push("transport", "automobile"); }
  else { if (allowed.includes("attendance_transport")) allowedDepts.push("transport"); if (allowed.includes("attendance_automobile")) allowedDepts.push("automobile"); }

  if (allowedDepts.length === 0) { grid.innerHTML = `<div class="hint" style="color:red; text-align:center; margin-top:20px;">You do not have permission to view Attendance.</div>`; return; }

  const tabBtns = document.querySelectorAll("#attendanceDeptTabs .dash-tab-btn"); let isDefaultSet = false;
  tabBtns.forEach(btn => {
    const deptKey = btn.dataset.dept.toLowerCase(); const hasAccess = allowedDepts.includes(deptKey);
    if (hasAccess) {
      btn.style.display = "inline-block";
      if (!isDefaultSet) { if (!allowedDepts.includes(attendanceDept_.toLowerCase())) attendanceDept_ = btn.dataset.dept; tabBtns.forEach(b => b.classList.remove("active")); btn.classList.add("active"); isDefaultSet = true; }
    } else btn.style.display = "none";
    btn.addEventListener("click", () => { tabBtns.forEach(b => b.classList.remove("active")); btn.classList.add("active"); attendanceDept_ = btn.dataset.dept; const reportTitle = document.getElementById("attReportTitle"); if (reportTitle) reportTitle.textContent = `📊 ${attendanceDept_} Dept Report:`; renderAttendanceGrid(); });
  });

  grid.innerHTML = `<div class="hint">Loading attendance data...</div>`;
  try {
    const [drivers, attendance] = await Promise.all([cache.Drivers || Api.list("Drivers"), Api.list("Attendance")]);
    cache.Drivers = drivers; cache.Attendance = attendance; renderAttendanceGrid();
  } catch (err) { grid.innerHTML = `<div class="hint" style="color:red;">Failed to load attendance: ${err.message}</div>`; }
}

function renderAttendanceGrid() {
  const grid = document.getElementById("attendanceGrid"); const bulkSaveBtn = document.getElementById("bulkSaveBtn"); if (!grid) return;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  const isLocked = attendanceDate_ < limitDateStr;
  let employees = (cache.Drivers || []).filter(d => { const dept = String(d.Department || "").trim(); const status = String(d.Status || "Active").trim(); return dept === attendanceDept_ && status === "Active"; });
  const todaysAtt = (cache.Attendance || []).filter(a => String(a.Date) === attendanceDate_ && a.Department === attendanceDept_);

  if (!employees.length) { grid.innerHTML = `<div class="hint" style="text-align:center; margin-top:20px;">No active employees found in ${attendanceDept_} Department.</div>`; if (bulkSaveBtn) bulkSaveBtn.style.display = "none"; return; }
  if (bulkSaveBtn) bulkSaveBtn.style.display = isLocked ? "none" : "block"; 

  let lockBanner = "";
  if (isLocked) { lockBanner = `<div style="grid-column: 1 / -1; background: #fee2e2; color: #b91c1c; padding: 12px; border-radius: 8px; font-size: 13px; font-weight: bold; margin-bottom: 10px; border: 1px solid #fca5a5; text-align: center;">🔒 Editing is locked. You can only edit attendance for today and yesterday.</div>`; }

  grid.innerHTML = lockBanner + employees.map(emp => {
    const empName = emp.Name; const record = todaysAtt.find(a => String(a["Employee Name"]) === String(empName));
    const status = record ? record.Status : "Present";
    const cleanTime = (timeStr, defaultVal) => { if (!timeStr) return defaultVal; let t = String(timeStr); if (t.includes("1899")) return defaultVal; if (t.includes(":") && t.length > 5) return t.substring(0, 5); return t; };
    const inTime = record ? cleanTime(record["In Time"], "08:00") : "08:00"; const outTime = record ? cleanTime(record["Out Time"], "17:00") : "17:00"; const recId = record ? record.ID : "";
    const statuses = ["Present", "Absent", "Half Day", "Leave"]; const disabledAttr = isLocked ? "disabled" : ""; const disabledStyle = isLocked ? "opacity: 0.6; cursor: not-allowed;" : "";

    return `
      <div class="att-card" data-name="${empName}" data-id="${recId}" style="${disabledStyle}">
        <div class="att-header"><span class="att-emp-name">👤 ${empName}</span><span class="att-emp-dept">${emp.Department || "N/A"}</span></div>
        <div class="att-buttons">${statuses.map(s => `<button class="att-btn ${status === s ? 'active' : ''}" data-status="${s}" ${disabledAttr} onclick="markAttendance(this, '${empName}', '${s}')">${s}</button>`).join("")}</div>
        <div class="att-times"><label>In Time<input type="time" value="${inTime}" ${disabledAttr} onchange="updateAttTime(this, '${empName}', 'In Time', this.value)"></label><label>Out Time<input type="time" value="${outTime}" ${disabledAttr} onchange="updateAttTime(this, '${empName}', 'Out Time', this.value)"></label></div>
      </div>`;
  }).join("");
}

async function saveAllDefaults_() {
  const btn = document.getElementById("bulkSaveBtn"); if (!btn) return;
  const originalText = btn.textContent; btn.disabled = true; btn.textContent = "Saving all..."; btn.style.opacity = "0.7";
  let savedCount = 0; const cards = document.querySelectorAll(".att-card");

  for (let card of cards) {
    const recId = card.dataset.id; const empName = card.dataset.name;
    if (!recId) {
      try {
        const payload = { Date: attendanceDate_, Department: attendanceDept_, "Employee Name": empName, Status: "Present", "In Time": "08:00", "Out Time": "17:00" };
        const res = await Api.add("Attendance", payload, currentUser.username);
        payload.ID = res.id; if (!cache.Attendance) cache.Attendance = []; cache.Attendance.push(payload); card.dataset.id = res.id; savedCount++;
      } catch (err) { console.error("Failed to save default for " + empName, err); }
    }
  }
  btn.disabled = false; btn.textContent = originalText; btn.style.opacity = "1";
  if (savedCount > 0) alert(`✅ Saved ${savedCount} default attendance records!`); else alert("All employees already have records for this date.");
}

async function markAttendance(btn, empName, newStatus) {
  const card = btn.closest(".att-card"); const recId = card.dataset.id;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  if (attendanceDate_ < limitDateStr) { alert("🔒 This date is locked. You cannot edit attendance older than 2 days."); return; }
  
  card.querySelectorAll(".att-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active");
  try {
    if (recId) {
      const payload = { ID: recId, Status: newStatus }; await Api.update("Attendance", payload, currentUser.username);
      const idx = cache.Attendance.findIndex(a => String(a.ID) === String(recId)); if (idx !== -1) cache.Attendance[idx].Status = newStatus;
    } else {
      const payload = { Date: attendanceDate_, Department: attendanceDept_, "Employee Name": empName, Status: newStatus, "In Time": "", "Out Time": "" };
      const res = await Api.add("Attendance", payload, currentUser.username);
      payload.ID = res.id; cache.Attendance.push(payload); card.dataset.id = res.id;
    }
  } catch (err) { alert("Failed to mark attendance: " + err.message); renderAttendanceGrid(); }
}

async function updateAttTime(input, empName, field, value) {
  const card = input.closest(".att-card"); const recId = card.dataset.id;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  if (attendanceDate_ < limitDateStr) { alert("🔒 This date is locked. You cannot edit attendance older than 2 days."); return; }
  if (!recId) { alert("Please mark attendance status first before adding time."); input.value = ""; return; }

  try {
    const payload = { ID: recId, [field]: value }; await Api.update("Attendance", payload, currentUser.username);
    const idx = cache.Attendance.findIndex(a => String(a.ID) === String(recId)); if (idx !== -1) cache.Attendance[idx][field] = value;
  } catch (err) { alert("Failed to update time: " + err.message); }
}

function applySubTabPermissions_(containerId, mainKey, subTabs) {
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase()); const hasFullAccess = allowed.length === 0 || allowed.includes(mainKey.toLowerCase());
  const buttons = document.querySelectorAll(`#${containerId} .subtab-btn`); let firstAllowedBtn = null;
  buttons.forEach(btn => { const subKey = btn.dataset.submodule.toLowerCase(); const hasAccess = hasFullAccess || allowed.includes(subKey); if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowedBtn) firstAllowedBtn = btn; } else btn.style.display = "none"; });
  if (firstAllowedBtn && !document.querySelector(`#${containerId} .subtab-btn.active`)) firstAllowedBtn.click();
}

function renderEmployeesGroup() {
  const subtabs = document.querySelectorAll("#employeeSubtabs .subtab-btn");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase()); const hasFull = allowed.length === 0 || allowed.includes("employees");
  let firstAllowed = null;

  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase(); const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; } else btn.style.display = "none";
    btn.onclick = () => {
      subtabs.forEach((b) => b.classList.toggle("active", b === btn));
      const moduleKey = btn.dataset.submodule === "drivers" ? "drivers" : "mechanics";
      const mainTitle = document.querySelector("#view-employees .view-head h1"); if (mainTitle) mainTitle.textContent = moduleKey === "drivers" ? "Employee Master (Drivers)" : "Employee Master (Mechanics)";
      renderModule(moduleKey, "employeeContent");
    };
  });

  if (!firstAllowed) { document.getElementById("employeeContent").innerHTML = `<p class="hint">No permission to view Employees.</p>`; return; }
  const activeBtn = document.querySelector("#employeeSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") firstAllowed.click(); else activeBtn.click();
}

function navigateToExpiringItem(type, vehicleNo) {
  showView("licenseInsurance");
  const subtabs = document.querySelectorAll("#licenseInsuranceSubtabs .subtab-btn");
  subtabs.forEach(btn => btn.classList.toggle("active", btn.dataset.submodule === type));
  pendingHighlightVehicle_ = vehicleNo;
  delete cache[type];
  const contentDiv = document.getElementById("licenseInsuranceContent"); if (contentDiv) contentDiv.dataset.renderedKey = "";
  renderModule(type, "licenseInsuranceContent");
}

function calculateJobDuration_(startStr, endStr) {
  if (!startStr || !endStr) return "N/A";
  const start = new Date(startStr.replace(" ", "T")); const end = new Date(endStr.replace(" ", "T")); const diffMs = end - start;
  if (diffMs < 0) return "Invalid dates"; if (diffMs === 0) return "0 mins";
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)); const diffHrs = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)); const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  let result = []; if (diffDays > 0) result.push(`${diffDays} day${diffDays > 1 ? 's' : ''}`); if (diffHrs > 0) result.push(`${diffHrs} hr${diffHrs > 1 ? 's' : ''}`); if (diffMins > 0) result.push(`${diffMins} min${diffMins > 1 ? 's' : ''}`);
  return result.length > 0 ? result.join(" ") : "0 mins";
}

function openColumnFilter(event, tableKey, colKey, type) {
  event.stopPropagation(); currentFilterCol_ = { tableKey, colKey, type };
  const popup = document.getElementById("filterPopup"); const content = document.getElementById("filterPopupContent"); const rect = event.target.getBoundingClientRect();
  const allRows = cache[MODULES[tableKey].sheet] || []; const uniqueValues = [...new Set(allRows.map(r => String(r[colKey] || "").trim()).filter(v => v !== ""))];

  uniqueValues.sort((a, b) => {
    const isNumA = !isNaN(Number(a)) && String(a).trim() !== ""; const isNumB = !isNaN(Number(b)) && String(b).trim() !== "";
    if (type === 'number' || (isNumA && isNumB)) return Number(a) - Number(b);
    if (type === 'date') return String(a).localeCompare(String(b));
    return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
  });

  const filterKey = `${tableKey}_${colKey}`; let currentSelections = activeColumnFilters_[filterKey] || [];
  if (!Array.isArray(currentSelections)) currentSelections = [currentSelections];

  let checkboxesHtml = "";
  if (uniqueValues.length > 0) { checkboxesHtml = uniqueValues.map(val => `<label class="filter-checkbox-item"><input type="checkbox" value="${val}" ${currentSelections.includes(val) ? "checked" : ""}><span>${val}</span></label>`).join(""); }
  else checkboxesHtml = `<p class="hint" style="text-align:center;">No data available</p>`;

  content.innerHTML = `
    <label style="font-size:12px; font-weight:bold; margin-bottom:8px; display:block; color:var(--navy);">Filter ${MODULES[tableKey].fields.find(f=>f.key===colKey)?.label || colKey}</label>
    <div style="display:flex; gap:8px; margin-bottom:8px;"><button type="button" class="btn" style="padding:2px 8px; font-size:10px; background:#eef1f7; color:#333;" onclick="toggleAllCheckboxes(true)">Select All</button><button type="button" class="btn" style="padding:2px 8px; font-size:10px; background:#eef1f7; color:#333;" onclick="toggleAllCheckboxes(false)">Clear All</button></div>
    <input type="text" id="filterSearchInput" class="filter-search-input" placeholder="Search list..." oninput="filterCheckboxList_(this.value)">
    <div class="filter-checkbox-list">${checkboxesHtml}</div>`;
  popup.style.display = "block"; popup.style.left = rect.left + "px"; popup.style.top = (rect.bottom + window.scrollY + 5) + "px";
}

function toggleAllCheckboxes(checked) { document.querySelectorAll(".filter-checkbox-list input[type='checkbox']").forEach(cb => cb.checked = checked); }

function filterCheckboxList_(searchTerm) {
  const term = searchTerm.toLowerCase().trim(); const items = document.querySelectorAll(".filter-checkbox-item");
  items.forEach(item => { const text = item.querySelector("span").textContent.toLowerCase(); if (text.includes(term)) item.style.display = "flex"; else item.style.display = "none"; });
}

document.addEventListener("click", (e) => { const popup = document.getElementById("filterPopup"); if (popup && !popup.contains(e.target)) popup.style.display = "none"; });

function applyColumnFilter() {
  if (!currentFilterCol_) return;
  const checkboxes = document.querySelectorAll(".filter-checkbox-list input[type='checkbox']"); const selectedVals = Array.from(checkboxes).filter(cb => cb.checked).map(cb => cb.value);
  const filterKey = `${currentFilterCol_.tableKey}_${currentFilterCol_.colKey}`;
  if (selectedVals.length > 0) activeColumnFilters_[filterKey] = selectedVals; else delete activeColumnFilters_[filterKey];
  document.getElementById("filterPopup").style.display = "none";
  const searchInput = document.getElementById(`search-${currentFilterCol_.tableKey}`); paintRows(currentFilterCol_.tableKey, searchInput ? searchInput.value : "");
}

function clearColumnFilter() { toggleAllCheckboxes(false); applyColumnFilter(); }

document.addEventListener("DOMContentLoaded", () => {
  const tooltip = document.getElementById("sidebar-tooltip"); if (!tooltip) return;
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("mouseenter", (e) => {
      const isCollapsed = document.getElementById("sidebar").classList.contains("collapsed"); if (!isCollapsed) return;
      const tooltipText = item.getAttribute("data-tooltip"); if (!tooltipText) return;
      tooltip.textContent = tooltipText;
      const rect = item.getBoundingClientRect(); tooltip.style.left = (rect.right + 15) + "px"; tooltip.style.top = (rect.top + rect.height / 2) + "px"; tooltip.style.opacity = "1";
    });
    item.addEventListener("mouseleave", () => tooltip.style.opacity = "0");
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const themeToggleBtn = document.getElementById("themeToggleBtn"); if (!themeToggleBtn) return;
  const savedTheme = localStorage.getItem("vms_theme");
  if (savedTheme === "dark") { document.documentElement.setAttribute("data-theme", "dark"); themeToggleBtn.textContent = "☀️"; }
  else { document.documentElement.removeAttribute("data-theme"); themeToggleBtn.textContent = "🌙"; }

  themeToggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) { document.documentElement.removeAttribute("data-theme"); localStorage.setItem("vms_theme", "light"); themeToggleBtn.textContent = "🌙"; }
    else { document.documentElement.setAttribute("data-theme", "dark"); localStorage.setItem("vms_theme", "dark"); themeToggleBtn.textContent = "☀️"; }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("downloadJobExcelBtn")?.addEventListener("click", () => generateJobReport_("excel"));
  document.getElementById("downloadJobPdfBtn")?.addEventListener("click", () => generateJobReport_("pdf"));
  document.getElementById("downloadAttExcelBtn")?.addEventListener("click", () => generateAttendanceReport_("excel"));
  document.getElementById("downloadAttPdfBtn")?.addEventListener("click", () => generateAttendanceReport_("pdf"));
});
