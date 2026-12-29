// ===================================================================
// 9. DASHBOARD
// ===================================================================
async function loadDashboard() {
  resetKpiFiltersToCurrent_();
  const gaugeRow = document.getElementById("gaugeRow");
  if (gaugeRow) gaugeRow.innerHTML = `<div class="hint">Loading fleet summary…</div>`;
  applyDashboardTabPermissions_();

  const kpiSkeleton = document.getElementById("kpiLoadingSkeleton");
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiSkeleton) kpiSkeleton.style.display = "grid";
  if (kpiCards) kpiCards.style.display = "none";
  // placeholders use the real card / chart size measured on the previous load
  try {
    const sz = JSON.parse(localStorage.getItem("kpiSkelSize") || "{}");
    const sec = document.getElementById("dash-kpi-section");
    if (sec && sz.card) sec.style.setProperty("--kpi-card-h", sz.card + "px");
    if (sec && sz.chart) sec.style.setProperty("--kpi-chart-h", sz.chart + "px");
    const cg = document.getElementById("kpiChartsGrid");
    if (cg && !cg.children.length) cg.innerHTML = '<div class="skeleton-loader kpi-chart-skel"></div>'.repeat(5);
  } catch (e) {}

  // ============================================================
  // ✅ FIX: සියලුම sheets එකවර load කරන්න → ඊට පස්සේ KPI render කරන්න
  //    (කලින් KPI 03 render වුනේ FuelLogs/Vehicles load වෙන්න කලින්)
  // ============================================================
  const requests = [
    { key: 'Vehicles',    p: Api.list("Vehicles") },
    { key: 'Maintenance', p: Api.list("Maintenance") },
    { key: 'FuelLogs',    p: Api.list("FuelLogs") },
    { key: 'Lubricant',   p: Api.list("Lubricant") },
    { key: 'Repair',      p: Api.list("Repair") },
    { key: 'License',     p: Api.list("License") },
    { key: 'Insurance',   p: Api.list("Insurance") },
    { key: 'Bookings',    p: Api.list("Bookings") },
    { key: 'TripInfo',    p: Api.list("TripInfo") },
  ];

  const results = await Promise.allSettled(requests.map(r => r.p));
  results.forEach((res, i) => {
    cache[requests[i].key] = res.status === 'fulfilled' ? res.value : [];
  });
  await loadKpiDefs_(); // custom KPIs created in the KPI Builder (+ the sheets they read)

  try {
    // ✅ දැන් data ඔක්කොම ready → KPI render කරන්න
    renderKpiDashboard_();

    // Skeleton hide → Cards show
    if (kpiSkeleton) kpiSkeleton.style.display = "none";
    if (kpiCards) kpiCards.style.display = "grid";
    // remember the real card / chart size for the next loading placeholder
    requestAnimationFrame(() => {
      try {
        const c = document.querySelector("#kpiCardsContainer .kpi-card-pro");
        const p = document.querySelector("#kpiChartsGrid .kpi-chart-panel");
        const sz = JSON.parse(localStorage.getItem("kpiSkelSize") || "{}");
        if (c && c.offsetHeight > 50) sz.card = c.offsetHeight;
        if (p && p.offsetHeight > 50) sz.chart = p.offsetHeight;
        localStorage.setItem("kpiSkelSize", JSON.stringify(sz));
      } catch (e) {}
    });

    // ============================================================
    // Gauges + Fleet panels render කරන්න (දැන් Vehicles data ready)
    // ============================================================
    const vehicles = cache.Vehicles || [];
    const total = vehicles.length || 1;
    const active = vehicles.filter((v) => v.Status === "Active").length;
    const inService = vehicles.filter((v) => v.Status === "In Service").length;
    const inactive = vehicles.filter((v) => v.Status === "Inactive").length;

    const typeCounts = {};
    vehicles.forEach((v) => { const t = v.Type || "Unspecified"; typeCounts[t] = (typeCounts[t] || 0) + 1; });
    const typeRows = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);
    const vehiclesByStatus_ = (status) => vehicles.filter((v) => v.Status === status).map((v) => [v["Vehicle No"], v.Type || "—"]);
    const typeCountsByStatus_ = (status) => {
      const counts = {};
      vehicles.filter((v) => v.Status === status).forEach((v) => { const t = v.Type || "Unspecified"; counts[t] = (counts[t] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    };

    if (gaugeRow) {
      gaugeRow.innerHTML = `
        ${gauge("All vehicles", vehicles.length, Math.max(vehicles.length, 1), "#004dc9", typeRows, "gauge-blue")}
        ${gauge("Active", active, total, "#1cda19", typeCountsByStatus_("Active"), "gauge-green")}
        ${gauge("Inactive", inactive, total, "#d20000", vehiclesByStatus_("Inactive"), "gauge-red")}
        ${gauge("In service", inService, total, "#ff9900", vehiclesByStatus_("In Service"), "gauge-amber")}
      `;
    }

    initVehicleLookup_();
    loadExpiringPanels_();
    loadFleetTotalCostChart_();
    loadFleetFuelChart_();
  } catch (err) {
    console.error("Dashboard Load Error:", err);
    if (gaugeRow) gaugeRow.innerHTML = `<div class="hint">❌ Couldn't load summary — ${err.message}</div>`;
  } finally {
    dashboardLoaded_ = true;
  }
}

// ✅ KPI Multi-Select Functions
function toggleKpiDropdown(id) {
  document.querySelectorAll('.kpi-multi-select').forEach(el => { if (el.id !== id) el.classList.remove('open'); });
  document.getElementById(id).classList.toggle('open');
}

document.addEventListener("click", (e) => {
  if (!e.target.closest('.kpi-multi-select')) {
    document.querySelectorAll('.kpi-multi-select').forEach(el => el.classList.remove('open'));
  }
});

function updateKpiMultiSelect(id) {
  const wrap = document.getElementById(id);
  const checkboxes = wrap.querySelectorAll('input[type="checkbox"]');
  const checked = Array.from(checkboxes).filter(cb => cb.checked);
  const textEl = wrap.querySelector('.kpi-ms-display span:first-child');
  
  if (checked.length === checkboxes.length) textEl.textContent = id === 'kpiFilterNameWrap' ? 'All KPIs' : 'All Statuses';
  else if (checked.length === 0) textEl.textContent = 'None Selected';
  else textEl.textContent = `${checked.length} Selected`;
  renderKpiDashboard_();
}

function getSelectedKpiValues_(id) {
  const wrap = document.getElementById(id);
  if (!wrap) return [];
  const checkboxes = wrap.querySelectorAll('input[type="checkbox"]');
  return Array.from(checkboxes).filter(cb => cb.checked).map(cb => cb.value);
}

let currentKpiDetailId_ = null;
let kpiChartView_ = "daily";

