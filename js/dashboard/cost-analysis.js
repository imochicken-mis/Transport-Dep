// ===================================================================
// COST CARD DEEP ANALYSIS (Overall Analysis)
//   Click a cost card → side drawer: Department-wise, Vehicle Type-wise, Location-wise breakdown + top vehicles.
//   Cards 01–03 (Fuel, Lubricant, Service) open from the RIGHT, cards 04–06 (Repair, License, Insurance) from the LEFT.
//   Follows the Year / Month filter of the cost chart. Same width as the Fuel vehicle-history drawer.
// ===================================================================
function openCostAnalysis_(idx) {
  const st = window.costCardsState_; if (!st || !st.cards[idx]) return;
  const c = st.cards[idx], vehicles = cache.Vehicles || [], key = (s) => String(s || "").trim().toUpperCase();
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const vmap = {}; vehicles.forEach((v) => { vmap[key(v["Vehicle No"])] = v; });
  const byDim = { dept: {}, type: {}, loc: {} }, byVeh = {};
  let total = 0, count = 0;
  (c.rows || []).forEach((r) => {
    if (!r[c.key]) return; const dt = new Date(r[c.key]);
    if (isNaN(dt) || dt.getFullYear() !== st.year || (!st.isAll && dt.getMonth() !== st.mIdx)) return;
    const amt = Number(r.Cost) || 0, vid = String(r.VehicleID || "").trim(), v = vmap[key(vid)] || {};
    total += amt; count++;
    const add = (map, name) => { const n = String(name || "").trim() || "Not specified"; const o = map[n] || (map[n] = { amt: 0, n: 0, veh: new Set() }); o.amt += amt; o.n++; o.veh.add(key(vid)); };
    add(byDim.dept, v.Department); add(byDim.type, v.Type); add(byDim.loc, v.Location);
    const o = byVeh[key(vid)] || (byVeh[key(vid)] = { id: vid, amt: 0, n: 0 }); o.amt += amt; o.n++;
  });
  const fmt = (n) => Math.round(n).toLocaleString("en-US"), vCount = Object.keys(byVeh).length;
  const section = (title, icon, map) => {
    const rows = Object.entries(map).sort((a, b) => b[1].amt - a[1].amt), max = rows.length ? rows[0][1].amt : 1;
    return `<div class="vh-sec"><h4>${icon} ${title} <small>(${rows.length})</small></h4>${rows.length ? rows.map(([n, o]) => {
      const pct = total > 0 ? (o.amt / total) * 100 : 0;
      return `<div class="ca-row"><div class="ca-top"><span class="ca-name" title="${esc(n)}">${esc(n)}</span><span class="ca-amt">LKR ${fmt(o.amt)} <i>${pct.toFixed(1)}%</i></span></div>
        <div class="ca-bar"><span style="width:${max > 0 ? (o.amt / max) * 100 : 0}%;background:${c.color}"></span></div><div class="ca-meta">${o.veh.size} vehicle${o.veh.size === 1 ? "" : "s"} · ${o.n} record${o.n === 1 ? "" : "s"}</div></div>`;
    }).join("") : `<p class="vh-none">No records</p>`}</div>`;
  };
  const top = Object.values(byVeh).sort((a, b) => b.amt - a.amt).slice(0, 10);
  const topHtml = top.length ? `<table class="vh-table"><thead><tr><th>#</th><th>Vehicle</th><th>Department</th><th>Type</th><th>Cost (LKR)</th></tr></thead><tbody>${top.map((t, i) => { const v = vmap[key(t.id)] || {};
    return `<tr style="cursor:pointer" onclick="closeCostAnalysis_();openVehicleHistory_('${esc(t.id).replace(/'/g, "\\'")}')"><td>${i + 1}</td><td><b>${esc(t.id)}</b></td><td>${esc(v.Department || "-")}</td><td>${esc(v.Type || "-")}</td><td>${fmt(t.amt)}</td></tr>`; }).join("")}</tbody></table>` : `<p class="vh-none">No records</p>`;

  let host = document.getElementById("costDrawerHost");
  if (!host) { host = document.createElement("div"); host.id = "costDrawerHost"; document.body.appendChild(host); document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCostAnalysis_(); }); }
  host.className = ""; host.innerHTML = `<div class="vh-backdrop" onclick="closeCostAnalysis_()"></div>
    <aside class="vh-drawer ${idx >= 3 ? "from-left" : ""}"><div class="vh-head" style="border-bottom:4px solid ${c.color};"><div><h3>${c.icon} ${c.label} — Deep Analysis</h3><p>${st.period}</p></div><button class="modal-close" onclick="closeCostAnalysis_()">✕</button></div>
      <div class="vh-body">
        <div class="vh-chips" style="margin-top:0;grid-template-columns:repeat(3,1fr);">
          <div class="vh-chip vh-total"><span>Total cost</span><b>LKR ${fmt(total)}</b></div>
          <div class="vh-chip"><span>Records</span><b>${count}</b></div>
          <div class="vh-chip"><span>Vehicles</span><b>${vCount}</b></div>
          <div class="vh-chip"><span>Avg per vehicle</span><b>${vCount ? fmt(total / vCount) : 0}</b></div>
          <div class="vh-chip"><span>Avg per record</span><b>${count ? fmt(total / count) : 0}</b></div>
          <div class="vh-chip"><span>Share of all costs</span><b>${st.grand > 0 ? (total / st.grand * 100).toFixed(1) : "0.0"}%</b></div></div>
        ${section("Department wise", "🏢", byDim.dept)}${section("Vehicle Type wise", "🚙", byDim.type)}${section("Location wise", "📍", byDim.loc)}
        <div class="vh-sec"><h4>🏆 Top 10 vehicles by cost</h4>${topHtml}</div></div></aside>`;
  requestAnimationFrame(() => host.classList.add("open"));
}
function closeCostAnalysis_() { const h = document.getElementById("costDrawerHost"); if (!h) return; h.classList.remove("open"); setTimeout(() => { if (!h.classList.contains("open")) h.innerHTML = ""; }, 250); }
