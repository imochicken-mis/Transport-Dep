// ===================================================================
// 12. CHART HELPERS
// ===================================================================
function getAvailableYears_(datedRows, fromDatedRows) {
  const years = new Set([new Date().getFullYear()]);
  datedRows.forEach((r) => { if (r.Date) years.add(new Date(r.Date).getFullYear()); });
  fromDatedRows.forEach((r) => { if (r.FromDate) years.add(new Date(r.FromDate).getFullYear()); });
  return Array.from(years).sort((a, b) => b - a);
}

// Monthly Total Cost Trend — combo: 4 bars per month (Fuel / Lubricant / Service / Repair) + total line
function renderMonthlyCostChart_(year) {
  const d = currentVehicleLookup_; if (!d) return;
  const sumByMonth = (rows) => {
    const arr = new Array(12).fill(0);
    (rows || []).forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() === year) arr[dt.getMonth()] += Number(r.Cost) || 0; });
    return arr;
  };
  const series = [
    { name: "Fuel",      color: "#3B82F6", values: sumByMonth(d.fuelRows) },
    { name: "Lubricant", color: "#8B5CF6", values: sumByMonth(d.lubeRows) },
    { name: "Service",   color: "#F59E0B", values: sumByMonth(d.serviceRows) },
    { name: "Repair",    color: "#EF4444", values: sumByMonth(d.repairRows) },
  ];
  const totals = series[0].values.map((_, i) => series.reduce((s, x) => s + x.values[i], 0));
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const lineColor = "#14b8a6";

  const w = 1300, h = 260, padL = 55, padR = 20, padT = 16, padB = 28;
  const max = Math.max(...totals, 1) * 1.15;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const stepX = plotW / 12;
  const groupW = stepX * 0.78, barW = groupW / 4;
  const yFor = (v) => padT + plotH * (1 - v / max);
  const ticks = generateYAxisTicks_(max, h, padT, padB, w, padL, padR);

  let bars = "", labels = "", dots = "";
  const pts = [];
  months.forEach((m, i) => {
    const cx = padL + stepX * i + stepX / 2;
    const gx = cx - groupW / 2;
    series.forEach((s, k) => {
      const v = s.values[i];
      const bh = (v / max) * plotH;
      if (v > 0) bars += `<rect class="vc-bar" x="${gx + barW * k}" y="${padT + plotH - bh}" width="${Math.max(barW - 1, 1)}" height="${bh}" rx="2" fill="${s.color}" data-tip="${m} · ${s.name}: Rs. ${formatNumber_(v)}"></rect>`;
    });
    labels += `<text x="${cx}" y="${h - 8}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
    pts.push([cx, yFor(totals[i])]);
    dots += `<circle class="vc-dot" cx="${cx}" cy="${yFor(totals[i])}" r="4" fill="${lineColor}" stroke="#fff" stroke-width="1.5" data-tip="${m} · Total: Rs. ${formatNumber_(totals[i])}"></circle>`;
  });
  const linePath = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");

  const container = document.getElementById("costChartContainer");
  container.innerHTML = `
    <div class="vc-wrap" style="position:relative;">
      <svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
        ${ticks.map(t => t.gridLine).join("")}
        <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
        <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
        ${ticks.map(t => t.textLabel).join("")}
        ${bars}
        <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"></path>
        ${dots}
        ${labels}
      </svg>
      <div class="combo-legend">
        ${series.map(s => `<span><span class="swatch" style="background:${s.color}"></span>${s.name}</span>`).join("")}
        <span><span class="swatch" style="background:${lineColor}; height:3px; vertical-align:middle;"></span>Total</span>
      </div>
      <div class="vc-tip" style="display:none;"></div>
    </div>`;

  const wrap = container.querySelector(".vc-wrap");
  const tip = wrap.querySelector(".vc-tip");
  wrap.querySelectorAll("[data-tip]").forEach((el) => {
    el.addEventListener("mouseenter", () => { tip.textContent = el.dataset.tip; tip.style.display = "block"; });
    el.addEventListener("mousemove", (e) => {
      const r = wrap.getBoundingClientRect();
      tip.style.left = Math.min(e.clientX - r.left + 12, r.width - tip.offsetWidth - 4) + "px";
      tip.style.top = (e.clientY - r.top - 34) + "px";
    });
    el.addEventListener("mouseleave", () => { tip.style.display = "none"; });
  });
}

function formatAxisValue_(v) {
  if (v === 0) return "0";
  if (v >= 1000000) return (v / 1000000).toFixed(1) + "M";
  if (v >= 1000) return (v / 1000).toFixed(0) + "K";
  return Math.round(v).toString();
}

function generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR) {
  const ticks = []; const steps = 4; 
  for (let i = 0; i <= steps; i++) {
    const val = (maxVal / steps) * i; const y = padT + (h - padT - padB) * (1 - i / steps); const label = formatAxisValue_(val);
    const gridLine = `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#eef1f7" stroke-width="1" stroke-dasharray="4,4" />`;
    const textLabel = `<text x="${padL - 8}" y="${y + 3}" text-anchor="end" class="line-chart-axis-label y-axis-label">${label}</text>`;
    ticks.push({ gridLine, textLabel });
  }
  return ticks;
}

