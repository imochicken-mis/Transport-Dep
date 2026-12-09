// ==========================================
// KPI DETAIL OPEN & CLOSE (With New UI)
// ==========================================
// Period shown in the individual KPI view. Opening a KPI from the dashboard always starts on the
// CURRENT month; moving between KPIs with the ⬅ ➡ arrows keeps the period the user picked.
let kpiDetailPeriod_ = { year: String(new Date().getFullYear()), month: String(new Date().getMonth()) };

function openKpiDetail_(kpiId, titleText, keepPeriod) {
  currentKpiDetailId_ = kpiId;
  document.body.classList.add("kpi-detail-open");   // hides the Manage / Request KPI buttons while one KPI is open
  if (!keepPeriod) {
    kpiDetailPeriod_ = { year: String(new Date().getFullYear()), month: String(new Date().getMonth()) };
    // drop the previous view so its old Year/Month selects cannot override the current month
    const oldContent = document.getElementById("kpiDetailContent");
    if (oldContent) oldContent.innerHTML = "";
  }
  
  // Dashboard cards හංගනවා
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiCards) kpiCards.style.setProperty("display", "none", "important");
  
  const mainHeader = document.getElementById("kpiMainHeader");
  if (mainHeader) mainHeader.style.setProperty("display", "none", "important");
  
  const chartsGrid = document.getElementById("kpiChartsGrid");
  if (chartsGrid) chartsGrid.style.setProperty("display", "none", "important");
  
  // Detail view පෙන්නනවා
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView) detailView.style.setProperty("display", "block", "important");
  
  // පරණ Title එක හංගනවා
  const oldTitle = document.getElementById("kpiDetailTitle");
  if (oldTitle) oldTitle.style.display = "none";

  // දත්ත render කරනවා
  renderKpiDetailData_();
  
  // ✅ UI එක වෙනස් කරන function එක call කරනවා (පොඩි delay එකක් එක්ක)
  setTimeout(() => {
    formatKpiTabRow_();
  }, 50);
}

function closeKpiDetail() {
  currentKpiDetailId_ = null;
  document.body.classList.remove("kpi-detail-open");
  
  // Detail view හංගනවා
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView) detailView.style.setProperty("display", "none", "important");
  
  // Dashboard cards ආයේ පෙන්නනවා
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiCards) kpiCards.style.setProperty("display", "grid", "important");
  
  const mainHeader = document.getElementById("kpiMainHeader");
  if (mainHeader) mainHeader.style.setProperty("display", "flex", "important"); 
  
  const chartsGrid = document.getElementById("kpiChartsGrid");
  if (chartsGrid) chartsGrid.style.setProperty("display", "grid", "important");

  // අලුතෙන් හදපු Back Button එක සහ Arrows හංගනවා
  const customBtns = document.getElementById('customKpiHeaderBtns');
  if (customBtns) customBtns.style.display = 'none';
  
  // පරණ දකුණු පැත්තේ Filters ටික ආයේ පෙන්නනවා
  const oldFilters = document.getElementById('oldKpiFilters');
  if (oldFilters) oldFilters.style.display = 'flex';

  // පරණ Back button එකක් තියෙනවා නම් ඒක ආයේ පෙන්නනවා
  document.querySelectorAll('button').forEach(btn => {
    if (btn.getAttribute('onclick')?.includes('closeKpiDetail') && btn.id !== 'newBackBtn' && btn.id !== 'navPrevBtn' && btn.id !== 'navNextBtn') {
        btn.style.display = 'flex';
    }
  });
}

