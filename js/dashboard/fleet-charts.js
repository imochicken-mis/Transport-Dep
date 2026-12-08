// ===================================================================
// 10. FLEET CHARTS (Fuel Combo + Cost)
// ===================================================================
async function loadFleetFuelChart_() {
  try {
    const fuel = cache.FuelLogs || [];
    const years = getAvailableYears_(fuel, []);
    const yearSelect = document.getElementById("fleetFuelYear");
    const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
    const typeSelect = document.getElementById("fleetFuelType");
    const monthSelect = document.getElementById("fleetFuelMonth");
    
    if (!monthSelect.dataset.populated) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      monthSelect.innerHTML = `<option value="All" selected>All Months</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      monthSelect.dataset.populated = "true";
    }
    const rerender = () => renderFleetFuelCombo_(Number(yearSelect.value), typeSelect.value, monthSelect.value);
    yearSelect?.addEventListener("change", rerender); typeSelect?.addEventListener("change", rerender); monthSelect?.addEventListener("change", rerender);
    renderFleetFuelCombo_(defaultYear, "All", "All");
  } catch (err) {
    document.getElementById("fleetFuelComboChart").innerHTML = `<p class="hint">Couldn't load fuel chart (${err.message})</p>`;
  }
}

function renderFleetFuelCombo_(year, fuelType, monthVal) {
  const fuel = cache.FuelLogs || [];
  const isAllMonths = (!monthVal || monthVal === "All");
  const monthIdx = isAllMonths ? -1 : Number(monthVal);

  let dataLength = 12;
  let labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!isAllMonths) {
    dataLength = new Date(year, monthIdx + 1, 0).getDate();
    labels = Array.from({ length: dataLength }, (_, i) => String(i + 1));
  }

  const costTotals = new Array(dataLength).fill(0);
  const dieselQty = new Array(dataLength).fill(0);
  const petrolQty = new Array(dataLength).fill(0);

  fuel.forEach((r) => {
    if (!r.Date) return;
    const dt = new Date(r.Date);
    if (dt.getFullYear() !== year) return;
    let idx = -1;
    if (isAllMonths) idx = dt.getMonth();
    else { if (dt.getMonth() !== monthIdx) return; idx = dt.getDate() - 1; }
    costTotals[idx] += Number(r.Cost) || 0;
    if (r.Fueltype === "Diesel") dieselQty[idx] += Number(r.Liters) || 0;
    else if (r.Fueltype === "Petrol") petrolQty[idx] += Number(r.Liters) || 0;
  });

  const container = document.getElementById("fleetFuelComboChart");
  if (fuelType === "All") {
    container.innerHTML = comboChartSvg_(dieselQty, costTotals, labels, "fleetFuelComboSvg", petrolQty, 180);
    attachComboHover_("fleetFuelComboSvg", dieselQty, costTotals, petrolQty, 180);

    document.querySelectorAll('.interactive-legend .legend-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const cat = e.currentTarget.dataset.cat;
        fuelComboVisibility_[cat] = !fuelComboVisibility_[cat];
        if (!fuelComboVisibility_.diesel && !fuelComboVisibility_.petrol && !fuelComboVisibility_.cost) fuelComboVisibility_[cat] = true;
        renderFleetFuelCombo_(year, fuelType, monthVal);
      });
    });
  } else {
    const qtyTotals = (fuelType === "Diesel") ? dieselQty : petrolQty;
    container.innerHTML = comboChartSvg_(qtyTotals, costTotals, labels, "fleetFuelComboSvg", undefined, 180);
    attachComboHover_("fleetFuelComboSvg", qtyTotals, costTotals, undefined, 180);
  }
}

async function loadFleetTotalCostChart_() {
  try {
    const fuel = cache.FuelLogs || []; const lubricant = cache.Lubricant || []; const service = cache.Maintenance || [];
    const repair = cache.Repair || []; const license = cache.License || []; const insurance = cache.Insurance || []; const vehicles = cache.Vehicles || [];

    fleetCostData_ = { fuel, lubricant, service, repair, license, insurance, vehicles };
    const years = getAvailableYears_([...fuel, ...lubricant, ...service, ...repair], [...license, ...insurance]);
    
    const yearSelect = document.getElementById("fleetCostChartYear");
    const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");

    yearSelect?.addEventListener("change", (e) => { const y = Number(e.target.value); renderFleetTotalCostChart_(y); setupTopVehiclesMonthFilter_(y); });
    const typeSelect = document.getElementById("fleetCostChartType");
    typeSelect?.addEventListener("change", () => { renderFleetTotalCostChart_(Number(yearSelect.value)); });

    const monthSelect = document.getElementById("fleetCostChartMonth");
    if (!monthSelect.dataset.populated) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      monthSelect.innerHTML = `<option value="All" selected>All Months</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      monthSelect.dataset.populated = "true";
      monthSelect?.addEventListener("change", () => { renderFleetTotalCostChart_(Number(yearSelect.value)); });
    }
    
    renderFleetTotalCostChart_(defaultYear);
    setupTopVehiclesMonthFilter_(defaultYear);
  } catch (err) {
    document.getElementById("fleetCostChartContainer").innerHTML = `<p class="hint">Couldn't load chart (${err.message})</p>`;
  }
}

