// ===================================================================
// 13. LICENSE / INSURANCE EXPIRY BOARD  (Overall Analysis)
//   Two columns (License | Insurance) of 5 cards: Expired · Today · 01 Day · 02 Days · 03 Days — each shows a vehicle count.
//   Click a card → the vehicles on the right (Vehicle No, User, Department, Last updated, Email status);
//   click a row → opens that vehicle's License / Insurance record.
// ===================================================================
const EXP_BUCKETS_ = [
  { id: "expired", label: "Expired",  color: "#EF4444", icon: "⛔", test: (d) => d < 0 },
  { id: "today",   label: "Today",    color: "#F97316", icon: "🔥", test: (d) => d === 0 },
  { id: "d1",      label: "01 Day",   color: "#F59E0B", icon: "⏰", test: (d) => d === 1 },
  { id: "d2",      label: "02 Days",  color: "#EAB308", icon: "⏳", test: (d) => d === 2 },
  { id: "d3",      label: "03 Days",  color: "#84CC16", icon: "📅", test: (d) => d === 3 },
];
let expSel_ = null;      // { type: "License" | "Insurance", bucket: "expired" … }
let expData_ = { License: [], Insurance: [] };

// latest record of every vehicle, with days left until its ToDate
function expRowsOf_(rows) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const latest = {};
  (rows || []).forEach((r) => { if (r.ToDate) latest[r.VehicleID] = r; });
  return Object.values(latest).map((r) => ({ ...r, daysLeft: Math.round((new Date(r.ToDate) - today) / 86400000) })).filter((r) => !isNaN(r.daysLeft));
}

async function loadExpiringPanels_() {
  const host = document.getElementById("expBoard"); if (!host) return;
  try {
    expData_ = { License: expRowsOf_(cache.License), Insurance: expRowsOf_(cache.Insurance) };
    ["License", "Insurance"].forEach((type) => {
      const box = document.getElementById("expCards-" + type); if (!box) return;
      box.innerHTML = EXP_BUCKETS_.map((b) => {
        const n = expData_[type].filter((r) => b.test(r.daysLeft)).length;
        return `<button type="button" class="exp-card ${expSel_ && expSel_.type === type && expSel_.bucket === b.id ? "active" : ""}" style="--ec:${b.color}" data-type="${type}" data-bucket="${b.id}">
          <span class="exp-card-label">${b.icon} ${b.label}</span>
          <span class="exp-card-count">${n}<small>${n === 1 ? "Vehicle" : "Vehicles"}</small></span></button>`;
      }).join("");
      box.querySelectorAll(".exp-card").forEach((c) => c.addEventListener("click", () => { expSel_ = { type: c.dataset.type, bucket: c.dataset.bucket }; loadExpiringPanels_(); openExpModal_(); }));
    });
    renderExpDetail_();
  } catch (err) {
    host.querySelectorAll(".exp-col-cards").forEach((b) => { b.innerHTML = `<p class="hint">Couldn't load (${err.message})</p>`; });
  }
}

// Card click → temporary window (like the entry forms) with the vehicles of that group
function renderExpDetail_() {                       // refresh the window only if it is open
  const host = document.getElementById("expDrawerHost"); if (host && host.classList.contains("open")) openExpModal_();
}
function closeExpModal_() {
  const h = document.getElementById("expDrawerHost"); if (h) { h.classList.remove("open"); setTimeout(() => { if (!h.classList.contains("open")) h.innerHTML = ""; }, 250); }
  expSel_ = null; document.querySelectorAll(".exp-card.active").forEach((c) => c.classList.remove("active"));
}
function openExpModal_() {
  if (!expSel_) return;
  const b = EXP_BUCKETS_.find((x) => x.id === expSel_.bucket), type = expSel_.type;
  const vehicles = cache.Vehicles || [];
  const rows = expData_[type].filter((r) => b.test(r.daysLeft));
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = rows.length ? rows.map((r) => {
    const v = vehicles.find((x) => x["Vehicle No"] === r.VehicleID) || {};
    const sent = [["1st", r["1st reminder"]], ["2nd", r["2nd Reminder"]], ["3rd", r["3rd Reminder"]]].filter((x) => x[1]);
    const email = sent.length ? sent.map((x) => `<span class="rem-badge sent" title="Sent: ${esc(x[1])}">📩 ${x[0]}</span>`).join(" ") : `<span class="exp-nomail">Not sent</span>`;
    return `<tr onclick="closeExpModal_(); navigateToExpiringItem('${type}', '${esc(r.VehicleID).replace(/'/g, "\\'")}')" title="Click to open ${type}">
      <td><b>${esc(r.VehicleID)}</b></td><td>${esc(r.User || v.Username || "-")}</td><td>${esc(v.Department || "-")}</td>
      <td>${esc(r["Last Edit Date"] || r["Enterd Date & Time"] || "-")}</td><td>${email}</td></tr>`;
  }).join("") : `<tr><td colspan="5" class="exp-detail-none">🎉 No vehicles in this group.</td></tr>`;
  let host = document.getElementById("expDrawerHost");
  if (!host) {
    host = document.createElement("div"); host.id = "expDrawerHost";
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeExpModal_(); });
    document.body.appendChild(host);
  }
  const wasOpen = host.classList.contains("open");
  host.innerHTML = `<div class="vh-backdrop" onclick="closeExpModal_()"></div>
    <aside class="vh-drawer"><div class="vh-head" style="border-bottom:4px solid ${b.color};"><div><h3>${b.icon} ${type} — ${b.label}</h3><p>${rows.length} ${rows.length === 1 ? "vehicle" : "vehicles"}</p></div>
      <button class="modal-close" onclick="closeExpModal_()">✕</button></div>
      <div class="vh-body" style="padding:0;"><table class="exp-table"><thead><tr><th>Vehicle No</th><th>User</th><th>Department</th><th>Last Updated</th><th>Email Status</th></tr></thead><tbody>${body}</tbody></table></div></aside>`;
  if (wasOpen) host.classList.add("open"); else requestAnimationFrame(() => host.classList.add("open"));
}
