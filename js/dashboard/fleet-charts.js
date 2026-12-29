// ===================================================================
// 10. FLEET FUEL ANALYSIS (Overall Analysis) — combo chart: Qty columns + Cost line
//   Filters: Year · Month (All Months) · Fuel type (All / Diesel / Petrol).  "All" = Diesel + Petrol columns, total cost line.
//   Values show only while hovering a month/day: the column value(s) and the cost on the line.
// ===================================================================
async function loadFleetFuelChart_() {
  const box = document.getElementById("fleetFuelComboChart"); if (!box) return;
  try {
    const fuel = cache.FuelLogs || [];
    const years = getAvailableYears_(fuel, []);
    const yearSelect = document.getElementById("fleetFuelYear"), typeSelect = document.getElementById("fleetFuelType"), monthSelect = document.getElementById("fleetFuelMonth");
    const keepYear = yearSelect.value;
    yearSelect.innerHTML = years.map((y) => `<option value="${y}">${y}</option>`).join("");
    if (years.map(String).includes(keepYear)) yearSelect.value = keepYear;
    if (!monthSelect.dataset.populated) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      monthSelect.innerHTML = `<option value="All" selected>All Months</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      monthSelect.dataset.populated = "true";
    }
    if (!yearSelect.dataset.bound) {
      yearSelect.dataset.bound = "1";
      [yearSelect, typeSelect, monthSelect].forEach((s) => s.addEventListener("change", renderFleetFuelCombo_));
    }
    renderFleetFuelCombo_();
  } catch (err) { box.innerHTML = `<p class="hint">Couldn't load fuel chart (${err.message})</p>`; }
}

function fuelNiceMax_(max) {                       // 5 equal intervals with a "nice" step
  if (!(max > 0)) return 5;
  const raw = max / 5, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  return step * 5;
}
const fuelShort_ = (v) => v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + "M" : v >= 1e3 ? (v / 1e3).toFixed(v % 1e3 ? 1 : 0) + "K" : String(Math.round(v * 10) / 10);

function renderFleetFuelCombo_() {
  const container = document.getElementById("fleetFuelComboChart"); if (!container) return;
  const year = Number(document.getElementById("fleetFuelYear").value);
  const type = document.getElementById("fleetFuelType").value;          // All | Diesel | Petrol
  const monthVal = document.getElementById("fleetFuelMonth").value;
  const isAll = monthVal === "All", mi = Number(monthVal);
  const n = isAll ? 12 : new Date(year, mi + 1, 0).getDate();
  const labels = isAll ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : Array.from({ length: n }, (_, i) => String(i + 1));
  const diesel = new Array(n).fill(0), petrol = new Array(n).fill(0), cost = new Array(n).fill(0);
  (cache.FuelLogs || []).forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date);
    if (isNaN(dt) || dt.getFullYear() !== year || (!isAll && dt.getMonth() !== mi)) return;
    const ft = String(r.Fueltype || "").trim(); if (type !== "All" && ft !== type) return;
    const i = isAll ? dt.getMonth() : dt.getDate() - 1, q = Number(r.Liters) || 0;
    if (ft === "Diesel") diesel[i] += q; else if (ft === "Petrol") petrol[i] += q;
    cost[i] += Number(r.Cost) || 0;
  });

  // total cost (LKR) on the title row
  const total = cost.reduce((a, b) => a + b, 0), mNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const totEl = document.getElementById("fleetFuelTotal");
  if (totEl) totEl.innerHTML = `<span class="fleet-cost-total-label">${isAll ? "Total " + year : "Total " + mNames[mi] + " " + year}</span> <b>LKR ${Math.round(total).toLocaleString("en-US")}</b>`;

  const series = type === "All" ? [{ name: "Diesel", vals: diesel, cls: "fuel-bar-d" }, { name: "Petrol", vals: petrol, cls: "fuel-bar-p" }]
    : [{ name: type, vals: type === "Diesel" ? diesel : petrol, cls: type === "Diesel" ? "fuel-bar-d" : "fuel-bar-p" }];
  const W = 700, H = 280, pl = 52, pr = 58, pt = 28, pb = 34, plotW = W - pl - pr, plotH = H - pt - pb, step = plotW / n;
  const qMax = fuelNiceMax_(Math.max(...series.flatMap((s) => s.vals), 0)), cMax = fuelNiceMax_(Math.max(...cost, 0));
  const yQ = (v) => pt + plotH * (1 - v / qMax), yC = (v) => pt + plotH * (1 - v / cMax), xC = (i) => pl + step * i + step / 2;
  const bw = Math.min(step * (series.length === 2 ? 0.36 : 0.55), 26), gap = series.length === 2 ? 2 : 0;

  let grid = "";
  for (let t = 0; t <= 5; t++) {
    const y = pt + plotH * (1 - t / 5);
    grid += `<line class="fuel-grid" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text class="fuel-tick" x="${pl - 6}" y="${y + 3}" text-anchor="end">${fuelShort_(qMax * t / 5)}</text><text class="fuel-tick" x="${W - pr + 6}" y="${y + 3}" text-anchor="start">${fuelShort_(cMax * t / 5)}</text>`;
  }
  const bars = series.map((s, si) => s.vals.map((v, i) => {
    const x = xC(i) - (series.length === 2 ? (si === 0 ? bw + gap / 2 : -gap / 2) : bw / 2), y = yQ(v);
    return v > 0 ? `<rect class="fuel-bar ${s.cls}" x="${x}" y="${y}" width="${bw}" height="${pt + plotH - y}" rx="2"/>` : "";
  }).join("")).join("");
  const pts = cost.map((v, i) => ({ x: xC(i), y: yC(v) }));
  const line = typeof smoothLinePath_ === "function" ? smoothLinePath_(pts) : "M " + pts.map((p) => p.x + " " + p.y).join(" L ");
  const xl = labels.map((l, i) => (n > 16 && i % 5 !== 0 && i !== n - 1) ? "" : `<text class="fuel-tick" x="${xC(i)}" y="${H - pb + 16}" text-anchor="middle">${l}</text>`).join("");
  const hits = labels.map((_, i) => `<rect class="fuel-hit" data-i="${i}" x="${pl + step * i}" y="${pt}" width="${step}" height="${plotH}"/>`).join("");

  container.innerHTML = `<svg class="fuel-combo-svg" id="fleetFuelSvg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${grid}<line class="fuel-axis" x1="${pl}" y1="${pt + plotH}" x2="${W - pr}" y2="${pt + plotH}"/>
      <text class="fuel-axis-title" x="${pl - 6}" y="${pt - 16}" text-anchor="end">Ltr</text><text class="fuel-axis-title" x="${W - pr + 6}" y="${pt - 16}">Rs.</text>
      ${bars}<path class="fuel-line" d="${line}"/>${xl}<g id="fleetFuelHover"></g>${hits}</svg>
    <div class="combo-legend" style="justify-content:center;">
      ${series.map((s) => `<span><span class="swatch ${s.cls}"></span>${s.name} Qty (Ltr)</span>`).join("")}<span><span class="swatch fuel-line-sw"></span>Cost (Rs.)</span></div>`;

  const svg = document.getElementById("fleetFuelSvg"), hov = document.getElementById("fleetFuelHover");
  const tag = (x, y, text, cls) => `<g><rect class="fuel-tip-bg ${cls}" id="t${Math.round(x)}_${Math.round(y)}" x="${x - text.length * 3.2 - 5}" y="${y - 10}" width="${text.length * 6.4 + 10}" height="15" rx="3"/><text class="fuel-tip-txt" x="${x}" y="${y + 1}" text-anchor="middle">${text}</text></g>`;
  const show = (i) => {
    const cx = xC(i); let h = `<rect class="fuel-band" x="${pl + step * i}" y="${pt}" width="${step}" height="${plotH}"/>`;
    const dotY = yC(cost[i]); let barTop = Infinity;
    series.forEach((s, si) => {
      const v = s.vals[i]; if (!(v > 0)) return;
      const bx = cx - (series.length === 2 ? (si === 0 ? bw + gap / 2 : -gap / 2) : bw / 2) + bw / 2, y = yQ(v); barTop = Math.min(barTop, y);
      h += tag(Math.min(Math.max(bx, pl + 28), W - pr - 28), y - 8, `${Math.round(v * 10) / 10} L`, s.cls);
    });
    h += `<circle class="fuel-dot" cx="${cx}" cy="${dotY}" r="4"/>`;
    const lowerY = Math.abs(dotY - barTop + 8) < 22 ? dotY + 20 : dotY - 12;       // keep the two labels apart
    h += tag(Math.min(Math.max(cx, pl + 40), W - pr - 40), lowerY, `Rs. ${Math.round(cost[i]).toLocaleString("en-US")}`, "fuel-tip-cost");
    hov.innerHTML = h;
  };
  svg.addEventListener("mousemove", (e) => { const t = e.target.closest ? e.target : null; const i = t && t.dataset && t.dataset.i; if (i !== undefined && i !== "") show(Number(i)); });
  svg.addEventListener("mouseleave", () => { hov.innerHTML = ""; });
  if (typeof renderFuelRank_ === "function") renderFuelRank_(year, monthVal);   // consumption ranking follows the same Year / Month
}