// ==========================================
// KPI HEADER UI FORMATTING
// ==========================================
function formatKpiTabRow_() {
  // 1. උඩම දකුණේ තියෙන Year & Month Filters හංගලා, මතක තියාගන්නවා
  const yFilter = document.getElementById('kpiFilterYear');
  const mFilter = document.getElementById('kpiFilterMonth');
  
  if (yFilter && mFilter) {
      let container = yFilter.parentElement;
      while (container && container !== document.body) {
          if (container.contains(mFilter)) {
              container.id = 'oldKpiFilters'; // ආයේ පෙන්නන්න ID එකක් දෙනවා
              container.style.display = 'none';
              break;
          }
          container = container.parentElement;
      }
  }

  // 2. Tabs තියෙන පේළිය හොයාගන්නවා
  const tabBtn = document.querySelector('.dash-tab-btn');
  if (!tabBtn) return;
  const tabRow = tabBtn.parentElement;
  
  // keep position:sticky of the tab bar; only make it a positioning context when it is static
  if (getComputedStyle(tabRow).position === 'static') tabRow.style.position = 'relative';
  tabRow.style.display = 'flex';
  tabRow.style.alignItems = 'center';
  tabRow.style.justifyContent = 'center';

  // 3. පරණ Back button එකක් තියෙනවා නම් ඒක හංගනවා
  document.querySelectorAll('button').forEach(btn => {
      if (btn.getAttribute('onclick')?.includes('closeKpiDetail') && btn.id !== 'newBackBtn' && btn.id !== 'navPrevBtn' && btn.id !== 'navNextBtn') {
          const bt = btn.textContent.trim();
          if (bt === '⬅' || bt === '←' || btn.innerHTML.includes('arrow')) btn.style.display = 'none';
      }
  });

  // 4. අලුත් Buttons Container එකක් හදනවා
  let customBtns = document.getElementById('customKpiHeaderBtns');
  if (!customBtns) {
      customBtns = document.createElement('div');
      customBtns.id = 'customKpiHeaderBtns';
      customBtns.style.cssText = 'position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: flex; align-items: center; justify-content: space-between; pointer-events: none;';
      tabRow.appendChild(customBtns);
  }
  customBtns.style.display = 'flex';

  // 5. Buttons ටික හදනවා
  const orderIds = kpiOrderIds_();
  const isFirst = currentKpiDetailId_ === orderIds[0];
  const isLast = currentKpiDetailId_ === orderIds[orderIds.length - 1];

  customBtns.innerHTML = `
      <!-- වම් පැත්තේ Back Button එක -->
      <button id="newBackBtn" onclick="closeKpiDetail()" style="pointer-events: auto; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 8px; background: var(--navy, #00245E); color: #fff; border: none; font-weight: 600; font-size: 13px; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: 0.2s;">
          <span>⬅</span> Back to Dashboard
      </button>

      <!-- දකුණු පැත්තේ Next / Prev Arrows -->
      <div style="pointer-events: auto; display: flex; align-items: center; gap: 8px;">
          <button id="navPrevBtn" onclick="navigateKpiDirection_('prev')" ${isFirst ? 'disabled' : ''} style="width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--line, #dbe4ff); background: ${isFirst ? '#f8fafc' : '#fff'}; color: ${isFirst ? '#cbd5e1' : 'var(--navy)'}; cursor: ${isFirst ? 'not-allowed' : 'pointer'}; font-size: 16px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: 0.2s;">⬅</button>
          <button id="navNextBtn" onclick="navigateKpiDirection_('next')" ${isLast ? 'disabled' : ''} style="width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--line, #dbe4ff); background: ${isLast ? '#f8fafc' : '#fff'}; color: ${isLast ? '#cbd5e1' : 'var(--navy)'}; cursor: ${isLast ? 'not-allowed' : 'pointer'}; font-size: 16px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: 0.2s;">➡</button>
      </div>
  `;
}

// ==========================================
// KPI NAVIGATION LOGIC
// ==========================================
function navigateKpiDirection_(dir) {
  if (!currentKpiDetailId_) return;
  const ids = kpiOrderIds_();
  const at = ids.indexOf(currentKpiDetailId_);
  const nextId = at === -1 ? null : ids[dir === 'prev' ? at - 1 : at + 1] || null;

  if (nextId) {
      const titles = {
          'kpi1': 'KPI 01 — Trips Completion Rate',
          'kpi2': 'KPI 02 — Trips per Driver',
          'kpi3': 'KPI 03 — Fuel Efficiency'
      };
      kpiCustomDefs_.forEach((d) => { titles[d.id] = `${d.no} — ${d.name}`; });
      openKpiDetail_(nextId, titles[nextId], true);
  }
}

function toggleKpiChartView(view) {
  kpiChartView_ = view;
  document.getElementById("kpiChartDailyBtn").classList.toggle("active", view === "daily");
  document.getElementById("kpiChartWeeklyBtn").classList.toggle("active", view === "weekly");
  renderKpiTrendChart_();
}

