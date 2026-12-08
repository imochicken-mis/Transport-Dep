// ===================================================================
// 16. MAINTENANCE / LICENSE-INSURANCE SUBTABS
// ===================================================================
function renderMaintenanceGroup() {
  const subtabs = document.querySelectorAll("#maintenanceSubtabs .subtab-btn");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("maintenance");
  let firstAllowed = null;
  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase();
    const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; }
    else { btn.style.display = "none"; }
    btn.onclick = () => { subtabs.forEach((b) => b.classList.toggle("active", b === btn)); renderModule(btn.dataset.submodule, "maintenanceContent"); };
  });
  if (!firstAllowed) { document.getElementById("maintenanceContent").innerHTML = `<p class="hint">No permission to view Maintenance.</p>`; return; }
  const activeBtn = document.querySelector("#maintenanceSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") { firstAllowed.click(); } else { activeBtn.click(); }
}

function renderLicenseInsuranceGroup() {
  const subtabs = document.querySelectorAll("#licenseInsuranceSubtabs .subtab-btn");
  const viz = document.getElementById("licenseVisualization");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("licenseinsurance");
  let firstAllowed = null;
  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase();
    const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; }
    else { btn.style.display = "none"; }
    btn.onclick = async () => {
      subtabs.forEach((b) => b.classList.toggle("active", b === btn));
      const submodule = btn.dataset.submodule;
      if (submodule === "License") { if (viz) viz.style.display = "block"; await renderModule(submodule, "licenseInsuranceContent"); await renderLicenseVisualization(); }
      else { if (viz) viz.style.display = "none"; await renderModule(submodule, "licenseInsuranceContent"); }
    };
  });
  if (!firstAllowed) { document.getElementById("licenseInsuranceContent").innerHTML = `<p class="hint">No permission to view License/Insurance.</p>`; return; }
  const activeBtn = document.querySelector("#licenseInsuranceSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") { firstAllowed.click(); } else { activeBtn.click(); }
}

function formatDateStr_(d) {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, "0"); const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function renderLicenseVisualization() {
  const container = document.getElementById("licenseVisualization"); if (!container) return;
  if (!cache.Vehicles || cache.Vehicles.length === 0) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { console.warn("Vehicles load failed for visualization", err); } }
  if (!cache.License) { try { cache.License = await Api.list("License"); } catch (err) { console.warn("License load failed for visualization", err); } }

  const licenseRows = cache.License || []; const vehicles = cache.Vehicles || [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const totalVehicles = vehicles.length;

  const latestByVehicle = {};
  licenseRows.forEach(r => { if (!r.VehicleID || !r.ToDate) return; const existing = latestByVehicle[r.VehicleID]; if (!existing || new Date(r.ToDate) > new Date(existing.ToDate)) latestByVehicle[r.VehicleID] = r; });

  const currentYear = new Date().getFullYear(); const nextYear = currentYear + 1;
  const updatedNextYearCount = Object.values(latestByVehicle).filter(r => new Date(r.ToDate).getFullYear() >= nextYear).length;
  const remainingCount = Math.max(totalVehicles - updatedNextYearCount, 0);

  const next7Days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(d.getDate() + i); const dateStr = formatDateStr_(d);
    const vehiclesThatDay = Object.values(latestByVehicle).filter(r => String(r.ToDate).split("T")[0] === dateStr);
    next7Days.push({ day: i + 1, date: dateStr, vehicles: vehiclesThatDay });
  }
  const next7Total = next7Days.reduce((sum, d) => sum + d.vehicles.length, 0);

  const expiredVehicles = Object.values(latestByVehicle).filter(r => { const toDate = new Date(r.ToDate); toDate.setHours(0, 0, 0, 0); return toDate < today; }).sort((a, b) => new Date(a.ToDate) - new Date(b.ToDate));

  const dayNumbersHtml = next7Days.map(d => {
    const hasVehicles = d.vehicles.length > 0;
    const isActive = currentLicenseDateFilter_?.type === 'date' && currentLicenseDateFilter_.date === d.date;
    return `<span class="day-num ${hasVehicles ? "has-vehicles" : ""} ${d.day === 1 ? "today" : ""} ${isActive ? "active-filter" : ""}" onclick="filterLicenseByDate('${d.date}')" title="Click to filter">0${d.day}</span>`;
  }).join("");

  container.innerHTML = `
    <div class="license-visualization">
      <div class="license-viz-card card-total ${currentLicenseDateFilter_ === null ? 'active-filter' : ''}" onclick="filterLicenseByCard('total')" style="cursor:pointer;" title="Click to show all">
        <div class="viz-card-title">🚗 Total Vehicles</div><div class="viz-card-count">${totalVehicles}</div><div class="viz-card-sub">Fleet size</div>
      </div>
      <div class="license-viz-card card-updated ${currentLicenseDateFilter_?.type === 'updatedNextYear' ? 'active-filter' : ''}" onclick="filterLicenseByCard('updatedNextYear')" style="cursor:pointer;" title="Click to filter updated">
        <div class="viz-card-title">✅ Updated (${nextYear})</div><div class="viz-card-count">${updatedNextYearCount}</div><div class="viz-card-sub">Renewed to ${nextYear}</div>
      </div>
      <div class="license-viz-card card-remaining ${currentLicenseDateFilter_?.type === 'remaining' ? 'active-filter' : ''}" onclick="filterLicenseByCard('remaining')" style="cursor:pointer;" title="Click to filter remaining">
        <div class="viz-card-title">⏳ Remaining</div><div class="viz-card-count">${remainingCount}</div><div class="viz-card-sub">Still to update</div>
      </div>
      <div class="license-viz-card card-7days">
        <div class="viz-card-title">📅 Expiring in Next 7 Days</div><div class="viz-card-count">${next7Total}</div><div class="day-numbers-row">${dayNumbersHtml}</div>
      </div>
      <div class="license-viz-card card-expired ${currentLicenseDateFilter_?.type === 'expired' ? 'active-filter' : ''}" onclick="filterLicenseByExpired()" style="cursor:pointer;" title="Click to filter expired">
        <div class="viz-card-title">🔴 Expired</div><div class="viz-card-count">${expiredVehicles.length}</div><div class="expired-hint">Click to view list →</div>
      </div>
    </div>
  `;
}

function filterLicenseByDate(dateStr) {
  if (currentLicenseDateFilter_?.type === 'date' && currentLicenseDateFilter_.date === dateStr) currentLicenseDateFilter_ = null;
  else currentLicenseDateFilter_ = { type: 'date', date: dateStr };
  applyLicenseFilter_();
}

function filterLicenseByExpired() {
  if (currentLicenseDateFilter_?.type === 'expired') currentLicenseDateFilter_ = null;
  else currentLicenseDateFilter_ = { type: 'expired' };
  applyLicenseFilter_();
}

function filterLicenseByCard(type) {
  if (type === 'total') currentLicenseDateFilter_ = null;
  else { if (currentLicenseDateFilter_?.type === type) currentLicenseDateFilter_ = null; else currentLicenseDateFilter_ = { type: type }; }
  applyLicenseFilter_();
}

function applyLicenseFilter_() {
  const resetBtn = document.getElementById("resetLicenseFilterBtn");
  if (resetBtn) resetBtn.style.display = currentLicenseDateFilter_ ? 'block' : 'none';
  renderLicenseVisualization();
  const searchInput = document.getElementById('search-License');
  paintRows('License', searchInput ? searchInput.value : "");
}