async function loadFleetTotalCostChart_() {
  try {
    const fuel = cache.FuelLogs || []; const lubricant = cache.Lubricant || []; const service = cache.Maintenance || [];
    const repair = cache.Repair || []; const license = cache.License || []; const insurance = cache.Insurance || []; const vehicles = cache.Vehicles || [];

    const t = (rows) => (deptShows_("Transport") ? rows : []), a = (rows) => (deptShows_("Automobile") ? rows : []);
    fleetCostData_ = { fuel: t(fuel), lubricant: a(lubricant), service: a(service), repair: a(repair), license: t(license), insurance: t(insurance), vehicles };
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
  renderFleetCostCards_(year, monthVal);
  // total cost (LKR) shown on the title row: whole year when "All" months, otherwise the chosen month
  {
    const inScope = (r, k) => { if (!r[k]) return false; const dt = new Date(r[k]); return dt.getFullYear() === year && (isAllMonths || dt.getMonth() === Number(monthVal)); };
    const sumOf = (rows, k) => (rows || []).reduce((s, r) => s + (inScope(r, k) ? (Number(r.Cost) || 0) : 0), 0);
    let tot = sumOf(d.fuel, "Date") + sumOf(d.lubricant, "Date") + sumOf(d.service, "Date") + sumOf(d.repair, "Date");
    if (chartType === "grand") tot += sumOf(d.license, "FromDate") + sumOf(d.insurance, "FromDate");
    const el = document.getElementById("fleetCostTotal");
    if (el) {
      const mNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      el.innerHTML = `<span class="fleet-cost-total-label">${isAllMonths ? "Total " + year : "Total " + mNames[Number(monthVal)] + " " + year}</span> <b>LKR ${Math.round(tot).toLocaleString("en-US")}</b>`;
    }
  }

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
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(monthTotals, "#3B82F6", "fleetCostSvg", true, 10.5, undefined, 300, 950, formatMn);
    } else {
      const monthIdx = Number(monthVal); const daysInMonth = new Date(year, monthIdx + 1, 0).getDate(); const dailyTotals = new Array(daysInMonth).fill(0);
      const addByDate = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === monthIdx) { dailyTotals[dt.getDate() - 1] += Number(r.Cost) || 0; } }); };
      addByDate(d.fuel, "Date"); addByDate(d.lubricant, "Date"); addByDate(d.service, "Date"); addByDate(d.repair, "Date"); addByDate(d.license, "FromDate"); addByDate(d.insurance, "FromDate");
      const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(dailyTotals, "#3B82F6", "fleetCostSvg", true, 9, undefined, 300, 950, formatMn, dayLabels);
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
  const w = 950, h = 300; const padL = 50, padR = 50, padT = 20, padB = 50; 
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