function lineChartSvg_(values, color, svgId, showLabelBg, labelFontSize, counts, customH, customW, formatLabel, customLabels) {
  const fontSize = labelFontSize || 9.5;
  const monthLabels = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = customW || 640, h = customH || 100, padL = 50, padR = 50, padT = 16, padB = 28;
  const gradId = (svgId || "lineChart") + "-gradient";
  const chartColor = color || "var(--steel)";
  const max = Math.max(...values, 1) * 1.15;
  const stepX = (w - padL - padR) / values.length;
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / max);
  const xFor = (i) => padL + (stepX * i) + (stepX / 2);
  const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
  const curve = monotoneCurve_(values.map((v, i) => ({ x: xFor(i), y: yFor(v) })));

  const yAxisTicks = generateYAxisTicks_(max, h, padT, padB, w, padL, padR);
  const yGridLines = yAxisTicks.map(t => t.gridLine).join("");
  const yLabels = yAxisTicks.map(t => t.textLabel).join("");

  const dots = values.map((v, i) => {
      const countText = counts ? ` (${counts[i]} record${counts[i] === 1 ? "" : "s"})` : "";
      const labelText = formatLabel ? formatLabel(v) : `Rs.${Math.round(v).toLocaleString("en-US")}`;
      return `<circle class="line-chart-dot" cx="${xFor(i)}" cy="${yFor(v)}" r="3.5"><title>${monthLabels[i]}: ${formatNumber_(v)}${countText}</title></circle>${v > 0 ? `<text class="line-chart-value-label" x="${xFor(i)}" y="${yFor(v) - 8}" text-anchor="middle" style="font-size:${fontSize}px">${labelText}</text>` : ""}`;
    }).join("");

  const axisLabels = monthLabels.map((m, i) => `<text class="line-chart-axis-label" x="${xFor(i)}" y="${h - 18}" text-anchor="middle">${m}</text>`).join("");

  return `<svg class="line-chart-svg" style="--chart-line-color:${chartColor}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    ${yGridLines}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${yLabels}
    <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:${chartColor};stop-opacity:0.65"/><stop offset="55%" style="stop-color:${chartColor};stop-opacity:0.25"/><stop offset="100%" style="stop-color:${chartColor};stop-opacity:0"/></linearGradient></defs>
    <path class="line-chart-area" style="fill:url(#${gradId})" d="M ${padL},${yFor(0)} L ${curve.start}${curve.segs} L ${w - padR},${yFor(0)} Z"></path>
    <path class="line-chart-path" fill="none" stroke-linejoin="round" stroke-linecap="round" d="M ${curve.start}${curve.segs}"></path>
    ${dots}
    ${axisLabels}
  </svg>`;
}

