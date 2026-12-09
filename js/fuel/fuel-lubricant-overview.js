// ===================================================================
// 18. FUEL OVERVIEW
// ===================================================================
// ---- Lubricant Management overview: cards + charts (same look as Fuel Management) ----
async function renderLubricantOverview() {
  const container = document.getElementById("lubeOverview"); if (!container) return;
  if (!cache.Vehicles) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { cache.Vehicles = []; } }
  const rows = cache.Lubricant || []; const vehicles = cache.Vehicles || [];
  const qtyOf = (r) => Number(r.Quantity) || 0, costOf = (r) => Number(r.Cost) || 0;
  const catOf = (r) => String(r.Category || "").toLowerCase().trim();

  let engQty = 0, engCost = 0, gearQty = 0, gearCost = 0;
  rows.forEach((r) => { if (catOf(r) === "engine oil") { engQty += qtyOf(r); engCost += costOf(r); } else if (catOf(r) === "gear oil") { gearQty += qtyOf(r); gearCost += costOf(r); } });

  const categories = [
    { label: "Bikes", icon: "🏍️", types: ["cycle"] }, { label: "Light", icon: "🚗", types: ["car", "jeep", "cab", "suv"] },
    { label: "Vans & Bus", icon: "🚐", types: ["van", "bus"] }, { label: "Lorry", icon: "🚛", types: ["lorry", "truck"] },
    { label: "Land", icon: "🚜", types: ["tractor", "excavator", "jcb", "backhoe"] }
  ];
  const vehicleTypeMap = {};
  vehicles.forEach((v) => { vehicleTypeMap[String(v["Vehicle No"]).trim()] = (v.Type || "").toLowerCase().trim(); });
  const totals = categories.map((cat) => {
    let qty = 0, cost = 0, count = 0;
    rows.forEach((r) => { const vType = vehicleTypeMap[String(r.VehicleID || "").trim()] || ""; if (vType && cat.types.some((t) => vType.includes(t))) { qty += qtyOf(r); cost += costOf(r); count += 1; } });
    return { ...cat, qty, cost, count };
  });
  const maxQty = Math.max(...totals.map((c) => c.qty), 1);
  const barsHtml = totals.map((cat) => `
      <div class="fuel-type-col">
        <div class="fuel-type-tooltip"><div class="tip-title">${cat.icon} ${cat.label}</div><div class="tip-row"><span>Qty:</span><span>${formatLiters_(cat.qty)} Ltr</span></div><div class="tip-row"><span>Cost:</span><span>${formatNumber_(cat.cost)}</span></div><div class="tip-row"><span>Entries:</span><span>${cat.count}</span></div></div>
        <div class="fuel-type-bar-wrap"><div class="fuel-type-bar" style="height: ${(cat.qty / maxQty) * 100}%;"></div></div>
        <div class="fuel-type-col-label">${cat.icon}</div>
      </div>`).join("");

  const yearsSet = new Set([new Date().getFullYear()]); rows.forEach((r) => { if (r.Date) yearsSet.add(new Date(r.Date).getFullYear()); });
  const years = Array.from(yearsSet).sort((a, b) => b - a);
  const yearOptions = years.map((y, i) => `<option value="${y}" ${i === 0 ? "selected" : ""}>${y}</option>`).join("");

  let deloQty = 0, deloCost = 0, velQty = 0, velCost = 0;
  rows.forEach((r) => { const m = String(r.Model || "").toLowerCase().trim(); if (m === "delo") { deloQty += qtyOf(r); deloCost += costOf(r); } else if (m === "velvoline") { velQty += qtyOf(r); velCost += costOf(r); } });
  const money = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });

  container.innerHTML = `
    <div class="fuel-cards">
      <div class="fuel-card diesel"><div class="fuel-card-title">🛢️ Engine Oil</div><div class="fuel-card-qty">${formatLiters_(engQty)} Ltr</div><div class="fuel-card-cost">Rs. ${money(engCost)}</div></div>
      <div class="fuel-card petrol"><div class="fuel-card-title">⚙️ Gear Oil</div><div class="fuel-card-qty">${formatLiters_(gearQty)} Ltr</div><div class="fuel-card-cost">Rs. ${money(gearCost)}</div></div>
    </div>
    <div class="fuel-chart-container"><div class="fuel-chart-title">By Vehicle Type</div><div class="fuel-chart-body"><div class="fuel-type-bars">${barsHtml}</div></div></div>
    <div class="fuel-monthly-container">
      <div class="fuel-monthly-head"><div class="fuel-monthly-title">Monthly Lubricant Type — Qty</div><select id="lubeMonthlyYear">${yearOptions}</select></div>
      <div class="fuel-monthly-body" id="lubeMonthlyBody"></div>
      <div class="fuel-monthly-legend"><span><span class="swatch" style="background:#1F3556"></span>Engine Oil</span><span><span class="swatch" style="background:#A67C37"></span>Gear Oil</span></div>
    </div>
    <div class="fuel-location-container"><div class="fuel-location-title">By Model</div><div class="fuel-location-body" id="lubeModelBody"></div></div>
  `;

  renderLocationPieChart_(deloQty, velQty, deloCost, velCost, { bodyId: "lubeModelBody", a: "Delo", b: "Velvoline" });
  const sel = document.getElementById("lubeMonthlyYear");
  const drawMonthly = () => renderMonthlyLubeLineChart_(Number(sel.value));
  sel?.addEventListener("change", drawMonthly); drawMonthly();
}

