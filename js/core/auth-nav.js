// ===================================================================
// 3. AUTO-MANAGED TIMESTAMP FIELDS
// ===================================================================
Object.values(MODULES).forEach((mod) => {
  const hasField = (k) => mod.fields.some((f) => f.key === k);

  if (!hasField("Enterd Date & Time")) {
    mod.fields.push({ key: "Enterd Date & Time", label: "Entered Date & Time", auto: true, hidden: true });
  }
  if (!hasField("Entered By")) {
    mod.fields.push({ key: "Entered By", label: "Entered By", auto: true, hidden: true });
  }
  if (!hasField("Last Edit Date")) {
    mod.fields.push({ key: "Last Edit Date", label: "Last Edit Date", auto: true, hidden: true });
  }
});


// ===================================================================
// 4. AUTH / PERMISSIONS / LOGOUT
// ===================================================================
const currentUser = JSON.parse(sessionStorage.getItem("vms_user") || "null");
if (currentUser) {
  document.getElementById("footUser").textContent = `${currentUser.username} (${currentUser.role || "Staff"})`;
}

function applyTabPermissions_(user) {
  const allowed = (user.allowedTabs || []).map((t) => t.toLowerCase());
  if (allowed.length === 0) return; // Full access

  const subTabMap = {
    "employees": ["drivers", "mechanics"],
    "maintenance": ["servicerecords", "repairparts"],
    "licenseinsurance": ["license", "insurance"],
    "dashboard": ["dashboard_kpi"],
    "attendance": ["attendance_transport", "attendance_automobile"]
  };

  let firstAllowedKey = null;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const key = btn.dataset.view;
    let hasAccess = allowed.includes(key.toLowerCase());

    if (!hasAccess && subTabMap[key.toLowerCase()]) {
      hasAccess = subTabMap[key.toLowerCase()].some(sub => allowed.includes(sub));
    }

    if (hasAccess) {
      if (!firstAllowedKey) firstAllowedKey = key;
    } else {
      btn.style.display = "none";
    }
  });

  if (!firstAllowedKey) return;
  const defaultKey = allowed.includes("dashboard") || allowed.includes("dashboard_kpi") ? "dashboard" : firstAllowedKey;
  showView(defaultKey);
}

document.getElementById("logoutBtn")?.addEventListener("click", () => {
  sessionStorage.removeItem("vms_user");
  window.location.href = "login.html";
});


// ===================================================================
// 5. NAVIGATION / SIDEBAR
// ===================================================================
const navItems = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view");
const viewTitle = document.getElementById("viewTitle");
const sidebar = document.getElementById("sidebar");

navItems.forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});

if (currentUser) applyTabPermissions_(currentUser);

document.getElementById("hamburgerBtn")?.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});
// Phone menu: dim the page while the menu is open, and close it when the page behind is tapped
new MutationObserver(() => document.body.classList.toggle("menu-open", sidebar.classList.contains("open")))
  .observe(sidebar, { attributes: true, attributeFilter: ["class"] });
document.addEventListener("click", (e) => {
  if (!sidebar.classList.contains("open")) return;
  if (sidebar.contains(e.target) || e.target.closest("#hamburgerBtn")) return;
  sidebar.classList.remove("open");
});

const sidebarToggleBtn = document.getElementById("sidebarToggle");
if (sidebarToggleBtn) {
  const isCollapsed = localStorage.getItem("vms_sidebar_collapsed") === "true";
  if (isCollapsed) {
    document.querySelector(".app-shell").classList.add("sidebar-collapsed");
    document.getElementById("sidebar").classList.add("collapsed");
  }

  sidebarToggleBtn.addEventListener("click", () => {
    const shell = document.querySelector(".app-shell");
    const sidebarEl = document.getElementById("sidebar");

    shell.classList.toggle("sidebar-collapsed");
    sidebarEl.classList.toggle("collapsed");

    const collapsed = shell.classList.contains("sidebar-collapsed");
    localStorage.setItem("vms_sidebar_collapsed", collapsed ? "true" : "false");

    setTimeout(() => {
      if (window.map && typeof window.map.invalidateSize === "function") {
        window.map.invalidateSize();
      }
    }, 320);
  });
}

// ===================================================================
// DASHBOARD TABS LOGIC (Overall / Individual)
// ===================================================================
document.addEventListener("DOMContentLoaded", () => {
  const tabBtns = document.querySelectorAll(".dash-tab-btn");
  const kpiSection = document.getElementById("dash-kpi-section");
  const fleetSection = document.getElementById("dash-fleet-section");
  const vehicleSection = document.getElementById("dash-vehicle-section");

  if (tabBtns.length > 0 && kpiSection && fleetSection && vehicleSection) {
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        kpiSection.style.display = "none";
        fleetSection.style.display = "none";
        vehicleSection.style.display = "none";

        const target = btn.dataset.target;
        if (target === "kpi") {
          kpiSection.style.display = "block";
          if (!currentKpiDetailId_ && typeof resetKpiFiltersToCurrent_ === "function") {
            resetKpiFiltersToCurrent_();
            if (typeof renderKpiDashboard_ === "function" && cache.TripInfo) renderKpiDashboard_();
          }
        } else if (target === "fleet") {
          fleetSection.style.display = "block";
        } else if (target === "vehicle") {
          vehicleSection.style.display = "block";
        }
      });
    });
  }
});

// KPI Analysis filters always start on the current year + month whenever the dashboard is (re)loaded
function resetKpiFiltersToCurrent_() {
  const y = document.getElementById("kpiFilterYear");
  const m = document.getElementById("kpiFilterMonth");
  const now = new Date(); const cy = String(now.getFullYear());
  if (y) {
    if (!Array.from(y.options).some((o) => o.value === cy)) y.add(new Option(cy, cy), 0);
    y.value = cy;
  }
  if (m) m.value = String(now.getMonth());
}

function showView(key) {
  navItems.forEach((b) => b.classList.toggle("active", b.dataset.view === key));
  views.forEach((v) => v.classList.toggle("active", v.id === `view-${key}`));
  const navLabel = document.querySelector(`.nav-item[data-view="${key}"]`);
  viewTitle.textContent = navLabel ? navLabel.textContent.trim() : key;
  sidebar.classList.remove("open");

  if (key === "maintenance") { renderMaintenanceGroup(); return; }
  if (key === "licenseInsurance") { renderLicenseInsuranceGroup(); return; }
  if (key === "employees") { renderEmployeesGroup(); return; }

  if (key === "bookings") { loadBookingsView(); return; }
  if (key === "jobcards") { loadJobCardsView(); return; }

  if (key === "attendance") {
    if (!attendanceLoaded_) { loadAttendanceView(); attendanceLoaded_ = true; }
    return;
  }

  if (key === "dashboard") {
    if (!dashboardLoaded_) {
      loadDashboard();
    } else {
      if (!currentKpiDetailId_) resetKpiFiltersToCurrent_();
      renderDashboardDOM_();
    }
    return;
  }

  if (key === "tracking") {
    if (!trackingLoaded_) { loadTracking(); trackingLoaded_ = true; }
    return;
  }

  if (MODULES[key]) renderModule(key);
}