function comboChartGeometry_(qtyValues, costValues, qtyValues2, customH) {
  const w = 700, h = customH || 240, padL = 60, padR = 60, padT = 20, padB = 50;
  const allQty = qtyValues2 ? qtyValues.concat(qtyValues2) : qtyValues;
  const maxQty = Math.max(...allQty, 1) * 1.2; const maxCost = Math.max(...costValues, 1) * 1.2;
  const stepX = (w - padL - padR) / qtyValues.length;
  return { w, h, padT, padB, padL, padR, xFor: (i) => padL + stepX * i + (stepX / 2), yForQty: (v) => padT + (h - padT - padB) * (1 - v / maxQty), yForCost: (v) => padT + (h - padT - padB) * (1 - v / maxCost), barWidth: qtyValues2 ? stepX * 0.36 : stepX * 0.42 };
}

function smoothLinePath_(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1]; const p1 = points[i]; const p2 = points[i + 1]; const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6; const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6; const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function comboChartSvg_(qtyValues, costValues, customLabels, svgId, qtyValues2, customH, opts) {
  const unit = (opts && opts.unit !== undefined) ? opts.unit : " Ltr";
  const qtyLegend = (opts && opts.qtyLabel) || "Quantity (Ltr)";
  const monthLabels = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isFleet = (svgId === "fleetFuelComboSvg" && qtyValues2 !== undefined);
  const v = isFleet ? fuelComboVisibility_ : { diesel: true, petrol: true, cost: true };
  const displayDiesel = v.diesel ? qtyValues : qtyValues.map(() => 0);
  const displayPetrol = v.petrol && qtyValues2 ? qtyValues2 : (qtyValues2 ? qtyValues2.map(() => 0) : undefined);
  const geo = comboChartGeometry_(displayDiesel, costValues, displayPetrol, customH);

  const bars = displayPetrol ? displayDiesel.map((val, i) => {
      const gap = geo.barWidth * 0.15; const x1 = geo.xFor(i) - geo.barWidth - gap / 2; const x2 = geo.xFor(i) + gap / 2; const v2 = displayPetrol[i];
      const y1 = geo.yForQty(val); const h1 = Math.max(geo.h - geo.padB - y1, 0); const y2 = geo.yForQty(v2); const h2 = Math.max(geo.h - geo.padB - y2, 0);
      return `<rect class="combo-bar combo-bar-a" x="${x1}" y="${y1}" width="${geo.barWidth}" height="${h1}" rx="3"></rect>${val > 0 ? `<text class="combo-bar-label" x="${x1 + geo.barWidth / 2}" y="${y1 - 6}" text-anchor="middle">${Math.round(val)}${unit}</text>` : ""}<rect class="combo-bar combo-bar-b" x="${x2}" y="${y2}" width="${geo.barWidth}" height="${h2}" rx="3"></rect>${v2 > 0 ? `<text class="combo-bar-label" x="${x2 + geo.barWidth / 2}" y="${y2 - 6}" text-anchor="middle">${Math.round(v2)}${unit}</text>` : ""}`;
    }).join("") : displayDiesel.map((val, i) => {
      const barY = geo.yForQty(val); const barH = Math.max(geo.h - geo.padB - barY, 0);
      return `<rect class="combo-bar" x="${geo.xFor(i) - geo.barWidth / 2}" y="${barY}" width="${geo.barWidth}" height="${barH}" rx="3"></rect>${val > 0 ? `<text class="combo-bar-label" x="${geo.xFor(i)}" y="${barY - 6}" text-anchor="middle">${Math.round(val)}${unit}</text>` : ""}`;
    }).join("");

  const linePoints = costValues.map((val, i) => ({ x: geo.xFor(i), y: geo.yForCost(val) }));
  const linePath = v.cost ? smoothLinePath_(linePoints) : "";
  const axisLabels = monthLabels.map((m, i) => { if (monthLabels.length > 15 && i % 5 !== 0 && i !== monthLabels.length - 1) return ""; return `<text class="combo-axis-label" x="${geo.xFor(i)}" y="${geo.h - 22}" text-anchor="middle">${m}</text>`; }).join("");
  const hoverElements = v.cost ? `<circle id="${svgId || "fleetFuelComboSvg"}-dot" class="combo-hover-dot" r="3"></circle><rect id="${svgId || "fleetFuelComboSvg"}-label-bg" class="combo-hover-label-bg"></rect><text id="${svgId || "fleetFuelComboSvg"}-label" class="combo-hover-label"></text>` : "";

  const legendHtml = `
    <div class="combo-legend interactive-legend" style="justify-content: center;">
      ${isFleet ? `
        <span class="legend-item ${v.diesel ? '' : 'inactive'}" data-cat="diesel"><span class="swatch" style="background:rgb(10, 10, 141)"></span>Diesel Qty</span>
        <span class="legend-item ${v.petrol ? '' : 'inactive'}" data-cat="petrol"><span class="swatch" style="background:rgb(74, 186, 247)"></span>Petrol Qty</span>
        <span class="legend-item ${v.cost ? '' : 'inactive'}" data-cat="cost"><span class="swatch" style="background:rgb(54, 119, 249)"></span>Total Cost</span>
      ` : `<span><span class="swatch" style="background:rgb(10, 10, 141)"></span>${qtyLegend}</span><span><span class="swatch" style="background:rgb(54, 119, 249)"></span>Cost (Rs.)</span>`}
    </div>
  `;

  return `
    <svg class="combo-chart-svg" id="${svgId || 'fleetFuelComboSvg'}" viewBox="0 0 ${geo.w} ${geo.h}" xmlns="http://www.w3.org/2000/svg">
      ${generateYAxisTicks_(Math.max(...costValues, 1) * 1.2, geo.h, geo.padT, geo.padB, geo.w, geo.padL, geo.padR).map(t => t.gridLine).join("")}
      <line class="chart-axis-line" x1="${geo.padL}" y1="${geo.padT}" x2="${geo.padL}" y2="${geo.h - geo.padB + 15}" />
      <line class="chart-axis-line" x1="${geo.padL}" y1="${geo.h - geo.padB + 15}" x2="${geo.w - geo.padR}" y2="${geo.h - geo.padB + 15}" />
      ${generateYAxisTicks_(Math.max(...costValues, 1) * 1.2, geo.h, geo.padT, geo.padB, geo.w, geo.padL, geo.padR).map(t => t.textLabel).join("")}
      ${bars}
      ${v.cost ? `<path class="combo-line-path" d="${linePath}"></path>` : ""}
      ${axisLabels}
      ${hoverElements}
    </svg>
    ${legendHtml}
  `;
}