function renderMonthlyLubeLineChart_(year) {
  const body = document.getElementById("lubeMonthlyBody"); if (!body) return;
  const engQty = new Array(12).fill(0), engCost = new Array(12).fill(0), gearQty = new Array(12).fill(0), gearCost = new Array(12).fill(0);
  (cache.Lubricant || []).forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; const m = dt.getMonth();
    const q = Number(r.Quantity) || 0, c = Number(r.Cost) || 0, cat = String(r.Category || "").toLowerCase().trim();
    if (cat === "engine oil") { engQty[m] += q; engCost[m] += c; } else if (cat === "gear oil") { gearQty[m] += q; gearCost[m] += c; }
  });
  body.innerHTML = dualLineChartSvg_(engQty, gearQty, engCost, gearCost, { a: "Engine Oil", b: "Gear Oil" });
  body.querySelectorAll(".fuel-monthly-point-group").forEach((g) => {
    const tip = g.querySelector(".fuel-monthly-point-tooltip"); if (!tip) return;
    g.addEventListener("mouseenter", () => tip.setAttribute("opacity", "1"));
    g.addEventListener("mouseleave", () => tip.setAttribute("opacity", "0"));
  });
}

async function renderFuelOverview() {
  const container = document.getElementById("fuelOverview"); if (!container) return;
  if (!cache.Vehicles) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { cache.Vehicles = []; } }

  const fuelLogs = cache.FuelLogs || []; const vehicles = cache.Vehicles || [];
  let dieselQty = 0, dieselCost = 0; let petrolQty = 0, petrolCost = 0;

  fuelLogs.forEach((r) => {
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const type = (r.Fueltype || "").toLowerCase().trim();
    if (type === "diesel") { dieselQty += qty; dieselCost += cost; } else if (type === "petrol") { petrolQty += qty; petrolCost += cost; }
  });

  const categories = [
    { label: "Bikes", icon: "🏍️", types: ["cycle"] }, { label: "Light", icon: "🚗", types: ["car", "jeep", "cab", "suv"] },
    { label: "Vans & Bus", icon: "🚐", types: ["van", "bus"] }, { label: "Lorry", icon: "🚛", types: ["lorry", "truck"] },
    { label: "Land", icon: "🚜", types: ["tractor", "excavator", "jcb", "backhoe"] }
  ];

  const vehicleTypeMap = {};
  vehicles.forEach((v) => { vehicleTypeMap[String(v["Vehicle No"]).trim()] = (v.Type || "").toLowerCase().trim(); });

  const categoryTotals = categories.map((cat) => {
    let qty = 0, cost = 0, count = 0;
    fuelLogs.forEach((r) => {
      const vNo = String(r.VehicleID || "").trim(); const vType = vehicleTypeMap[vNo] || "";
      if (vType && cat.types.some((t) => vType.includes(t))) { qty += Number(r.Liters) || 0; cost += Number(r.Cost) || 0; count += 1; }
    });
    return { ...cat, qty, cost, count };
  });

  const maxQty = Math.max(...categoryTotals.map((c) => c.qty), 1);
  const barsHtml = categoryTotals.map((cat) => {
      const pct = (cat.qty / maxQty) * 100;
      return `
      <div class="fuel-type-col">
        <div class="fuel-type-tooltip"><div class="tip-title">${cat.icon} ${cat.label}</div><div class="tip-row"><span>Qty:</span><span>${formatLiters_(cat.qty)} Ltr</span></div><div class="tip-row"><span>Cost:</span><span>${formatNumber_(cat.cost)}</span></div><div class="tip-row"><span>Entries:</span><span>${cat.count}</span></div></div>
        <div class="fuel-type-bar-wrap"><div class="fuel-type-bar" style="height: ${pct}%;"></div></div>
        <div class="fuel-type-col-label">${cat.icon}</div>
      </div>`;
    }).join("");

  const yearsSet = new Set([new Date().getFullYear()]); fuelLogs.forEach((r) => { if (r.Date) yearsSet.add(new Date(r.Date).getFullYear()); });
  const years = Array.from(yearsSet).sort((a, b) => b - a); const defaultYear = years[0];
  const yearOptions = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");

  let insideQty = 0, insideCost = 0, outsideQty = 0, outsideCost = 0;
  fuelLogs.forEach((r) => {
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const loc = (r.Location || "").toLowerCase().replace(/\s/g, "");
    if (loc.includes("out")) { outsideQty += qty; outsideCost += cost; } else if (loc.includes("in")) { insideQty += qty; insideCost += cost; }
  });

  container.innerHTML = `
    <div class="fuel-cards">
      <div class="fuel-card diesel"><div class="fuel-card-title">⛽ Diesel</div><div class="fuel-card-qty">${formatLiters_(dieselQty)} Ltr</div><div class="fuel-card-cost">Rs. ${Number(dieselCost).toLocaleString("en-US", { maximumFractionDigits: 0 })}</div></div>
      <div class="fuel-card petrol"><div class="fuel-card-title">⛽ Petrol</div><div class="fuel-card-qty">${formatLiters_(petrolQty)} Ltr</div><div class="fuel-card-cost">Rs. ${Number(petrolCost).toLocaleString("en-US", { maximumFractionDigits: 0 })}</div></div>
    </div>
    <div class="fuel-chart-container"><div class="fuel-chart-title">By Vehicle Type</div><div class="fuel-chart-body"><div class="fuel-type-bars">${barsHtml}</div></div></div>
    <div class="fuel-monthly-container">
      <div class="fuel-monthly-head"><div class="fuel-monthly-title">Monthly Fuel Type — Qty</div><select id="fuelMonthlyYear">${yearOptions}</select></div>
      <div class="fuel-monthly-body" id="fuelMonthlyBody"></div>
      <div class="fuel-monthly-legend"><span><span class="swatch" style="background:#1F3556"></span>Diesel</span><span><span class="swatch" style="background:#A67C37"></span>Petrol</span></div>
    </div>
    <div class="fuel-location-container"><div class="fuel-location-title">By Location</div><div class="fuel-location-body" id="fuelLocationBody"></div></div>
  `;

  renderLocationPieChart_(insideQty, outsideQty, insideCost, outsideCost);
  const yearSelect = document.getElementById("fuelMonthlyYear");
  const renderMonthly = () => { renderMonthlyFuelLineChart_(Number(yearSelect.value)); };
  yearSelect?.addEventListener("change", renderMonthly); renderMonthly();
}