function renderKpiDailyTable_(year, month) {
  const container = document.getElementById("kpiDailyTableContainer");
  if (!container) return;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuelLogs = cache.FuelLogs || [];
  
  // P-Transport වාහන වෙන් කරගන්නවා
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  const standard = currentKpiDetailId_ === "kpi1" ? 95 : (currentKpiDetailId_ === "kpi2" ? 5 : 10);
  const daysInMonth = new Date(year, parseInt(month) + 1, 0).getDate();

  // KPIs created in the KPI Builder: generic daily table (Value A / Value B / Result)
  const cdef = kpiDefById_(currentKpiDetailId_);
  if (cdef) {
    let h = `<tr><th>Date / Metric</th>`;
    let rA = `<tr><td>Value A</td>`, rB = `<tr><td>Value B</td>`, rR = `<tr><td>Result${cdef.unit ? " (" + cdef.unit + ")" : ""}</td>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const wd = new Date(year, parseInt(month), day).getDay();
      h += `<th class="${wd === 0 || wd === 6 ? "weekend" : ""}">${String(day).padStart(2, "0")}</th>`;
      const r = kpiEvalDef_(cdef, { year: Number(year), month: Number(month), day });
      const st = kpiStatusOf_(cdef, r);
      const cls = st === "No Data" ? "kpi-cell-no-data" : (st === "Achieved" ? "kpi-cell-achieved" : "kpi-cell-not-achieved");
      rA += `<td>${r.a ? r.a.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "-"}</td>`;
      rB += `<td>${r.b ? Number(r.b).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "-"}</td>`;
      rR += `<td class="${cls}">${r.hasData ? r.value.toFixed(2) : "-"}</td>`;
    }
    container.innerHTML = `<table class="kpi-daily-table"><thead>${h}</tr></thead><tbody>${rA}</tr>${cdef.formula.b ? rB + "</tr>" : ""}${rR}</tr></tbody></table>`;
    return;
  }

  let headerHtml = `<tr><th>Date / Metric</th>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, parseInt(month), day);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6; // ඉරිදා (0) හෝ සෙනසුරාදා (6)
    headerHtml += `<th class="${isWeekend ? 'weekend' : ''}">${String(day).padStart(2, '0')}</th>`;
  }
  headerHtml += `</tr>`;

  // ✅ KPI එකට අනුව ලේබල් (Names) තීරණය කරන්න
  let label1, label2, label3;
  if (currentKpiDetailId_ === "kpi1") {
    label1 = "Scheduled Trips";
    label2 = "Completed Trips";
    label3 = "Completion Rate (%)";
  } else if (currentKpiDetailId_ === "kpi2") {
    label1 = "Total Trips";
    label2 = "Total Drivers";
    label3 = "Avg Trips / Driver";
  } else {
    label1 = "Total Km (P-Transport)";
    label2 = "Fuel Used (L)";
    label3 = "Efficiency (Km/L)";
  }

  let row1 = `<tr><td>${label1}</td>`;
  let row2 = `<tr><td>${label2}</td>`;
  let row3 = `<tr><td>${label3}</td>`;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const dayBookings = bookings.filter(b => b["From Date"] === dateStr);
    const dayTrips = trips.filter(t => t.Date === dateStr);
    const dayFuel = fuelLogs.filter(f => f.Date === dateStr);

    let val1 = 0, val2 = 0, val3 = 0;
    let cellClass = "";

    if (currentKpiDetailId_ === "kpi1") {
      val1 = dayBookings.length; 
      val2 = dayTrips.length; 
      val3 = val1 > 0 ? (val2 / val1) * 100 : 0;
      
      cellClass = val1 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1 : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2 : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val1 > 0 ? val3.toFixed(1) + '%' : '-'}</td>`;

    } else if (currentKpiDetailId_ === "kpi2") {
      val1 = dayTrips.length;
      const drivers = new Set(dayTrips.map(t => t["Driver Name"]).filter(Boolean));
      val2 = drivers.size; 
      val3 = val2 > 0 ? (val1 / val2) : 0;
      
      cellClass = val1 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1 : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2 : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val2 > 0 ? val3.toFixed(1) : '-'}</td>`;

    } else if (currentKpiDetailId_ === "kpi3") {
      // KPI 03: Fuel Efficiency
      dayTrips.forEach(t => { 
        if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) {
          val1 += Number(t["Total Trip (Km)"]) || 0; 
        }
      });
      dayFuel.forEach(f => { 
        if (pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) {
          val2 += Number(f.Liters) || 0; 
        }
      });
      
      val3 = val2 > 0 ? (val1 / val2) : 0;
      cellClass = val2 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1.toLocaleString() : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2.toLocaleString() : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val2 > 0 ? val3.toFixed(2) : '-'}</td>`;
    }
  }

  row1 += `</tr>`; row2 += `</tr>`; row3 += `</tr>`;

  // Table එක DOM එකට දාන්න
  container.innerHTML = `
    <table class="kpi-daily-table">
      <thead>${headerHtml}</thead>
      <tbody>
        ${row1}
        ${row2}
        ${row3}
      </tbody>
    </table>
  `;
}

function renderKpiTrendChart_() {
  const container = document.getElementById("kpiTrendChartContainer");
  if (!container) return;

  const year = document.getElementById("kpiDetailYear").value;
  const month = document.getElementById("kpiDetailMonth").value;
  const chartType = document.getElementById("kpiChartTypeSelect").value;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];

  const cdef = kpiDefById_(currentKpiDetailId_);
  kpiChartLowerIsBetter_ = !!(cdef && cdef.dir === "lower");
  const standard = cdef ? cdef.standard : (currentKpiDetailId_ === "kpi1" ? 95 : (currentKpiDetailId_ === "kpi2" ? 5 : 10));
  const mainColor = cdef ? "#0891B2" : (currentKpiDetailId_ === "kpi1" ? "#3B82F6" : (currentKpiDetailId_ === "kpi2" ? "#8B5CF6" : "#F59E0B"));
  const unit = cdef ? (cdef.unit.trim() === "%" ? "%" : (cdef.unit ? " " + cdef.unit : "")) : (currentKpiDetailId_ === "kpi1" ? "%" : (currentKpiDetailId_ === "kpi3" ? " Km/L" : ""));
  const trendTitle = cdef ? cdef.name : (currentKpiDetailId_ === "kpi1" ? "Trips Completion Rate" : (currentKpiDetailId_ === "kpi2" ? "Trips per Driver" : "Fuel Efficiency"));
  const daysInMonth = new Date(year, parseInt(month) + 1, 0).getDate();
  
  let labels = [];
  let dataPoints = [];

  if (cdef) {
    if (kpiChartView_ === "daily") {
      labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      dataPoints = labels.map((_, i) => kpiEvalDef_(cdef, { year: Number(year), month: Number(month), day: i + 1 }).value);
    } else {
      labels = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];
      dataPoints = labels.map((_, i) => kpiEvalDef_(cdef, { year: Number(year), month: Number(month), week: i }).value);
    }
  } else if (kpiChartView_ === "daily") {
    labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayBookings = bookings.filter(b => b["From Date"] === dateStr);
      const dayTrips = trips.filter(t => t.Date === dateStr);
      
      let val = 0;
      if (currentKpiDetailId_ === "kpi1") val = dayBookings.length > 0 ? (dayTrips.length / dayBookings.length) * 100 : 0;
      else if (currentKpiDetailId_ === "kpi2") {
        const drivers = new Set(dayTrips.map(t => t["Driver Name"]).filter(Boolean));
        val = drivers.size > 0 ? (dayTrips.length / drivers.size) : 0;
      } else if (currentKpiDetailId_ === "kpi3") {
        // KPI 03: Fuel Efficiency (Daily)
        const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
        let km = 0, fuel = 0;
        dayTrips.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
        (cache.FuelLogs || []).forEach(f => { if (String(f.Date) === dateStr && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
        val = fuel > 0 ? (km / fuel) : 0;
      }
      dataPoints.push(val);
    }
  } else {
    labels = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];
    dataPoints = [0, 0, 0, 0, 0];
    const weekBookings = [[], [], [], [], []]; const weekTrips = [[], [], [], [], []];

    bookings.forEach(b => {
      if (!b["From Date"]) return;
      const d = new Date(b["From Date"]);
      if (d.getFullYear().toString() === year && d.getMonth().toString() === month) weekBookings[Math.floor((d.getDate() - 1) / 7)].push(b);
    });
    trips.forEach(t => {
      if (!t.Date) return;
      const d = new Date(t.Date);
      if (d.getFullYear().toString() === year && d.getMonth().toString() === month) weekTrips[Math.floor((d.getDate() - 1) / 7)].push(t);
    });

    for (let i = 0; i < 5; i++) {
      if (currentKpiDetailId_ === "kpi1") dataPoints[i] = weekBookings[i].length > 0 ? (weekTrips[i].length / weekBookings[i].length) * 100 : 0;
      else if (currentKpiDetailId_ === "kpi2") {
        const drivers = new Set(weekTrips[i].map(t => t["Driver Name"]).filter(Boolean));
        dataPoints[i] = drivers.size > 0 ? (weekTrips[i].length / drivers.size) : 0;
      } else if (currentKpiDetailId_ === "kpi3") {
        // KPI 03: Fuel Efficiency (Weekly)
        const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
        let km = 0, fuel = 0;
        weekTrips[i].forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
        (cache.FuelLogs || []).forEach(f => { 
          if (!f.Date) return; 
          const d = new Date(f.Date); 
          if (d.getFullYear().toString() === year && d.getMonth().toString() === month && Math.floor((d.getDate() - 1) / 7) === i && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) {
            fuel += Number(f.Liters) || 0; 
          }
        });
        dataPoints[i] = fuel > 0 ? (km / fuel) : 0;
      }
    }
  }

  const headerHtml = `
    <div class="kpi-chart-header">
      <div class="kpi-chart-title">${trendTitle} Trend</div>
      <div class="kpi-chart-legend">
        <span><span class="legend-dot" style="background:${mainColor}"></span> Actual Data</span>
        <span><span class="legend-line"></span> Standard (${standard}${unit})</span>
      </div>
    </div>
  `;

  let svgString = chartType === "line" ? renderKpiLineChartSVG_(dataPoints, labels, mainColor, standard, unit) : renderKpiColumnChartSVG_(dataPoints, labels, standard, unit);
  container.innerHTML = headerHtml + svgString + `<div id="kpiDailyTableContainer" class="kpi-table-container"></div>`;
  renderKpiDailyTable_(year, month);
}

function renderKpiLineChartSVG_(values, labels, color, standard, unit) {
  const w = 1000, h = 300, padL = 50, padR = 50, padT = 20, padB = 40;
  const max = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / (values.length - 1 || 1);
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / max);
  const xFor = (i) => padL + stepX * i;
  const stdY = yFor(standard);
  const stdPct = ((stdY - padT) / (h - padT - padB)) * 100;
  const gradId = "kpiAreaGrad";
  const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
  const areaPoints = `${padL},${h - padB} ${points} ${w - padR},${h - padB}`;

  const dots = values.map((v, i) => `
    <circle cx="${xFor(i)}" cy="${yFor(v)}" r="3.5" fill="${kpiMeets_(v, standard) ? '#10b981' : '#ef4444'}">
      <title>${labels[i]}: ${v.toFixed(2)}${unit}</title>
    </circle>
  `).join("");

  const axes = labels.map((m, i) => {
    if (labels.length > 15 && i % 3 !== 0 && i !== labels.length - 1) return "";
    return `<text x="${xFor(i)}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
  }).join("");

  return `<svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${kpiChartLowerIsBetter_ ? '#ef4444' : '#10b981'}" stop-opacity="0.3"/>
        <stop offset="${stdPct}%" stop-color="${kpiChartLowerIsBetter_ ? '#ef4444' : '#10b981'}" stop-opacity="0.3"/>
        <stop offset="${stdPct}%" stop-color="${kpiChartLowerIsBetter_ ? '#10b981' : '#ef4444'}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${kpiChartLowerIsBetter_ ? '#10b981' : '#ef4444'}" stop-opacity="0.1"/>
      </linearGradient>
    </defs>
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
    <polygon points="${areaPoints}" fill="url(#${gradId})"></polygon>
    <polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5"></polyline>
    ${dots}
    ${axes}
    <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
    <text x="${w - padR - 5}" y="${stdY - 5}" text-anchor="end" fill="#64748b" font-size="12" font-weight="bold">Standard: ${standard}${unit}</text>
  </svg>`;
}