function attachComboHover_(svgId, qtyValues, costValues, qtyValues2, customH) {
  if (svgId === "fleetFuelComboSvg" && !fuelComboVisibility_.cost) return;
  const svg = document.getElementById(svgId); const dot = document.getElementById(`${svgId}-dot`); const label = document.getElementById(`${svgId}-label`); const labelBg = document.getElementById(`${svgId}-label-bg`);
  if (!svg || !dot || !label || !labelBg) return;
  const geo = comboChartGeometry_(qtyValues, costValues, qtyValues2, customH);

  svg.addEventListener("mousemove", (e) => {
    const rect = svg.getBoundingClientRect(); const scaleX = geo.w / rect.width; const mouseXInSvg = (e.clientX - rect.left) * scaleX;
    let nearest = 0, minDist = Infinity;
    costValues.forEach((_, i) => { const dist = Math.abs(geo.xFor(i) - mouseXInSvg); if (dist < minDist) { minDist = dist; nearest = i; } });
    const cx = geo.xFor(nearest); const cy = geo.yForCost(costValues[nearest]); const text = formatNumber_(costValues[nearest]);

    dot.setAttribute("cx", cx); dot.setAttribute("cy", cy); dot.style.display = "block";
    label.textContent = text; label.setAttribute("text-anchor", "middle"); label.setAttribute("dominant-baseline", "middle"); label.style.display = "block";

    const textWidth = label.getComputedTextLength(); const paddingX = 8; const boxHeight = 16; const boxWidth = textWidth + paddingX * 2;
    const boxX = cx - boxWidth / 2; const boxY = cy - boxHeight - 6;
    label.setAttribute("x", cx); label.setAttribute("y", boxY + boxHeight / 2);
    labelBg.setAttribute("x", boxX); labelBg.setAttribute("y", boxY); labelBg.setAttribute("width", boxWidth); labelBg.setAttribute("height", boxHeight); labelBg.setAttribute("rx", 3); labelBg.style.display = "block";
  });
  svg.addEventListener("mouseleave", () => { dot.style.display = "none"; label.style.display = "none"; labelBg.style.display = "none"; });
}

