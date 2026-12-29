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

// ---------- Department chosen at login: only that department's tabs, dashboards and KPIs ----------
// It works by narrowing currentUser.allowedTabs, which every screen already obeys.
const DEPT_ALL_KEYS_ = ["dashboard_kpi_transport", "dashboard_kpi_automobile", "dashboard_overall", "dashboard_individual", "dashboard_trp", "dashboard_atm",
  "vehicles", "drivers", "mechanics", "fuel", "lubricant", "tyre", "battery", "servicerecords", "repairparts", "license", "insurance", "accident", "tracking",
  "bookings", "jobcards", "jobrequests", "attendance_transport", "attendance_automobile", "tripinfo", "iou", "costreport"];
const DEPT_HIDDEN_ = {   // keys that belong to the OTHER department (same grouping as the sidebar)
  Transport: ["dashboard_kpi_automobile", "dashboard_atm", "mechanics", "lubricant", "tyre", "battery", "servicerecords", "repairparts", "jobcards", "iou", "attendance_automobile"],
  Automobile: ["dashboard_kpi_transport", "dashboard_trp", "drivers", "vehicles", "fuel", "license", "insurance", "accident", "tracking", "bookings", "jobrequests", "tripinfo", "attendance_transport"],
};
const DEPT_GROUPS_ = { dashboard: DEPT_ALL_KEYS_.slice(0, 6), dashboard_kpi: DEPT_ALL_KEYS_.slice(0, 2), employees: ["drivers", "mechanics"],
  maintenance: ["servicerecords", "repairparts"], licenseinsurance: ["license", "insurance"], attendance: ["attendance_transport", "attendance_automobile"] };

function applyDepartmentFilter_(user) {
  const hidden = DEPT_HIDDEN_[user.department]; if (!hidden) return;     // "All" (or an old session) = no change
  const own = (user.allowedTabs || []).map((t) => String(t).toLowerCase());
  const list = own.length ? own.flatMap((k) => DEPT_GROUPS_[k] || [k]) : DEPT_ALL_KEYS_;
  const kept = [...new Set(list)].filter((k) => !hidden.includes(k));
  user.allowedTabs = kept.length ? kept : ["none"];                       // an empty list would mean full access
  const foot = document.getElementById("footUser"); if (foot) foot.textContent += ` · ${user.department} Dep`;
  const brand = document.querySelector(".brand-name"); if (brand) brand.textContent = `${user.department} Department`;   // sidebar heading
}

// hide a sidebar heading ("Transport Dep" …) when nothing under it is visible
function hideEmptyNavSections_() {
  document.querySelectorAll(".nav-section-label").forEach((label) => {
    let n = label.nextElementSibling, any = false;
    while (n && !n.classList.contains("nav-section-label")) { if (n.classList.contains("nav-item") && n.style.display !== "none") any = true; n = n.nextElementSibling; }
    label.style.display = any ? "" : "none";
  });
}

// Is this department's data to be shown in this session? ("All" / no choice = both)
function deptShows_(dept) { const d = currentUser && currentUser.department; return !d || d === "All" || d === dept; }

// Shared dashboard screens (Overall / Individual Analysis) hold both departments' blocks: hide the other one's
function applyDepartmentStyles_() {
  const rules = [];
  if (!deptShows_("Transport")) rules.push(".fuel-analysis-row", "#expBoard", "#fleetCostCards .cost-card:nth-child(1)", "#fleetCostCards .cost-card:nth-child(5)",
    "#fleetCostCards .cost-card:nth-child(6)", ".top-vehicles-legend > span:nth-child(1)");
  if (!deptShows_("Automobile")) rules.push("#fleetCostCards .cost-card:nth-child(2)", "#fleetCostCards .cost-card:nth-child(3)", "#fleetCostCards .cost-card:nth-child(4)",
    ".top-vehicles-legend > span:nth-child(n+2)");
  if (!rules.length) return;
  const style = document.createElement("style"); style.textContent = rules.join(",") + "{display:none !important;}"; document.head.appendChild(style);
}

function applyTabPermissions_(user) {
  const allowed = (user.allowedTabs || []).map((t) => t.toLowerCase());
  if (allowed.length === 0) return; // Full access

  const subTabMap = {
    "employees": ["drivers", "mechanics"],
    "maintenance": ["servicerecords", "repairparts"],    "licenseinsurance": ["license", "insurance"],
    "kpi": ["dashboard", "dashboard_kpi", "dashboard_kpi_transport", "dashboard_kpi_automobile"],
    "dashboard": ["dashboard_overall", "dashboard_individual", "dashboard_trp", "dashboard_atm"],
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
  const defaultKey = firstAllowedKey;   // sidebar order: KPI Analysis first, then Dashboard
  // later scripts (dashboard.js …) define loadDashboard etc., so open the first tab only once every script has loaded
  const openFirst_ = () => showView(defaultKey);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", openFirst_); else openFirst_();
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

if (currentUser) { applyDepartmentFilter_(currentUser); applyDepartmentStyles_(); applyTabPermissions_(currentUser); hideEmptyNavSections_(); }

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
  const tabBtns = document.querySelectorAll("#view-dashboard .dash-tab-btn[data-target]");   // not the Attendance / KPI tabs
  const fleetSection = document.getElementById("dash-fleet-section");
  const vehicleSection = document.getElementById("dash-vehicle-section");

  if (tabBtns.length > 0 && fleetSection && vehicleSection) {
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        fleetSection.style.display = "none";
        vehicleSection.style.display = "none";
        document.querySelectorAll("#dash-trp-section, #dash-atm-section").forEach((s) => { s.style.display = "none"; });

        const target = btn.dataset.target;
        if (target === "fleet") {
          fleetSection.style.display = "block";
        } else if (target === "trp" || target === "atm") {
          document.getElementById("dash-" + target + "-section").style.display = "block";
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

  if (key === "maintenance") { renderMaintenanceGroup(); return; }  if (key === "licenseInsurance") { renderLicenseInsuranceGroup(); return; }
  if (key === "employees") { renderEmployeesGroup(); return; }

  if (key === "costReport") { openCostReport_(); return; }
  if (key === "bookings") { loadBookingsView(); return; }
  if (key === "jobcards") { loadJobCardsView(); return; }

  if (key === "attendance") {
    if (!attendanceLoaded_) { loadAttendanceView(); attendanceLoaded_ = true; }
    return;
  }

  if (key === "dashboard" || key === "kpi") {   // both screens use the same data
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


