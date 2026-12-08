// ===================================================================
// KPI STATUS SHEET — toggle (Active / Inactive) + current-month value
// Sheet "KPI Status": KPI No | KPI Name | Value | Status
// ===================================================================
const KPI_STATUS_SHEET = "KPI Status";
const KPI_META_ = {
  kpi1: { no: "KPI 01", name: "Trips Completion Rate" },
  kpi2: { no: "KPI 02", name: "Trips per Driver" },
  kpi3: { no: "KPI 03", name: "Fuel Efficiency" },
};
let kpiStatusSyncing_ = false;

// Current-month value of every KPI (same formulas as the cards)
function kpiMonthValues_(year, month) {
  const isMatch = (s) => { if (!s) return false; const d = new Date(s); return d.getFullYear() === year && d.getMonth() === month; };
  const bookings = (cache.Bookings || []).filter(b => isMatch(b["From Date"]));
  const trips = (cache.TripInfo || []).filter(t => isMatch(t.Date));

  const kpi1 = bookings.length > 0 ? (trips.length / bookings.length) * 100 : 0;

  const drivers = new Set(trips.map(t => t["Driver Name"]).filter(Boolean)).size;
  const kpi2 = drivers > 0 ? trips.length / drivers : 0;

  const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
  let km = 0, fuel = 0;
  trips.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
  (cache.FuelLogs || []).forEach(f => { if (isMatch(f.Date) && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
  const kpi3 = fuel > 0 ? km / fuel : 0;

  const out = { kpi1, kpi2, kpi3 };
  kpiCustomDefs_.forEach((d) => { out[d.id] = kpiEvalDef_(d, { year, month }).value; });
  return out;
}

// Text written to the sheet: KPI 01 is a percentage ("95.00%"), others plain numbers
function kpiValueStr_(kpiId, val) {
  return kpiIsPercent_(kpiId) ? val.toFixed(2) + "%" : val.toFixed(2);
}
// Number behind a sheet value (Sheets turns "95.00%" into 0.95 → ×100 for KPI 01)
function kpiStoredNum_(kpiId, v) {
  if (v === "" || v === undefined || v === null) return NaN;
  if (typeof v === "string") return parseFloat(v.replace("%", ""));
  return kpiIsPercent_(kpiId) ? v * 100 : v;
}

function kpiCardOf_(kpiId) {
  return document.querySelector("#" + kpiId + "-value")?.closest(".kpi-card-pro") || null;
}

function applyKpiToggleStates_() {
  const rows = cache[KPI_STATUS_SHEET] || [];
  Object.keys(KPI_META_).forEach(id => {
    const card = kpiCardOf_(id);
    const toggle = card?.querySelector(".kpi-toggle");
    if (!toggle) return;
    const row = rows.find(r => String(r["KPI No"]) === KPI_META_[id].no);
    const active = !row || String(row.Status) !== "Inactive";
    toggle.classList.toggle("off", !active);
    card.classList.toggle("kpi-inactive", !active);
    toggle.title = active ? "Active — click to set Inactive" : "Inactive — click to set Active";
    if (!toggle.dataset.bound) {
      toggle.dataset.bound = "1";
      toggle.addEventListener("click", (e) => { e.stopPropagation(); toggleKpiStatus_(id); });
    }
  });
}

async function toggleKpiStatus_(kpiId) {
  const meta = KPI_META_[kpiId];
  const username = (currentUser && currentUser.username) || "";
  if (!cache[KPI_STATUS_SHEET]) cache[KPI_STATUS_SHEET] = [];
  const rows = cache[KPI_STATUS_SHEET];
  let row = rows.find(r => String(r["KPI No"]) === meta.no);
  const isNew = !row;
  if (isNew) { row = { "KPI No": meta.no, "KPI Name": meta.name, Value: "", Status: "Active" }; rows.push(row); }
  const oldStatus = row.Status;
  row.Status = String(oldStatus) === "Inactive" ? "Active" : "Inactive";
  applyKpiToggleStates_();
  try {
    if (isNew) {
      const now = new Date();
      row.Value = kpiValueStr_(kpiId, kpiMonthValues_(now.getFullYear(), now.getMonth())[kpiId]);
      await Api.add(KPI_STATUS_SHEET, { ...row }, username);
    } else {
      await Api.update(KPI_STATUS_SHEET, { "KPI No": meta.no, Status: row.Status }, username);
    }
  } catch (err) {
    row.Status = oldStatus;
    applyKpiToggleStates_();
    alert("⚠️ Could not update KPI status.\n\n" + err.message);
  }
}

// Make sure all 3 KPIs exist in the sheet and keep "Value" = current-month value
async function syncKpiStatusSheet_() {
  if (kpiStatusSyncing_) return;
  if (!cache.Bookings || !cache.TripInfo || !cache.Vehicles || !cache.FuelLogs) { applyKpiToggleStates_(); return; }
  kpiStatusSyncing_ = true;
  try {
    if (!cache[KPI_STATUS_SHEET]) cache[KPI_STATUS_SHEET] = await Api.list(KPI_STATUS_SHEET);
    const rows = cache[KPI_STATUS_SHEET];
    const username = (currentUser && currentUser.username) || "";
    const now = new Date();
    const vals = kpiMonthValues_(now.getFullYear(), now.getMonth());

    for (const id of Object.keys(KPI_META_)) {
      const meta = KPI_META_[id];
      const valStr = kpiValueStr_(id, vals[id]);
      const row = rows.find(r => String(r["KPI No"]) === meta.no);
      if (!row) {
        const rec = { "KPI No": meta.no, "KPI Name": meta.name, Value: valStr, Status: "Active" };
        await Api.add(KPI_STATUS_SHEET, rec, username);
        rows.push(rec);
      } else if (!(kpiStoredNum_(id, row.Value).toFixed(2) === vals[id].toFixed(2))) {
        row.Value = valStr;
        await Api.update(KPI_STATUS_SHEET, { "KPI No": meta.no, Value: valStr }, username);
      }
    }
  } catch (err) {
    console.warn("KPI Status sync failed:", err.message);
  } finally {
    kpiStatusSyncing_ = false;
    applyKpiToggleStates_();
  }
}

// KPI card highlight: green (Achieved) / red (Not Achieved) top+left border and corner glow
function setKpiCardState_(card, status) {
  if (!card) return;
  card.classList.remove("kpi-achieved", "kpi-not-achieved");
  if (status === "Achieved") card.classList.add("kpi-achieved");
  else if (status === "Not Achieved") card.classList.add("kpi-not-achieved");
}