function renderFleetTotalCostChart_(year) {
  const d = fleetCostData_; if (!d) return;
  const chartType = document.getElementById("fleetCostChartType").value;
  const monthVal = document.getElementById("fleetCostChartMonth").value;
  const isAllMonths = (monthVal === "All");

  const formatMn = (v) => {
    if (v >= 1_000_000) return "Rs. " + (v / 1_000_000).toFixed(2) + " Mn";
    if (v >= 1_000) return "Rs. " + Math.round(v / 1000) + "K";
    return "Rs. " + Math.round(v);
  };

  if (chartType === "grand") {
    if (isAllMonths) {
      const monthTotals = new Array(12).fill(0);
      const addByDate = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) monthTotals[dt.getMonth()] += Number(r.Cost) || 0; }); };
      addByDate(d.fuel, "Date"); addByDate(d.lubricant, "Date"); addByDate(d.service, "Date"); addByDate(d.repair, "Date"); addByDate(d.license, "FromDate"); addByDate(d.insurance, "FromDate");
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(monthTotals, "#3B82F6", "fleetCostSvg", true, 10.5, undefined, 240, 950, formatMn);
    } else {
      const monthIdx = Number(monthVal); const daysInMonth = new Date(year, monthIdx + 1, 0).getDate(); const dailyTotals = new Array(daysInMonth).fill(0);
      const addByDate = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === monthIdx) { dailyTotals[dt.getDate() - 1] += Number(r.Cost) || 0; } }); };
      addByDate(d.fuel, "Date"); addByDate(d.lubricant, "Date"); addByDate(d.service, "Date"); addByDate(d.repair, "Date"); addByDate(d.license, "FromDate"); addByDate(d.insurance, "FromDate");
      const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(dailyTotals, "#3B82F6", "fleetCostSvg", true, 9, undefined, 240, 950, formatMn, dayLabels);
    }
    return;
  }

  if (chartType === "category") {
    if (isAllMonths) {
      const fuelArr = new Array(12).fill(0); const lubeArr = new Array(12).fill(0); const servArr = new Array(12).fill(0); const repArr = new Array(12).fill(0);
      const addByDate = (rows, dateKey, arr) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) arr[dt.getMonth()] += Number(r.Cost) || 0; }); };
      addByDate(d.fuel, "Date", fuelArr); addByDate(d.lubricant, "Date", lubeArr); addByDate(d.service, "Date", servArr); addByDate(d.repair, "Date", repArr);
      document.getElementById("fleetCostChartContainer").innerHTML = stackedColumnChartSvg_(fuelArr, lubeArr, servArr, repArr);
      attachStackedBarHover_();
      document.querySelectorAll('.interactive-legend .legend-item').forEach(item => {
        item.addEventListener('click', (e) => {
          const cat = e.currentTarget.dataset.cat;
          chartCategoryVisibility_[cat] = !chartCategoryVisibility_[cat];
          if (!chartCategoryVisibility_.fuel && !chartCategoryVisibility_.lube && !chartCategoryVisibility_.service && !chartCategoryVisibility_.repair) chartCategoryVisibility_[cat] = true;
          renderFleetTotalCostChart_(year);
        });
      });
    } else {
      const monthIdx = Number(monthVal); const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const fuelArr = new Array(daysInMonth).fill(0); const lubeArr = new Array(daysInMonth).fill(0); const servArr = new Array(daysInMonth).fill(0); const repArr = new Array(daysInMonth).fill(0);
      const addByDate = (rows, dateKey, arr) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === monthIdx) { arr[dt.getDate() - 1] += Number(r.Cost) || 0; } }); };
      addByDate(d.fuel, "Date", fuelArr); addByDate(d.lubricant, "Date", lubeArr); addByDate(d.service, "Date", servArr); addByDate(d.repair, "Date", repArr);
      const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      document.getElementById("fleetCostChartContainer").innerHTML = stackedColumnChartSvg_(fuelArr, lubeArr, servArr, repArr, dayLabels);
    }
  }
}

