// ===================================================================
// VEHICLE COST REPORT — one vehicle, a date range, every cost by category, with a PDF download
// ===================================================================
const crJoin_ = (...parts) => parts.map((p) => String(p ?? "").trim()).filter((p) => p && p !== "-").join(" · ");
const crQty_ = (v, unit) => (Number(v) ? `${v} ${unit}` : "");

// dept = the sidebar group the data belongs to (a department user sees only their own department's costs)
const CR_CATS_ = [
  { key: "fuel", label: "Fuel", icon: "⛽", color: "#2563eb", dept: "Transport", sheet: "FuelLogs",
    desc: (r) => crJoin_(r.Fueltype, r.Fuelcategory, crQty_(r.Liters, "L"), r.Location) },
  { key: "service", label: "Service", icon: "⚙️", color: "#0d9488", dept: "Automobile", sheet: "Maintenance",
    desc: (r) => crJoin_(r.ServiceType, r.JobCardNo) },
  { key: "repair", label: "Repair", icon: "🔨", color: "#d97706", dept: "Automobile", sheet: "Repair",
    desc: (r) => crJoin_(r.RepairArea, r.Repair, r.JobCardNo) },
  { key: "lubricant", label: "Lubricant", icon: "🛢️", color: "#7c3aed", dept: "Automobile", sheet: "Lubricant",
    desc: (r) => crJoin_(r.Category, r.Model, crQty_(r.Quantity, "L"), r.JobCardNo) },
  { key: "tyre", label: "Tyre", icon: "🛞", color: "#475569", dept: "Automobile", sheet: "Tyre",
    desc: (r) => crJoin_(r.Brand, r.Size, r.Position, crQty_(r.Quantity, "nos"), r.JobCardNo) },
  { key: "battery", label: "Battery", icon: "🔋", color: "#65a30d", dept: "Automobile", sheet: "Battery",
    desc: (r) => crJoin_(r.Brand, r.Model, crQty_(r.Quantity, "nos"), r.JobCardNo) },
  // Service / Repair jobs are already in the two categories above; Inspection / Other jobs are only on the job card
  { key: "otherjobs", label: "Other Workshop Jobs", icon: "🧰", color: "#0891b2", dept: "Automobile", sheet: "JobCards",
    vehicle: "Vehicle No", date: "Complete Date", cost: "Final Cost",
    filter: (r) => r.Status === "Completed" && !["Service", "Repair"].includes(String(r["Job Type"] || "").trim()),
    desc: (r) => crJoin_(r["Job Type"], r.Description, r.ID) },
  { key: "license", label: "License", icon: "📄", color: "#db2777", dept: "Transport", sheet: "License", date: "FromDate",
    desc: (r) => crJoin_(["License", "Emission", "Fitness"].filter((k) => r[k] && !/^(false|no)$/i.test(String(r[k]))).join(", "), r.ToDate ? `valid to ${String(r.ToDate).slice(0, 10)}` : "") },
  { key: "insurance", label: "Insurance", icon: "🛡️", color: "#4f46e5", dept: "Transport", sheet: "Insurance", date: "FromDate",
    desc: (r) => crJoin_(r.InsuranceCompany, r.Type, r.PolicyNo) },
  { key: "accident", label: "Accident Damage", icon: "⚠️", color: "#dc2626", dept: "Transport", sheet: "Accident", date: "AccidentDate", cost: "DamageCost",
    desc: (r) => crJoin_(r.AccidentType, r.AccidentLocation, r.Severity) },
];

const crState_ = { vehicle: null, noMatch: "", preset: "year", from: "", to: "", off: new Set(), focus: "", failed: [], loadedAt: 0, loading: false };

const crEsc_ = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const crNorm_ = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const crDay_ = (d) => d.toLocaleDateString("sv-SE");                    // local yyyy-mm-dd
const crMoney_ = (n) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const crNum_ = (v) => Number(String(v ?? "").replace(/[,\s]/g, "")) || 0;
const crCats_ = () => CR_CATS_.filter((c) => deptShows_(c.dept));

function crPresetRange_(preset) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = crDay_(now);
  if (preset === "month") return [crDay_(new Date(y, m, 1)), today];
  if (preset === "last") return [crDay_(new Date(y, m - 1, 1)), crDay_(new Date(y, m, 0))];
  if (preset === "3m") return [crDay_(new Date(y, m - 2, 1)), today];
  if (preset === "all") return ["", today];                             // "" = from the first record
  return [`${y}-01-01`, today];
}