const VEH_CHART_H_ = 280; // Individual Analysis chart height (viewBox units)

// Lubricant / Service / Repair — same combo style as Fuel History (bars + cost line, Year + Month filters)
function setupVehicleComboCharts_(lubeRows, serviceRows, repairRows) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const configs = [
    { rows: lubeRows,    prefix: "lube",    svgId: "lubeComboSvg",    unit: " Ltr", qtyLabel: "Qty (Ltr)",      qtyOf: (r) => Number(r.Quantity) || 0 },
    { rows: serviceRows, prefix: "service", svgId: "serviceComboSvg", unit: "",     qtyLabel: "Service count", qtyOf: () => 1 },
    { rows: repairRows,  prefix: "repair",  svgId: "repairComboSvg",  unit: "",     qtyLabel: "Repair count",  qtyOf: () => 1 },
  ];
  configs.forEach((cfg) => {
    const yearSel = document.getElementById(cfg.prefix + "CostYear");
    const monthSel = document.getElementById(cfg.prefix + "CostMonth");
    const container = document.getElementById(cfg.prefix + "CostChart");
    if (!yearSel || !monthSel || !container) return;
    const years = getAvailableYears_(cfg.rows, []);
    yearSel.innerHTML = years.map((y) => `<option value="${y}" ${y === years[0] ? "selected" : ""}>${y}</option>`).join("");
    monthSel.innerHTML = `<option value="All" selected>All (Monthly view)</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");

    const render = () => {
      const year = Number(yearSel.value); const month = monthSel.value;
      const isAll = month === "All";
      const n = isAll ? 12 : new Date(year, Number(month) + 1, 0).getDate();
      const labels = isAll ? undefined : Array.from({ length: n }, (_, i) => String(i + 1));
      const qty = new Array(n).fill(0); const cost = new Array(n).fill(0);
      cfg.rows.forEach((r) => {
        if (!r.Date) return; const dt = new Date(r.Date);
        if (dt.getFullYear() !== year) return;
        if (!isAll && dt.getMonth() !== Number(month)) return;
        const idx = isAll ? dt.getMonth() : dt.getDate() - 1;
        qty[idx] += cfg.qtyOf(r); cost[idx] += Number(r.Cost) || 0;
      });
      container.innerHTML = comboChartSvg_(qty, cost, labels, cfg.svgId, undefined, VEH_CHART_H_, { unit: cfg.unit, qtyLabel: cfg.qtyLabel });
      attachComboHover_(cfg.svgId, qty, cost, undefined, VEH_CHART_H_);
    };
    yearSel.addEventListener("change", render); monthSel.addEventListener("change", render);
    render();
  });
}

function setupVehicleFuelFilters_(fuelRows) {
  const years = getAvailableYears_(fuelRows, []);
  const yearSelect = document.getElementById("vehicleFuelYear");
  const monthSelect = document.getElementById("vehicleFuelMonth");
  const defaultYear = years[0];
  yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  monthSelect.innerHTML = `<option value="All" selected>All (Monthly view)</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");

  const rerender = () => renderVehicleFuelChart_(fuelRows, Number(yearSelect.value), monthSelect.value);
  yearSelect?.addEventListener("change", rerender); monthSelect?.addEventListener("change", rerender);
  renderVehicleFuelChart_(fuelRows, defaultYear, "All");
}

function renderVehicleFuelChart_(fuelRows, year, month) {
  const container = document.getElementById("vehicleFuelComboChart");
  if (month === "All") {
    const qtyTotals = new Array(12).fill(0); const costTotals = new Array(12).fill(0);
    fuelRows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; qtyTotals[dt.getMonth()] += Number(r.Liters) || 0; costTotals[dt.getMonth()] += Number(r.Cost) || 0; });
    container.innerHTML = comboChartSvg_(qtyTotals, costTotals, undefined, "vehicleFuelComboSvg", undefined, VEH_CHART_H_);
    attachComboHover_("vehicleFuelComboSvg", qtyTotals, costTotals, undefined, VEH_CHART_H_);
    return;
  }
  const monthIndex = Number(month); const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const qtyTotals = new Array(daysInMonth).fill(0); const costTotals = new Array(daysInMonth).fill(0);
  const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
  fuelRows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year || dt.getMonth() !== monthIndex) return; const dayIdx = dt.getDate() - 1; qtyTotals[dayIdx] += Number(r.Liters) || 0; costTotals[dayIdx] += Number(r.Cost) || 0; });
  container.innerHTML = comboChartSvg_(qtyTotals, costTotals, dayLabels, "vehicleFuelComboSvg", undefined, VEH_CHART_H_);
  attachComboHover_("vehicleFuelComboSvg", qtyTotals, costTotals, undefined, VEH_CHART_H_);
}