function renderMonthlyFuelLineChart_(year) {
  const body = document.getElementById("fuelMonthlyBody"); if (!body) return;
  const fuelLogs = cache.FuelLogs || [];
  const dieselQty = new Array(12).fill(0); const dieselCost = new Array(12).fill(0); const petrolQty = new Array(12).fill(0); const petrolCost = new Array(12).fill(0);

  fuelLogs.forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; const m = dt.getMonth();
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const type = (r.Fueltype || "").toLowerCase().trim();
    if (type === "diesel") { dieselQty[m] += qty; dieselCost[m] += cost; } else if (type === "petrol") { petrolQty[m] += qty; petrolCost[m] += cost; }
  });

  body.innerHTML = dualLineChartSvg_(dieselQty, petrolQty, dieselCost, petrolCost);
  body.querySelectorAll(".fuel-monthly-point-group").forEach((g) => {
    const tooltip = g.querySelector(".fuel-monthly-point-tooltip"); if (!tooltip) return;
    g.addEventListener("mouseenter", () => tooltip.setAttribute("opacity", "1"));
    g.addEventListener("mouseleave", () => tooltip.setAttribute("opacity", "0"));
  });
}

function dualLineChartSvg_(qty1, qty2, cost1, cost2, labels) {
  labels = Object.assign({ a: "Diesel", b: "Petrol", unit: " Ltr", qtyLabel: "Qty", dec: 2 }, labels || {});
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = 500, h = 130; const padL = 30, padR = 30, padT = 10, padB = 22;
  const maxVal = Math.max(...qty1, ...qty2, 1) * 1.15; const stepX = (w - padL - padR) / 11;
  const xFor = (i) => padL + stepX * i; const yFor = (v) => padT + (h - padT - padB) * (1 - v / maxVal);
  const pathFor = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(v)}`).join(" ");

  const pointsFor = (qtyArr, costArr, cls, label) => qtyArr.map((v, i) => {
        const cx = xFor(i); const cy = yFor(v); const monthName = months[i];
        const qtyText = Number(qtyArr[i]).toLocaleString("en-US", { minimumFractionDigits: labels.dec, maximumFractionDigits: labels.dec }) + labels.unit;
        const costText = "Rs. " + Number(costArr[i]).toLocaleString("en-US", { maximumFractionDigits: 0 });
        const tipW = 75, tipH = 50; const tipX = cx - tipW / 2; const tipY = cy - tipH - 10;
        return `
        <g class="fuel-monthly-point-group">
          <circle cx="${cx}" cy="${cy}" r="12" fill="transparent" style="cursor:pointer"></circle>
          <circle class="fuel-monthly-dot ${cls}" cx="${cx}" cy="${cy}" r="2.5"></circle>
          <g class="fuel-monthly-point-tooltip ${cls}" opacity="0" style="pointer-events:none">
            <rect x="${tipX}" y="${tipY}" width="${tipW}" height="${tipH}" rx="5" fill="#14233B" opacity="0.96"></rect>
            <text x="${cx}" y="${tipY + 13}" text-anchor="middle" class="fuel-monthly-tip-title">${monthName} — ${label}</text>
            <text x="${tipX + 8}" y="${tipY + 26}" class="fuel-monthly-tip-row">${labels.qtyLabel} :</text>
            <text x="${tipX + tipW - 8}" y="${tipY + 26}" text-anchor="end" class="fuel-monthly-tip-value">${qtyText}</text>
            <text x="${tipX + 8}" y="${tipY + 37}" class="fuel-monthly-tip-row">Cost:</text>
            <text x="${tipX + tipW - 8}" y="${tipY + 37}" text-anchor="end" class="fuel-monthly-tip-value">${costText}</text>
          </g>
        </g>`;
      }).join("");

  const axisLabels = months.map((m, i) => `<text class="fuel-monthly-axis" x="${xFor(i)}" y="${h - 6}" text-anchor="middle">${m}</text>`).join("");
  const gridLines = [0.25, 0.5, 0.75].map((p) => { const y = padT + (h - padT - padB) * p; return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#eef1f7" stroke-width="1" stroke-dasharray="3,3"></line>`; }).join("");

  return `
    <svg class="fuel-monthly-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
      <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
      ${gridLines}
      <path class="fuel-monthly-line diesel" d="${pathFor(qty1)}"></path>
      <path class="fuel-monthly-line petrol" d="${pathFor(qty2)}"></path>
      ${pointsFor(qty1, cost1, "diesel", labels.a)}
      ${pointsFor(qty2, cost2, "petrol", labels.b)}
      ${axisLabels}
    </svg>`;
}