function stackedColumnChartSvg_(fuel, lube, service, repair, customLabels) {
  const months = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = 950, h = 240; const padL = 50, padR = 50, padT = 20, padB = 50; 
  const v = chartCategoryVisibility_;

  const totals = fuel.map((_, i) => { let t = 0; if (v.fuel) t += fuel[i]; if (v.lube) t += lube[i]; if (v.service) t += service[i]; if (v.repair) t += repair[i]; return t; });
  const maxVal = Math.max(...totals, 1);
  const stepX = (w - padL - padR) / months.length; const barWidth = Math.min(stepX * 0.45, 40);
  let bars = ""; const gap = 2; 

  for (let i = 0; i < months.length; i++) {
    const xPos = padL + (stepX * i) + (stepX / 2); const x = xPos - barWidth / 2; let currentY = h - padB;
    const hFuel = v.fuel ? (fuel[i] / maxVal) * (h - padT - padB) : 0;
    const hLube = v.lube ? (lube[i] / maxVal) * (h - padT - padB) : 0;
    const hServ = v.service ? (service[i] / maxVal) * (h - padT - padB) : 0;
    const hRep = v.repair ? (repair[i] / maxVal) * (h - padT - padB) : 0;

    if (hFuel > 0) { const hasTop = (hLube > 0 || hServ > 0 || hRep > 0); const drawH = hFuel - (hasTop ? gap : 0); const drawY = currentY - hFuel + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Fuel" data-value="${formatNumber_(fuel[i])}" data-color="#3B82F6" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#3B82F6"></rect>`; currentY -= hFuel; }
    if (hLube > 0) { const hasTop = (hServ > 0 || hRep > 0); const drawH = hLube - (hasTop ? gap : 0); const drawY = currentY - hLube + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Lubricant" data-value="${formatNumber_(lube[i])}" data-color="#8B5CF6" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#8B5CF6"></rect>`; currentY -= hLube; }
    if (hServ > 0) { const hasTop = (hRep > 0); const drawH = hServ - (hasTop ? gap : 0); const drawY = currentY - hServ + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Service" data-value="${formatNumber_(service[i])}" data-color="#F59E0B" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#F59E0B"></rect>`; currentY -= hServ; }
    if (hRep > 0) { bars += `<rect class="stacked-bar-segment" data-label="Repair" data-value="${formatNumber_(repair[i])}" data-color="#EF4444" x="${x}" y="${currentY - hRep}" width="${barWidth}" height="${hRep}" fill="#EF4444"></rect>`; currentY -= hRep; }
  }

  let axes = "";
  for (let i = 0; i < months.length; i++) { if (months.length > 15 && i % 5 !== 0 && i !== months.length - 1) continue; const xPos = padL + (stepX * i) + (stepX / 2); axes += `<text x="${xPos}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${months[i]}</text>`; }

  const legendHtml = `
    <div class="combo-legend interactive-legend" style="justify-content: center; margin-top: 10px;">
      <span class="legend-item ${v.fuel ? '' : 'inactive'}" data-cat="fuel"><span class="swatch" style="background:#3B82F6"></span>Fuel</span>
      <span class="legend-item ${v.lube ? '' : 'inactive'}" data-cat="lube"><span class="swatch" style="background:#8B5CF6"></span>Lubricant</span>
      <span class="legend-item ${v.service ? '' : 'inactive'}" data-cat="service"><span class="swatch" style="background:#F59E0B"></span>Service</span>
      <span class="legend-item ${v.repair ? '' : 'inactive'}" data-cat="repair"><span class="swatch" style="background:#EF4444"></span>Repair</span>
    </div>
  `;

  return `
    <svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      ${generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
      <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB + 15}" />
      <line class="chart-axis-line" x1="${padL}" y1="${h - padB + 15}" x2="${w - padR}" y2="${h - padB + 15}" />
      ${generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
      ${bars}
      ${axes}
    </svg>
    ${legendHtml}
  `;
}

function attachStackedBarHover_() {
  let tooltip = document.getElementById('bar-hover-tooltip');
  if (!tooltip) { tooltip = document.createElement('div'); tooltip.id = 'bar-hover-tooltip'; tooltip.className = 'bar-hover-tooltip'; document.body.appendChild(tooltip); }
  document.querySelectorAll('.stacked-bar-segment').forEach(seg => {
    seg.addEventListener('mouseenter', (e) => { tooltip.innerHTML = `<div class="tip-title" style="color:${seg.dataset.color}">${seg.dataset.label}</div><div class="tip-value">${seg.dataset.value}</div>`; tooltip.style.opacity = '1'; });
    seg.addEventListener('mousemove', (e) => { tooltip.style.left = (e.clientX + 15) + 'px'; tooltip.style.top = (e.clientY - 40) + 'px'; });
    seg.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
  });
}

function setupTopVehiclesMonthFilter_(year) {
  const monthSelect = document.getElementById("topVehiclesMonth");
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const availableMonths = new Set(); const d = fleetCostData_;
  if (d) {
    const checkRows = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) availableMonths.add(dt.getMonth()); }); };
    checkRows(d.fuel, "Date"); checkRows(d.lubricant, "Date"); checkRows(d.service, "Date"); checkRows(d.repair, "Date"); checkRows(d.license, "FromDate"); checkRows(d.insurance, "FromDate");
  }
  const sortedMonths = Array.from(availableMonths).sort((a, b) => a - b);
  monthSelect.innerHTML = sortedMonths.length ? sortedMonths.map((m) => `<option value="${m}">${monthNames[m]}</option>`).join("") : `<option value="">No data</option>`;
  monthSelect.onchange = () => renderTopVehiclesList_(year, Number(monthSelect.value));
  if (sortedMonths.length) renderTopVehiclesList_(year, sortedMonths[0]);
  else document.getElementById("topVehiclesList").innerHTML = `<p class="hint">No records for this year.</p>`;
}

