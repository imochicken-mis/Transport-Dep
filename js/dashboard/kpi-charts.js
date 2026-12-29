// ==========================================
// ✅ NEW: KPI Charts Renderer (3 Charts at once)
// ==========================================
const kpiChartState_ = {
  kpi1: { view: 'monthly', type: 'line' },
  kpi2: { view: 'monthly', type: 'line' },
  kpi3: { view: 'monthly', type: 'line' }
};

function renderAllKpiCharts_(year, month) {
  const container = document.getElementById("kpiChartsGrid");
  if (!container) return;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuel = cache.FuelLogs || [];
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  // 1. KPI 01 Chart (Trips Completion Rate)
  const kpi1Data = getChartData_("kpi1", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi1Html = buildChartPanel_("kpi1", "KPI 01: Trips Completion Rate", kpi1Data, "#3B82F6", "%", 95);
  
  // 2. KPI 02 Chart (Trips per Driver)
  const kpi2Data = getChartData_("kpi2", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi2Html = buildChartPanel_("kpi2", "KPI 02: Trips per Driver", kpi2Data, "#3B82F6", "", 5);
  
  // 3. KPI 03 Chart (Fuel Efficiency)
  const kpi3Data = getChartData_("kpi3", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi3Html = buildChartPanel_("kpi3", "KPI 03: Fuel Efficiency (P-Transport)", kpi3Data, "#3B82F6", "Km/L", 10);

  container.innerHTML = kpi1Html + kpi2Html + kpi3Html;
  updateKpiChartsHeading_(kpiChartState_.kpi1.view);

  // Chart Draw කරන්න
  drawKpiChartSVG_("kpi1", kpi1Data, "#3B82F6", 95, "%");
  drawKpiChartSVG_("kpi2", kpi2Data, "#3B82F6", 5, "");
  drawKpiChartSVG_("kpi3", kpi3Data, "#3B82F6", 10, "Km/L");
}

// ✅ Chart Panel HTML එක හදන Function එක
function buildChartPanel_(kpiId, title, data, color, unit, standard) {
  const state = kpiChartState_[kpiId];
  
  return `
    <div class="kpi-chart-panel">
      <div class="chart-header-controls">
        <div class="chart-title-text">${title}</div>
      </div>
      <div class="chart-body" id="kpiChartBody_${kpiId}" style="flex:1; min-height: 250px;"></div>
    </div>
  `;
}

// ✅ Chart Type එක / View එක මාරු කරද්දී වැඩ කරන එක
function changeKpiChartState(kpiId, key, value) {
  kpiChartState_[kpiId][key] = value;
  
  // දැනට තෝරාගෙන ඉන්න Year, Month එක ගන්නවා
  const year = document.getElementById("kpiFilterYear").value;
  const month = document.getElementById("kpiFilterMonth").value;
  
  // ආයේ Chart ටික විතරක් Render කරන්න
  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuel = cache.FuelLogs || [];
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  const data = getChartData_(kpiId, year, month, bookings, trips, fuel, pTransportVehicles);
  const standard = kpiId === "kpi1" ? 95 : (kpiId === "kpi2" ? 5 : 10);
  const unit = kpiId === "kpi1" ? "%" : (kpiId === "kpi2" ? "" : "Km/L");
  const color = kpiId === "kpi1" ? "#3B82F6" : (kpiId === "kpi2" ? "#3B82F6" : "#3B82F6");

  drawKpiChartSVG_(kpiId, data, color, standard, unit);
}

// ✅ දත්ත (Data) හදන Function එක (Monthly, Weekly, Quarterly)
function getChartData_(kpiId, year, month, bookings, trips, fuel, pTransportVehicles) {
  const view = kpiChartState_[kpiId].view;
  let labels = [];
  let dataPoints = [];

  if (view === "monthly") {
    labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let m = 0; m < 12; m++) {
      const mBookings = bookings.filter(b => { if(!b["From Date"]) return false; const d = new Date(b["From Date"]); return d.getFullYear().toString() === year && d.getMonth() === m; });
      const mTrips = trips.filter(t => { if(!t.Date) return false; const d = new Date(t.Date); return d.getFullYear().toString() === year && d.getMonth() === m; });
      const mFuel = fuel.filter(f => { if(!f.Date) return false; const d = new Date(f.Date); return d.getFullYear().toString() === year && d.getMonth() === m; });
      dataPoints.push(calcKpiValue_(kpiId, mBookings, mTrips, mFuel, pTransportVehicles));
    }
  } else if (view === "weekly") {
    // අවුරුද්දේ මුළු සති 53ම හදන්න
    labels = Array.from({ length: 53 }, (_, i) => `W${i + 1}`);
    const wBookings = Array.from({ length: 53 }, () => []);
    const wTrips = Array.from({ length: 53 }, () => []);
    const wFuel = Array.from({ length: 53 }, () => []);

    const getWeekIndex = (dateStr) => {
      if (!dateStr) return -1;
      const d = new Date(dateStr);
      if (d.getFullYear().toString() !== year) return -1;
      // අවුරුද්දේ කීවෙනි දවසද බලනවා
      const start = new Date(d.getFullYear(), 0, 1);
      const diff = d - start;
      const oneDay = 1000 * 60 * 60 * 24;
      const dayOfYear = Math.floor(diff / oneDay) + 1;
      // දවස අනුව සතිය තීරණය කරනවා (දවස් 7 බැගින්)
      return Math.floor((dayOfYear - 1) / 7);
    };

    bookings.forEach(b => { const idx = getWeekIndex(b["From Date"]); if (idx >= 0 && idx < 53) wBookings[idx].push(b); });
    trips.forEach(t => { const idx = getWeekIndex(t.Date); if (idx >= 0 && idx < 53) wTrips[idx].push(t); });
    fuel.forEach(f => { const idx = getWeekIndex(f.Date); if (idx >= 0 && idx < 53) wFuel[idx].push(f); });

    for (let w = 0; w < 53; w++) {
      dataPoints.push(calcKpiValue_(kpiId, wBookings[w], wTrips[w], wFuel[w], pTransportVehicles));
    }
  } else if (view === "quarterly") {
    labels = ["Q1", "Q2", "Q3", "Q4"];
    for (let q = 0; q < 4; q++) {
      const startM = q * 3, endM = startM + 2;
      const qBookings = bookings.filter(b => { if(!b["From Date"]) return false; const d = new Date(b["From Date"]); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      const qTrips = trips.filter(t => { if(!t.Date) return false; const d = new Date(t.Date); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      const qFuel = fuel.filter(f => { if(!f.Date) return false; const d = new Date(f.Date); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      dataPoints.push(calcKpiValue_(kpiId, qBookings, qTrips, qFuel, pTransportVehicles));
    }
  }
  return { labels, dataPoints };
}

// ✅ අගය ගණනය කරන Function එක
function calcKpiValue_(kpiId, bRows, tRows, fRows, pVeh) {
  if (kpiId === "kpi1") {
    return bRows.length > 0 ? (tRows.filter(kpiNotEmergency_).length / bRows.length) * 100 : 0;
  } else if (kpiId === "kpi2") {
    const drivers = new Set(tRows.map(t => t["Driver Name"]).filter(Boolean));
    return drivers.size > 0 ? (tRows.length / drivers.size) : 0;
  } else if (kpiId === "kpi3") {
    let km = 0, fuel = 0;
    tRows.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
    fRows.forEach(f => { if (pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
    return fuel > 0 ? (km / fuel) : 0;
  }
  return 0;
}

// ✅ SVG Chart එක අඳින Function එක (Line / Column) + Hover + Standard Line
function drawKpiChartSVG_(kpiId, data, color, standard, unit) {
  const container = document.getElementById(`kpiChartBody_${kpiId}`);
  if (!container) return;

  const type = kpiChartState_[kpiId].type;
  const labels = data.labels;
  const values = data.dataPoints;
  const w = 600, h = 250, padL = 50, padR = 20, padT = 20, padB = 40;
  
  const maxVal = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / (values.length - 1 || 1);
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / maxVal);
  const xFor = (i) => padL + stepX * i;
  const stdY = yFor(standard);

  let chartContent = "";

  if (type === "line") {
    const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
    const dots = values.map((v, i) => `
      <circle cx="${xFor(i)}" cy="${yFor(v)}" r="4" fill="${color}" stroke="#fff" stroke-width="2">
        <title>${labels[i]}: ${(kpiId === "kpi2" ? Math.round(v) : v.toFixed(2))}${unit}</title>
      </circle>
    `).join("");
    
    chartContent = `
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="3"></polyline>
      ${dots}
    `;
  } else {
    const stepXBar = (w - padL - padR) / values.length;
    const barWidth = stepXBar * 0.6;
    chartContent = values.map((v, i) => {
      const x = padL + (i * stepXBar) + (stepXBar - barWidth) / 2;
      const y = yFor(v);
      const height = Math.max(h - padB - y, 0);
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${color}" rx="3" opacity="0.85">
        <title>${labels[i]}: ${(kpiId === "kpi2" ? Math.round(v) : v.toFixed(2))}${unit}</title>
      </rect>`;
    }).join("");
  }

  const axes = labels.map((m, i) => {
    // ලේබල් 15කට වඩා තියෙනවා නම්, හැම 4කට වරක් විතරක් පෙන්නන්න
    if (labels.length > 15 && i % 4 !== 0 && i !== labels.length - 1) return "";
    
    const x = type === "line" ? xFor(i) : (padL + (i * ((w - padL - padR) / values.length)) + ((w - padL - padR) / values.length) / 2);
    return `<text x="${x}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--muted)">${m}</text>`;
  }).join("");

  const yTicks = [];
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = yFor(val);
    yTicks.push(`<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="4,4" />`);
    yTicks.push(`<text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${val.toFixed(0)}</text>`);
  }

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:100%; overflow:visible;">
      ${yTicks.join("")}
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      
      <!-- Standard Line -->
      <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#ef4444" stroke-width="2" stroke-dasharray="6,4" />
      <text x="${w - padR - 5}" y="${stdY - 6}" text-anchor="end" font-size="11" fill="#ef4444" font-weight="bold">Std: ${kpiSign_()} ${standard}${unit}</text>
      
      ${chartContent}
      ${axes}
    </svg>
  `;
}

function renderKpiDashboard_() {
  // ✅ TripInfo Cache එකේ නැත්නම් ලෝඩ් කරගන්න
  if (!cache.TripInfo) {
    Api.list("TripInfo").then(data => {
      cache.TripInfo = data;
      renderKpiDashboard_(); 
    }).catch(e => console.warn("TripInfo load failed", e));
    return; 
  }

  // ✅ Detail View එක ඕපන් වෙලා තියෙනවා නම්, Main Dashboard එක අප්ඩේට් වෙන්න ඕන නෑ
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView && detailView.style.display === "block") {
    renderKpiDetailData_(); return; 
  }

  // ✅ මෙතන ඉඳන් තියෙන ඔක්කොම try/catch එකක් ඇතුළේ තියමු
  try {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth().toString(); 

    const yearSelect = document.getElementById("kpiFilterYear");
    const monthSelect = document.getElementById("kpiFilterMonth");

    if (yearSelect && !yearSelect.dataset.populated) {
      const yearsSet = new Set(); yearsSet.add(currentYear);
      (cache.Bookings || []).forEach(b => { if (b["From Date"]) { const y = new Date(b["From Date"]).getFullYear(); if (!isNaN(y)) yearsSet.add(y); } });
      (cache.TripInfo || []).forEach(t => { if (t.Date) { const y = new Date(t.Date).getFullYear(); if (!isNaN(y)) yearsSet.add(y); } });
      const sortedYears = Array.from(yearsSet).sort((a,b) => b - a);
      yearSelect.innerHTML = sortedYears.map(y => `<option value="${y}">${y}</option>`).join("");
      yearSelect.value = currentYear.toString(); 
      yearSelect.dataset.populated = "true";
      yearSelect.addEventListener("change", () => renderKpiDashboard_());
    }

    if (monthSelect && !monthSelect.dataset.init) {
      monthSelect.value = currentMonth;
      monthSelect.dataset.init = "true"; 
      monthSelect.addEventListener("change", () => renderKpiDashboard_());
    }

    const filterYear = yearSelect?.value || currentYear.toString();
    const filterMonth = monthSelect?.value || currentMonth;
    const selectedKpis = getSelectedKpiValues_("kpiFilterNameWrap");
    const selectedStatuses = getSelectedKpiValues_("kpiFilterStatusWrap");

    const bookings = cache.Bookings || [];
    const trips = cache.TripInfo || [];

    const isDateMatch = (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return d.getFullYear().toString() === filterYear && d.getMonth().toString() === filterMonth;
    };

    const filteredBookings = bookings.filter(b => isDateMatch(b["From Date"]));
    const filteredTrips = trips.filter(t => isDateMatch(t.Date));

    // ==========================================
    // KPI 01: Trips Completion Rate
    // ==========================================
    const totalScheduled = filteredBookings.length;
    const totalCompleted = filteredTrips.filter(kpiNotEmergency_).length;

    let completionRate = 0;
    let kpi1Status = "No Data";
    if (totalScheduled > 0) {
      completionRate = (totalCompleted / totalScheduled) * 100;
      kpi1Status = completionRate >= 95 ? "Achieved" : "Not Achieved"; 
    }

    const kpi1Card = document.querySelector("#kpi1-value")?.closest('.kpi-card-pro');
    if (kpi1Card) {
      if (selectedKpis.includes("kpi1") && selectedStatuses.includes(kpi1Status)) kpi1Card.classList.remove("hidden");
      else kpi1Card.classList.add("hidden");

      setKpiCardState_(kpi1Card, kpi1Status);
      updateKpiDayDonut_("kpi1", filterYear, filterMonth);
      const k1Val = document.getElementById("kpi1-value");
      if (k1Val) k1Val.textContent = completionRate.toFixed(2);
      
      const k1Days = document.getElementById("kpi1-days");
      if (k1Days) k1Days.textContent = totalCompleted;

      const statusEl = document.getElementById("kpi1-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi1Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi1Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi1-donut");
      if (donut) {
        const offset = 314 - (314 * Math.min(completionRate, 100) / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi1Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (completionRate >= 50) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // ==========================================
    // KPI 02: Trips per Driver
    // ==========================================
    const activeDriversThisMonth = new Set(filteredTrips.map(t => t["Driver Name"]).filter(Boolean));
    const driverCount = activeDriversThisMonth.size;
    let tripsPerDriver = 0; let kpi2Status = "No Data";

    if (driverCount > 0) {
      tripsPerDriver = totalCompleted / driverCount;
      kpi2Status = tripsPerDriver >= 5 ? "Achieved" : "Not Achieved";
    }

    const kpi2Card = document.querySelector("#kpi2-value")?.closest('.kpi-card-pro');
    if (kpi2Card) {
      if (selectedKpis.includes("kpi2") && selectedStatuses.includes(kpi2Status)) kpi2Card.classList.remove("hidden");
      else kpi2Card.classList.add("hidden");

      setKpiCardState_(kpi2Card, kpi2Status);
      updateKpiDayDonut_("kpi2", filterYear, filterMonth);
      const k2Val = document.getElementById("kpi2-value");
      if (k2Val) k2Val.textContent = Math.round(tripsPerDriver);
      
      const k2Drivers = document.getElementById("kpi2-drivers");
      if (k2Drivers) k2Drivers.textContent = driverCount;

      const statusEl = document.getElementById("kpi2-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi2Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi2Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi2-donut");
      if (donut) {
        const maxVal = 5 * 2; 
        const pct = Math.min((tripsPerDriver / maxVal) * 100, 100);
        const offset = 314 - (314 * pct / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi2Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (tripsPerDriver >= 2.5) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // ==========================================
    // KPI 03: Fuel Efficiency (P-Transport Only)
    // ==========================================
    const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
    
    let totalKmP = 0;
    let totalFuelP = 0;

    if (pTransportVehicles.length > 0) {
      filteredTrips.forEach(t => {
        if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) {
          totalKmP += Number(t["Total Trip (Km)"]) || 0;
        }
      });

      (cache.FuelLogs || []).forEach(f => {
        if (isDateMatch(f.Date) && pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) {
          totalFuelP += Number(f.Liters) || 0;
        }
      });
    }

    let fuelEfficiency = 0;
    let kpi3Status = "No Data";

    if (totalFuelP > 0) {
      fuelEfficiency = totalKmP / totalFuelP;
      const standardEff = 10.0;
      kpi3Status = fuelEfficiency >= standardEff ? "Achieved" : "Not Achieved";
    }

    const kpi3Card = document.querySelector("#kpi3-value")?.closest('.kpi-card-pro');
    if (kpi3Card) {
      if (selectedKpis.includes("kpi3") && selectedStatuses.includes(kpi3Status)) kpi3Card.classList.remove("hidden");
      else kpi3Card.classList.add("hidden");

      setKpiCardState_(kpi3Card, kpi3Status);
      updateKpiDayDonut_("kpi3", filterYear, filterMonth);
      syncKpiStatusSheet_();
      const k3Val = document.getElementById("kpi3-value");
      if (k3Val) k3Val.textContent = fuelEfficiency.toFixed(2);
      
      const k3Km = document.getElementById("kpi3-km");
      if (k3Km) k3Km.textContent = totalKmP.toLocaleString();

      const statusEl = document.getElementById("kpi3-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi3Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi3Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi3-donut");
      if (donut) {
        const standardEff = 10.0;
        const maxVal = standardEff * 2;
        const pct = Math.min((fuelEfficiency / maxVal) * 100, 100);
        const offset = 314 - (314 * pct / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi3Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (fuelEfficiency >= standardEff * 0.5) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // KPIs created in the KPI Builder
    renderCustomKpiCards_(filterYear, filterMonth, selectedKpis, selectedStatuses);

    // ✅ අලුතෙන් Charts 3ම Render කරන්න
    if (typeof renderAllKpiCharts_ === "function") {
      renderAllKpiCharts_(filterYear, filterMonth);
    }

  } catch (err) {
    console.error("KPI Dashboard Render Error:", err);
  }
}

function applyDashboardTabPermissions_() {
  if (!currentUser) return;
  const allowed = (currentUser.allowedTabs || []).map(t => t.toLowerCase());
  const full = allowed.length === 0 || allowed.includes("dashboard");
  const can = {
    fleet: full || allowed.includes("dashboard_overall"),
    vehicle: full || allowed.includes("dashboard_individual"),
    trp: full || allowed.includes("dashboard_trp"),
    atm: full || allowed.includes("dashboard_atm"),
  };
  const tabBtns = document.querySelectorAll(".dash-tab-btn[data-target]");
  if (!tabBtns.length) return;
  tabBtns.forEach((btn) => { btn.style.display = can[btn.dataset.target] ? "block" : "none"; });
  if (full) return;

  const activeBtn = document.querySelector(".dash-tab-btn[data-target].active");
  if (activeBtn && can[activeBtn.dataset.target]) return;
  const first = Array.from(tabBtns).find((b) => can[b.dataset.target]); if (!first) return;
  tabBtns.forEach((b) => b.classList.remove("active"));
  first.classList.add("active");
  const sec = { fleet: "dash-fleet-section", vehicle: "dash-vehicle-section", trp: "dash-trp-section", atm: "dash-atm-section" };
  Object.entries(sec).forEach(([k, elId]) => { const el = document.getElementById(elId); if (el) el.style.display = k === first.dataset.target ? "block" : "none"; });
}

function gauge(label, value, max, color, tooltipRows, cardClass) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const cardHtml = `<div class="gauge-card ${cardClass || ""}"><div class="gauge" style="--pct:${pct}; --ring-color:${color}"><span>${pct}%</span></div><div><div class="gauge-label">${label}</div><div class="gauge-value">${value}</div></div></div>`;
  if (!tooltipRows || !tooltipRows.length) return cardHtml;
  const tooltipHtml = `<div class="gauge-tooltip"><div class="tip-title">${label} — details</div>${tooltipRows.map(([k, v]) => `<div class="tip-row"><span>${k}</span><span>${v}</span></div>`).join("")}</div>`;
  return `<div class="gauge-card-wrap">${cardHtml}${tooltipHtml}</div>`;
}

function getVehicleTypeIcon(categoryKey) {
  const map = { Bikes: "🏍️", "Luxury Vehicles": "🚗", "Vans & Bus": "🚐", Lorry: "🚛", "Land Vehicles": "🚜" };
  return map[categoryKey] || "🚗";
}

function renderVehicleStatsCards() {
  const container = document.getElementById("vehicleStatsCards");
  if (!container) return;
  const vehicles = cache.Vehicles || [];
  const categories = [
    { key: "Bikes", types: ["cycle"], label: "Motor Bikes" },
    { key: "Luxury Vehicles", types: ["car", "jeep", "cab", "suv", "three"], label: "Light Vehicles" },
    { key: "Vans & Bus", types: ["van", "bus"], label: "Vans & Buses (transport)" },
    { key: "Lorry", types: ["lorry", "truck"], label: "Freezer Trucks & Lorries" },
    { key: "Land Vehicles", types: ["tractor", "excavator", "jcb", "backhoe", "machine"], label: "Land Vehicles" },
  ];

  let html = `<div class="stats-row">`;
  categories.forEach((cat) => {
    const filtered = vehicles.filter((v) => { const type = String(v.Type ?? "").toLowerCase().trim(); return cat.types.some((t) => type.includes(t)); });
    const total = filtered.length;
    const models = new Set(filtered.map((v) => String(v.Model ?? "").toLowerCase().trim()).filter((m) => m !== ""));
    const modelCount = models.size;
    const activeCount = filtered.filter((v) => (v.Status || "").trim() === "Active").length;
    const inServiceCount = filtered.filter((v) => (v.Status || "").trim() === "In Service").length;
    const inactiveCount = filtered.filter((v) => (v.Status || "").trim() === "Inactive").length;
    const safeKey = cat.key.replace(/'/g, "\\'"); const safeTypes = JSON.stringify(cat.types).replace(/"/g, '&quot;');

    html += `
      <div class="stat-card accent-${cat.key.toLowerCase().replace(/[^a-z]/g, "")}" onclick="filterVehiclesByType('${safeKey}', ${safeTypes})" style="cursor: pointer;">
        <div class="stat-icon">${getVehicleTypeIcon(cat.key)}</div>
        <div class="stat-content">
          <div class="stat-title">${cat.label}</div>
          <div class="stat-numbers"><span class="stat-total">${total}</span><span class="stat-label">Vehicles</span><span class="stat-models">${modelCount} Models</span></div>
          <div class="stat-status-row">
            <span class="stat-status active"><span class="dot-status"></span>${activeCount}</span>
            <span class="stat-status inservice"><span class="dot-status"></span>${inServiceCount}</span>
            <span class="stat-status inactive"><span class="dot-status"></span>${inactiveCount}</span>
          </div>
        </div>
      </div>
    `;
  });
  html += `</div>`;
  container.innerHTML = html;
}



// One View / Type selector for all KPI charts (the row above the charts)
function changeAllKpiChartState(key, value) {
  if (key === "view") updateKpiChartsHeading_(value);
  ["kpi1", "kpi2", "kpi3"].forEach((id) => changeKpiChartState(id, key, value));
}

// Heading follows the selected view (Monthly / Weekly / Quarterly Comparison)
function updateKpiChartsHeading_(view) {
  const names = { monthly: "Monthly Comparison", weekly: "Weekly Comparison", quarterly: "Quarterly Comparison" };
  const subs = {
    monthly: "Actual performance against the standard, month by month",
    weekly: "Actual performance against the standard, week by week",
    quarterly: "Actual performance against the standard, quarter by quarter"
  };
  const h = document.querySelector(".kpi-charts-head h2"), p = document.querySelector(".kpi-charts-head p");
  if (h) h.textContent = names[view] || names.monthly;
  if (p) p.textContent = subs[view] || subs.monthly;
}

// Emergency trips (added from the booking calendar with "Add Emergency Trip") are not booked trips,
// so they are left out of KPI 01 Trips Completion Rate.
function kpiNotEmergency_(t) { return !/emergency/i.test(String((t && t["Booking Number"]) || "")); }
