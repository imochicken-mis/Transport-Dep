// ===================================================================
// KPI FORMULA POP-UP — "ƒx" button on every KPI card (left of the on/off switch).
// Shows the formula and the real numbers behind the value for the Year / Month chosen on the dashboard.
// The numbers are worked out the same way as on the card.
// ===================================================================

// what each side of a built-in formula counts, in plain words
const KPI_FX_NOTES_ = {
  kpi1: ["Trip Information records of the month (emergency trips are not counted).", "Vehicle bookings whose From Date is in the month."],
  kpi2: ["Trip Information records of the month (emergency trips are not counted).", "Different drivers who appear in the month's trips."],
  kpi3: ["Total Trip (Km) of P-Transport vehicles in the month.", "Fuel litres logged for P-Transport vehicles in the month."],
  kpi4: ["Bookings of the month with status Approved.", "All bookings of the month."],
  kpi5: ["Fuel cost logged in the month.", "Total Trip (Km) recorded in the month."],
  kpi6: ["Jobs (any job type) completed on or before their Vehicle Return Date.", "Jobs whose Vehicle Return Date falls in the month and has arrived."],
  kpi7: ["Hours from start to completion, added up for the completed repair jobs.", "Repair job cards completed in the month."],
  kpi8: ["Vehicles repaired again in the same Repair Area within 30 days.", "Vehicles that had a repair in the month."],
  kpi9: ["Job cards of the month with status Completed.", "All job cards of the month."],
  kpi10: ["Automobile Dep attendance marked Present.", "All Automobile Dep attendance marked."],
};

