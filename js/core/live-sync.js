// ===================================================================
// LIVE SYNC — new data appears by itself (no hard refresh, no loading screen)
// Every 30 s (and when you come back to the tab) the open page quietly re-reads its sheets.
// Only when something really changed the page is redrawn in place; search text, filters and scroll stay.
// ===================================================================
const LIVE_SYNC_MS = 30000;
let liveSyncBusy_ = false;
const liveJson_ = (v) => { try { return JSON.stringify(v); } catch (e) { return ""; } };

async function liveFetchIfChanged_(sheet) {
  const rows = await Api.list(sheet);
  if (liveJson_(rows) === liveJson_(cache[sheet])) return false;
  cache[sheet] = rows; return true;
}

async function liveSync_() {
  if (liveSyncBusy_ || document.hidden || !currentUser) return;
  if (document.querySelector(".modal-backdrop.open, .lightbox.open")) return;          // never disturb a form that is open
  liveSyncBusy_ = true;
  try {
    const view = document.querySelector(".nav-item.active")?.dataset.view;

    // 1) any data-table tab that is on screen (Vehicle Master, Drivers, Fuel, License, Trip Info, Job Request …)
    for (const key of Object.keys(MODULES)) {
      const tbody = document.getElementById(`tbody-${key}`);
      if (!tbody || tbody.offsetParent === null) continue;
      if (await liveFetchIfChanged_(MODULES[key].sheet)) {
        const search = document.getElementById(`search-${key}`);
        paintRows(key, search ? search.value : "");
        if (key === "vehicles") { renderVehicleStatsCards(); updateVehicleTotalCount_(); }
        if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview(); if (key === "serviceRecords" || key === "repairParts") renderMaintOverview(key);
        if (key === "License") renderLicenseVisualization();
      }
    }

    // 2) Vehicle Booking calendar
    if (view === "bookings" && typeof bookingCalendar !== "undefined" && bookingCalendar) {
      const bChanged = await liveFetchIfChanged_("Bookings");
      const tChanged = await liveFetchIfChanged_("TripInfo");
      if (bChanged || tChanged) {
        await fetchAndRenderBookings_();
        const t = document.getElementById("selectedDateTitle")?.textContent || "";
        if (t.startsWith("Bookings: ")) loadBookingsForDate(t.replace("Bookings: ", ""));
      }
    }

    // 3) Workshop Jobs board (also keeps the 🔔 count current: public-form requests show up by themselves)
    if (view === "jobcards" && document.getElementById("kanbanBoard")?.querySelector(".kanban-col")) {
      if (await liveFetchIfChanged_("JobCards")) renderJobBoardFromCache_();
    }

    // 4) Attendance (not while someone is typing a time)
    if (view === "attendance" && document.getElementById("attendanceGrid")?.querySelector(".att-card")) {
      const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest("#attendanceGrid");
      if (!typing && await liveFetchIfChanged_("Attendance")) renderAttendanceGrid();
    }

    // 5) Dashboard (KPI cards / charts / expiring lists) — not while the Individual Analysis tab is open
    if (view === "dashboard" && dashboardLoaded_ && document.getElementById("dash-vehicle-section")?.style.display !== "block") {
      let changed = false;
      for (const sh of ["Bookings", "TripInfo", "FuelLogs", "Vehicles", "Maintenance", "Lubricant", "Repair", "License", "Insurance"]) {
        if (cache[sh] && await liveFetchIfChanged_(sh)) changed = true;
      }
      if (changed) renderDashboardDOM_();
    }
  } catch (err) {
    console.debug("live sync skipped:", err.message);
  } finally {
    liveSyncBusy_ = false;
  }
}

setInterval(liveSync_, LIVE_SYNC_MS);
document.addEventListener("visibilitychange", () => { if (!document.hidden) liveSync_(); });
window.addEventListener("focus", () => liveSync_());