// ---------- data ----------
async function crLoad_(force) {
  if (crState_.loading || (!force && Date.now() - crState_.loadedAt < 60000)) return;
  crState_.loading = true; crRender_();
  const sheets = [...new Set(["Vehicles", ...crCats_().map((c) => c.sheet)])], failed = [];
  await Promise.all(sheets.map(async (s) => {
    try { const rows = await Api.list(s); if (!Array.isArray(rows)) throw new Error("bad response"); cache[s] = rows; }
    catch (e) { failed.push(s); }
  }));
  Object.assign(crState_, { failed, loading: false, loadedAt: failed.length ? 0 : Date.now() });
  crFillVehicleList_();
  if (crState_.vehicle) crState_.vehicle = (cache.Vehicles || []).find((v) => crNorm_(v["Vehicle No"]) === crNorm_(crState_.vehicle["Vehicle No"])) || crState_.vehicle;
  crRender_();
}

// every costed record of the chosen vehicle inside the date range, newest first
function crRows_() {
  const veh = crNorm_(crState_.vehicle?.["Vehicle No"]), rows = []; let noCost = 0;
  if (!veh) return { rows, noCost };
  crCats_().forEach((cat) => (cache[cat.sheet] || []).forEach((r) => {
    if (crNorm_(r[cat.vehicle || "VehicleID"]) !== veh || (cat.filter && !cat.filter(r))) return;
    const date = String(r[cat.date || "Date"] || "").slice(0, 10);
    if (!date || (crState_.from && date < crState_.from) || (crState_.to && date > crState_.to)) return;
    const amount = crNum_(r[cat.cost || "Cost"]);
    if (!amount) { noCost++; return; }
    rows.push({ cat, date, amount, desc: cat.desc(r) });
  }));
  rows.sort((a, b) => b.date.localeCompare(a.date) || a.cat.label.localeCompare(b.cat.label));
  return { rows, noCost };
}

function crSummary_() {
  const { rows, noCost } = crRows_();
  const cats = crCats_().map((c) => {
    const mine = rows.filter((r) => r.cat.key === c.key);
    return { cat: c, count: mine.length, amount: mine.reduce((s, r) => s + r.amount, 0), on: !crState_.off.has(c.key) };
  });
  const used = rows.filter((r) => !crState_.off.has(r.cat.key));
  const total = used.reduce((s, r) => s + r.amount, 0);
  const from = crState_.from || (rows.length ? rows[rows.length - 1].date : crState_.to);
  const months = Math.max(1, (Number(crState_.to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(crState_.to.slice(5, 7)) - Number(from.slice(5, 7)) + 1);
  const top = cats.filter((c) => c.on && c.amount).sort((a, b) => b.amount - a.amount)[0];
  return { rows, used, cats, total, noCost, from, months, top };
}

// ---------- screen ----------
function crShell_() {
  const view = document.getElementById("view-costReport");
  if (view.dataset.ready) return;
  view.dataset.ready = "1";
  [crState_.from, crState_.to] = crPresetRange_(crState_.preset);
  view.innerHTML = `
    <div class="cr-head">
      <div><h1>Vehicle Cost Report</h1><p class="sub">Every cost of one vehicle for the period you choose, category by category.</p></div>
      <div class="cr-head-actions">
        <button type="button" class="cr-btn cr-ghost" id="crRefresh">↻ Refresh</button>
        <button type="button" class="cr-btn cr-primary" id="crPdf" disabled>⬇ Download PDF</button>
      </div>
    </div>
    <div class="cr-filters">
      <label class="cr-field cr-veh"><span>Vehicle No</span>
        <input type="search" id="crVehicle" list="crVehList" placeholder="Type a vehicle number…" autocomplete="off"><datalist id="crVehList"></datalist></label>
      <label class="cr-field"><span>From</span><input type="date" id="crFrom" value="${crState_.from}"></label>
      <label class="cr-field"><span>To</span><input type="date" id="crTo" value="${crState_.to}"></label>
      <div class="cr-presets" id="crPresets">
        ${[["month", "This month"], ["last", "Last month"], ["3m", "3 months"], ["year", "This year"], ["all", "All time"]]
          .map(([k, l]) => `<button type="button" data-preset="${k}" class="${k === crState_.preset ? "active" : ""}">${l}</button>`).join("")}
      </div>
    </div>
    <div id="crBody"></div>`;

  const $ = (id) => document.getElementById(id);
  $("crVehicle").addEventListener("input", () => crPickVehicle_(false));
  $("crVehicle").addEventListener("change", () => crPickVehicle_(true));
  $("crRefresh").addEventListener("click", () => crLoad_(true));
  $("crPdf").addEventListener("click", crDownloadPdf_);
  ["crFrom", "crTo"].forEach((id) => $(id).addEventListener("change", () => {
    crState_.from = $("crFrom").value; crState_.to = $("crTo").value || crDay_(new Date()); crState_.preset = "";
    crMarkPreset_(); crRender_();
  }));
  $("crPresets").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-preset]"); if (!b) return;
    crState_.preset = b.dataset.preset; [crState_.from, crState_.to] = crPresetRange_(crState_.preset);
    $("crFrom").value = crState_.from; $("crTo").value = crState_.to;
    crMarkPreset_(); crRender_();
  });
  $("crBody").addEventListener("click", (e) => {
    const check = e.target.closest("input[data-include]");
    if (check) { crState_.off[check.checked ? "delete" : "add"](check.dataset.include); crRender_(); return; }
    if (e.target.closest(".cr-include")) return;                        // the label around the tick box
    const tile = e.target.closest("[data-focus]");
    if (tile) { crState_.focus = crState_.focus === tile.dataset.focus ? "" : tile.dataset.focus; crRender_(); }
  });
}

