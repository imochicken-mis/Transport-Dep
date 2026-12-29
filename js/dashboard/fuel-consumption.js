// ===================================================================
// FUEL CONSUMPTION RANKING (Overall Analysis, right of the Fuel Analysis chart)
//   Diesel Vehicles | Petrol Vehicles  ×  Top 10 Best (highest km/L) | Top 10 Bad (lowest km/L)
//   km/L of a vehicle = (last odometer − first odometer) ÷ litres filled after the first fill — all taken from the Fuel
//   records of the Year / Month chosen in the Fuel Analysis filters.
//   Click a vehicle → history drawer opens on the left (details, costs, service / repair / lubricant / fuel history).
// ===================================================================
const fcNum_ = (v) => { const n = Number(String(v ?? "").replace(/,/g, "")); return isNaN(n) ? 0 : n; };
const fcD_ = (v) => String(v || "").slice(0, 10);
const fcEsc_ = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const fcKey_ = (s) => String(s || "").trim().toUpperCase();
let fcRank_ = { Diesel: { best: [], bad: [] }, Petrol: { best: [], bad: [] } }, fcFilter_ = { year: 0, month: "All" };

function fcConsumption_(year, monthVal) {
  const isAll = monthVal === "All", mi = Number(monthVal), groups = {};
  (cache.FuelLogs || []).forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date); if (isNaN(dt) || dt.getFullYear() !== year || (!isAll && dt.getMonth() !== mi)) return;
    const ft = String(r.Fueltype || "").trim(); if (ft !== "Diesel" && ft !== "Petrol") return;
    const odo = fcNum_(r.Odometer), ltr = fcNum_(r.Liters); if (!(odo > 0) || !(ltr > 0)) return;
    const k = fcKey_(r.VehicleID) + "|" + ft; (groups[k] = groups[k] || { id: String(r.VehicleID).trim(), ft, rows: [] }).rows.push({ odo, ltr, cost: fcNum_(r.Cost) });
  });
  const out = { Diesel: [], Petrol: [] };
  Object.values(groups).forEach((g) => {
    if (g.rows.length < 2) return;
    g.rows.sort((a, b) => a.odo - b.odo);
    const km = g.rows[g.rows.length - 1].odo - g.rows[0].odo, ltr = g.rows.slice(1).reduce((s, r) => s + r.ltr, 0);
    if (!(km > 0) || !(ltr > 0)) return;
    out[g.ft].push({ id: g.id, kmpl: km / ltr, km, ltr, cost: g.rows.reduce((s, r) => s + r.cost, 0) });
  });
  return out;
}

function fcColor_(kind, i) {                       // rank 1 = darkest … rank 10 = lightest
  const l = 28 + i * 5.4, hue = kind === "best" ? 142 : 0, sat = kind === "best" ? 62 : 74;
  return { bg: `hsl(${hue} ${sat}% ${l}%)`, fg: l < 56 ? "#fff" : "#1f2937" };
}

function renderFuelRank_(year, monthVal) {
  const box = document.getElementById("fuelRankBoard"); if (!box) return;
  fcFilter_ = { year, month: monthVal };
  const data = fcConsumption_(year, monthVal), vehicles = cache.Vehicles || [];
  ["Diesel", "Petrol"].forEach((t) => {
    const sorted = data[t].slice().sort((a, b) => b.kmpl - a.kmpl);
    fcRank_[t] = { best: sorted.slice(0, 10), bad: sorted.slice().reverse().slice(0, 10), count: sorted.length };
  });
  const cell = (t, kind, i) => {
    const e = fcRank_[t][kind][i]; if (!e) return `<div class="fc-card fc-empty"></div>`;
    const v = vehicles.find((x) => fcKey_(x["Vehicle No"]) === fcKey_(e.id)) || {}, c = fcColor_(kind, i);
    const model = [v.Make, v.Model].filter(Boolean).join(" ") || "—";
    return `<button type="button" class="fc-card" style="background:${c.bg};color:${c.fg}" title="${fcEsc_(e.id)} — ${e.kmpl.toFixed(2)} km/L · ${Math.round(e.km)} km · ${Math.round(e.ltr)} L" onclick="openVehicleHistory_('${fcEsc_(e.id).replace(/'/g, "\\'")}')">
      <span class="fc-l1"><b>${fcEsc_(e.id)}</b><i>${e.kmpl.toFixed(1)}</i></span><span class="fc-l2">${fcEsc_(model)}</span></button>`;
  };
  let rows = ""; for (let i = 0; i < 10; i++) rows += cell("Diesel", "best", i) + cell("Diesel", "bad", i) + cell("Petrol", "best", i) + cell("Petrol", "bad", i);
  box.innerHTML = `<div class="fc-grid">
      <div class="fc-title" style="grid-column:span 2">⛽ Diesel Vehicles</div><div class="fc-title" style="grid-column:span 2">⛽ Petrol Vehicles</div>
      ${["best", "bad", "best", "bad"].map((k) => `<div class="fc-sub ${k}">Top 10 ${k === "best" ? "Best" : "Bad"} Consumption</div>`).join("")}
      ${rows}</div><div class="fc-note">km/L from fuel records (${isAllMonths_(monthVal) ? year : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(monthVal)] + " " + year}) · needs 2+ fills with odometer</div>`;
}
const isAllMonths_ = (m) => m === "All" || m === undefined;