// ---- Cost breakdown cards (01 Fuel ... 06 Insurance) ----
function renderFleetCostCards_(year, monthVal) {
  const box = document.getElementById("fleetCostCards"); const d = fleetCostData_;
  if (!box || !d) return;
  const isAll = (monthVal === "All"); const mIdx = Number(monthVal);
  const mNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const period = isAll ? String(year) : mNames[mIdx] + " " + year;
  const defs = [
    { no: "01", label: "Fuel Cost", icon: "⛽", color: "#3B82F6", rows: d.fuel, key: "Date" },
    { no: "02", label: "Lubricant Cost", icon: "🛢️", color: "#8B5CF6", rows: d.lubricant, key: "Date" },
    { no: "03", label: "Service Cost", icon: "🔧", color: "#F59E0B", rows: d.service, key: "Date" },
    { no: "04", label: "Repair Cost", icon: "🛠️", color: "#EF4444", rows: d.repair, key: "Date" },
    { no: "05", label: "License Cost", icon: "🪪", color: "#10B981", rows: d.license, key: "FromDate" },
    { no: "06", label: "Insurance Cost", icon: "🛡️", color: "#06B6D4", rows: d.insurance, key: "FromDate" }
  ];
  const points = isAll ? 12 : new Date(year, mIdx + 1, 0).getDate();
  const cards = defs.map((c) => {
    const series = new Array(points).fill(0); let total = 0, count = 0;
    (c.rows || []).forEach((r) => {
      if (!r[c.key]) return; const dt = new Date(r[c.key]);
      if (isNaN(dt) || dt.getFullYear() !== year || (!isAll && dt.getMonth() !== mIdx)) return;
      const v = Number(r.Cost) || 0; series[isAll ? dt.getMonth() : dt.getDate() - 1] += v; total += v; count++;
    });
    return { ...c, series, total, count };
  });
  const grand = cards.reduce((s, c) => s + c.total, 0);
  window.costCardsState_ = { cards, year, isAll, mIdx, period, grand };
  box.innerHTML = cards.map((c) => {
    const pct = grand > 0 ? (c.total / grand) * 100 : 0;
    const max = Math.max(...c.series, 1), w = 120, h = 30;
    const step = points > 1 ? w / (points - 1) : w;
    const pts = c.series.map((v, i) => `${(i * step).toFixed(1)},${(h - 3 - (v / max) * (h - 8)).toFixed(1)}`).join(" ");
    return `
      <div class="cost-card" style="--cc:${c.color}">
        <div class="cost-card-top"><span class="cost-card-no">${c.no}</span><span class="cost-card-icon">${c.icon}</span></div>
        <div class="cost-card-label">${c.label}</div>
        <div class="cost-card-amount"><small>LKR</small> ${Math.round(c.total).toLocaleString("en-US")}</div>
        <div class="cost-card-meta">${c.count} record${c.count === 1 ? "" : "s"} · ${period}</div>
        <svg class="cost-card-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${c.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
        <div class="cost-card-share"><div class="cost-card-bar"><span style="width:${pct.toFixed(1)}%"></span></div><b>${pct.toFixed(1)}%</b></div>
      </div>`;
  }).join("");
  box.querySelectorAll('.cost-card').forEach((el, i) => { el.style.cursor = 'pointer'; el.title = 'Click for deep analysis'; el.onclick = () => openCostAnalysis_(i); });
}