function crMarkPreset_() {
  document.querySelectorAll("#crPresets button").forEach((b) => b.classList.toggle("active", b.dataset.preset === crState_.preset));
}

function crFillVehicleList_() {
  const list = document.getElementById("crVehList"); if (!list) return;
  list.innerHTML = (cache.Vehicles || []).filter((v) => v["Vehicle No"])
    .map((v) => `<option value="${crEsc_(v["Vehicle No"])}">${crEsc_(crJoin_(v.Make, v.Model, v.Type))}</option>`).join("");
}

// exact number, or the only vehicle that contains what was typed (4+ characters while typing)
function crPickVehicle_(done) {
  const input = document.getElementById("crVehicle"), typed = crNorm_(input.value), all = cache.Vehicles || [];
  let hit = typed ? all.find((v) => crNorm_(v["Vehicle No"]) === typed) : null;
  if (!hit && typed && (done || typed.length >= 4)) {
    const near = all.filter((v) => crNorm_(v["Vehicle No"]).includes(typed));
    if (near.length === 1) { hit = near[0]; if (done) input.value = hit["Vehicle No"]; }
  }
  if (!hit && !done && typed) return;                                   // still typing
  const noMatch = !hit && typed ? input.value.trim() : "";
  if ((hit || null) === crState_.vehicle && noMatch === crState_.noMatch) return;
  Object.assign(crState_, { vehicle: hit || null, noMatch, focus: "" }); crRender_();
}

function crDonut_(cats, total) {
  let start = 0;
  const arcs = cats.filter((c) => c.on && c.amount).map((c) => {
    const share = (c.amount / total) * 100;
    const arc = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${c.cat.color}" stroke-width="5" stroke-dasharray="${share} ${100 - share}" stroke-dashoffset="${25 - start}"><title>${crEsc_(c.cat.label)} ${share.toFixed(1)}%</title></circle>`;
    start += share; return arc;
  }).join("");
  return `<svg viewBox="0 0 42 42" class="cr-donut" role="img" aria-label="Cost share by category"><circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--line)" stroke-width="5"/>${arcs}</svg>`;
}