function renderLocationPieChart_(insideQty, outsideQty, insideCost, outsideCost, o) {
  o = Object.assign({ bodyId: "fuelLocationBody", a: "In Side", b: "Out Side", unit: "LTR", unitText: " Ltr", dec: 2 }, o || {});
  const body = document.getElementById(o.bodyId); if (!body) return;
  const total = insideQty + outsideQty; const r = 32; const circumference = 2 * Math.PI * r;
  const insidePct = total > 0 ? insideQty / total : 0; const insideLen = circumference * insidePct; const outsideLen = circumference - insideLen;
  const fmtQty = (v) => Number(v).toLocaleString("en-US", { minimumFractionDigits: o.dec, maximumFractionDigits: o.dec });
  const fmtCost = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });

  body.innerHTML = `
    <svg class="fuel-location-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="#eef1f7" stroke-width="14"/>
      ${total > 0 ? `
        <circle class="slice" cx="50" cy="50" r="${r}" fill="none" stroke="#1F3556" stroke-width="14" stroke-dasharray="${insideLen} ${circumference - insideLen}" stroke-dashoffset="0" transform="rotate(-90 50 50)"><title>${o.a}: ${fmtQty(insideQty)}${o.unitText} / Rs.${fmtCost(insideCost)}</title></circle>
        <circle class="slice" cx="50" cy="50" r="${r}" fill="none" stroke="#A67C37" stroke-width="14" stroke-dasharray="${outsideLen} ${insideLen}" stroke-dashoffset="${-insideLen}" transform="rotate(-90 50 50)"><title>${o.b}: ${fmtQty(outsideQty)}${o.unitText} / Rs.${fmtCost(outsideCost)}</title></circle>` : ""}
      <text x="50" y="48" text-anchor="middle" class="pie-center-value">${Math.round(total)}</text>
      <text x="50" y="58" text-anchor="middle" class="pie-center-label">${o.unit}</text>
    </svg>
    <div class="fuel-location-legend"><span class="legend-chip"><span class="swatch" style="background:#1F3556"></span>${o.a}</span><span class="legend-chip"><span class="swatch" style="background:#A67C37"></span>${o.b}</span></div>
  `;
}