function renderTopVehiclesList_(year, month) {
  const d = fleetCostData_; const container = document.getElementById("topVehiclesList"); if (!d) return;
  const vehicleData = {}; 
  const addCost = (rows, dateKey, catKey) => { rows.forEach((r) => { if (!r[dateKey] || !r.VehicleID) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === month) { const c = Number(r.Cost) || 0; if (!vehicleData[r.VehicleID]) vehicleData[r.VehicleID] = { fuel: 0, lube: 0, service: 0, repair: 0, total: 0 }; vehicleData[r.VehicleID][catKey] += c; vehicleData[r.VehicleID].total += c; } }); };
  addCost(d.fuel, "Date", "fuel"); addCost(d.lubricant, "Date", "lube"); addCost(d.service, "Date", "service"); addCost(d.repair, "Date", "repair");

  const top10 = Object.entries(vehicleData).sort((a, b) => b[1].total - a[1].total).slice(0, 10);
  if (!top10.length) { container.innerHTML = `<p class="hint">No cost records for this month.</p>`; return; }
  const maxCost = Math.max(...top10.map(([, data]) => data.total), 1);

  container.innerHTML = top10.map(([vNo, data], i) => {
      const vehicleInfo = d.vehicles.find((v) => v["Vehicle No"] === vNo);
      const department = vehicleInfo ? vehicleInfo.Department || "—" : "—";
      const pct = (data.total / maxCost) * 100; 
      const total = data.total || 1;
      const fuelPct = (data.fuel / total) * 100; const lubePct = (data.lube / total) * 100; const servPct = (data.service / total) * 100; const repPct = (data.repair / total) * 100;
      const segments = `
        <span class="bar-seg seg-fuel" style="width:${fuelPct}%" title="Fuel: ${formatNumber_(data.fuel)}"></span>
        <span class="bar-seg seg-lube" style="width:${lubePct}%" title="Lubricant: ${formatNumber_(data.lube)}"></span>
        <span class="bar-seg seg-service" style="width:${servPct}%" title="Service: ${formatNumber_(data.service)}"></span>
        <span class="bar-seg seg-repair" style="width:${repPct}%" title="Repair: ${formatNumber_(data.repair)}"></span>
      `;
      return `<div class="top-vehicle-row">
        <span class="top-vehicle-rank">${i + 1}</span>
        <span class="top-vehicle-name" title="${vNo}">${vNo}</span>
        <span class="top-vehicle-bar-wrap"><span class="top-vehicle-bar-stack" style="width:${pct}%;">${segments}</span></span>
        <span class="top-vehicle-dept" title="${department}">${department}</span>
        <span class="top-vehicle-cost">${formatNumber_(data.total)}</span>
      </div>`;
    }).join("");
}