function setupTripleCostCharts_(lubeRows, serviceRows, repairRows, years) {
  const configs = [
    { rows: lubeRows, yearSelectId: "lubeCostYear", containerId: "lubeCostChart", svgId: "lubeCostSvg", color: "#2D6A6A" },
    { rows: serviceRows, yearSelectId: "serviceCostYear", containerId: "serviceCostChart", svgId: "serviceCostSvg", color: "#D98A3D" },
    { rows: repairRows, yearSelectId: "repairCostYear", containerId: "repairCostChart", svgId: "repairCostSvg", color: "#C0564A" }
  ];
  configs.forEach((cfg) => {
    const yearSelect = document.getElementById(cfg.yearSelectId); const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
    const render = () => renderSingleCostLineChart_(cfg.rows, Number(yearSelect.value), cfg.color, cfg.containerId, cfg.svgId, 9.5);
    yearSelect?.addEventListener("change", render); render();
  });
}

function renderSingleCostLineChart_(rows, year, color, containerId, svgId, fontSize) {
  const monthTotals = new Array(12).fill(0); const monthCounts = new Array(12).fill(0);
  rows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() === year) { monthTotals[dt.getMonth()] += Number(r.Cost) || 0; monthCounts[dt.getMonth()] += 1; } });
  document.getElementById(containerId).innerHTML = lineChartSvg_(monthTotals, color, svgId, undefined, fontSize, monthCounts, 220, 700);
}



// Smooth curve through the points that never overshoots (monotone cubic / Fritsch–Carlson): no dips below zero between data points.
function monotoneCurve_(pts) {
  const n = pts.length; if (n < 2) return { start: n ? `${pts[0].x},${pts[0].y}` : "", segs: "" };
  const dx = [], dy = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1].x - pts[i].x); dy.push((pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x || 1)); }
  m[0] = dy[0]; m[n - 1] = dy[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / dy[i], b = m[i + 1] / dy[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
  }
  let segs = "";
  for (let i = 0; i < n - 1; i++) {
    const c1x = pts[i].x + dx[i] / 3, c1y = pts[i].y + m[i] * dx[i] / 3, c2x = pts[i + 1].x - dx[i] / 3, c2y = pts[i + 1].y - m[i + 1] * dx[i] / 3;
    segs += ` C ${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${pts[i + 1].x.toFixed(2)},${pts[i + 1].y.toFixed(2)}`;
  }
  return { start: `${pts[0].x},${pts[0].y}`, segs };
}