// ---- Service & Maintenance overview: cards + charts (same look as Fuel / Lubricant) ----
const MAINT_OVERVIEW_CFG_ = {
  serviceRecords: {
    sheet: "Maintenance", noun: "Services", icon: "⚙️",
    cardA: "🔧 Normal Service", cardB: "🛠️ Full Service",
    isA: (r) => String(r.ServiceType || "").toLowerCase().trim() === "normal service",
    isB: (r) => /full|half/i.test(String(r.ServiceType || "")),
    monthlyTitle: "Monthly Services — Count", pieTitle: "Service Type (Cost Share)"
  },
  repairParts: {
    sheet: "Repair", noun: "Repairs", icon: "🔨",
    cardA: "🔩 Mechanical Repairs", cardB: "⚡ Electrical / Body / Other",
    isA: (r) => /engine|brake|suspension|ac system/i.test(String(r.RepairArea || "")),
    isB: (r) => !/engine|brake|suspension|ac system/i.test(String(r.RepairArea || "")),
    monthlyTitle: "Monthly Repairs — Count", pieTitle: "Repair Type (Cost Share)"
  }
};

async function renderMaintOverview(key) {
  const cfg = MAINT_OVERVIEW_CFG_[key]; if (!cfg) return;
  const container = document.getElementById("maintOverview-" + key); if (!container) return;
  if (!cache.Vehicles) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { cache.Vehicles = []; } }
  const rows = (cache[cfg.sheet] || []).filter((r) => r.VehicleID || r.Date || r.Cost);
  const vehicles = cache.Vehicles || [];
  const costOf = (r) => Number(r.Cost) || 0;
  const money = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });

  let aCnt = 0, aCost = 0, bCnt = 0, bCost = 0;
  rows.forEach((r) => {
    if (cfg.isA(r)) { aCnt++; aCost += costOf(r); } else if (cfg.isB(r)) { bCnt++; bCost += costOf(r); }
  });

  const categories = [
    { label: "Bikes", icon: "🏍️", types: ["cycle"] }, { label: "Light", icon: "🚗", types: ["car", "jeep", "cab", "suv"] },
    { label: "Vans & Bus", icon: "🚐", types: ["van", "bus"] }, { label: "Lorry", icon: "🚛", types: ["lorry", "truck"] },
    { label: "Land", icon: "🚜", types: ["tractor", "excavator", "jcb", "backhoe"] }
  ];
  const typeMap = {};
  vehicles.forEach((v) => { typeMap[String(v["Vehicle No"]).trim()] = (v.Type || "").toLowerCase().trim(); });
  const totals = categories.map((cat) => {
    let cnt = 0, cost = 0;
    rows.forEach((r) => { const t = typeMap[String(r.VehicleID || "").trim()] || ""; if (t && cat.types.some((x) => t.includes(x))) { cnt++; cost += costOf(r); } });
    return { ...cat, cnt, cost };
  });
  const maxCnt = Math.max(...totals.map((c) => c.cnt), 1);
  const barsHtml = totals.map((cat) => `
      <div class="fuel-type-col">
        <div class="fuel-type-tooltip"><div class="tip-title">${cat.icon} ${cat.label}</div><div class="tip-row"><span>Count:</span><span>${cat.cnt}</span></div><div class="tip-row"><span>Cost:</span><span>${formatNumber_(cat.cost)}</span></div></div>
        <div class="fuel-type-bar-wrap"><div class="fuel-type-bar" style="height: ${(cat.cnt / maxCnt) * 100}%;"></div></div>
        <div class="fuel-type-col-label">${cat.icon}</div>
      </div>`).join("");

  const yearsSet = new Set([new Date().getFullYear()]);
  rows.forEach((r) => { if (r.Date) { const y = new Date(r.Date).getFullYear(); if (!isNaN(y)) yearsSet.add(y); } });
  const years = Array.from(yearsSet).sort((a, b) => b - a);
  const yearOptions = years.map((y, i) => `<option value="${y}" ${i === 0 ? "selected" : ""}>${y}</option>`).join("");
  const selId = "maintYear-" + key, bodyId = "maintMonthlyBody-" + key, pieId = "maintPieBody-" + key;

  container.innerHTML = `
    <div class="fuel-cards">
      <div class="fuel-card diesel"><div class="fuel-card-title">${cfg.cardA}</div><div class="fuel-card-qty">${aCnt} ${cfg.noun}</div><div class="fuel-card-cost">Rs. ${money(aCost)}</div></div>
      <div class="fuel-card petrol"><div class="fuel-card-title">${cfg.cardB}</div><div class="fuel-card-qty">${bCnt} ${cfg.noun}</div><div class="fuel-card-cost">Rs. ${money(bCost)}</div></div>
    </div>
    <div class="fuel-chart-container"><div class="fuel-chart-title">By Vehicle Type</div><div class="fuel-chart-body"><div class="fuel-type-bars">${barsHtml}</div></div></div>
    <div class="fuel-monthly-container">
      <div class="fuel-monthly-head"><div class="fuel-monthly-title">${cfg.monthlyTitle}</div><select id="${selId}">${yearOptions}</select></div>
      <div class="fuel-monthly-body" id="${bodyId}"></div>
      <div class="fuel-monthly-legend"><span><span class="swatch" style="background:#1F3556"></span>${cfg.cardA.replace(/^\S+\s/, "")}</span><span><span class="swatch" style="background:#A67C37"></span>${cfg.cardB.replace(/^\S+\s/, "")}</span></div>
    </div>
    <div class="fuel-location-container"><div class="fuel-location-title">${cfg.pieTitle}</div><div class="fuel-location-body" id="${pieId}"></div></div>
  `;

  renderLocationPieChart_(aCost, bCost, aCnt, bCnt, { bodyId: pieId, a: cfg.cardA.replace(/^\S+\s/, ""), b: cfg.cardB.replace(/^\S+\s/, ""), unit: "COST", unitText: "", dec: 0 });

  const sel = document.getElementById(selId);
  const draw = () => {
    const year = Number(sel.value), body = document.getElementById(bodyId); if (!body) return;
    const ac = new Array(12).fill(0), bc = new Array(12).fill(0), acost = new Array(12).fill(0), bcost = new Array(12).fill(0);
    rows.forEach((r) => {
      if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; const m = dt.getMonth();
      if (cfg.isA(r)) { ac[m]++; acost[m] += costOf(r); } else if (cfg.isB(r)) { bc[m]++; bcost[m] += costOf(r); }
    });
    body.innerHTML = dualLineChartSvg_(ac, bc, acost, bcost, { a: cfg.cardA.replace(/^\S+\s/, ""), b: cfg.cardB.replace(/^\S+\s/, ""), unit: "", qtyLabel: "Count", dec: 0 });
    body.querySelectorAll(".fuel-monthly-point-group").forEach((g) => {
      const tip = g.querySelector(".fuel-monthly-point-tooltip"); if (!tip) return;
      g.addEventListener("mouseenter", () => tip.setAttribute("opacity", "1"));
      g.addEventListener("mouseleave", () => tip.setAttribute("opacity", "0"));
    });
  };
  sel?.addEventListener("change", draw); draw();
}
