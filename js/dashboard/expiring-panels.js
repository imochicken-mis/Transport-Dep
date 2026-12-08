// ===================================================================
// 13. EXPIRING PANELS
// ===================================================================
async function loadExpiringPanels_() {
  try {
    const vehicles = cache.Vehicles || []; const license = cache.License || []; const insurance = cache.Insurance || [];
    renderExpiringPanel_(license, vehicles, "licenseExpiringList");
    renderExpiringPanel_(insurance, vehicles, "insuranceExpiringList");
  } catch (err) {
    const msg = `<p class="hint">Couldn't load (${err.message})</p>`;
    document.getElementById("licenseExpiringList").innerHTML = msg;
    document.getElementById("insuranceExpiringList").innerHTML = msg;
  }
}

function renderExpiringPanel_(rows, vehicles, containerId) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const latestByVehicle = {};
  rows.forEach((r) => { if (!r.ToDate) return; latestByVehicle[r.VehicleID] = r; });

  const withDaysLeft = Object.values(latestByVehicle).map((r) => {
      const toDate = new Date(r.ToDate); const daysLeft = Math.round((toDate - today) / 86400000); return { ...r, daysLeft };
    }).filter((r) => r.daysLeft <= 30).sort((a, b) => a.daysLeft - b.daysLeft);

  const container = document.getElementById(containerId);
  if (!withDaysLeft.length) {
    container.innerHTML = `<div class="expiring-empty"><span style="font-size: 24px; margin-bottom: 8px;">🎉</span><p>No vehicles expiring within 30 days.</p></div>`;
    return;
  }

  const type = containerId.includes("license") ? "License" : "Insurance";
  const html = withDaysLeft.map((r) => {
      const v = vehicles.find((veh) => veh["Vehicle No"] === r.VehicleID) || {};
      let badgeClass = "safe", icon = "🟢", daysText = `${r.daysLeft} Days`;
      if (r.daysLeft < 0) { badgeClass = "expired"; icon = "⛔"; daysText = `Expired ${Math.abs(r.daysLeft)}d ago`; }
      else if (r.daysLeft <= 7) { badgeClass = "urgent"; icon = "🔴"; }
      else if (r.daysLeft <= 14) { badgeClass = "warning"; icon = "🟡"; }

      let reminderHtml = "";
      if (r["1st reminder"] || r["2nd Reminder"] || r["3rd Reminder"]) {
        reminderHtml = `<div class="reminder-badges" style="margin-top: 4px; display:flex; gap:4px; flex-wrap:wrap;">`;
        if (r["1st reminder"]) reminderHtml += `<span class="rem-badge sent" title="Sent: ${r["1st reminder"]}">📩 1st</span>`;
        if (r["2nd Reminder"]) reminderHtml += `<span class="rem-badge sent" title="Sent: ${r["2nd Reminder"]}">📩 2nd</span>`;
        if (r["3rd Reminder"]) reminderHtml += `<span class="rem-badge sent" title="Sent: ${r["3rd Reminder"]}">📩 3rd</span>`;
        reminderHtml += `</div>`;
      }

      return `
      <div class="expiring-row" onclick="navigateToExpiringItem('${type}', '${r.VehicleID}')" style="cursor: pointer;" title="Click to view ${type}">
        <div class="exp-left">
          <div class="exp-icon">${r.daysLeft < 0 ? '⚠️' : '🚗'}</div>
          <div><div class="exp-vno">${r.VehicleID || "Unknown"}</div><div class="exp-sub">${v.Department || "No Dept"} • ${v.User || "No User"}</div>${reminderHtml}</div>
        </div>
        <div class="exp-right"><div class="exp-date">${r.ToDate || ""}</div><div class="exp-badge ${badgeClass}">${icon} ${daysText}</div></div>
      </div>`;
    }).join("");
  container.innerHTML = `<div class="modern-expiring-list">${html}</div>`;
}