// the three KPIs that are not in the KPI Builder engine
function kpiFxBasic_(id, year, month, day) {
  const inMonth = (s) => { if (!s) return false; const d = new Date(s); return d.getFullYear() === year && d.getMonth() === month && (!day || d.getDate() === day); };
  const trips = (cache.TripInfo || []).filter((t) => inMonth(t.Date));
  const done = trips.filter(kpiNotEmergency_).length;
  let meta;
  if (id === "kpi1") meta = { name: "Trips Completion Rate", aName: "Completed Trips", bName: "Scheduled Trips", op: "ratio100", std: 95, unit: "%",
    a: done, b: (cache.Bookings || []).filter((b) => inMonth(b["From Date"])).length };
  else if (id === "kpi2") meta = { name: "Trips per Driver", aName: "Total Trips", bName: "Total Drivers", op: "ratio", std: 5, unit: "Trips", round: true,
    a: done, b: new Set(trips.map((t) => t["Driver Name"]).filter(Boolean)).size };
  else if (id === "kpi3") {
    const own = (cache.Vehicles || []).filter((v) => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map((v) => String(v["Vehicle No"]).trim().toUpperCase());
    const mine = (v) => own.includes(String(v || "").trim().toUpperCase());
    meta = { name: "Fuel Efficiency (P-Transport)", aName: "Total Km Travelled", bName: "Total Litres of Fuel", op: "ratio", std: 10, unit: "Km/L",
      a: trips.filter((t) => mine(t["Vehicle Number"])).reduce((s, t) => s + (Number(t["Total Trip (Km)"]) || 0), 0),
      b: (cache.FuelLogs || []).filter((f) => inMonth(f.Date) && mine(f.VehicleID)).reduce((s, f) => s + (Number(f.Liters) || 0), 0) };
  } else return null;
  meta.hasData = meta.b > 0;
  meta.value = meta.hasData ? (meta.a / meta.b) * (meta.op === "ratio100" ? 100 : 1) : 0;
  meta.status = !meta.hasData ? "No Data" : (meta.value >= meta.std ? "Achieved" : "Not Achieved");
  meta.no = "KPI 0" + id.slice(3); meta.formula = meta.op === "ratio100" ? `(${meta.aName} ÷ ${meta.bName}) × 100` : `${meta.aName} ÷ ${meta.bName}`;
  meta.notes = KPI_FX_NOTES_[id];
  return meta;
}

function kpiFxInfo_(id, year, month) {
  const d = kpiDefById_(id);
  if (!d) return kpiFxBasic_(id, year, month);
  const r = kpiEvalDef_(d, { year, month }), two = !!d.formula.b;
  return { no: kpiShownNo_(d), name: d.name, aName: kpiShortName_(d, "a"), bName: two ? kpiShortName_(d, "b") : "", op: d.formula.op,
    a: r.a, b: r.b, value: r.value, hasData: r.hasData, std: d.standard, unit: d.unit, lower: d.dir === "lower", status: kpiStatusOf_(d, r),
    formula: kpiFormulaText_(d).replace(/^=\s*/, ""),
    notes: KPI_FX_NOTES_[id] || [kpiMetricText_(d.formula.a), two ? kpiMetricText_(d.formula.b) : ""] };
}

function openKpiFormula_(id) {
  const year = Number(document.getElementById("kpiFilterYear")?.value || new Date().getFullYear());
  const month = Number(document.getElementById("kpiFilterMonth")?.value ?? new Date().getMonth());
  const k = kpiFxInfo_(id, year, month); if (!k) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const unit = String(k.unit || "").trim(), withUnit = (n) => (unit === "%" ? `${n}%` : (unit ? `${n} ${unit}` : n));
  const sign = { ratio100: "÷", ratio: "÷", diff: "−", sum: "+" }[k.op];
  const shown = k.round ? String(Math.round(k.value)) : k.value.toFixed(2);
  const equals = k.round && !Number.isInteger(k.value) ? "≈" : "=";
  const calc = !k.hasData ? "" : (sign ? `${num(k.a)} ${sign} ${num(k.b)}${k.op === "ratio100" ? " × 100" : ""} ${equals} ` : "= ") + `<b>${esc(withUnit(shown))}</b>`;
  const part = (name, value, note) => (name ? `<div class="kpi-fx-part"><div><b>${esc(name)}</b><small>${esc(note)}</small></div><span>${num(value)}</span></div>` : "");
  const period = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  closeKpiFormula_();
  const box = document.createElement("div");
  box.id = "kpiFxBackdrop";
  box.innerHTML = `<div class="kpi-fx-window" role="dialog" aria-modal="true" aria-label="KPI formula">
    <div class="kpi-fx-head"><div><small>${esc(k.no)} · ${period}</small><h3>${esc(k.name)}</h3></div><button type="button" class="kpi-fx-close" title="Close">×</button></div>
    <div class="kpi-fx-formula"><small>Formula</small><div>${esc(k.formula)}</div></div>
    ${part(k.aName, k.a, k.notes[0])}${part(k.bName, k.b, k.notes[1])}
    <div class="kpi-fx-calc"><small>Calculation</small><div>${calc || "No data for this month yet."}</div></div>
    <div class="kpi-fx-foot"><span>Standard: <b>${k.lower ? "≤" : "≥"} ${esc(withUnit(k.std))}</b></span>
      <span class="kpi-fx-status ${k.status === "Achieved" ? "ok" : (k.status === "Not Achieved" ? "bad" : "")}">${esc(k.status)}</span></div>
  </div>`;
  box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".kpi-fx-close")) closeKpiFormula_(); });
  document.body.appendChild(box);
  box.querySelector(".kpi-fx-close").focus();
}
function closeKpiFormula_() { document.getElementById("kpiFxBackdrop")?.remove(); }

// put the button on every card, including cards added or redrawn later
function addKpiFormulaButtons_() {
  document.querySelectorAll("#kpiCardsContainer .kpi-card-pro .kpi-top-row").forEach((row) => {
    if (row.querySelector(".kpi-fx-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "kpi-fx-btn"; btn.textContent = "ƒx"; btn.title = "How is this value calculated?";
    row.insertBefore(btn, row.querySelector(".kpi-toggle"));
  });
}
const kpiFxGrid_ = document.getElementById("kpiCardsContainer");
if (kpiFxGrid_) { new MutationObserver(addKpiFormulaButtons_).observe(kpiFxGrid_, { childList: true, subtree: true }); addKpiFormulaButtons_(); }

// capture phase: the button must not also open the card's detail page
document.addEventListener("click", (e) => {
  const btn = e.target.closest && e.target.closest(".kpi-fx-btn"); if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  const id = (btn.closest(".kpi-card-pro")?.querySelector(".kpi-value-pro")?.id || "").replace("-value", "");
  if (id) openKpiFormula_(id);
}, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeKpiFormula_(); });