function crRender_() {
  const body = document.getElementById("crBody"); if (!body) return;
  const pdf = document.getElementById("crPdf"); pdf.disabled = true;
  const warn = crState_.failed.length ? `<div class="cr-warn">⚠️ Couldn't load: <b>${crEsc_(crState_.failed.join(", "))}</b>. Costs from there are missing — press Refresh, or ask the admin for access.</div>` : "";

  if (crState_.loading) { body.innerHTML = `<div class="cr-empty"><div class="cr-empty-icon">⏳</div><p>Loading cost records…</p></div>`; return; }
  if (!crState_.vehicle) {
    body.innerHTML = `${warn}<div class="cr-empty"><div class="cr-empty-icon">🚗</div>${crState_.noMatch
      ? `<h3>No single vehicle matches "${crEsc_(crState_.noMatch)}"</h3><p>Type more of the number, or pick it from the suggestions.</p>`
      : `<h3>Choose a vehicle</h3><p>Type a vehicle number above to see what it has cost.</p>`}</div>`;
    return;
  }
  if (crState_.from && crState_.from > crState_.to) { body.innerHTML = `${warn}<div class="cr-empty"><p>The From date is after the To date.</p></div>`; return; }

  const s = crSummary_(), v = crState_.vehicle;
  pdf.disabled = !s.used.length;
  const share = (c) => (c.on && s.total ? (c.amount / s.total) * 100 : 0);
  const shown = crState_.focus ? s.rows.filter((r) => r.cat.key === crState_.focus) : s.used;
  const focusCat = crCats_().find((c) => c.key === crState_.focus);

  body.innerHTML = `${warn}
    <div class="cr-hero">
      <div class="cr-hero-veh">
        <span class="cr-plate">${crEsc_(v["Vehicle No"])}</span>
        <p>${crEsc_(crJoin_(v.Make, v.Model, v.Type, v.Department) || "Vehicle")}</p>
        <p class="cr-period">${crEsc_(s.from)} → ${crEsc_(crState_.to)}</p>
      </div>
      <div class="cr-hero-total"><span>Total cost</span><b><small>LKR</small> ${crMoney_(s.total)}</b></div>
      <div class="cr-hero-stats">
        <div><span>Records</span><b>${s.used.length}</b></div>
        <div><span>Average / month</span><b>${crMoney_(s.total / s.months)}</b></div>
        <div><span>Highest</span><b>${s.top ? crEsc_(s.top.cat.label) : "—"}</b></div>
      </div>
    </div>
    <div class="cr-grid">
      <div class="cr-card cr-chart">
        <h3>Cost share</h3>
        <div class="cr-donut-wrap">${crDonut_(s.cats, s.total || 1)}<div class="cr-donut-mid"><b>${s.cats.filter((c) => c.on && c.amount).length}</b><span>categories</span></div></div>
      </div>
      <div class="cr-tiles">
        ${s.cats.map((c) => `
          <div class="cr-tile${c.amount ? "" : " cr-zero"}${c.on ? "" : " cr-off"}${crState_.focus === c.cat.key ? " cr-focus" : ""}" data-focus="${c.cat.key}" style="--c:${c.cat.color}">
            <div class="cr-tile-top"><span class="cr-ico">${c.cat.icon}</span><span class="cr-name">${c.cat.label}</span>
              <label class="cr-include" title="Include in the total"><input type="checkbox" data-include="${c.cat.key}" ${c.on ? "checked" : ""}></label></div>
            <b>${crMoney_(c.amount)}</b>
            <div class="cr-bar"><i style="width:${share(c)}%"></i></div>
            <small>${c.count} record${c.count === 1 ? "" : "s"} · ${c.on ? share(c).toFixed(1) + "%" : "not in total"}</small>
          </div>`).join("")}
      </div>
    </div>
    <div class="cr-card">
      <div class="cr-table-head"><h3>${focusCat ? crEsc_(focusCat.label) + " records" : "All cost records"}</h3>
        ${focusCat ? `<button type="button" class="cr-chip" data-focus="${focusCat.key}">Show all ✕</button>` : ""}
        ${s.noCost ? `<span class="cr-note">${s.noCost} record${s.noCost === 1 ? " has" : "s have"} no cost entered</span>` : ""}</div>
      <div class="cr-table-wrap"><table class="cr-table">
        <thead><tr><th>Date</th><th>Category</th><th>Details</th><th class="cr-num">Cost (LKR)</th></tr></thead>
        <tbody>${shown.map((r) => `<tr><td>${crEsc_(r.date)}</td><td><span class="cr-tag" style="--c:${r.cat.color}">${r.cat.label}</span></td><td>${crEsc_(r.desc || "—")}</td><td class="cr-num">${crMoney_(r.amount)}</td></tr>`).join("")
          || `<tr><td colspan="4" class="cr-none">No cost records in this period.</td></tr>`}</tbody>
        ${shown.length ? `<tfoot><tr><td colspan="3">Total</td><td class="cr-num">${crMoney_(shown.reduce((t, r) => t + r.amount, 0))}</td></tr></tfoot>` : ""}
      </table></div>
    </div>`;
}

function openCostReport_() {
  crShell_();
  crRender_();
  crLoad_(false);
}