// ---------- history drawer (left side) ----------
function openVehicleHistory_(vehicleNo) {
  const key = fcKey_(vehicleNo), mine = (rows) => (rows || []).filter((r) => fcKey_(r.VehicleID) === key);
  const v = (cache.Vehicles || []).find((x) => fcKey_(x["Vehicle No"]) === key) || {};
  const year = fcFilter_.year || new Date().getFullYear();
  const inYear = (r, k = "Date") => r[k] && new Date(r[k]).getFullYear() === year;
  const byDate = (rows, k = "Date") => rows.slice().sort((a, b) => fcD_(b[k]).localeCompare(fcD_(a[k])));
  const fuel = mine(cache.FuelLogs), lube = mine(cache.Lubricant), svc = mine(cache.Maintenance), rep = mine(cache.Repair), lic = mine(cache.License), ins = mine(cache.Insurance);
  const sum = (rows) => rows.reduce((s, r) => s + fcNum_(r.Cost), 0), money = (n) => "Rs. " + Math.round(n).toLocaleString("en-US");

  // consumption (selected Fuel Analysis period) vs fleet average of the same fuel type
  const mine1 = ["Diesel", "Petrol"].map((t) => ({ t, e: fcConsumption_(year, fcFilter_.month)[t].find((x) => fcKey_(x.id) === key) })).find((x) => x.e);
  let consHtml = `<div class="vh-chip"><span>Fuel consumption</span><b>n/a</b><small>needs 2+ fills with odometer</small></div>`, advice = [];
  if (mine1) {
    const all = fcConsumption_(year, fcFilter_.month)[mine1.t], avg = all.reduce((s, x) => s + x.kmpl, 0) / all.length, diff = (mine1.e.kmpl / avg - 1) * 100;
    consHtml = `<div class="vh-chip"><span>Consumption (${mine1.t})</span><b>${mine1.e.kmpl.toFixed(2)} km/L</b><small>${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(0)}% vs ${mine1.t} average (${avg.toFixed(2)})</small></div>`;
    if (diff <= -20) advice.push(`⛽ Fuel consumption is ${Math.abs(diff).toFixed(0)}% worse than the ${mine1.t} average — check engine / tyres / driving.`);
    else if (diff >= 15) advice.push(`✅ Fuel consumption is better than the ${mine1.t} average.`);
  }
  const today = new Date(); today.setHours(0, 0, 0, 0); const sixM = new Date(today); sixM.setMonth(sixM.getMonth() - 6);
  const rep6 = rep.filter((r) => r.Date && new Date(r.Date) >= sixM).length;
  if (rep6 >= 3) advice.push(`🔨 ${rep6} repairs in the last 6 months — frequent breakdowns, consider a full check or replacement.`);
  const lastSvc = byDate(svc)[0]; if (lastSvc && lastSvc.NextDueDate && new Date(lastSvc.NextDueDate) < today) advice.push(`⚙️ Service overdue (was due ${fcD_(lastSvc.NextDueDate)}).`);
  [["License", lic], ["Insurance", ins]].forEach(([n, rows]) => { const l = rows.filter((r) => r.ToDate).sort((a, b) => fcD_(a.ToDate).localeCompare(fcD_(b.ToDate))).pop(); if (!l) return;
    const d = Math.round((new Date(l.ToDate) - today) / 86400000); if (d < 0) advice.push(`⛔ ${n} expired ${-d} day(s) ago.`); else if (d <= 30) advice.push(`⏰ ${n} expires in ${d} day(s).`); });
  if (!advice.length) advice.push("👍 No issues found from the records.");

  const costs = [["Fuel", sum(fuel.filter((r) => inYear(r)))], ["Lubricant", sum(lube.filter((r) => inYear(r)))], ["Service", sum(svc.filter((r) => inYear(r)))], ["Repair", sum(rep.filter((r) => inYear(r)))]];
  const table = (title, rows, cols, fmt) => `<div class="vh-sec"><h4>${title} <small>(${rows.length})</small></h4>${rows.length ? `<table class="vh-table"><thead><tr>${cols.map((c) => `<th>${c[0]}</th>`).join("")}</tr></thead><tbody>${rows.slice(0, 10).map((r) => `<tr>${cols.map((c) => `<td>${fmt(r, c[1])}</td>`).join("")}</tr>`).join("")}</tbody></table>` : `<p class="vh-none">No records</p>`}</div>`;
  const fm = (r, k) => k === "Rate" ? (fcNum_(r.Liters) > 0 ? (fcNum_(r.Cost) / fcNum_(r.Liters)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-") : k === "Cost" ? (r.Cost !== undefined && r.Cost !== "" ? fcNum_(r.Cost).toLocaleString("en-US") : "-") : fcEsc_(k.endsWith("Date") || k === "Date" ? fcD_(r[k]) : (r[k] ?? "-")) || "-";
  const info = [["Department", v.Department], ["User / Driver", v.Username], ["Position", v.UserPosition], ["Mobile", v.UserMobile], ["Type", v.Type], ["Fuel", v.FuelType], ["Location", v.Location], ["Book Owner", v.CurrentOwner]];

  let host = document.getElementById("vhDrawerHost");
  if (!host) { host = document.createElement("div"); host.id = "vhDrawerHost"; document.body.appendChild(host); }
  host.innerHTML = `<div class="vh-backdrop" onclick="closeVehicleHistory_()"></div>
    <aside class="vh-drawer"><div class="vh-head"><div><h3>🚗 ${fcEsc_(v["Vehicle No"] || vehicleNo)}</h3><p>${fcEsc_([v.Make, v.Model, v.Year].filter(Boolean).join(" ")) || "Vehicle history"}</p></div>
      <div style="display:flex;gap:8px;align-items:center;">${v.Status ? `<span class="vh-status">${fcEsc_(v.Status)}</span>` : ""}<button class="modal-close" onclick="closeVehicleHistory_()">✕</button></div></div>
      <div class="vh-body">
        <div class="vh-info">${info.map(([k, x]) => `<div><span>${k}</span><b>${fcEsc_(x || "-")}</b></div>`).join("")}</div>
        <div class="vh-sec"><h4>Decision hints</h4><ul class="vh-advice">${advice.map((a) => `<li>${a}</li>`).join("")}</ul></div>
        <div class="vh-chips">${consHtml}${costs.map(([n, c]) => `<div class="vh-chip"><span>${n} cost ${year}</span><b>${money(c)}</b></div>`).join("")}
          <div class="vh-chip vh-total"><span>Total cost ${year}</span><b>${money(costs.reduce((s, c) => s + c[1], 0))}</b></div></div>
        ${table("🔨 Repair history", byDate(rep), [["Date", "Date"], ["Area", "RepairArea"], ["Repair", "Repair"], ["Cost", "Cost"]], fm)}
        ${table("⚙️ Service history", byDate(svc), [["Date", "Date"], ["Type", "ServiceType"], ["Next Due", "NextDueDate"], ["Cost", "Cost"]], fm)}
        ${table("🛢️ Lubricant history", byDate(lube), [["Date", "Date"], ["Category", "Category"], ["Qty (L)", "Quantity"], ["Cost", "Cost"]], fm)}
        ${table("⛽ Recent fuel", byDate(fuel), [["Date", "Date"], ["Type", "Fueltype"], ["Ltr", "Liters"], ["Odometer", "Odometer"], ["Cost", "Cost"], ["Rate (Rs/L)", "Rate"]], fm)}
        ${typeof openVehicleReport_ === "function" ? `<button type="button" class="btn btn-primary" style="margin:10px 0 4px;" onclick="closeVehicleHistory_();openVehicleReport_('${fcEsc_(v["Vehicle No"] || vehicleNo).replace(/'/g, "\\'")}')">📄 Open full vehicle report</button>` : ""}
      </div></aside>`;
  requestAnimationFrame(() => host.classList.add("open"));
}
function closeVehicleHistory_() { const h = document.getElementById("vhDrawerHost"); if (!h) return; h.classList.remove("open"); setTimeout(() => { if (!h.classList.contains("open")) h.innerHTML = ""; }, 250); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeVehicleHistory_(); });