function renderKpiColumnChartSVG_(values, labels, standard, unit) {
  const w = 1000, h = 300, padL = 50, padR = 50, padT = 20, padB = 40;
  const max = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / values.length;
  const barWidth = stepX * 0.6;
  const stdY = padT + (h - padT - padB) * (1 - standard / max);

  const bars = values.map((v, i) => {
    const x = padL + (i * stepX) + (stepX - barWidth) / 2;
    const y = padT + (h - padT - padB) * (1 - v / max);
    const height = Math.max(h - padB - y, 0);
    const barColor = kpiMeets_(v, standard) ? "#10b981" : "#ef4444";
    return `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${barColor}" rx="3" opacity="0.85"><title>${labels[i]}: ${v.toFixed(2)}${unit}</title></rect>`;
  }).join("");

  const axes = labels.map((m, i) => {
    if (labels.length > 15 && i % 3 !== 0 && i !== labels.length - 1) return "";
    const x = padL + (i * stepX) + stepX / 2;
    return `<text x="${x}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
  }).join("");

  return `<svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
    ${bars}
    ${axes}
    <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
    <text x="${w - padR - 5}" y="${stdY - 5}" text-anchor="end" fill="#64748b" font-size="12" font-weight="bold">Standard: ${standard}${unit}</text>
  </svg>`;
}

function renderNewKpiHeader(meta) {
  const yearSelect = document.getElementById("kpiFilterYear");
  const monthSelect = document.getElementById("kpiFilterMonth");
  
  let yearOptions = '';
  let monthOptions = '';
  
  if (yearSelect && monthSelect) {
    yearOptions = Array.from(yearSelect.options).map(opt => 
      `<option value="${opt.value}" ${opt.value === meta.year ? 'selected' : ''}>${opt.text}</option>`
    ).join('');
    
    monthOptions = Array.from(monthSelect.options).map(opt => 
      `<option value="${opt.value}" ${opt.value === meta.month ? 'selected' : ''}>${opt.text}</option>`
    ).join('');
  }

  const isAchieved = meta.statusClass === 'achieved';
  const fillClass = isAchieved ? 'achieved' : 'not-achieved';
  
  return `
    <div class="kpi-new-header">
      <div class="kpi-new-left">
        <div>
          <h2 class="kpi-new-title">${meta.title}</h2>
          <p class="kpi-new-subtitle">${meta.subtitle}</p>
        </div>
        <div class="kpi-new-filters">
          <select id="kpiDetailYear" onchange="renderKpiDetailData_()">${yearOptions}</select>
          <select id="kpiDetailMonth" onchange="renderKpiDetailData_()">${monthOptions}</select>
        </div>
      </div>
      
      <div class="kpi-new-middle">
        <div class="kpi-new-status ${meta.statusClass}">
          ${meta.statusIcon} ${meta.statusText}
        </div>
        <div class="kpi-new-stats-row">
          <div class="kpi-new-stat-box">
            <div class="label">Month Overall</div>
            <div class="value" style="color: ${isAchieved ? '#16a34a' : (meta.statusClass === 'not-achieved' ? '#dc2626' : 'var(--navy)')}">${meta.overall}${meta.unit}</div>
          </div>
          <div class="kpi-new-stat-box">
            <div class="label">Standard</div>
            <div class="value" style="color: var(--steel);">${meta.standard}${meta.unit}</div>
          </div>
        </div>
      </div>
      
      <div class="kpi-new-right">
        <div class="kpi-new-progress-wrap">
          <div class="kpi-new-progress-fill ${fillClass}" style="width: ${Math.min(meta.progressPercent, 100)}%;">
            ${isAchieved ? '✅ Achieved' : ''}
          </div>
          <div class="kpi-new-progress-target" style="left: ${Math.min(meta.standardPercent, 100)}%;" title="Standard"></div>
        </div>
        <div class="kpi-new-formula-box">
          <div>${meta.formulaText}</div>
          <div class="f-calc">${meta.formulaCalc}</div>
        </div>
      </div>
    </div>
  `;
}

// ✅ 3. Detail View එකේ දත්ත රෙන්ඩර් කරන එක (අලුත් Grid Layout එක සමඟ)
function renderKpiDetailData_() {
  if (!currentKpiDetailId_) return;

  const year = document.getElementById("kpiDetailYear")?.value || kpiDetailPeriod_.year;
  const month = document.getElementById("kpiDetailMonth")?.value || kpiDetailPeriod_.month;
  kpiDetailPeriod_ = { year: String(year), month: String(month) };
  const content = document.getElementById("kpiDetailContent");

  if (kpiDefById_(currentKpiDetailId_)) { renderCustomKpiDetail_(year, month, content); return; }

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];

  const isDateMatch = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getFullYear().toString() === year && d.getMonth().toString() === month;
  };

  const filteredBookings = bookings.filter(b => isDateMatch(b["From Date"]));
  const filteredTrips = trips.filter(t => isDateMatch(t.Date));

  // ==========================================
  // KPI 01 Detail
  // ==========================================
  if (currentKpiDetailId_ === "kpi1") {
    const scheduled = filteredBookings.length;
    const completed = filteredTrips.length;
    const rate = scheduled > 0 ? ((completed / scheduled) * 100) : 0;
    const standard = 95.00;
    
    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    if (scheduled > 0) {
      if (rate >= standard) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 01 — Trips Completion Rate",
        subtitle: "Completed trips vs Scheduled trips — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: rate.toFixed(2),
        standard: standard.toFixed(2),
        unit: "%",
        formulaText: "= (Completed Trips ÷ Scheduled Trips) × 100",
        formulaCalc: `= ${completed} ÷ ${scheduled} × 100 = ${rate.toFixed(2)}%`,
        progressPercent: rate,
        standardPercent: standard,
        year: year,
        month: month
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
      <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>

      <div class="panel" style="padding: 20px; margin-top: 30px; background: transparent; border: none; box-shadow: none;" id="vehicleEfficiencyChartContainer"></div>
    `;
    renderKpiTrendChart_();
  }

  // ==========================================
  // KPI 02 Detail
  // ==========================================
  if (currentKpiDetailId_ === "kpi2") {
    const driverStats = {};
    filteredTrips.forEach(t => {
      const dName = t["Driver Name"] || "Unknown";
      if (!driverStats[dName]) driverStats[dName] = { trips: 0, totalKm: 0, totalFuel: 0 };
      driverStats[dName].trips += 1;
      const km = Number(t["Total Trip (Km)"]) || 0;
      driverStats[dName].totalKm += km;
      const fuelStr = String(t["Fuel Quantity"] || "").replace(/[^0-9.]/g, '');
      driverStats[dName].totalFuel += parseFloat(fuelStr) || 0;
    });

    const totalDrivers = Object.keys(driverStats).length;
    const avgTrips = totalDrivers > 0 ? (filteredTrips.length / totalDrivers) : 0;
    const standard = 5.00;

    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    if (totalDrivers > 0) {
      if (avgTrips >= standard) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    let tableRows = Object.entries(driverStats).sort((a, b) => b[1].trips - a[1].trips).map(([name, stats]) => {
        const avgKm = stats.trips > 0 ? (stats.totalKm / stats.trips).toFixed(1) : 0;
        return `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); font-weight: 600;">${name}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: center; font-weight: bold; color: var(--steel);">${stats.trips}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right;">${stats.totalKm.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} km</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: #d97706; font-weight: 600;">${stats.totalFuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} L</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: var(--muted);">${avgKm} km</td>
        </tr>
      `}).join("");

    if (!tableRows) tableRows = `<tr><td colspan="5" style="text-align:center; padding: 20px; color: var(--muted);">No trips recorded for this period.</td></tr>`;

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 02 — Trips per Driver",
        subtitle: "Average trips per driver — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: avgTrips.toFixed(2),
        standard: standard.toFixed(2),
        unit: "",
        formulaText: "= Total Trips ÷ Total Drivers",
        formulaCalc: `= ${filteredTrips.length} ÷ ${totalDrivers} = ${avgTrips.toFixed(2)}`,
        progressPercent: Math.min((avgTrips / 10) * 100, 100),
        standardPercent: (standard / 10) * 100,
        year: year,
        month: month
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
      <div class="kpi-chart-container" id="kpiTrendChartContainer" style="margin-bottom: 30px;"></div>

      <div class="table-scroll" style="margin-top: 30px; max-width: 100%;">
        <table>
          <thead>
            <tr>
              <th>Driver Name</th>
              <th style="text-align: center;">Trips</th>
              <th style="text-align: right;">Total Km</th>
              <th style="text-align: right;">Fuel Used</th>
              <th style="text-align: right;">Avg Km / Trip</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    `;
    renderKpiTrendChart_();
  }

  // ==========================================
  // KPI 03 Detail (Fuel Efficiency)
  // ==========================================
  if (currentKpiDetailId_ === "kpi3") {
    const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
    
    let totalKmP = 0;
    let totalFuelP = 0;

    if (pTransportVehicles.length > 0) {
      filteredTrips.forEach(t => { if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) totalKmP += Number(t["Total Trip (Km)"]) || 0; });
      (cache.FuelLogs || []).forEach(f => { if (isDateMatch(f.Date) && pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) totalFuelP += Number(f.Liters) || 0; });
    }

    let efficiency = 0;
    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    const standardEff = 10.0;

    if (totalFuelP > 0) {
      efficiency = totalKmP / totalFuelP;
      if (efficiency >= standardEff) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    // Vehicle Table Logic
    const vehicleStats = {};
    filteredTrips.forEach(t => {
      const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
      if (!pTransportVehicles.includes(vNo)) return;
      if (!vehicleStats[vNo]) vehicleStats[vNo] = { km: 0, fuel: 0 };
      vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
    });
    (cache.FuelLogs || []).forEach(f => {
      const vNo = String(f.VehicleID || "").trim().toUpperCase();
      if (!pTransportVehicles.includes(vNo)) return;
      if (!isDateMatch(f.Date)) return;
      if (!vehicleStats[vNo]) vehicleStats[vNo] = { km: 0, fuel: 0 };
      vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    });

    const vehicleTableRows = Object.entries(vehicleStats)
      .sort((a, b) => b[1].km - a[1].km)
      .map(([vNo, s]) => {
        const eff = s.fuel > 0 ? (s.km / s.fuel).toFixed(2) : "—";
        const effColor = s.fuel > 0 && (s.km / s.fuel) >= standardEff ? "#10b981" : "#ef4444";
        return `<tr>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); font-weight: 600;">${vNo}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right;">${s.km.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} km</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: #d97706; font-weight: 600;">${s.fuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} L</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; font-weight: bold; color: ${effColor};">${eff}</td>
        </tr>`;
      }).join("");

    const emptyRow = `<tr><td colspan="4" style="text-align:center; padding: 20px; color: var(--muted);">No P-Transport data available for this period.</td></tr>`;

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 03 — Fuel Efficiency",
        subtitle: "Fuel efficiency (Km/L) for P-Transport — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: efficiency.toFixed(2),
        standard: standardEff.toFixed(2),
        unit: " Km/L",
        formulaText: "= Total Km Travelled ÷ Total Ltr of Fuel",
        formulaCalc: `= ${totalKmP.toLocaleString()} ÷ ${totalFuelP.toLocaleString()} = ${efficiency.toFixed(2)}`,
        progressPercent: Math.min((efficiency / 20) * 100, 100),
        standardPercent: (standardEff / 20) * 100,
        year: year,
        month: month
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
      <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>

      <div class="table-scroll" style="margin-top: 30px; max-width: 100%;">
        <table>
          <thead>
            <tr>
              <th>Vehicle No</th>
              <th style="text-align: right;">Total Km</th>
              <th style="text-align: right;">Fuel Used (L)</th>
              <th style="text-align: right;">Efficiency (Km/L)</th>
            </tr>
          </thead>
          <tbody>${vehicleTableRows || emptyRow}</tbody>
        </table>
      </div>

      <div style="margin-top: 40px;">
        <div class="chart-toolbar" style="padding: 0; margin-bottom: 15px;">
          <h2 style="font-size:16px;">Vehicle-wise Fuel Efficiency (P-Transport)</h2>
        </div>
        <div id="vehicleEfficiencyChartContainer" style="width: 100%; overflow-x: auto;"></div>
      </div>
    `;

    renderKpiTrendChart_();
    renderVehicleEfficiencyChart_(year, month, filteredTrips, pTransportVehicles);
  }
}

// ✅ KPI 03: Vehicle-wise Summary Table එක හදන Function එක
function renderKpi3VehicleTable_(year, month, pTransportVehicles) {
  const tbody = document.getElementById("kpi3VehicleTableBody");
  if (!tbody) return;

  const trips = cache.TripInfo || [];
  const fuelLogs = cache.FuelLogs || [];
  const standard = 10.0;
  
  const vehicleStats = {};
  pTransportVehicles.forEach(v => vehicleStats[v] = { km: 0, fuel: 0 });

  const isDateMatch = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getFullYear().toString() === year && d.getMonth().toString() === month;
  };

  // Km එකතු කරගන්න
  trips.forEach(t => {
    const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
    if (vehicleStats[vNo] && isDateMatch(t.Date)) {
      vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
    }
  });

  // Fuel එකතු කරගන්න
  fuelLogs.forEach(f => {
    const vNo = String(f.VehicleID || "").trim().toUpperCase();
    if (vehicleStats[vNo] && isDateMatch(f.Date)) {
      vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    }
  });

  // දත්ත තියෙන වාහන විතරක් අරගෙන, Efficiency එක අනුව Sort කරන්න
  let rows = Object.keys(vehicleStats).map(vNo => {
    const km = vehicleStats[vNo].km;
    const fuel = vehicleStats[vNo].fuel;
    const eff = fuel > 0 ? (km / fuel) : 0;
    return { vNo, km, fuel, eff };
  }).filter(v => v.fuel > 0 || v.km > 0); // දත්ත නැති වාහන අයින් කරන්න

  rows.sort((a, b) => b.eff - a.eff);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px;">No P-Transport vehicle data for this month.</td></tr>`;
    return;
  }

  let html = "";
  rows.forEach(r => {
    let cellClass = r.fuel === 0 ? "kpi-cell-no-data" : (r.eff >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");
    html += `
      <tr>
        <td style="font-weight:bold; font-family: var(--mono);">${r.vNo}</td>
        <td style="text-align: right;">${r.km > 0 ? r.km.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1}) : '-'}</td>
        <td style="text-align: right;">${r.fuel > 0 ? r.fuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1}) : '-'}</td>
        <td class="${cellClass}">${r.fuel > 0 ? r.eff.toFixed(2) : '-'}</td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
}

// ✅ KPI 03: Vehicle by Vehicle Efficiency Chart
function renderVehicleEfficiencyChart_(year, month, filteredTrips, pTransportVehicles) {
  const container = document.getElementById("vehicleEfficiencyChartContainer");
  if (!container) return;

  const vehicleStats = {};
  pTransportVehicles.forEach(v => vehicleStats[v] = { km: 0, fuel: 0 });
  
  filteredTrips.forEach(t => {
    const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
    if (vehicleStats[vNo]) vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
  });
  
  const isDateMatch = (dateStr) => { if (!dateStr) return false; const d = new Date(dateStr); return d.getFullYear().toString() === year && d.getMonth().toString() === month; };

  (cache.FuelLogs || []).forEach(f => {
    if (isDateMatch(f.Date)) {
      const vNo = String(f.VehicleID || "").trim().toUpperCase();
      if (vehicleStats[vNo]) vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    }
  });
  
  const chartData = [];
  Object.keys(vehicleStats).forEach(vNo => {
    const { km, fuel } = vehicleStats[vNo];
    const eff = fuel > 0 ? (km / fuel) : 0;
    if (fuel > 0) chartData.push({ vNo, km, fuel, eff }); // පෙන්නන්නේ fuel තියෙන ඒවා විතරයි
  });
  
  if (chartData.length === 0) {
    container.innerHTML = `<p class="hint" style="text-align:center;">No fuel consumption data for P-Transport vehicles this month.</p>`;
    return;
  }
  
  chartData.sort((a, b) => b.eff - a.eff);
  
  const labels = chartData.map(d => d.vNo);
  const values = chartData.map(d => d.eff);
  
  const barWidth = 40;
  const padL = 50, padR = 20, padT = 20, padB = 100; 
  const w = Math.max(800, chartData.length * (barWidth + 30) + padL + padR);
  const h = 300;
  
  const maxVal = Math.max(...values, 10) * 1.2; 
  const stepX = (w - padL - padR) / (values.length || 1);
  const standard = 10;
  const stdY = padT + (h - padT - padB) * (1 - standard / maxVal);

  const bars = values.map((v, i) => {
    const x = padL + (i * stepX) + (stepX - barWidth) / 2;
    const y = padT + (h - padT - padB) * (1 - v / maxVal);
    const height = Math.max(h - padB - y, 0);
    const color = v >= standard ? "#10b981" : "#ef4444";
    const d = chartData[i];
    
    return `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${color}" rx="3" opacity="0.85">
        <title>${d.vNo}\nEfficiency: ${d.eff.toFixed(2)} Km/L\nTotal Km: ${d.km.toFixed(1)}\nFuel: ${d.fuel.toFixed(1)} L</title>
      </rect>
      <text x="${x + barWidth / 2}" y="${y - 5}" text-anchor="middle" font-size="10" fill="${color}" font-weight="bold">${v.toFixed(1)}</text>
    `;
  }).join("");

  const axes = labels.map((m, i) => {
    const x = padL + (i * stepX) + stepX / 2;
    return `<text x="${x}" y="${h - 60}" text-anchor="end" font-size="10" fill="var(--muted)" transform="rotate(-45 ${x} ${h - 60})">${m}</text>`;
  }).join("");

  const yTicks = [];
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padT + (h - padT - padB) * (1 - val / maxVal);
    yTicks.push(`<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="4,4" />`);
    yTicks.push(`<text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${val.toFixed(1)}</text>`);
  }

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width: ${w}px; min-width: 100%; height: auto; overflow: visible;">
      ${yTicks.join("")}
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      
      <!-- Standard Line -->
      <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
      <text x="${w - padR - 5}" y="${stdY - 6}" text-anchor="end" font-size="11" fill="#64748b" font-weight="bold">Standard: ${standard} Km/L</text>
      
      ${bars}
      ${axes}
    </svg>
  `;
}

