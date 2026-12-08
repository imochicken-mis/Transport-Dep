// ===================================================================
// VEHICLE MONITORING SYSTEM — Frontend Application
// ===================================================================

// ===================================================================
// 1. GLOBAL STATE
// ===================================================================
const cache = {};
let dashboardLoaded_ = false;
let bookingsLoaded_ = false;
let jobCardsLoaded_ = false;
let attendanceLoaded_ = false;
let trackingLoaded_ = false;
let activeModuleKey = null;
let currentVehicleLookup_ = null;
let map, markersLayer;
let fleetCostData_ = null;
const moduleTargets = {};
const chartZoomLevels_ = {};
let usersCache_ = null;
const pendingChanges_ = {};

const chartCategoryVisibility_ = {
  fuel: true,
  lube: true,
  service: true,
  repair: true,
};

const fuelComboVisibility_ = {
  diesel: true,
  petrol: true,
  cost: true,
};

let currentVehicleTypeFilter_ = null;
let attendanceDate_ = new Date().toISOString().split("T")[0];
let attendanceDept_ = "Transport";
let currentEmployeeDept_ = "Transport";
let pendingHighlightVehicle_ = null;
let activeColumnFilters_ = {};
let currentFilterCol_ = null;
let currentLicenseDateFilter_ = null;


// ===================================================================
// 2. MODULE DEFINITIONS
// ===================================================================
const MODULES = {
  vehicles: {
    sheet: "Vehicles",
    title: "Vehicle Master",
    singular: "New Vehicle",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Vehicle No", label: "Vehicle No", type: "text", required: true },
      { key: "Type", label: "Type", type: "select", options: ["MOTOR CYCLE", "MOTOR CARS- JEEPS & DOUBLE CABS", "DUAL PURPOSE - SINGLE CAB", "DUAL PURPOSE -VAN", "THREE WHEELER", "MOTOR COACH-BUS", "MOTOR LORRY", "MOTOR LORRY-DUMP TRUCK", "SPECIAL PURPOSE -MACHINE", "TRACTOR", "TRACTOR TRAILER"] },
      { key: "Model", label: "Model", type: "text" },
      { key: "Make", label: "Make", type: "text" },
      { key: "Year", label: "Year", type: "text" },
      { key: "ChassisNo", label: "Chassis No", type: "text" },
      { key: "EngineNo", label: "Engine No", type: "text" },
      { key: "CylinderCapacity", label: "Cylinder Capacity", type: "text" },
      { key: "FuelType", label: "Fuel Type", type: "select", options: ["Petrol", "Diesel"] },
      { key: "CurrentOwner", label: "Book Owner", type: "text" },
      { key: "Location", label: "Location", type: "text" },
      { key: "Department", label: "Department", type: "text" },
      { key: "Purpose", label: "Purpose", type: "select", options: [ "-Select Type-","FG-Transport", "Feed-Transport", "LB-Transport", "P-Transport", "Personal", "RM-Transport", "Others"] },
      { key: "Username", label: "User/Driver", type: "text" },
      { key: "UserPosition", label: "User Position", type: "text" },
      { key: "UserMobile", label: "User Mobile", type: "number" },
      { key: "UserMail", label: "User Mail", type: "text" },
      { key: "Status", label: "Status", type: "select", options: ["Active", "In Service", "Inactive"] },
      { key: "Print", label: "View", type: "print", auto: true },
      { key: "Images", label: "Images", type: "images", auto: true },
    ],
  },
  drivers: {
    sheet: "Drivers", 
    title: "Driver Master",
    singular: "New Driver",
    idField: "ID",
    defaultDept: "Transport",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "MPLNO", label: "MPL No", type: "text", required: true },
      { key: "Name", label: "Driver Name", type: "text", required: true },
      { key: "NICNO", label: "NIC Number", type: "text" },
      { key: "Phone", label: "Phone", type: "text" },
      { key: "Address", label: "Home Address", type: "text" },
      { key: "License", label: "License No", type: "text" },
      { key: "LicenseExpiryDate", label: "License Expiry Date", type: "date" },
      { key: "AssignedVehicle", label: "Assigned Plate No", type: "text" },
      { key: "Position", label: "Position", type: "text"},
      { key: "Status", label: "Status", type: "select", options: ["Active", "Inactive"] },
      { key: "Department", label: "Department", auto: true, hidden: true },
    ],
  },
  mechanics: {
    sheet: "Drivers", 
    title: "Mechanic Master",
    singular: "New Mechanic",
    idField: "ID",
    defaultDept: "Automobile",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Name", label: "Mechanic Name", type: "text", required: true },
      { key: "NICNO", label: "NIC Number", type: "text" },
      { key: "Phone", label: "Phone", type: "text" },
      { key: "Address", label: "Home Address", type: "text" },
      { key: "License", label: "Specialization (e.g. Engine, Electrical)", type: "text" },
      { key: "Status", label: "Status", type: "select", options: ["Active", "Inactive"] },
      { key: "Department", label: "Department", auto: true, hidden: true }, 
    ],
  },
  fuel: {
    sheet: "FuelLogs",
    title: "Fuel Management",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "VehicleID", label: "Vehicle No", type: "text", required: true },
      { key: "Date", label: "Date", type: "date" },
      { key: "Fueltype", label: "Fuel Type", type: "select", options: ["Diesel", "Petrol"] },
      { key: "Fuelcategory", label: "Fuel Category", type: "select", options: ["Auto", "Super", "92 Octane", "95 Octane"] },
      { key: "Liters", label: "Quantity (Ltr)", type: "text" },
      { key: "Cost", label: "Cost (Rs.)", type: "text" },
      { key: "Odometer", label: "Odometer (km)", type: "text" },
      { key: "Location", label: "Location", type: "select", options: ["In Side", "Out Side"] },
    ],
  },
  serviceRecords: {
    sheet: "Maintenance",
    title: "Service Records",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "VehicleID", label: "Vehicle No", type: "text", required: true },
      { key: "ServiceType", label: "Service Type", type: "select", options: ["Normal Service", "Full Service", "Half Service"] },
      { key: "Date", label: "Date", type: "date" },
      { key: "Cost", label: "Cost (Rs.LKR)", type: "text" },
      { key: "NextDueDate", label: "Next Due (Date)", type: "date" },
      { key: "NextDueKM", label: "Next Due (Km)", type: "text" },
    ],
  },
  repairParts: {
    sheet: "Repair",
    title: "Repair Records",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "JobCardNo", label: "Job Card No", type: "text"},
      { key: "VehicleID", label: "Vehicle No", type: "text", required: true },
      { key: "Date", label: "Date", type: "date", required: true },
      { key: "RepairArea", label: "Repair Area", type: "select", options: ["-", "Engine System", "Brake System", "Light System", "Electrical System", "Suspension System", "AC System", "Body/Chassis", "Other"] },
      { key: "Repair", label: "Repair", type: "text" },
      { key: "Cost", label: "Cost", type: "number" },
      { key: "Remarks", label: "Remarks", type: "text" },
    ],
  },
  License: {
    sheet: "License",
    title: "License Records",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "VehicleID", label: "Vehicle No", type: "text", required: true },
      { key: "User", label: "User/Driver", type: "text", auto: true },
      { key: "License", label: "License", type: "checkbox" },
      { key: "Emission", label: "Emission", type: "checkbox" },
      { key: "Fitness", label: "Fitness", type: "checkbox" },
      { key: "FromDate", label: "From Date", type: "date" },
      { key: "ToDate", label: "To Date", type: "date" },
      { key: "LicenseExpiry", label: "Days to Expiry", type: "text", auto: true, computedFrom: "ToDate" },
      { key: "1st reminder", label: "1st Reminder", auto: true },
      { key: "2nd Reminder", label: "2nd Reminder", auto: true },
      { key: "3rd Reminder", label: "3rd Reminder", auto: true },
    ]
  },
  Insurance: {
    sheet: "Insurance",
    title: "Insurance Records",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "VehicleID", label: "Vehicle No", type: "text", required: true },
      { key: "User", label: "User/Driver", type: "text", auto: true },
      { key: "InsuranceCompany", label: "Insurance Co.", type: "select", options: ["-", "Ceylinco General", "Continental", "HNB General", "Sri Lanka Insurance"] },
      { key: "Type", label: "Type", type: "select", options: ["-", "Full", "3rd Party"] },
      { key: "PolicyNo", label: "Policy No", type: "text" },
      { key: "FromDate", label: "From Date", type: "date" },
      { key: "ToDate", label: "To Date", type: "date" },
      { key: "InsuranceExpiry", label: "Days to Expiry", type: "text", auto: true, computedFrom: "ToDate" },
      { key: "Cost", label: "Cost (Rs.LKR)", type: "number" },
    ],
  },
  Lubricant: {
    sheet: "Lubricant",
    title: "Lubricant Management",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "JobCardNo", label: "Job Card No", type: "text"},
      { key: "VehicleID", label: "Vehicle No", type: "text" },
      { key: "Date", label: "Date", type: "date" },
      { key: "Category", label: "Lubricant Category", type: "select", options: ["-", "Engine Oil", "Gear Oil"] },
      { key: "Model", label: "Lubricant Model", type: "select", options: ["-", "Delo", "Velvoline"] },
      { key: "Quantity", label: "Quantity (Ltr)", type: "text" },
      { key: "Cost", label: "Cost (Rs.LKR)", type: "number" },
      { key: "Odometer", label: "Odometer", type: "number" },
    ],
  },
  Accident: {
    sheet: "Accident",
    title: "Accident Recorder",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "AccidentDate", label: "Accident Date", type: "date" },
      { key: "VehicleID", label: "Vehicle No", type: "text" },
      { key: "Driver", label: "Driver Name", type: "text" },
      { key: "AccidentLocation", label: "Accident Location", type: "text" },
      { key: "AccidentType", label: "Accident Type", type: "text" },
      { key: "Severity", label: "Severity", type: "text" },
      { key: "DamageCost", label: "Damage Cost (Rs.LKR)", type: "number" },
      { key: "Status ", label: "Status", type: "text" },
      { key: "PoliceReportNo", label: "Police Report No", type: "text" },
      { key: "InsuranceClaimNo", label: "Insurance Claim No", type: "text" },
      { key: "Remarks", label: "Remarks", type: "text" },
    ],
  },
  bookings: {
    sheet: "Bookings",
    title: "Vehicle Booking",
    singular: "New Booking",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Booking Number", label: "Booking Number", type: "text", auto: true },
      { key: "From Date", label: "From Date", type: "date", required: true },
      { key: "From Time", label: "From Time", type: "time", required: true },
      { key: "To Date", label: "To Date", type: "date", required: true },
      { key: "To Time", label: "To Time", type: "time", required: true },
      { key: "Transport Type", label: "Transport Type", type: "select", options: [] },
      { key: "Vehicle No", label: "Vehicle No", type: "select", options: [], required: true },
      { key: "Destination", label: "Destination", type: "text" },
      { key: "Purpose", label: "Purpose", type: "text" },
      { key: "Requested By", label: "Requested By", type: "text", required: true },
      { key: "Department", label: "Department", type: "text" },
      { key: "Driver Name", label: "Driver Name", type: "select", options: [] },
    ],
  },
  jobcards: {
    sheet: "JobCards",
    title: "Workshop Jobs",
    singular: "New Job",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Vehicle No", label: "Vehicle No", type: "text", required: true },
      { key: "Requested By", label: "Requested By", type: "text", required: true },
      { key: "Date", label: "Date", type: "date" },
      { key: "Inspection", label: "Inspection", type: "yesno" },
      { key: "Job Type", label: "Job Type", type: "select", options: ["Repair", "Service", "Inspection", "Other"] },
      { key: "Type", label: "Type", type: "jobdetail" },
      { key: "Description", label: "Description / Issue", type: "text", required: true },
      { key: "Priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { key: "Assigned To", label: "Assigned To (Mechanic)", type: "text" },
      { key: "Other Details", label: "Other Repairs / Issues", type: "text" },
      { key: "Remarks", label: "Remarks", type: "text" },
      { key: "Start Date", label: "Start Date", auto: true, hidden: true },
      { key: "Complete Date", label: "Complete Date", auto: true, hidden: true },
      { key: "Final Cost", label: "Final Cost (Rs.)", auto: true, hidden: true },
      { key: "Feedback", label: "Feedback for Mechanic", auto: true, hidden: true },
    ],
  },
  tripInfo: {
    sheet: "TripInfo",
    title: "Trip Information",
    singular: "Trip Info",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Booking Number", label: "Booking Number", type: "text", auto: true },
      { key: "Trip Number", label: "Trip Number", type: "text" },
      { key: "Date", label: "Date", type: "date" },
      { key: "Vehicle Number", label: "Vehicle Number", type: "text" },
      { key: "Driver Name", label: "Driver Name", type: "text" },
      { key: "Helper Name", label: "Helper Name", type: "text" },
      { key: "Trip Type", label: "Trip Type", type: "text" },
      { key: "Location & Route", label: "Location & Route", type: "text" },
      { key: "Load Weight", label: "Load Weight", type: "text" },
      { key: "Out Time", label: "Out Time", type: "time" },
      { key: "Odometer Start", label: "Odometer Start", type: "number" },
      { key: "Fuel Quantity", label: "Fuel Quantity", type: "text" },
      { key: "Fuel Receipt No", label: "Fuel Receipt No", type: "text" },
      { key: "In Time", label: "In Time", type: "time" },
      { key: "Odometer End", label: "Odometer End", type: "number" },
      { key: "Total Trip (Km)", label: "Total Trip (Km)", type: "number" },
      { key: "Inspected", label: "Inspected", type: "text" },
      { key: "External damage", label: "External damage", type: "text" },
      { key: "Mechanical defects", label: "Mechanical defects", type: "text" },
      { key: "Accidents", label: "Accidents", type: "text" },
    ],
  },
  jobrequests: {
    sheet: "JobCards",
    title: "Job Requests",
    singular: "New Job Request",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Vehicle No", label: "Vehicle No", type: "text", required: true },
      { key: "Requested By", label: "Requested By", type: "text", required: true },
      { key: "Date", label: "Date", type: "date" },
      { key: "Job Type", label: "Job Type", type: "select", options: ["Repair", "Service", "Inspection", "Other"] },
      { key: "Description", label: "Description / Issue", type: "text", required: true },
      { key: "Priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { key: "Required By", label: "Required By", type: "date" },
      { key: "Driver Name", label: "Driver / User", type: "text", readonly: true },
      { key: "Department", label: "Department", type: "text", readonly: true },
      { key: "Status", label: "Status", type: "text", auto: true },
      { key: "Accepted By", label: "Accepted By", type: "text", auto: true },
      { key: "Accepted Date", label: "Accepted Date", type: "text", auto: true },
      { key: "Assigned To", label: "Assigned To", type: "text", auto: true, hidden: true },
      { key: "Start Date", label: "Start Date", auto: true, hidden: true },
      { key: "Complete Date", label: "Complete Date", auto: true, hidden: true },
      { key: "Final Cost", label: "Final Cost", auto: true, hidden: true },
      { key: "Feedback", label: "Feedback", auto: true, hidden: true },
    ],
  },
    kpiReq: {
    sheet: "KPI Req",
    title: "KPI Requests",
    singular: "New KPI Request",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "KPI Name", label: "KPI Name", type: "text", required: true, placeholder: "e.g. On-Time Delivery Rate" },
      { key: "Purpose", label: "Purpose", type: "textarea", required: true, rows: 3,
        placeholder: "What does this KPI measure, and what decision or improvement will it support?" },
      { key: "Formula", label: "Formula", type: "textarea", required: true, rows: 3,
        placeholder: "e.g. (On-time trips ÷ Total trips) × 100",
        hint: "Explain how the value is calculated. Add the target or standard if you have one." },
      { key: "Data Sources", label: "Data Sources", type: "sources", required: true,
        hint: "Select every system tab the formula takes its data from." },
      { key: "Requested By", label: "Requested By", auto: true },
      { key: "Date", label: "Requested Date", type: "date", auto: true },
      { key: "Status", label: "Status", auto: true },
    ],
  },
};

// System tabs a requested KPI can take its data from
const KPI_SOURCE_TABS_ = [
  "Vehicle Master", "Drivers", "Mechanics", "Fuel Management", "Lubricant Management",
  "Service Records", "Repair Records", "License", "Insurance", "Accident Recorder",
  "Vehicle Booking", "Trip Information", "Job Request", "Workshop Jobs", "Attendance",
];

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


// ===================================================================
// 6. FORMATTERS
// ===================================================================
function formatNumber_(value) {
  const n = Number(value);
  if (isNaN(n)) return value ?? "";
  return "Rs. " + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function formatLiters_(value) {
  const n = Number(value);
  if (isNaN(n)) return value ?? "0.00";
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function todayISO_() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ✅ Vehicle total count update helper
function updateVehicleTotalCount_() {
  const el = document.getElementById("vehicleTotalCount");
  if (!el) return;
  const total = (cache.Vehicles || []).length;
  el.textContent = `Total: ${total}`;
}


// ===================================================================
// 7. CRUD RENDERER
// ===================================================================
async function renderModule(key, targetId) {
  const mod = MODULES[key];
  const resolvedTarget = targetId || `view-${key}`;
  moduleTargets[key] = resolvedTarget;
  const root = document.getElementById(resolvedTarget);

  if (root.dataset.renderedKey !== key) {
    root.dataset.renderedKey = key;

    let cardsHtml = "";
    if (key === "vehicles") {
      cardsHtml = `<div id="vehicleStatsCards" class="stats-card-container"></div>`;
    } else if (key === "fuel") {
      cardsHtml = `<div id="fuelOverview" class="fuel-overview"></div>`;
    } else if (key === "Lubricant") {
      cardsHtml = `<div id="lubeOverview" class="fuel-overview"></div>`;
    }

    const isSubModule = (resolvedTarget === "employeeContent");
const titleHtml = isSubModule ? "" : `
  <div class="view-head" style="display: flex; justify-content: space-between; align-items: center;">
    <h1 style="display: flex; align-items: baseline; gap: 16px; flex: 1; min-width: 0;">
      <span>${mod.title}</span>
      ${key === 'vehicles' ? `<span id="vehicleTotalCount" style="margin-left: auto; font-size: inherit; font-weight: 500; color: var(--muted, #64748b); white-space: nowrap;">Total: 0</span>` : ''}
    </h1>
    <div style="margin-left: 16px;">
      ${key === 'vehicles' ? `<button class="btn" id="resetVehicleFilterBtn" style="display:none; background:#00245E; color:white; padding: 6px 12px; font-size: 13px;">Show All Types</button>` : ''}
      ${key === 'License' ? `<button class="btn" id="resetLicenseFilterBtn" style="display:none; background:#00245E; color:white; padding: 6px 12px; font-size: 13px;">Show All Licenses</button>` : ''}
      ${key === 'tripInfo' ? `<button class="btn btn-amber" onclick="openTripReportModal()" style="padding: 6px 12px; font-size: 13px;">📥 Report</button>` : ''}
    </div>
  </div>
`;

    const reportTabs = ['fuel', 'Lubricant', 'serviceRecords', 'repairParts', 'Accident', 'License', 'Insurance', 'drivers', 'mechanics'];
    const showReportBtn = reportTabs.includes(key);

    root.innerHTML = `
      ${titleHtml}
      ${cardsHtml}
      <div class="toolbar">
        ${TABLE_DATE_FIELDS_[key]
          ? `<div class="tb-left"><input type="search" placeholder="Search ${mod.title.toLowerCase()}…" id="search-${key}">${tableDateBarHtml_(key)}</div>`
          : `<input type="search" placeholder="Search ${mod.title.toLowerCase()}…" id="search-${key}">`}
        <div style="display:flex; gap:10px; align-items:center;">
          ${showReportBtn ? `<button class="btn btn-amber" onclick="openGenericReportModal('${key}', '${mod.title}')">📥 Report</button>` : ''}
          ${["jobrequests", "serviceRecords", "repairParts"].includes(key) ? "" : `<button class="btn btn-amber" id="addBtn-${key}">+ Add ${mod.singular || mod.title.slice(0, -1)}</button>`}
        </div>
      </div>
      <div class="panel"><div class="panel-body table-scroll">
        <table><thead><tr>
          ${mod.fields.filter((f) => !f.hidden).map((f) => `
            <th data-col-key="${f.key}">
              <div class="th-content">
                ${f.label}
                ${f.type === "images" || f.type === "print" ? "" : `<span class="filter-icon" onclick="openColumnFilter(event, '${key}', '${f.key}', '${f.type || 'text'}')" title="Filter ${f.label}">▾</span>`}
              </div>
            </th>
          `).join("")}
          <th></th>
        </tr></thead>
        <tbody id="tbody-${key}">
          <tr><td colspan="${mod.fields.filter((f) => !f.hidden).length + 1}">Loading…</td></tr>
        </tbody>
        </table>
      </div></div>`;

    document.getElementById(`addBtn-${key}`)?.addEventListener("click", () => openForm(key));
    document.getElementById(`search-${key}`).addEventListener("input", (e) => paintRows(key, e.target.value));

    root.querySelectorAll('.col-filter').forEach(el => {
      el.addEventListener('input', () => {
        const searchVal = document.getElementById(`search-${key}`)?.value || "";
        paintRows(key, searchVal);
      });
      el.addEventListener('change', () => {
        const searchVal = document.getElementById(`search-${key}`)?.value || "";
        paintRows(key, searchVal);
      });
    });

    if (key === 'vehicles') {
      const resetBtn = document.getElementById("resetVehicleFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          currentVehicleTypeFilter_ = null;
          document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active-filter'));
          resetBtn.style.display = 'none';
          paintRows('vehicles', document.getElementById('search-vehicles').value);
        });
      }
    }
    
    if (key === 'License') {
      const resetLicBtn = document.getElementById("resetLicenseFilterBtn");
      if (resetLicBtn) {
        if (currentLicenseDateFilter_) resetLicBtn.style.display = 'block';
        resetLicBtn.addEventListener("click", () => {
          currentLicenseDateFilter_ = null;
          resetLicBtn.style.display = 'none';
          renderLicenseVisualization(); 
          paintRows('License', document.getElementById('search-License').value);
        });
      }
    }
  }

  try {
    const rows = await Api.list(mod.sheet);

    if (key === "License" || key === "Insurance") {
      if (!cache.Vehicles || cache.Vehicles.length === 0) {
        try { cache.Vehicles = await Api.list("Vehicles"); } catch (e) {}
      }
      const vehicles = cache.Vehicles || [];
      const sampleV = vehicles[0] || {};
      let userKey = null;
      const possibleKeys = ["Username", "User", "User/Driver", "Driver Name", "User Name", "Driver"];
      for (const k of possibleKeys) {
        if (sampleV[k] !== undefined) { userKey = k; break; }
      }

      const vehicleUserMap = {};
      if (userKey) {
        vehicles.forEach(v => {
          const vNo = String(v["Vehicle No"] || "").replace(/\s+/g, '').toLowerCase(); 
          if (vNo) { vehicleUserMap[vNo] = String(v[userKey] || "").trim() || "—"; }
        });
      }

      rows.forEach(r => {
        const vId = String(r.VehicleID || "").replace(/\s+/g, '').toLowerCase();
        r.User = vehicleUserMap[vId] || "—"; 
      });
    }

    cache[mod.sheet] = rows;
    const searchVal = document.getElementById(`search-${key}`)?.value || "";
    paintRows(key, searchVal);

    if (key === "vehicles") renderVehicleStatsCards();
    if (key === "vehicles") updateVehicleTotalCount_();
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview();

    root.dataset.rendered = "true";
  } catch (err) {
    const tbody = document.getElementById(`tbody-${key}`);
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="${mod.fields.filter((f) => !f.hidden).length + 1}">❌ Couldn't load data — ${err.message}</td></tr>`;
    }
  }
}

// ---- Period filter beside the search box (Fuel / Lubricant tables): same presets as the Workshop "Completed" column ----
const TABLE_DATE_FIELDS_ = { fuel: "Date", Lubricant: "Date" };
const tableDateFilter_ = { fuel: { preset: "7d", from: "", to: "" }, Lubricant: { preset: "7d", from: "", to: "" } };

function tableDateBarHtml_(key) {
  const st = tableDateFilter_[key]; const r = filterRangeOf_(st);
  return `<div class="tdf kb-done-filter" data-key="${key}">
    <select class="tdf-ctl" data-k="preset" title="Show records from">${KANBAN_DONE_PRESETS_.map(([v, l]) => `<option value="${v}" ${st.preset === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <input type="date" class="tdf-ctl" data-k="from" title="From" value="${r.from || ""}">
    <input type="date" class="tdf-ctl" data-k="to" title="To" value="${r.to || ""}">
  </div>`;
}
document.addEventListener("change", (e) => {
  const c = e.target.closest && e.target.closest(".tdf-ctl"); if (!c) return;
  const bar = c.closest(".tdf"); const key = bar.dataset.key; const st = tableDateFilter_[key];
  const fromI = bar.querySelector('[data-k="from"]'), toI = bar.querySelector('[data-k="to"]'), presetS = bar.querySelector('[data-k="preset"]');
  if (c.dataset.k === "preset") {
    st.preset = c.value;
    if (c.value === "custom") { st.from = fromI.value; st.to = toI.value; }
  } else { st.preset = "custom"; st.from = fromI.value; st.to = toI.value; presetS.value = "custom"; }   // picking a date = custom range
  const r = filterRangeOf_(st); fromI.value = r.from || ""; toI.value = r.to || "";
  paintRows(key, document.getElementById(`search-${key}`)?.value || "");
});

function paintRows(key, filterText) {
  const mod = MODULES[key];
  let rows = cache[mod.sheet] || [];
  let hiddenByPeriod = false;
  if (TABLE_DATE_FIELDS_[key]) {
    const pr = filterRangeOf_(tableDateFilter_[key]); const df = TABLE_DATE_FIELDS_[key];
    if (pr.from || pr.to) {
      const before = rows.length;
      rows = rows.filter(r => { const d = String(r[df] || "").slice(0, 10); return d && (!pr.from || d >= pr.from) && (!pr.to || d <= pr.to); });
      hiddenByPeriod = before > 0 && rows.length === 0;
    }
  }

  if (key === "drivers") {
    rows = rows.filter(r => String(r.Department || "").trim() === "Transport");
    const posFilter = document.getElementById("genRepPosition")?.value || "All";
    const statFilter = document.getElementById("genRepStatus")?.value || "All";
    if (posFilter !== "All") rows = rows.filter(r => String(r.Position || "").trim() === posFilter);
    if (statFilter !== "All") rows = rows.filter(r => String(r.Status || "").trim() === statFilter);
  } else if (key === "mechanics") {
    rows = rows.filter(r => String(r.Department || "").trim() === "Automobile");
    const posFilter = document.getElementById("genRepPosition")?.value || "All";
    const statFilter = document.getElementById("genRepStatus")?.value || "All";
    if (posFilter !== "All") rows = rows.filter(r => String(r.Position || "").trim() === posFilter);
    if (statFilter !== "All") rows = rows.filter(r => String(r.Status || "").trim() === statFilter);
  }

  Object.keys(activeColumnFilters_).forEach(filterKey => {
    const [tableKey, colKey] = filterKey.split("_");
    if (tableKey === key) {
      let filterVals = activeColumnFilters_[filterKey];
      if (!Array.isArray(filterVals)) filterVals = [filterVals];
      rows = rows.filter(r => {
        const cellValue = String(r[colKey] || "").trim().toLowerCase();
        return filterVals.some(val => String(val).toLowerCase() === cellValue);
      });
    }
  });

  if (key === 'vehicles' && currentVehicleTypeFilter_ && Array.isArray(currentVehicleTypeFilter_.types)) {
    rows = rows.filter(v => {
      const type = String(v.Type || "").toLowerCase().trim();
      return currentVehicleTypeFilter_.types.some(t => type.includes(String(t).toLowerCase().trim()));
    });
  }

  rows = rows.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(filterText.toLowerCase())
  );

  if (key === 'License' && currentLicenseDateFilter_) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextYear = today.getFullYear() + 1;

    if (currentLicenseDateFilter_.type === 'date') {
      rows = rows.filter(r => String(r.ToDate).split("T")[0] === currentLicenseDateFilter_.date);
    } 
    else if (currentLicenseDateFilter_.type === 'expired') {
      rows = rows.filter(r => {
        if (!r.ToDate) return false;
        const tDate = new Date(r.ToDate);
        tDate.setHours(0, 0, 0, 0);
        return tDate < today;
      });
    }
    else if (currentLicenseDateFilter_.type === 'updatedNextYear' || currentLicenseDateFilter_.type === 'remaining') {
      const allLicenses = cache['License'] || [];
      const latestMap = {};
      allLicenses.forEach(r => {
        if (!r.VehicleID || !r.ToDate) return;
        if (!latestMap[r.VehicleID] || new Date(r.ToDate) > new Date(latestMap[r.VehicleID].ToDate)) {
          latestMap[r.VehicleID] = r;
        }
      });

      rows = rows.filter(r => {
        const latest = latestMap[r.VehicleID];
        const toYear = latest ? new Date(latest.ToDate).getFullYear() : 0;
        if (currentLicenseDateFilter_.type === 'updatedNextYear') return toYear >= nextYear;
        else if (currentLicenseDateFilter_.type === 'remaining') return toYear < nextYear;
        return true;
      });
    }
  }

  const tbody = document.getElementById(`tbody-${key}`);
  const colCount = mod.fields.filter((f) => !f.hidden).length + 1;

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="${colCount}">${hiddenByPeriod ? "No records in this period. Change the date filter above." : "No records yet."}</td></tr>`;
    return;
  }

  const noEditTabs = (currentUser && currentUser.noEditTabs) || [];
  const noDeleteTabs = (currentUser && currentUser.noDeleteTabs) || [];
  const canEdit = !noEditTabs.includes(key.toLowerCase());
  const canDelete = !noDeleteTabs.includes(key.toLowerCase());

  tbody.innerHTML = rows
    .map(
      (r) => `<tr data-id="${r[mod.idField]}">
        ${mod.fields.filter((f) => !f.hidden).map((f) => `<td>${statusCell(f, r[f.key], r)}</td>`).join("")}
        <td class="row-actions">
          ${canEdit ? `<button title="Edit" onclick='openForm("${key}", ${JSON.stringify(r).replace(/'/g, "&apos;")})'>✎</button>` : ""}
          ${canDelete ? `<button title="Delete" onclick='removeRow("${key}", "${r[mod.idField]}")'>🗑</button>` : ""}
        </td>
      </tr>`
    )
    .join("");

  if (pendingHighlightVehicle_ && (key === "License" || key === "Insurance")) {
    const modData = MODULES[key];
    const record = (cache[modData.sheet] || []).find(r => String(r.VehicleID) === String(pendingHighlightVehicle_));
    if (record) {
      const rowId = record[modData.idField];
      const tr = tbody.querySelector(`tr[data-id="${rowId}"]`);
      if (tr) {
        tr.classList.add("row-highlight-animation");
        setTimeout(() => { tr.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);
        setTimeout(() => tr.classList.remove("row-highlight-animation"), 3000);
      }
    }
    pendingHighlightVehicle_ = null;
  }

  updateColumnFilterStyles(key);
}

function updateColumnFilterStyles(tableKey) {
  const resolvedTarget = moduleTargets[tableKey] || `view-${tableKey}`;
  const root = document.getElementById(resolvedTarget);
  if (!root) return;

  root.querySelectorAll("th[data-col-key]").forEach(th => {
    const colKey = th.dataset.colKey;
    const filterKey = `${tableKey}_${colKey}`;
    if (activeColumnFilters_[filterKey] && activeColumnFilters_[filterKey].length > 0) {
      th.classList.add("filter-active");
    } else {
      th.classList.remove("filter-active");
    }
  });
}

function renderSingleRow(key, row) {
  const mod = MODULES[key];
  const noEditTabs = (currentUser && currentUser.noEditTabs) || [];
  const noDeleteTabs = (currentUser && currentUser.noDeleteTabs) || [];
  const canEdit = !noEditTabs.includes(key.toLowerCase());
  const canDelete = !noDeleteTabs.includes(key.toLowerCase());

  return `<tr data-id="${row[mod.idField]}">
    ${mod.fields.filter((f) => !f.hidden).map((f) => `<td>${statusCell(f, row[f.key], row)}</td>`).join("")}
    <td class="row-actions">
      ${canEdit ? `<button title="Edit" onclick='openForm("${key}", ${JSON.stringify(row).replace(/'/g, "&apos;")})'>✎</button>` : ""}
      ${canDelete ? `<button title="Delete" onclick='removeRow("${key}", "${row[mod.idField]}")'>🗑</button>` : ""}
    </td>
  </tr>`;
}

// "14:30" → "2:30 PM" (leaves empty / unrecognised values untouched)
function formatTime12_(value) {
  if (value === undefined || value === null || value === "") return value;
  const m = String(value).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/);
  if (!m) return value;
  let h = parseInt(m[1], 10);
  if (m[3]) return `${h}:${m[2]} ${m[3].toUpperCase()}`;
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m[2]} ${ampm}`;
}

function statusCell(field, value, row) {
  if (field.type === "print") {
    const vNo = row && row["Vehicle No"];
    if (!vNo) return "";
    return `<button type="button" class="btn vprint-btn" title="View the full vehicle report (then Print or Save as PDF)" onclick='openVehicleReport_(${JSON.stringify(String(vNo)).replace(/'/g, "&apos;")})'>👁 View</button>`;
  }
  if (field.type === "images") {
    const vNo = row && row["Vehicle No"];
    if (!vNo) return "";
    const count = vehicleImageUrls_(row).filter(Boolean).length;
    return `<button type="button" class="btn vimg-btn ${count ? "has-images" : ""}" onclick='openVehicleImagesModal_(${JSON.stringify(String(vNo)).replace(/'/g, "&apos;")})'>🖼 Images (${count}/3)</button>`;
  }
  if (field.type === "time") return formatTime12_(value);

  if ((field.key === "LicenseExpiry" || field.key === "InsuranceExpiry") && row && row["ToDate"]) {
    const toDate = new Date(row["ToDate"]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    toDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((toDate - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `<span style="color:#dc2626; font-weight:bold;">Expired (${Math.abs(diffDays)}d ago)</span>`;
    else if (diffDays === 0) return `<span style="color:#dc2626; font-weight:bold;">Expires Today</span>`;
    else if (diffDays <= 7) return `<span style="color:#d97706; font-weight:bold;">${diffDays} Days</span>`;
    else return `<span style="color:#16a34a; font-weight:bold;">${diffDays} Days</span>`;
  }

  if (field.key === "Status" && value) {
    const map = { 
      Active: "badge-green", "In Service": "badge-amber", Inactive: "badge-red",
      Requested: "badge-purple", Pending: "badge-amber", "In Progress": "badge-blue", Completed: "badge-green", Rejected: "badge-red"
    };
    return `<span class="badge ${map[value] || "badge-green"}">${value}</span>`;
  }
  
  if (field.key === "Cost" && value !== "" && value !== undefined) return formatNumber_(value);

  if (field.type === "checkbox") {
    if (value === "Yes" || value === "TRUE" || value === true) return `<span class="badge badge-green" style="border-radius: 4px; padding: 3px 8px; font-size: 11px;">✔ Yes</span>`;
    return `<span style="color:#ccc; font-size:12px;">—</span>`;
  }

  if (String(field.key).toLowerCase().includes("reminder")) {
    if (value && value !== "") {
      const dateOnly = String(value).split(" ")[0];
      return `<span class="badge badge-green" title="Sent on: ${value}">✅ Sent ${dateOnly}</span>`;
    } else return `<span style="color:#ccc; font-size:12px;">—</span>`;
  }

  return value ?? "";
}


// ===================================================================
// 8. MODAL FORM
// ===================================================================
const modalBackdrop = document.getElementById("modalBackdrop");
const modalForm = document.getElementById("modalForm");
const modalTitle = document.getElementById("modalTitle");
document.getElementById("modalCloseBtn")?.addEventListener("click", closeForm);

async function openForm(key, existing) {
  if (key === "tripInfo") { openTripInfoModal(existing, !!existing); return; }
  
  if (key === "mailSettings") modalForm.style.gridTemplateColumns = "1fr";
  else modalForm.style.gridTemplateColumns = "1fr";

  activeModuleKey = key;
  const mod = MODULES[key];
  const singularName = mod.singular || mod.title.slice(0, -1);
  modalTitle.textContent = existing ? `Edit ${singularName}` : `Add ${singularName}`;
  const modalBox = modalBackdrop.querySelector(".modal");
  if (modalBox) modalBox.style.maxWidth = key === "kpiReq" ? "640px" : "";

  if (mod.defaultDept) modalForm.dataset.defaultDept = mod.defaultDept;
  else delete modalForm.dataset.defaultDept;

  modalForm.innerHTML = mod.fields.filter((f) => !f.auto).map((f) => {
        if ((key === "jobcards" || key === "jobrequests") && f.key === "Assigned To" && !existing) return "";
        // New Job Request from Workshop Jobs: these two are filled in later (accept / complete), so they are not asked here
        if (key === "jobcards" && !existing && f.key === "Other Details") return "";
        // Remarks is filled when the job is completed (Final Remarks), so it is not asked when creating or editing a job
        if (key === "jobcards" && f.key === "Remarks") return "";
        if ((key === "jobcards" || key === "jobrequests") && f.key === "Requested By" && !existing) {
          return `<label class="field"><span>${f.label}</span><input name="${f.key}" value="${currentUser.username}" readonly style="background:#f0f0f0; cursor:not-allowed;"></label>`;
        }

        const val = existing ? existing[f.key] ?? "" : "";
        if (f.type === "select") {
          return `<label class="field"><span>${f.label}</span><select name="${f.key}">${f.options.map((o) => `<option ${o === val ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
        }
        if (f.type === "date") {
          const dateVal = val || (!existing ? todayISO_() : "");
          return `<label class="field"><span>${f.label}</span><input type="date" name="${f.key}" value="${dateVal}" ${f.required ? "required" : ""}></label>`;
        }
        if (f.type === "jobdetail") {
          return `<label class="field jt-detail" style="display:none;"><span class="jt-detail-label">Type</span><select name="Type" class="jt-detail-select" disabled></select></label>`;
        }
        if (f.type === "yesno") {
          return `<div class="field"><span>${f.label}</span>
            <div class="yn-group" data-yn="${f.key}">
              <label class="yn-opt"><input type="checkbox" value="Yes" ${val === "Yes" ? "checked" : ""}><span>Yes</span></label>
              <label class="yn-opt"><input type="checkbox" value="No" ${val === "No" ? "checked" : ""}><span>No</span></label>
            </div>
            <input type="hidden" name="${f.key}" value="${val === "Yes" || val === "No" ? val : ""}"></div>`;
        }
        if (f.type === "sources") {
          const picked = String(val || "").split(",").map((s) => s.trim()).filter(Boolean);
          const other = picked.filter((s) => !KPI_SOURCE_TABS_.includes(s)).join(", ");
          return `<div class="field kpi-src-field"><span>${f.label}${f.required ? " *" : ""}</span>
            ${f.hint ? `<small class="field-hint">${f.hint}</small>` : ""}
            <div class="kpi-src-grid">${KPI_SOURCE_TABS_.map((t) => `<label class="kpi-src-chip"><input type="checkbox" name="__src" value="${t}" ${picked.includes(t) ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
            <input type="text" name="__srcOther" value="${other}" placeholder="Other source (optional): type it here" class="kpi-src-other">
          </div>`;
        }
        if (f.type === "textarea") {
  return `<label class="field"><span>${f.label}${f.required && f.rows ? " *" : ""}</span>${f.hint ? `<small class="field-hint">${f.hint}</small>` : ""}<textarea name="${f.key}" rows="${f.rows || 8}" ${f.placeholder ? `placeholder="${f.placeholder}"` : ""} style="padding:12px; border:1px solid var(--line); border-radius:8px; font-size:14px; font-family:var(--body); resize:vertical;" ${f.required ? "required" : ""}>${val}</textarea></label>`;
}
        if (f.type === "time") {
          return `<label class="field"><span>${f.label}</span><input type="time" name="${f.key}" value="${val}" ${f.required ? "required" : ""}></label>`;
        }
        if (f.type === "checkbox") {
          const isChecked = (val === "Yes" || val === "TRUE" || val === true) ? "checked" : "";
          return `<label class="field" style="flex-direction: row; align-items: center; gap: 10px; cursor: pointer; background: #f8faff; padding: 8px 12px; border-radius: 8px; border: 1px solid #dbe4ff;"><input type="checkbox" name="${f.key}" ${isChecked} style="width: 18px; height: 18px; margin: 0; accent-color: var(--steel);"><span style="font-weight: 700; color: var(--navy); font-size: 14px;">${f.label}</span></label>`;
        }
        // ✅ Vehicle Number field වලට Autocomplete wrapper එක දාමු
        if (f.key === "Vehicle No" || f.key === "VehicleID") {
          return `<label class="field"><span>${f.label}</span>
            <div class="vehicle-ac-wrap">
              <input name="${f.key}" class="vehicle-autocomplete-input" value="${val}" autocomplete="off" ${f.required ? "required" : ""} ${f.readonly ? "readonly style='background:#f0f0f0; cursor:not-allowed;'" : ""}>
            </div>
          </label>`;
        }

        return `<label class="field"><span>${f.label}${f.required && f.placeholder ? " *" : ""}</span>${f.hint ? `<small class="field-hint">${f.hint}</small>` : ""}
          <input name="${f.key}" value="${val}" ${f.placeholder ? `placeholder="${f.placeholder}"` : ""} ${f.required ? "required" : ""} ${f.readonly ? "readonly style='background:#f0f0f0; cursor:not-allowed;'" : ""}>
        </label>`;
      }).join("") +
    `<button class="btn btn-primary" type="submit" id="modalSubmitBtn">${key === "kpiReq" ? "Submit Request" : (existing ? "Save changes" : "Add")}</button>`;

  if (key === "kpiReq") {
    modalTitle.textContent = "Request a New KPI";
    modalForm.insertAdjacentHTML("afterbegin", `<p class="form-intro">Tell us what you would like to measure. The MIS team will review your request and get back to you.</p>`);
  }

  if (key === "jobcards") {
    const jtSel = modalForm.querySelector('select[name="Job Type"]');
    const wrap = modalForm.querySelector(".jt-detail");
    if (jtSel && wrap) {
      const lab = wrap.querySelector(".jt-detail-label"), sel = wrap.querySelector(".jt-detail-select");
      const REPAIR_AREAS = ["-", "Engine System", "Brake System", "Light System", "Electrical System", "Suspension System", "AC System", "Body/Chassis", "Other"];
      const SERVICE_TYPES = ["Normal Service", "Full Service"];
      const updateDetail = (keep) => {
        const t = jtSel.value;
        const list = t === "Repair" ? REPAIR_AREAS : (t === "Service" ? SERVICE_TYPES : null);
        if (!list) { wrap.style.display = "none"; sel.disabled = true; sel.innerHTML = ""; return; }     // Inspection / Other: nothing extra
        lab.textContent = t === "Repair" ? "Repair Area" : "Service Type";
        sel.innerHTML = list.map((o) => `<option ${o === keep ? "selected" : ""}>${o}</option>`).join("");
        sel.disabled = false; wrap.style.display = "";
      };
      jtSel.addEventListener("change", () => updateDetail(""));
      updateDetail(existing ? existing["Type"] : "");
    }
  }

  modalForm.querySelectorAll(".yn-group[data-yn]").forEach((g) => {
    const hid = modalForm.querySelector(`input[type="hidden"][name="${g.dataset.yn}"]`);
    const boxes = g.querySelectorAll('input[type="checkbox"]');
    boxes.forEach((b) => b.addEventListener("change", () => {
      if (b.checked) boxes.forEach((o) => { if (o !== b) o.checked = false; });
      hid.value = b.checked ? b.value : "";
    }));
  });

  if (existing) modalForm.dataset.id = existing[mod.idField];
  else delete modalForm.dataset.id;

  const computedField = mod.fields.find((f) => f.computedFrom);
  if (computedField) {
    const sourceInput = modalForm.querySelector(`[name="${computedField.computedFrom}"]`);
    if (sourceInput) {
      if (existing && existing[computedField.key] !== undefined) modalForm.dataset[computedField.key] = existing[computedField.key];
      const updateDaysLeft_ = () => {
        if (!sourceInput.value) { delete modalForm.dataset[computedField.key]; return; }
        const toDate = new Date(sourceInput.value);
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const daysLeft = Math.round((toDate - today) / 86400000);
        modalForm.dataset[computedField.key] = daysLeft;
        const displayField = modalForm.querySelector(`[name="${computedField.key}"]`);
        if (displayField && displayField.type === "text") {
          displayField.value = daysLeft; displayField.readOnly = true; displayField.style.background = "#f0f0f0";
        }
      };
      sourceInput.addEventListener("change", updateDaysLeft_);
      sourceInput.addEventListener("input", updateDaysLeft_);
      updateDaysLeft_();
    }
  }

  if (key === "License" || key === "Insurance") {
    const fromInput = modalForm.querySelector(`[name="FromDate"]`);
    const toInput = modalForm.querySelector(`[name="ToDate"]`);
    if (fromInput && toInput) {
      fromInput.addEventListener("change", () => {
        if (!fromInput.value) return;
        const fromDate = new Date(fromInput.value); fromDate.setFullYear(fromDate.getFullYear() + 1); fromDate.setDate(fromDate.getDate() - 1);
        const y = fromDate.getFullYear(); const m = String(fromDate.getMonth() + 1).padStart(2, '0'); const d = String(fromDate.getDate()).padStart(2, '0');
        toInput.value = `${y}-${m}-${d}`;
        toInput.dispatchEvent(new Event("change")); toInput.dispatchEvent(new Event("input"));
      });
    }
  }

  if (key === "jobrequests" && !existing) {
    const vInput = modalForm.querySelector('[name="Vehicle No"]');
    if (vInput) {
      vInput.addEventListener("input", (e) => {
        const vNo = e.target.value.trim().toLowerCase();
        const vehicles = cache.Vehicles || [];
        const v = vehicles.find(x => String(x["Vehicle No"] || "").trim().toLowerCase() === vNo);
        const dInput = modalForm.querySelector('[name="Driver Name"]');
        const deptInput = modalForm.querySelector('[name="Department"]');
        if (v) {
          if (dInput) dInput.value = v.Username || v.User || "—";
          if (deptInput) deptInput.value = v.Department || "—";
        } else {
          if (dInput) dInput.value = ""; if (deptInput) deptInput.value = "";
        }
      });
    }
  }

  // ✅ හැදුවු Vehicle Input වලට Autocomplete එක Attach කරන්න
  modalForm.querySelectorAll('.vehicle-autocomplete-input').forEach(input => {
    attachVehicleAutocomplete_(input);
  });

  modalBackdrop.classList.add("open");

  // ✅ Bookings — වෙලාවට අනුව Vehicles සහ Drivers පෙන්නන Logic එක
  if (key === "bookings") {
    setupBookingAvailabilityLogic_(existing);
  }
}

// ✅ Vehicle No Autocomplete Logic
function attachVehicleAutocomplete_(inputEl) {
  // ලඟම තියෙන wrapper එක හොයාගන්න
  const wrap = inputEl.closest('.vehicle-ac-wrap');
  if (!wrap) return;

  // Dropdown එක හදන්න
  const dropdown = document.createElement('div');
  dropdown.className = 'vehicle-ac-dropdown';
  wrap.appendChild(dropdown);

  // වාහන ලැයිස්තුව ගන්න Function එක
  const getVehicles = () => {
    return (cache.Vehicles || []).map(v => String(v["Vehicle No"] || "").trim()).filter(Boolean).sort();
  };

  const renderList = (filterText) => {
    const list = getVehicles();
    const filtered = filterText 
      ? list.filter(v => v.toLowerCase().includes(filterText.toLowerCase())) 
      : list;

    if (!filtered.length) {
      dropdown.innerHTML = `<div class="vehicle-ac-item" style="color:#999; cursor:default;">No vehicles found</div>`;
      return;
    }

    dropdown.innerHTML = filtered.map(v => 
      `<div class="vehicle-ac-item" data-val="${v}">${v}</div>`
    ).join("");

    // Click කරාම අගය දාන්න Event එක
    dropdown.querySelectorAll('.vehicle-ac-item[data-val]').forEach(item => {
      item.addEventListener('mousedown', (e) => {
        e.preventDefault(); // Input එකේ focus එක යන එක නවත්තන්න
        inputEl.value = item.dataset.val;
        dropdown.classList.remove('open');
        
        // අනිත් fields auto-fill වෙන්න ඕන නම් (උදා: Job Requests) මේ event එක trigger කරන්න
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  };

  // Focus වුනාම ලැයිස්තුව පෙන්නන්න
  inputEl.addEventListener('focus', () => {
    renderList(inputEl.value);
    dropdown.classList.add('open');
  });

  // Type කරද්දී filter කරන්න
  inputEl.addEventListener('input', () => {
    renderList(inputEl.value);
    dropdown.classList.add('open');
  });

  // එළියට click කරාම වහන්න
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });

  // Enter ඔබද්දී පළවෙනි එක තෝරන්න
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dropdown.classList.remove('open');
    }
    if (e.key === 'Enter') {
      const firstItem = dropdown.querySelector('.vehicle-ac-item[data-val]');
      if (firstItem && dropdown.classList.contains('open')) {
        e.preventDefault();
        inputEl.value = firstItem.dataset.val;
        dropdown.classList.remove('open');
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
}

async function setupBookingAvailabilityLogic_(existing) {
  const form = modalForm;
  const fromDateInput = form.querySelector('[name="From Date"]');
  const fromTimeInput = form.querySelector('[name="From Time"]');
  const toDateInput = form.querySelector('[name="To Date"]');
  const toTimeInput = form.querySelector('[name="To Time"]');
  const typeSelect = form.querySelector('[name="Transport Type"]');
  const vehicleSelect = form.querySelector('[name="Vehicle No"]');
  const driverSelect = form.querySelector('[name="Driver Name"]');

  if (!fromDateInput || !vehicleSelect || !typeSelect) return;

  const originalVehicle = existing ? existing["Vehicle No"] : "";
  const originalDriver = existing ? existing["Driver Name"] : "";

  vehicleSelect.innerHTML = `<option value="">Loading vehicles...</option>`;
  if (driverSelect) driverSelect.innerHTML = `<option value="">Loading drivers...</option>`;
  typeSelect.innerHTML = `<option value="">Loading types...</option>`;

  if (!cache.Vehicles || cache.Vehicles.length === 0) try { cache.Vehicles = await Api.list("Vehicles"); } catch (e) {}
  if (!cache.Drivers || cache.Drivers.length === 0) try { cache.Drivers = await Api.list("Drivers"); } catch (e) {}
  if (!cache.Bookings) try { cache.Bookings = await Api.list("Bookings"); } catch (e) {}

  const allVehicles = cache.Vehicles || [];
  const uniquePurposes = [...new Set(allVehicles.map(v => String(v.Purpose || "").trim()).filter(Boolean))].sort();
  typeSelect.innerHTML = `<option value="">— Select Type —</option>` + uniquePurposes.map(p => `<option value="${p}">${p}</option>`).join("");

  if (existing && originalVehicle) {
    const foundV = allVehicles.find(v => String(v["Vehicle No"]).trim() === String(originalVehicle).trim());
    if (foundV && foundV.Purpose) typeSelect.value = foundV.Purpose;
  }

  const refreshDropdowns = () => {
    const fDate = fromDateInput.value, fTime = fromTimeInput.value, tDate = toDateInput.value, tTime = toTimeInput.value, selectedType = typeSelect.value;

    if (!fDate || !fTime || !tDate || !tTime) {
      vehicleSelect.innerHTML = `<option value="">Select all dates & times first</option>`;
      if (driverSelect) driverSelect.innerHTML = `<option value="">Select all dates & times first</option>`;
      return;
    }
    if (!selectedType) {
      vehicleSelect.innerHTML = `<option value="">Select Transport Type first</option>`;
      if (driverSelect) driverSelect.innerHTML = `<option value="">Select Transport Type first</option>`;
      return;
    }

    const newStart = new Date(`${fDate}T${fTime}`); const newEnd = new Date(`${tDate}T${tTime}`);
    if (newStart >= newEnd) {
      vehicleSelect.innerHTML = `<option value="">Invalid time range</option>`;
      if (driverSelect) driverSelect.innerHTML = `<option value="">Invalid time range</option>`;
      return;
    }

    const currentBookingId = existing ? existing.ID : null; const bookings = cache.Bookings || [];
    const busyVehicles = new Set(); const busyDrivers = new Set();

    bookings.forEach(b => {
      if (b.Status === "Rejected") return;
      if (currentBookingId && String(b.ID) === String(currentBookingId)) return;
      const bStart = new Date(`${b["From Date"]}T${b["From Time"] || "00:00"}`); const bEnd = new Date(`${b["To Date"]}T${b["To Time"] || "23:59"}`);
      if (newStart < bEnd && newEnd > bStart) {
        if (b["Vehicle No"]) busyVehicles.add(String(b["Vehicle No"]).trim().toUpperCase());
        if (b["Driver Name"]) busyDrivers.add(String(b["Driver Name"]).trim().toUpperCase());
      }
    });

    const availableVehicles = allVehicles.filter(v => {
      const vNo = String(v["Vehicle No"] || "").trim().toUpperCase(); const purpose = String(v.Purpose || "").trim().toLowerCase(); 
      return vNo && purpose === selectedType.toLowerCase() && !busyVehicles.has(vNo);
    });

    const availableDrivers = (cache.Drivers || []).filter(d => {
      const dName = String(d.Name || "").trim().toUpperCase(); const status = String(d.Status || "Active").trim(); const position = String(d.Position || "").trim().toLowerCase(); 
      return dName && status === "Active" && position === "transport driver" && !busyDrivers.has(dName);
    });

    vehicleSelect.innerHTML = `<option value="">— Select Vehicle —</option>` + availableVehicles.map(v => {
        const status = String(v.Status || "Active").trim();
        let icon = status === "Active" ? "🟢" : (status === "In Service" ? "🟡" : "🔴");
        return `<option value="${v["Vehicle No"]}">${icon} ${v["Vehicle No"]} (${status})</option>`;
      }).join("");
      
    if (driverSelect) {
      driverSelect.innerHTML = `<option value="">— Select Driver —</option>` + availableDrivers.map(d => `<option value="${d.Name}">${d.Name}</option>`).join("");
    }

    if (originalVehicle) { const opt = Array.from(vehicleSelect.options).find(o => o.value === originalVehicle); if (opt) vehicleSelect.value = originalVehicle; }
    if (originalDriver && driverSelect) { const opt = Array.from(driverSelect.options).find(o => o.value === originalDriver); if (opt) driverSelect.value = originalDriver; }
  };

  [fromDateInput, fromTimeInput, toDateInput, toTimeInput, typeSelect].forEach(input => {
    input.addEventListener("change", () => { refreshDropdowns(); showExpiryNote(); });
    input.addEventListener("input", () => { refreshDropdowns(); showExpiryNote(); });
  });

  // ---- License / Insurance expiry note (shown only when expiring within 10 days or already expired) ----
  const fieldLabel = vehicleSelect.closest("label");
  let expiryNote = null;
  const showExpiryNote = async () => {
    const vNo = String(vehicleSelect.value || "").trim();
    if (expiryNote) { expiryNote.remove(); expiryNote = null; }
    if (!vNo || !fieldLabel) return;
    if (!cache.License) try { cache.License = await Api.list("License"); } catch (e) { cache.License = []; }
    if (!cache.Insurance) try { cache.Insurance = await Api.list("Insurance"); } catch (e) { cache.Insurance = []; }
    if (String(vehicleSelect.value || "").trim() !== vNo) return; // selection changed while loading

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const daysLeftFor = (rows) => {
      let latest = null;
      rows.forEach((r) => { if (String(r.VehicleID || "").trim().toUpperCase() === vNo.toUpperCase() && r.ToDate) latest = r; });
      if (!latest) return null;
      const d = new Date(latest.ToDate); d.setHours(0, 0, 0, 0);
      return isNaN(d) ? null : { days: Math.round((d - today) / 86400000), date: String(latest.ToDate).split("T")[0] };
    };
    const describe = (label, info) => {
      if (!info || info.days > 10) return null;
      if (info.days < 0) return { text: `${label} expired ${Math.abs(info.days)} day${Math.abs(info.days) === 1 ? "" : "s"} ago (${info.date})`, level: "expired" };
      if (info.days === 0) return { text: `${label} expires today (${info.date})`, level: "expired" };
      return { text: `${label} expires in ${info.days} day${info.days === 1 ? "" : "s"} (${info.date})`, level: "warning" };
    };
    const items = [describe("License", daysLeftFor(cache.License || [])), describe("Insurance", daysLeftFor(cache.Insurance || []))].filter(Boolean);
    if (!items.length) return;

    expiryNote = document.createElement("div");
    expiryNote.className = "vehicle-expiry-note" + (items.some(i => i.level === "expired") ? " expired" : "");
    expiryNote.innerHTML = `<b>⚠️ Heads up for ${vNo}</b>` + items.map(i => `<div>${i.text}</div>`).join("");
    fieldLabel.insertAdjacentElement("afterend", expiryNote);
  };
  vehicleSelect.addEventListener("change", showExpiryNote);

  refreshDropdowns();
  showExpiryNote();
}

function closeForm() { modalBackdrop.classList.remove("open"); modalForm.reset(); }

function clearModalFormForNextEntry_() {
  const mod = MODULES[activeModuleKey]; if (!mod) return;
  modalForm.reset(); delete modalForm.dataset.id;
  mod.fields.filter((f) => !f.auto).forEach((f) => {
    const el = modalForm.querySelector(`[name="${f.key}"]`); if (!el) return;
    if (f.type === "date") el.value = todayISO_();
    else if (f.type === "select") el.selectedIndex = 0;
    else el.value = "";
  });
  const computedField = mod.fields.find((f) => f.computedFrom);
  if (computedField) {
    delete modalForm.dataset[computedField.key];
    const sourceInput = modalForm.querySelector(`[name="${computedField.computedFrom}"]`);
    if (sourceInput && sourceInput.value) sourceInput.dispatchEvent(new Event("change"));
  }
  const firstInput = modalForm.querySelector("input:not([readonly]):not([type=date]), select, input");
  if (firstInput) setTimeout(() => firstInput.focus(), 50);
}

function showModalSavedToast_() {
  const head = modalForm.previousElementSibling; if (!head) return;
  let toast = head.querySelector(".modal-save-toast");
  if (!toast) {
    toast = document.createElement("span"); toast.className = "modal-save-toast"; head.appendChild(toast);
  }
  toast.textContent = "Saved ✓"; toast.classList.add("show");
  clearTimeout(toast._timeout); toast._timeout = setTimeout(() => toast.classList.remove("show"), 1400);
}

modalForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = modalForm.querySelector("#modalSubmitBtn");
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true; submitBtn.textContent = "Saving...";

  const mod = MODULES[activeModuleKey];
  const formData = new FormData(modalForm);
  const data = Object.fromEntries(formData.entries());

  // KPI request: Data Sources = ticked system tabs (+ optional "other" text)
  if (activeModuleKey === "kpiReq") {
    const sources = formData.getAll("__src");
    const other = String(formData.get("__srcOther") || "").trim();
    if (other) sources.push(other);
    delete data["__src"]; delete data["__srcOther"];
    if (!sources.length) {
      alert("Please select at least one data source (system tab).");
      submitBtn.disabled = false; submitBtn.textContent = originalText;
      return;
    }
    data["Data Sources"] = sources.join(", ");
  }

  mod.fields.filter(f => f.type === "checkbox").forEach(f => { data[f.key] = formData.has(f.key) ? "Yes" : "No"; });
  const computedField = mod.fields.find((f) => f.computedFrom);
  if (computedField && modalForm.dataset[computedField.key] !== undefined) data[computedField.key] = modalForm.dataset[computedField.key];

  Object.keys(data).forEach((key) => { if (data[key] === "") delete data[key]; });

  if (modalForm.dataset.defaultDept) data["Department"] = modalForm.dataset.defaultDept;
  if (activeModuleKey === "drivers" || activeModuleKey === "mechanics") { if (!data["Status"]) data["Status"] = "Active"; }

  try {
    const isUpdate = !!modalForm.dataset.id;
    const username = (currentUser && currentUser.username) || "";

    if (isUpdate) {
      data[mod.idField] = modalForm.dataset.id;
      if (activeModuleKey === "jobcards" && data["Type"] === undefined) data["Type"] = "";
      await Api.update(mod.sheet, data, username);
    } else {
      if (activeModuleKey === "bookings") {
        data["Status"] = "Pending"; data["Approved By"] = ""; data["Booking Number"] = generateNextBookingNumber_();
      }
      if (activeModuleKey === "jobrequests") {
        data["Status"] = "Requested"; data["Accepted By"] = "";
      } else if (activeModuleKey === "jobcards") {
        data["Status"] = "Pending"; 
      } else if (activeModuleKey === "kpiReq") {
        data["Status"] = "Pending";
        data["Requested By"] = username;
        data["Date"] = todayISO_();
      }

      const response = await Api.add(mod.sheet, data, username);
      data[mod.idField] = response.id;

      const tz = "Asia/Colombo";
      const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 19);
      if (mod.fields.some((f) => f.key === "Enterd Date & Time")) data["Enterd Date & Time"] = now;
      if (mod.fields.some((f) => f.key === "Entered By")) data["Entered By"] = username;
      if (mod.fields.some((f) => f.key === "Last Edit Date")) data["Last Edit Date"] = "";

      if (activeModuleKey === "vehicles") {
        const newVehicleNo = data["Vehicle No"];
        if (newVehicleNo) {
          try {
            await Api.add("License", { VehicleID: newVehicleNo, "Enterd Date & Time": now, "Entered By": username }, username);
            await Api.add("Insurance", { VehicleID: newVehicleNo, "Enterd Date & Time": now, "Entered By": username }, username);
            delete cache["License"]; delete cache["Insurance"];
            const licContent = document.getElementById("licenseInsuranceContent");
            if (licContent) licContent.dataset.renderedKey = "";
          } catch (err) {
            console.error("Auto-create API Error:", err);
            alert("⚠️ Vehicle saved, but License/Insurance creation failed!\n\nReason: " + err.message);
          }
        }
      }
    }

    submitBtn.disabled = false; submitBtn.textContent = originalText;

    if (isUpdate) closeForm();
    else if (activeModuleKey === "kpiReq") {
      closeForm();
      setTimeout(() => alert("✅ KPI Request submitted successfully!\n\nOur team will review it and get back to you."), 100);
    }
    else { clearModalFormForNextEntry_(); showModalSavedToast_(); }

    const key = activeModuleKey;
    if (key === "bookings") loadBookingsView(); 
    else if (key === "jobcards") loadJobCardsView();
    else {
      const searchInput = document.getElementById(`search-${key}`);
      const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
      const tbody = document.getElementById(`tbody-${key}`);

      if (isUpdate) {
        const cacheIndex = cache[mod.sheet].findIndex((r) => String(r[mod.idField]) === String(data.id));
        // merge so columns not in the form (e.g. vehicle Image columns) are kept
        const mergedRow = cacheIndex !== -1 ? { ...cache[mod.sheet][cacheIndex], ...data } : data;
        if (cacheIndex !== -1) cache[mod.sheet][cacheIndex] = mergedRow;
        const existingRow = tbody.querySelector(`tr[data-id="${data.id}"]`);
        if (existingRow) existingRow.outerHTML = renderSingleRow(key, mergedRow);
        else { cache[mod.sheet] = await Api.list(mod.sheet); paintRows(key, searchInput ? searchInput.value : ""); }
      } else {
        if (key === "License" || key === "Insurance") {
          const vehicles = cache.Vehicles || []; const sampleV = vehicles[0] || {};
          let userKey = null; const possibleKeys = ["Username", "User", "User/Driver", "Driver Name", "User Name", "Driver"];
          for (const k of possibleKeys) { if (sampleV[k] !== undefined) { userKey = k; break; } }
          const vId = String(data.VehicleID || "").replace(/\s+/g, '').toLowerCase();
          const found = vehicles.find(x => String(x["Vehicle No"] || "").replace(/\s+/g, '').toLowerCase() === vId);
          data.User = (found && userKey) ? (String(found[userKey] || "").trim() || "—") : "—";
        }
        if (!cache[mod.sheet]) cache[mod.sheet] = [];
        cache[mod.sheet].push(data);
        if (tbody) {
          const rowString = JSON.stringify(data).toLowerCase();
          if (rowString.includes(searchTerm)) tbody.insertAdjacentHTML("beforeend", renderSingleRow(key, data));
        }
      }
    }

    if (key === "vehicles") { renderVehicleStatsCards(); updateVehicleTotalCount_(); }
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview();
    if (key === "License") renderLicenseVisualization();
    
    if (dashboardLoaded_) {
      renderDashboardDOM_();
      const selectedYear = document.getElementById("kpiFilterYear")?.value || new Date().getFullYear().toString();
      const selectedMonth = document.getElementById("kpiFilterMonth")?.value || new Date().getMonth().toString();
      renderAllKpiCharts_(selectedYear, selectedMonth);
    }
  } catch (err) {
    submitBtn.disabled = false; submitBtn.textContent = originalText;
    alert("Couldn't save: " + err.message);
  }
});

async function removeRow(key, id) {
  const mod = MODULES[key];
  if (!confirm("Delete this record?")) return;
  try {
    await Api.remove(mod.sheet, id);
    const cacheIndex = cache[mod.sheet].findIndex((r) => String(r[mod.idField]) === String(id));
    if (cacheIndex !== -1) cache[mod.sheet].splice(cacheIndex, 1);
    const tbody = document.getElementById(`tbody-${key}`);
    const rowToRemove = tbody.querySelector(`tr[data-id="${id}"]`);
    if (rowToRemove) rowToRemove.remove();

    if (key === "vehicles") renderVehicleStatsCards();
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview();
    if (key === "License") renderLicenseVisualization();   
    if (dashboardLoaded_) renderDashboardDOM_();
  } catch (err) { alert("Couldn't delete: " + err.message); }
}

// ✅ Dashboard එකේ තියෙන Gauges සහ Charts ටික Cache එකෙන් අප්ඩේට් කරන Function එක
function renderDashboardDOM_() {
  const gaugeRow = document.getElementById("gaugeRow");
  if (gaugeRow) {
    const vehicles = cache.Vehicles || [];
    const total = vehicles.length || 1;
    const active = vehicles.filter((v) => v.Status === "Active").length;
    const inService = vehicles.filter((v) => v.Status === "In Service").length;
    const inactive = vehicles.filter((v) => v.Status === "Inactive").length;

    const typeCounts = {};
    vehicles.forEach((v) => { const t = v.Type || "Unspecified"; typeCounts[t] = (typeCounts[t] || 0) + 1; });
    const typeRows = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);

    const vehiclesByStatus_ = (status) => vehicles.filter((v) => v.Status === status).map((v) => [v["Vehicle No"], v.Type || "—"]);
    const typeCountsByStatus_ = (status) => {
      const counts = {};
      vehicles.filter((v) => v.Status === status).forEach((v) => { const t = v.Type || "Unspecified"; counts[t] = (counts[t] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    };

    gaugeRow.innerHTML = `
      ${gauge("All vehicles", vehicles.length, Math.max(vehicles.length, 1), "#004dc9", typeRows, "gauge-blue")}
      ${gauge("Active", active, total, "#1cda19", typeCountsByStatus_("Active"), "gauge-green")}
      ${gauge("Inactive", inactive, total, "#d20000", vehiclesByStatus_("Inactive"), "gauge-red")}
      ${gauge("In service", inService, total, "#ff9900", vehiclesByStatus_("In Service"), "gauge-amber")}
    `;
  }
  initVehicleLookup_();
  loadFleetFuelChart_();
  loadExpiringPanels_();
  loadFleetTotalCostChart_();
  renderKpiDashboard_();
}

// ══════════════════════════════════════════════════════════════════
// KPI REQUEST BUTTON — small button, top-right of the KPI header
// ══════════════════════════════════════════════════════════════════
function injectKpiRequestCard_() {
  const header = document.getElementById("kpiMainHeader");
  if (!header) return;
  if (document.getElementById("kpi-request-btn")) return;
  if (!cache["KPI Req"]) cache["KPI Req"] = [];

  const btn = document.createElement("button");
  btn.id = "kpi-request-btn";
  btn.type = "button";
  btn.textContent = "✨ Request a New KPI";
  btn.style.cssText = `
    margin-left: auto;
    align-self: flex-start;
    padding: 8px 16px;
    font-size: 13px;
    font-weight: 600;
    border-radius: 8px;
    background: #2563eb;
    color: #fff;
    border: none;
    cursor: pointer;
    white-space: nowrap;
    box-shadow: 0 2px 6px rgba(37, 99, 235, 0.25);
    transition: background .2s ease, transform .2s ease;
  `;
  btn.addEventListener("click", () => openForm("kpiReq"));
  btn.addEventListener("mouseenter", () => { btn.style.background = "#1d4ed8"; btn.style.transform = "translateY(-1px)"; });
  btn.addEventListener("mouseleave", () => { btn.style.background = "#2563eb"; btn.style.transform = ""; });

  // Admins also get a "Manage KPIs" button (create / retire / delete custom KPIs)
  // The header keeps its layout; the admin button sits right under "Request a New KPI".
  if (isKpiAdmin_() && !document.getElementById("kpi-manage-btn")) {
    const mb = document.createElement("button");
    mb.id = "kpi-manage-btn"; mb.type = "button"; mb.textContent = "⚙ Manage KPIs";
    mb.style.cssText = btn.style.cssText.replace(/background:[^;]+;/, "background: #0f766e;").replace(/margin-left:[^;]+;/, "").replace(/align-self:[^;]+;/, "");
    mb.addEventListener("click", openKpiManager_);
    const stack = document.createElement("div");
    stack.id = "kpi-header-actions";
    stack.style.cssText = "margin-left:auto; align-self:flex-start; display:flex; flex-direction:column; align-items:flex-end; gap:8px; order:2;";
    btn.style.marginLeft = "0";
    stack.appendChild(btn);
    stack.appendChild(mb);
    header.appendChild(stack);
    return;
  }

  header.appendChild(btn);
}

(function attachKpiRequestBtn_() {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectKpiRequestCard_);
  else injectKpiRequestCard_();
})();

// Count Achieved / Not Achieved / No Data days (month start → today, Sundays excluded)
function kpiDayCounts_(kpiId, year, month) {
  const customDef = kpiDefById_(kpiId);
  if (customDef) return kpiCustomDayCounts_(customDef, year, month);
  const y = Number(year), m = Number(month);
  const now = new Date();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let lastDay = 0;
  if (y === now.getFullYear() && m === now.getMonth()) lastDay = now.getDate();
  else if (y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth())) lastDay = daysInMonth;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuelLogs = cache.FuelLogs || [];
  const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
  const standard = kpiId === "kpi1" ? 95 : (kpiId === "kpi2" ? 5 : 10);

  const counts = { achieved: 0, notAchieved: 0, noData: 0, total: 0 };
  for (let day = 1; day <= lastDay; day++) {
    if (new Date(y, m, day).getDay() === 0) continue; // skip Sundays
    const dateStr = `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayTrips = trips.filter(t => t.Date === dateStr);
    let hasData = false, value = 0;

    if (kpiId === "kpi1") {
      const sched = bookings.filter(b => b["From Date"] === dateStr).length;
      hasData = sched > 0;
      value = hasData ? (dayTrips.length / sched) * 100 : 0;
    } else if (kpiId === "kpi2") {
      const drivers = new Set(dayTrips.map(t => t["Driver Name"]).filter(Boolean)).size;
      hasData = dayTrips.length > 0 && drivers > 0;
      value = hasData ? dayTrips.length / drivers : 0;
    } else {
      let km = 0, fuel = 0;
      dayTrips.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
      fuelLogs.forEach(f => { if (f.Date === dateStr && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
      hasData = fuel > 0;
      value = hasData ? km / fuel : 0;
    }

    counts.total++;
    if (!hasData) counts.noData++;
    else if (value >= standard) counts.achieved++;
    else counts.notAchieved++;
  }
  return counts;
}

// Draw the 3-segment day-status donut + legend on a KPI card
function updateKpiDayDonut_(kpiId, year, month) {
  const donutEl = document.getElementById(kpiId + "-donut");
  if (!donutEl) return;
  const svg = donutEl.ownerSVGElement;
  const wrap = svg.closest(".kpi-donut-wrap");
  const c = kpiDayCounts_(kpiId, year, month);

  svg.querySelectorAll(".kpi-seg").forEach(e => e.remove());
  const CIRC = 2 * Math.PI * 50;
  if (c.total > 0) {
    let offset = 0;
    [["achieved", "#16a34a"], ["notAchieved", "#dc2626"], ["noData", "#94a3b8"]].forEach(([k, color]) => {
      if (!c[k]) return;
      const len = (c[k] / c.total) * CIRC;
      const seg = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      seg.setAttribute("class", "kpi-seg");
      seg.setAttribute("cx", "60"); seg.setAttribute("cy", "60"); seg.setAttribute("r", "50");
      seg.setAttribute("stroke", color);
      seg.setAttribute("stroke-linecap", "butt");
      seg.setAttribute("stroke-dasharray", `${len} ${CIRC - len}`);
      seg.setAttribute("stroke-dashoffset", String(-offset));
      svg.appendChild(seg);
      // sweep-in animation: segments grow one after another around the ring
      if (seg.animate) {
        const DUR = 900;
        seg.animate(
          [{ strokeDasharray: `0 ${CIRC}` }, { strokeDasharray: `${len} ${CIRC - len}` }],
          { duration: (len / CIRC) * DUR, delay: (offset / CIRC) * DUR, easing: "ease-out", fill: "backwards" }
        );
      }
      offset += len;
    });
  }

  let legend = wrap.querySelector(".kpi-day-legend");
  if (!legend) {
    legend = document.createElement("div");
    legend.className = "kpi-day-legend";
    wrap.appendChild(legend);
  }
  legend.innerHTML = `
    <div class="kpi-day-legend-title">Working days (excl. Sundays): ${c.total}</div>
    <div class="kpi-day-legend-row"><span class="kpi-dot" style="background:#16a34a"></span>Achieved <b>${c.achieved}</b></div>
    <div class="kpi-day-legend-row"><span class="kpi-dot" style="background:#dc2626"></span>Not Achieved <b>${c.notAchieved}</b></div>
    <div class="kpi-day-legend-row"><span class="kpi-dot" style="background:#94a3b8"></span>No Data <b>${c.noData}</b></div>`;
}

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

// ===================================================================
// 9. DASHBOARD
// ===================================================================
async function loadDashboard() {
  resetKpiFiltersToCurrent_();
  const gaugeRow = document.getElementById("gaugeRow");
  if (gaugeRow) gaugeRow.innerHTML = `<div class="hint">Loading fleet summary…</div>`;
  applyDashboardTabPermissions_();

  const kpiSkeleton = document.getElementById("kpiLoadingSkeleton");
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiSkeleton) kpiSkeleton.style.display = "grid";
  if (kpiCards) kpiCards.style.display = "none";

  // ============================================================
  // ✅ FIX: සියලුම sheets එකවර load කරන්න → ඊට පස්සේ KPI render කරන්න
  //    (කලින් KPI 03 render වුනේ FuelLogs/Vehicles load වෙන්න කලින්)
  // ============================================================
  const requests = [
    { key: 'Vehicles',    p: Api.list("Vehicles") },
    { key: 'Maintenance', p: Api.list("Maintenance") },
    { key: 'FuelLogs',    p: Api.list("FuelLogs") },
    { key: 'Lubricant',   p: Api.list("Lubricant") },
    { key: 'Repair',      p: Api.list("Repair") },
    { key: 'License',     p: Api.list("License") },
    { key: 'Insurance',   p: Api.list("Insurance") },
    { key: 'Bookings',    p: Api.list("Bookings") },
    { key: 'TripInfo',    p: Api.list("TripInfo") },
  ];

  const results = await Promise.allSettled(requests.map(r => r.p));
  results.forEach((res, i) => {
    cache[requests[i].key] = res.status === 'fulfilled' ? res.value : [];
  });
  await loadKpiDefs_(); // custom KPIs created in the KPI Builder (+ the sheets they read)

  try {
    // ✅ දැන් data ඔක්කොම ready → KPI render කරන්න
    renderKpiDashboard_();

    // Skeleton hide → Cards show
    if (kpiSkeleton) kpiSkeleton.style.display = "none";
    if (kpiCards) kpiCards.style.display = "grid";

    // ============================================================
    // Gauges + Fleet panels render කරන්න (දැන් Vehicles data ready)
    // ============================================================
    const vehicles = cache.Vehicles || [];
    const total = vehicles.length || 1;
    const active = vehicles.filter((v) => v.Status === "Active").length;
    const inService = vehicles.filter((v) => v.Status === "In Service").length;
    const inactive = vehicles.filter((v) => v.Status === "Inactive").length;

    const typeCounts = {};
    vehicles.forEach((v) => { const t = v.Type || "Unspecified"; typeCounts[t] = (typeCounts[t] || 0) + 1; });
    const typeRows = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);
    const vehiclesByStatus_ = (status) => vehicles.filter((v) => v.Status === status).map((v) => [v["Vehicle No"], v.Type || "—"]);
    const typeCountsByStatus_ = (status) => {
      const counts = {};
      vehicles.filter((v) => v.Status === status).forEach((v) => { const t = v.Type || "Unspecified"; counts[t] = (counts[t] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    };

    if (gaugeRow) {
      gaugeRow.innerHTML = `
        ${gauge("All vehicles", vehicles.length, Math.max(vehicles.length, 1), "#004dc9", typeRows, "gauge-blue")}
        ${gauge("Active", active, total, "#1cda19", typeCountsByStatus_("Active"), "gauge-green")}
        ${gauge("Inactive", inactive, total, "#d20000", vehiclesByStatus_("Inactive"), "gauge-red")}
        ${gauge("In service", inService, total, "#ff9900", vehiclesByStatus_("In Service"), "gauge-amber")}
      `;
    }

    initVehicleLookup_();
    loadFleetFuelChart_();
    loadExpiringPanels_();
    loadFleetTotalCostChart_();
  } catch (err) {
    console.error("Dashboard Load Error:", err);
    if (gaugeRow) gaugeRow.innerHTML = `<div class="hint">❌ Couldn't load summary — ${err.message}</div>`;
  } finally {
    dashboardLoaded_ = true;
  }
}

// ✅ KPI Multi-Select Functions
function toggleKpiDropdown(id) {
  document.querySelectorAll('.kpi-multi-select').forEach(el => { if (el.id !== id) el.classList.remove('open'); });
  document.getElementById(id).classList.toggle('open');
}

document.addEventListener("click", (e) => {
  if (!e.target.closest('.kpi-multi-select')) {
    document.querySelectorAll('.kpi-multi-select').forEach(el => el.classList.remove('open'));
  }
});

function updateKpiMultiSelect(id) {
  const wrap = document.getElementById(id);
  const checkboxes = wrap.querySelectorAll('input[type="checkbox"]');
  const checked = Array.from(checkboxes).filter(cb => cb.checked);
  const textEl = wrap.querySelector('.kpi-ms-display span:first-child');
  
  if (checked.length === checkboxes.length) textEl.textContent = id === 'kpiFilterNameWrap' ? 'All KPIs' : 'All Statuses';
  else if (checked.length === 0) textEl.textContent = 'None Selected';
  else textEl.textContent = `${checked.length} Selected`;
  renderKpiDashboard_();
}

function getSelectedKpiValues_(id) {
  const wrap = document.getElementById(id);
  if (!wrap) return [];
  const checkboxes = wrap.querySelectorAll('input[type="checkbox"]');
  return Array.from(checkboxes).filter(cb => cb.checked).map(cb => cb.value);
}

let currentKpiDetailId_ = null;
let kpiChartView_ = "daily";

// ==========================================
// KPI DETAIL OPEN & CLOSE (With New UI)
// ==========================================
// Period shown in the individual KPI view. Opening a KPI from the dashboard always starts on the
// CURRENT month; moving between KPIs with the ⬅ ➡ arrows keeps the period the user picked.
let kpiDetailPeriod_ = { year: String(new Date().getFullYear()), month: String(new Date().getMonth()) };

function openKpiDetail_(kpiId, titleText, keepPeriod) {
  currentKpiDetailId_ = kpiId;
  if (!keepPeriod) {
    kpiDetailPeriod_ = { year: String(new Date().getFullYear()), month: String(new Date().getMonth()) };
    // drop the previous view so its old Year/Month selects cannot override the current month
    const oldContent = document.getElementById("kpiDetailContent");
    if (oldContent) oldContent.innerHTML = "";
  }
  
  // Dashboard cards හංගනවා
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiCards) kpiCards.style.setProperty("display", "none", "important");
  
  const mainHeader = document.getElementById("kpiMainHeader");
  if (mainHeader) mainHeader.style.setProperty("display", "none", "important");
  
  const chartsGrid = document.getElementById("kpiChartsGrid");
  if (chartsGrid) chartsGrid.style.setProperty("display", "none", "important");
  
  // Detail view පෙන්නනවා
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView) detailView.style.setProperty("display", "block", "important");
  
  // පරණ Title එක හංගනවා
  const oldTitle = document.getElementById("kpiDetailTitle");
  if (oldTitle) oldTitle.style.display = "none";

  // දත්ත render කරනවා
  renderKpiDetailData_();
  
  // ✅ UI එක වෙනස් කරන function එක call කරනවා (පොඩි delay එකක් එක්ක)
  setTimeout(() => {
    formatKpiTabRow_();
  }, 50);
}

function closeKpiDetail() {
  currentKpiDetailId_ = null;
  
  // Detail view හංගනවා
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView) detailView.style.setProperty("display", "none", "important");
  
  // Dashboard cards ආයේ පෙන්නනවා
  const kpiCards = document.getElementById("kpiCardsContainer");
  if (kpiCards) kpiCards.style.setProperty("display", "grid", "important");
  
  const mainHeader = document.getElementById("kpiMainHeader");
  if (mainHeader) mainHeader.style.setProperty("display", "flex", "important"); 
  
  const chartsGrid = document.getElementById("kpiChartsGrid");
  if (chartsGrid) chartsGrid.style.setProperty("display", "grid", "important");

  // අලුතෙන් හදපු Back Button එක සහ Arrows හංගනවා
  const customBtns = document.getElementById('customKpiHeaderBtns');
  if (customBtns) customBtns.style.display = 'none';
  
  // පරණ දකුණු පැත්තේ Filters ටික ආයේ පෙන්නනවා
  const oldFilters = document.getElementById('oldKpiFilters');
  if (oldFilters) oldFilters.style.display = 'flex';

  // පරණ Back button එකක් තියෙනවා නම් ඒක ආයේ පෙන්නනවා
  document.querySelectorAll('button').forEach(btn => {
    if (btn.getAttribute('onclick')?.includes('closeKpiDetail') && btn.id !== 'newBackBtn' && btn.id !== 'navPrevBtn' && btn.id !== 'navNextBtn') {
        btn.style.display = 'flex';
    }
  });
}

// ==========================================
// KPI HEADER UI FORMATTING
// ==========================================
function formatKpiTabRow_() {
  // 1. උඩම දකුණේ තියෙන Year & Month Filters හංගලා, මතක තියාගන්නවා
  const yFilter = document.getElementById('kpiFilterYear');
  const mFilter = document.getElementById('kpiFilterMonth');
  
  if (yFilter && mFilter) {
      let container = yFilter.parentElement;
      while (container && container !== document.body) {
          if (container.contains(mFilter)) {
              container.id = 'oldKpiFilters'; // ආයේ පෙන්නන්න ID එකක් දෙනවා
              container.style.display = 'none';
              break;
          }
          container = container.parentElement;
      }
  }

  // 2. Tabs තියෙන පේළිය හොයාගන්නවා
  const tabBtn = document.querySelector('.dash-tab-btn');
  if (!tabBtn) return;
  const tabRow = tabBtn.parentElement;
  
  // keep position:sticky of the tab bar; only make it a positioning context when it is static
  if (getComputedStyle(tabRow).position === 'static') tabRow.style.position = 'relative';
  tabRow.style.display = 'flex';
  tabRow.style.alignItems = 'center';
  tabRow.style.justifyContent = 'center';

  // 3. පරණ Back button එකක් තියෙනවා නම් ඒක හංගනවා
  document.querySelectorAll('button').forEach(btn => {
      if (btn.getAttribute('onclick')?.includes('closeKpiDetail') && btn.id !== 'newBackBtn' && btn.id !== 'navPrevBtn' && btn.id !== 'navNextBtn') {
          const bt = btn.textContent.trim();
          if (bt === '⬅' || bt === '←' || btn.innerHTML.includes('arrow')) btn.style.display = 'none';
      }
  });

  // 4. අලුත් Buttons Container එකක් හදනවා
  let customBtns = document.getElementById('customKpiHeaderBtns');
  if (!customBtns) {
      customBtns = document.createElement('div');
      customBtns.id = 'customKpiHeaderBtns';
      customBtns.style.cssText = 'position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: flex; align-items: center; justify-content: space-between; pointer-events: none;';
      tabRow.appendChild(customBtns);
  }
  customBtns.style.display = 'flex';

  // 5. Buttons ටික හදනවා
  const orderIds = kpiOrderIds_();
  const isFirst = currentKpiDetailId_ === orderIds[0];
  const isLast = currentKpiDetailId_ === orderIds[orderIds.length - 1];

  customBtns.innerHTML = `
      <!-- වම් පැත්තේ Back Button එක -->
      <button id="newBackBtn" onclick="closeKpiDetail()" style="pointer-events: auto; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 8px; background: var(--navy, #00245E); color: #fff; border: none; font-weight: 600; font-size: 13px; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: 0.2s;">
          <span>⬅</span> Back to Dashboard
      </button>

      <!-- දකුණු පැත්තේ Next / Prev Arrows -->
      <div style="pointer-events: auto; display: flex; align-items: center; gap: 8px;">
          <button id="navPrevBtn" onclick="navigateKpiDirection_('prev')" ${isFirst ? 'disabled' : ''} style="width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--line, #dbe4ff); background: ${isFirst ? '#f8fafc' : '#fff'}; color: ${isFirst ? '#cbd5e1' : 'var(--navy)'}; cursor: ${isFirst ? 'not-allowed' : 'pointer'}; font-size: 16px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: 0.2s;">⬅</button>
          <button id="navNextBtn" onclick="navigateKpiDirection_('next')" ${isLast ? 'disabled' : ''} style="width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--line, #dbe4ff); background: ${isLast ? '#f8fafc' : '#fff'}; color: ${isLast ? '#cbd5e1' : 'var(--navy)'}; cursor: ${isLast ? 'not-allowed' : 'pointer'}; font-size: 16px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: 0.2s;">➡</button>
      </div>
  `;
}

// ==========================================
// KPI NAVIGATION LOGIC
// ==========================================
function navigateKpiDirection_(dir) {
  if (!currentKpiDetailId_) return;
  const ids = kpiOrderIds_();
  const at = ids.indexOf(currentKpiDetailId_);
  const nextId = at === -1 ? null : ids[dir === 'prev' ? at - 1 : at + 1] || null;

  if (nextId) {
      const titles = {
          'kpi1': 'KPI 01 — Trips Completion Rate',
          'kpi2': 'KPI 02 — Trips per Driver',
          'kpi3': 'KPI 03 — Fuel Efficiency'
      };
      kpiCustomDefs_.forEach((d) => { titles[d.id] = `${d.no} — ${d.name}`; });
      openKpiDetail_(nextId, titles[nextId], true);
  }
}

function toggleKpiChartView(view) {
  kpiChartView_ = view;
  document.getElementById("kpiChartDailyBtn").classList.toggle("active", view === "daily");
  document.getElementById("kpiChartWeeklyBtn").classList.toggle("active", view === "weekly");
  renderKpiTrendChart_();
}

function renderKpiDailyTable_(year, month) {
  const container = document.getElementById("kpiDailyTableContainer");
  if (!container) return;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuelLogs = cache.FuelLogs || [];
  
  // P-Transport වාහන වෙන් කරගන්නවා
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  const standard = currentKpiDetailId_ === "kpi1" ? 95 : (currentKpiDetailId_ === "kpi2" ? 5 : 10);
  const daysInMonth = new Date(year, parseInt(month) + 1, 0).getDate();

  // KPIs created in the KPI Builder: generic daily table (Value A / Value B / Result)
  const cdef = kpiDefById_(currentKpiDetailId_);
  if (cdef) {
    let h = `<tr><th>Date / Metric</th>`;
    let rA = `<tr><td>Value A</td>`, rB = `<tr><td>Value B</td>`, rR = `<tr><td>Result${cdef.unit ? " (" + cdef.unit + ")" : ""}</td>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const wd = new Date(year, parseInt(month), day).getDay();
      h += `<th class="${wd === 0 || wd === 6 ? "weekend" : ""}">${String(day).padStart(2, "0")}</th>`;
      const r = kpiEvalDef_(cdef, { year: Number(year), month: Number(month), day });
      const st = kpiStatusOf_(cdef, r);
      const cls = st === "No Data" ? "kpi-cell-no-data" : (st === "Achieved" ? "kpi-cell-achieved" : "kpi-cell-not-achieved");
      rA += `<td>${r.a ? r.a.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "-"}</td>`;
      rB += `<td>${r.b ? Number(r.b).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "-"}</td>`;
      rR += `<td class="${cls}">${r.hasData ? r.value.toFixed(2) : "-"}</td>`;
    }
    container.innerHTML = `<table class="kpi-daily-table"><thead>${h}</tr></thead><tbody>${rA}</tr>${cdef.formula.b ? rB + "</tr>" : ""}${rR}</tr></tbody></table>`;
    return;
  }

  let headerHtml = `<tr><th>Date / Metric</th>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, parseInt(month), day);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6; // ඉරිදා (0) හෝ සෙනසුරාදා (6)
    headerHtml += `<th class="${isWeekend ? 'weekend' : ''}">${String(day).padStart(2, '0')}</th>`;
  }
  headerHtml += `</tr>`;

  // ✅ KPI එකට අනුව ලේබල් (Names) තීරණය කරන්න
  let label1, label2, label3;
  if (currentKpiDetailId_ === "kpi1") {
    label1 = "Scheduled Trips";
    label2 = "Completed Trips";
    label3 = "Completion Rate (%)";
  } else if (currentKpiDetailId_ === "kpi2") {
    label1 = "Total Trips";
    label2 = "Total Drivers";
    label3 = "Avg Trips / Driver";
  } else {
    label1 = "Total Km (P-Transport)";
    label2 = "Fuel Used (L)";
    label3 = "Efficiency (Km/L)";
  }

  let row1 = `<tr><td>${label1}</td>`;
  let row2 = `<tr><td>${label2}</td>`;
  let row3 = `<tr><td>${label3}</td>`;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const dayBookings = bookings.filter(b => b["From Date"] === dateStr);
    const dayTrips = trips.filter(t => t.Date === dateStr);
    const dayFuel = fuelLogs.filter(f => f.Date === dateStr);

    let val1 = 0, val2 = 0, val3 = 0;
    let cellClass = "";

    if (currentKpiDetailId_ === "kpi1") {
      val1 = dayBookings.length; 
      val2 = dayTrips.length; 
      val3 = val1 > 0 ? (val2 / val1) * 100 : 0;
      
      cellClass = val1 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1 : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2 : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val1 > 0 ? val3.toFixed(1) + '%' : '-'}</td>`;

    } else if (currentKpiDetailId_ === "kpi2") {
      val1 = dayTrips.length;
      const drivers = new Set(dayTrips.map(t => t["Driver Name"]).filter(Boolean));
      val2 = drivers.size; 
      val3 = val2 > 0 ? (val1 / val2) : 0;
      
      cellClass = val1 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1 : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2 : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val2 > 0 ? val3.toFixed(1) : '-'}</td>`;

    } else if (currentKpiDetailId_ === "kpi3") {
      // KPI 03: Fuel Efficiency
      dayTrips.forEach(t => { 
        if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) {
          val1 += Number(t["Total Trip (Km)"]) || 0; 
        }
      });
      dayFuel.forEach(f => { 
        if (pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) {
          val2 += Number(f.Liters) || 0; 
        }
      });
      
      val3 = val2 > 0 ? (val1 / val2) : 0;
      cellClass = val2 === 0 ? "kpi-cell-no-data" : (val3 >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");

      row1 += `<td>${val1 > 0 ? val1.toLocaleString() : '-'}</td>`;
      row2 += `<td>${val2 > 0 ? val2.toLocaleString() : '-'}</td>`;
      row3 += `<td class="${cellClass}">${val2 > 0 ? val3.toFixed(2) : '-'}</td>`;
    }
  }

  row1 += `</tr>`; row2 += `</tr>`; row3 += `</tr>`;

  // Table එක DOM එකට දාන්න
  container.innerHTML = `
    <table class="kpi-daily-table">
      <thead>${headerHtml}</thead>
      <tbody>
        ${row1}
        ${row2}
        ${row3}
      </tbody>
    </table>
  `;
}

function renderKpiTrendChart_() {
  const container = document.getElementById("kpiTrendChartContainer");
  if (!container) return;

  const year = document.getElementById("kpiDetailYear").value;
  const month = document.getElementById("kpiDetailMonth").value;
  const chartType = document.getElementById("kpiChartTypeSelect").value;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];

  const cdef = kpiDefById_(currentKpiDetailId_);
  kpiChartLowerIsBetter_ = !!(cdef && cdef.dir === "lower");
  const standard = cdef ? cdef.standard : (currentKpiDetailId_ === "kpi1" ? 95 : (currentKpiDetailId_ === "kpi2" ? 5 : 10));
  const mainColor = cdef ? "#0891B2" : (currentKpiDetailId_ === "kpi1" ? "#3B82F6" : (currentKpiDetailId_ === "kpi2" ? "#8B5CF6" : "#F59E0B"));
  const unit = cdef ? (cdef.unit.trim() === "%" ? "%" : (cdef.unit ? " " + cdef.unit : "")) : (currentKpiDetailId_ === "kpi1" ? "%" : (currentKpiDetailId_ === "kpi3" ? " Km/L" : ""));
  const trendTitle = cdef ? cdef.name : (currentKpiDetailId_ === "kpi1" ? "Trips Completion Rate" : (currentKpiDetailId_ === "kpi2" ? "Trips per Driver" : "Fuel Efficiency"));
  const daysInMonth = new Date(year, parseInt(month) + 1, 0).getDate();
  
  let labels = [];
  let dataPoints = [];

  if (cdef) {
    if (kpiChartView_ === "daily") {
      labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      dataPoints = labels.map((_, i) => kpiEvalDef_(cdef, { year: Number(year), month: Number(month), day: i + 1 }).value);
    } else {
      labels = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];
      dataPoints = labels.map((_, i) => kpiEvalDef_(cdef, { year: Number(year), month: Number(month), week: i }).value);
    }
  } else if (kpiChartView_ === "daily") {
    labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(parseInt(month) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayBookings = bookings.filter(b => b["From Date"] === dateStr);
      const dayTrips = trips.filter(t => t.Date === dateStr);
      
      let val = 0;
      if (currentKpiDetailId_ === "kpi1") val = dayBookings.length > 0 ? (dayTrips.length / dayBookings.length) * 100 : 0;
      else if (currentKpiDetailId_ === "kpi2") {
        const drivers = new Set(dayTrips.map(t => t["Driver Name"]).filter(Boolean));
        val = drivers.size > 0 ? (dayTrips.length / drivers.size) : 0;
      } else if (currentKpiDetailId_ === "kpi3") {
        // KPI 03: Fuel Efficiency (Daily)
        const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
        let km = 0, fuel = 0;
        dayTrips.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
        (cache.FuelLogs || []).forEach(f => { if (String(f.Date) === dateStr && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
        val = fuel > 0 ? (km / fuel) : 0;
      }
      dataPoints.push(val);
    }
  } else {
    labels = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];
    dataPoints = [0, 0, 0, 0, 0];
    const weekBookings = [[], [], [], [], []]; const weekTrips = [[], [], [], [], []];

    bookings.forEach(b => {
      if (!b["From Date"]) return;
      const d = new Date(b["From Date"]);
      if (d.getFullYear().toString() === year && d.getMonth().toString() === month) weekBookings[Math.floor((d.getDate() - 1) / 7)].push(b);
    });
    trips.forEach(t => {
      if (!t.Date) return;
      const d = new Date(t.Date);
      if (d.getFullYear().toString() === year && d.getMonth().toString() === month) weekTrips[Math.floor((d.getDate() - 1) / 7)].push(t);
    });

    for (let i = 0; i < 5; i++) {
      if (currentKpiDetailId_ === "kpi1") dataPoints[i] = weekBookings[i].length > 0 ? (weekTrips[i].length / weekBookings[i].length) * 100 : 0;
      else if (currentKpiDetailId_ === "kpi2") {
        const drivers = new Set(weekTrips[i].map(t => t["Driver Name"]).filter(Boolean));
        dataPoints[i] = drivers.size > 0 ? (weekTrips[i].length / drivers.size) : 0;
      } else if (currentKpiDetailId_ === "kpi3") {
        // KPI 03: Fuel Efficiency (Weekly)
        const pVeh = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
        let km = 0, fuel = 0;
        weekTrips[i].forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
        (cache.FuelLogs || []).forEach(f => { 
          if (!f.Date) return; 
          const d = new Date(f.Date); 
          if (d.getFullYear().toString() === year && d.getMonth().toString() === month && Math.floor((d.getDate() - 1) / 7) === i && pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) {
            fuel += Number(f.Liters) || 0; 
          }
        });
        dataPoints[i] = fuel > 0 ? (km / fuel) : 0;
      }
    }
  }

  const headerHtml = `
    <div class="kpi-chart-header">
      <div class="kpi-chart-title">${trendTitle} Trend</div>
      <div class="kpi-chart-legend">
        <span><span class="legend-dot" style="background:${mainColor}"></span> Actual Data</span>
        <span><span class="legend-line"></span> Standard (${standard}${unit})</span>
      </div>
    </div>
  `;

  let svgString = chartType === "line" ? renderKpiLineChartSVG_(dataPoints, labels, mainColor, standard, unit) : renderKpiColumnChartSVG_(dataPoints, labels, standard, unit);
  container.innerHTML = headerHtml + svgString + `<div id="kpiDailyTableContainer" class="kpi-table-container"></div>`;
  renderKpiDailyTable_(year, month);
}

function renderKpiLineChartSVG_(values, labels, color, standard, unit) {
  const w = 1000, h = 300, padL = 50, padR = 50, padT = 20, padB = 40;
  const max = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / (values.length - 1 || 1);
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / max);
  const xFor = (i) => padL + stepX * i;
  const stdY = yFor(standard);
  const stdPct = ((stdY - padT) / (h - padT - padB)) * 100;
  const gradId = "kpiAreaGrad";
  const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
  const areaPoints = `${padL},${h - padB} ${points} ${w - padR},${h - padB}`;

  const dots = values.map((v, i) => `
    <circle cx="${xFor(i)}" cy="${yFor(v)}" r="3.5" fill="${kpiMeets_(v, standard) ? '#10b981' : '#ef4444'}">
      <title>${labels[i]}: ${v.toFixed(2)}${unit}</title>
    </circle>
  `).join("");

  const axes = labels.map((m, i) => {
    if (labels.length > 15 && i % 3 !== 0 && i !== labels.length - 1) return "";
    return `<text x="${xFor(i)}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
  }).join("");

  return `<svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${kpiChartLowerIsBetter_ ? '#ef4444' : '#10b981'}" stop-opacity="0.3"/>
        <stop offset="${stdPct}%" stop-color="${kpiChartLowerIsBetter_ ? '#ef4444' : '#10b981'}" stop-opacity="0.3"/>
        <stop offset="${stdPct}%" stop-color="${kpiChartLowerIsBetter_ ? '#10b981' : '#ef4444'}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${kpiChartLowerIsBetter_ ? '#10b981' : '#ef4444'}" stop-opacity="0.1"/>
      </linearGradient>
    </defs>
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
    <polygon points="${areaPoints}" fill="url(#${gradId})"></polygon>
    <polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5"></polyline>
    ${dots}
    ${axes}
    <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
    <text x="${w - padR - 5}" y="${stdY - 5}" text-anchor="end" fill="#64748b" font-size="12" font-weight="bold">Standard: ${standard}${unit}</text>
  </svg>`;
}

function renderKpiColumnChartSVG_(values, labels, standard, unit) {
  const w = 1000, h = 300, padL = 50, padR = 50, padT = 20, padB = 40;
  const max = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / values.length;
  const barWidth = stepX * 0.6;
  const stdY = padT + (h - padT - padB) * (1 - standard / max);

  const bars = values.map((v, i) => {
    const x = padL + (i * stepX) + (stepX - barWidth) / 2;
    const y = padT + (h - padT - padB) * (1 - v / max);
    const height = Math.max(h - padB - y, 0);
    const barColor = kpiMeets_(v, standard) ? "#10b981" : "#ef4444";
    return `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${barColor}" rx="3" opacity="0.85"><title>${labels[i]}: ${v.toFixed(2)}${unit}</title></rect>`;
  }).join("");

  const axes = labels.map((m, i) => {
    if (labels.length > 15 && i % 3 !== 0 && i !== labels.length - 1) return "";
    const x = padL + (i * stepX) + stepX / 2;
    return `<text x="${x}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
  }).join("");

  return `<svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${generateYAxisTicks_(max, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
    ${bars}
    ${axes}
    <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
    <text x="${w - padR - 5}" y="${stdY - 5}" text-anchor="end" fill="#64748b" font-size="12" font-weight="bold">Standard: ${standard}${unit}</text>
  </svg>`;
}

function renderNewKpiHeader(meta) {
  const yearSelect = document.getElementById("kpiFilterYear");
  const monthSelect = document.getElementById("kpiFilterMonth");
  
  let yearOptions = '';
  let monthOptions = '';
  
  if (yearSelect && monthSelect) {
    yearOptions = Array.from(yearSelect.options).map(opt => 
      `<option value="${opt.value}" ${opt.value === meta.year ? 'selected' : ''}>${opt.text}</option>`
    ).join('');
    
    monthOptions = Array.from(monthSelect.options).map(opt => 
      `<option value="${opt.value}" ${opt.value === meta.month ? 'selected' : ''}>${opt.text}</option>`
    ).join('');
  }

  const isAchieved = meta.statusClass === 'achieved';
  const fillClass = isAchieved ? 'achieved' : 'not-achieved';
  
  return `
    <div class="kpi-new-header">
      <div class="kpi-new-left">
        <div>
          <h2 class="kpi-new-title">${meta.title}</h2>
          <p class="kpi-new-subtitle">${meta.subtitle}</p>
        </div>
        <div class="kpi-new-filters">
          <select id="kpiDetailYear" onchange="renderKpiDetailData_()">${yearOptions}</select>
          <select id="kpiDetailMonth" onchange="renderKpiDetailData_()">${monthOptions}</select>
        </div>
      </div>
      
      <div class="kpi-new-middle">
        <div class="kpi-new-status ${meta.statusClass}">
          ${meta.statusIcon} ${meta.statusText}
        </div>
        <div class="kpi-new-stats-row">
          <div class="kpi-new-stat-box">
            <div class="label">Month Overall</div>
            <div class="value" style="color: ${isAchieved ? '#16a34a' : (meta.statusClass === 'not-achieved' ? '#dc2626' : 'var(--navy)')}">${meta.overall}${meta.unit}</div>
          </div>
          <div class="kpi-new-stat-box">
            <div class="label">Standard</div>
            <div class="value" style="color: var(--steel);">${meta.standard}${meta.unit}</div>
          </div>
        </div>
      </div>
      
      <div class="kpi-new-right">
        <div class="kpi-new-progress-wrap">
          <div class="kpi-new-progress-fill ${fillClass}" style="width: ${Math.min(meta.progressPercent, 100)}%;">
            ${isAchieved ? '✅ Achieved' : ''}
          </div>
          <div class="kpi-new-progress-target" style="left: ${Math.min(meta.standardPercent, 100)}%;" title="Standard"></div>
        </div>
        <div class="kpi-new-formula-box">
          <div>${meta.formulaText}</div>
          <div class="f-calc">${meta.formulaCalc}</div>
        </div>
      </div>
    </div>
  `;
}

// ✅ 3. Detail View එකේ දත්ත රෙන්ඩර් කරන එක (අලුත් Grid Layout එක සමඟ)
function renderKpiDetailData_() {
  if (!currentKpiDetailId_) return;

  const year = document.getElementById("kpiDetailYear")?.value || kpiDetailPeriod_.year;
  const month = document.getElementById("kpiDetailMonth")?.value || kpiDetailPeriod_.month;
  kpiDetailPeriod_ = { year: String(year), month: String(month) };
  const content = document.getElementById("kpiDetailContent");

  if (kpiDefById_(currentKpiDetailId_)) { renderCustomKpiDetail_(year, month, content); return; }

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];

  const isDateMatch = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getFullYear().toString() === year && d.getMonth().toString() === month;
  };

  const filteredBookings = bookings.filter(b => isDateMatch(b["From Date"]));
  const filteredTrips = trips.filter(t => isDateMatch(t.Date));

  // ==========================================
  // KPI 01 Detail
  // ==========================================
  if (currentKpiDetailId_ === "kpi1") {
    const scheduled = filteredBookings.length;
    const completed = filteredTrips.length;
    const rate = scheduled > 0 ? ((completed / scheduled) * 100) : 0;
    const standard = 95.00;
    
    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    if (scheduled > 0) {
      if (rate >= standard) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 01 — Trips Completion Rate",
        subtitle: "Completed trips vs Scheduled trips — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: rate.toFixed(2),
        standard: standard.toFixed(2),
        unit: "%",
        formulaText: "= (Completed Trips ÷ Scheduled Trips) × 100",
        formulaCalc: `= ${completed} ÷ ${scheduled} × 100 = ${rate.toFixed(2)}%`,
        progressPercent: rate,
        standardPercent: standard,
        year: year,
        month: month
      })}

      <div class="kpi-chart-controls">
        <div class="kpi-view-toggles">
          <button id="kpiChartDailyBtn" class="kpi-toggle-btn active" onclick="toggleKpiChartView('daily')">Daily</button>
          <button id="kpiChartWeeklyBtn" class="kpi-toggle-btn" onclick="toggleKpiChartView('weekly')">Weekly</button>
        </div>
        <select id="kpiChartTypeSelect" class="kpi-filter-select" onchange="renderKpiTrendChart_()">
          <option value="line">📈 Line Chart</option>
          <option value="column">📊 Column Chart</option>
        </select>
      </div>
      <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>

      <div class="panel" style="padding: 20px; margin-top: 30px; background: transparent; border: none; box-shadow: none;" id="vehicleEfficiencyChartContainer"></div>
    `;
    renderKpiTrendChart_();
  }

  // ==========================================
  // KPI 02 Detail
  // ==========================================
  if (currentKpiDetailId_ === "kpi2") {
    const driverStats = {};
    filteredTrips.forEach(t => {
      const dName = t["Driver Name"] || "Unknown";
      if (!driverStats[dName]) driverStats[dName] = { trips: 0, totalKm: 0, totalFuel: 0 };
      driverStats[dName].trips += 1;
      const km = Number(t["Total Trip (Km)"]) || 0;
      driverStats[dName].totalKm += km;
      const fuelStr = String(t["Fuel Quantity"] || "").replace(/[^0-9.]/g, '');
      driverStats[dName].totalFuel += parseFloat(fuelStr) || 0;
    });

    const totalDrivers = Object.keys(driverStats).length;
    const avgTrips = totalDrivers > 0 ? (filteredTrips.length / totalDrivers) : 0;
    const standard = 5.00;

    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    if (totalDrivers > 0) {
      if (avgTrips >= standard) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    let tableRows = Object.entries(driverStats).sort((a, b) => b[1].trips - a[1].trips).map(([name, stats]) => {
        const avgKm = stats.trips > 0 ? (stats.totalKm / stats.trips).toFixed(1) : 0;
        return `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); font-weight: 600;">${name}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: center; font-weight: bold; color: var(--steel);">${stats.trips}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right;">${stats.totalKm.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} km</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: #d97706; font-weight: 600;">${stats.totalFuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} L</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: var(--muted);">${avgKm} km</td>
        </tr>
      `}).join("");

    if (!tableRows) tableRows = `<tr><td colspan="5" style="text-align:center; padding: 20px; color: var(--muted);">No trips recorded for this period.</td></tr>`;

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 02 — Trips per Driver",
        subtitle: "Average trips per driver — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: avgTrips.toFixed(2),
        standard: standard.toFixed(2),
        unit: "",
        formulaText: "= Total Trips ÷ Total Drivers",
        formulaCalc: `= ${filteredTrips.length} ÷ ${totalDrivers} = ${avgTrips.toFixed(2)}`,
        progressPercent: Math.min((avgTrips / 10) * 100, 100),
        standardPercent: (standard / 10) * 100,
        year: year,
        month: month
      })}

      <div class="kpi-chart-controls">
        <div class="kpi-view-toggles">
          <button id="kpiChartDailyBtn" class="kpi-toggle-btn active" onclick="toggleKpiChartView('daily')">Daily</button>
          <button id="kpiChartWeeklyBtn" class="kpi-toggle-btn" onclick="toggleKpiChartView('weekly')">Weekly</button>
        </div>
        <select id="kpiChartTypeSelect" class="kpi-filter-select" onchange="renderKpiTrendChart_()">
          <option value="line">📈 Line Chart</option>
          <option value="column">📊 Column Chart</option>
        </select>
      </div>
      <div class="kpi-chart-container" id="kpiTrendChartContainer" style="margin-bottom: 30px;"></div>

      <div class="table-scroll" style="margin-top: 30px; max-width: 100%;">
        <table>
          <thead>
            <tr>
              <th>Driver Name</th>
              <th style="text-align: center;">Trips</th>
              <th style="text-align: right;">Total Km</th>
              <th style="text-align: right;">Fuel Used</th>
              <th style="text-align: right;">Avg Km / Trip</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    `;
    renderKpiTrendChart_();
  }

  // ==========================================
  // KPI 03 Detail (Fuel Efficiency)
  // ==========================================
  if (currentKpiDetailId_ === "kpi3") {
    const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
    
    let totalKmP = 0;
    let totalFuelP = 0;

    if (pTransportVehicles.length > 0) {
      filteredTrips.forEach(t => { if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) totalKmP += Number(t["Total Trip (Km)"]) || 0; });
      (cache.FuelLogs || []).forEach(f => { if (isDateMatch(f.Date) && pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) totalFuelP += Number(f.Liters) || 0; });
    }

    let efficiency = 0;
    let statusText = "No Data", statusClass = "no-data", statusIcon = "⚪";
    const standardEff = 10.0;

    if (totalFuelP > 0) {
      efficiency = totalKmP / totalFuelP;
      if (efficiency >= standardEff) { statusText = "Achieved"; statusClass = "achieved"; statusIcon = "✅"; }
      else { statusText = "Not Achieved"; statusClass = "not-achieved"; statusIcon = "❌"; }
    }

    // Vehicle Table Logic
    const vehicleStats = {};
    filteredTrips.forEach(t => {
      const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
      if (!pTransportVehicles.includes(vNo)) return;
      if (!vehicleStats[vNo]) vehicleStats[vNo] = { km: 0, fuel: 0 };
      vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
    });
    (cache.FuelLogs || []).forEach(f => {
      const vNo = String(f.VehicleID || "").trim().toUpperCase();
      if (!pTransportVehicles.includes(vNo)) return;
      if (!isDateMatch(f.Date)) return;
      if (!vehicleStats[vNo]) vehicleStats[vNo] = { km: 0, fuel: 0 };
      vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    });

    const vehicleTableRows = Object.entries(vehicleStats)
      .sort((a, b) => b[1].km - a[1].km)
      .map(([vNo, s]) => {
        const eff = s.fuel > 0 ? (s.km / s.fuel).toFixed(2) : "—";
        const effColor = s.fuel > 0 && (s.km / s.fuel) >= standardEff ? "#10b981" : "#ef4444";
        return `<tr>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); font-weight: 600;">${vNo}</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right;">${s.km.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} km</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; color: #d97706; font-weight: 600;">${s.fuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})} L</td>
          <td style="padding: 10px; border-bottom: 1px solid var(--line); text-align: right; font-weight: bold; color: ${effColor};">${eff}</td>
        </tr>`;
      }).join("");

    const emptyRow = `<tr><td colspan="4" style="text-align:center; padding: 20px; color: var(--muted);">No P-Transport data available for this period.</td></tr>`;

    content.innerHTML = `
      ${renderNewKpiHeader({
        title: "KPI 03 — Fuel Efficiency",
        subtitle: "Fuel efficiency (Km/L) for P-Transport — filter by year and month.",
        statusClass: statusClass,
        statusText: statusText,
        statusIcon: statusIcon,
        overall: efficiency.toFixed(2),
        standard: standardEff.toFixed(2),
        unit: " Km/L",
        formulaText: "= Total Km Travelled ÷ Total Ltr of Fuel",
        formulaCalc: `= ${totalKmP.toLocaleString()} ÷ ${totalFuelP.toLocaleString()} = ${efficiency.toFixed(2)}`,
        progressPercent: Math.min((efficiency / 20) * 100, 100),
        standardPercent: (standardEff / 20) * 100,
        year: year,
        month: month
      })}

      <div class="kpi-chart-controls">
        <div class="kpi-view-toggles">
          <button id="kpiChartDailyBtn" class="kpi-toggle-btn active" onclick="toggleKpiChartView('daily')">Daily</button>
          <button id="kpiChartWeeklyBtn" class="kpi-toggle-btn" onclick="toggleKpiChartView('weekly')">Weekly</button>
        </div>
        <select id="kpiChartTypeSelect" class="kpi-filter-select" onchange="renderKpiTrendChart_()">
          <option value="line">📈 Line Chart</option>
          <option value="column">📊 Column Chart</option>
        </select>
      </div>
      <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>

      <div class="table-scroll" style="margin-top: 30px; max-width: 100%;">
        <table>
          <thead>
            <tr>
              <th>Vehicle No</th>
              <th style="text-align: right;">Total Km</th>
              <th style="text-align: right;">Fuel Used (L)</th>
              <th style="text-align: right;">Efficiency (Km/L)</th>
            </tr>
          </thead>
          <tbody>${vehicleTableRows || emptyRow}</tbody>
        </table>
      </div>

      <div style="margin-top: 40px;">
        <div class="chart-toolbar" style="padding: 0; margin-bottom: 15px;">
          <h2 style="font-size:16px;">Vehicle-wise Fuel Efficiency (P-Transport)</h2>
        </div>
        <div id="vehicleEfficiencyChartContainer" style="width: 100%; overflow-x: auto;"></div>
      </div>
    `;

    renderKpiTrendChart_();
    renderVehicleEfficiencyChart_(year, month, filteredTrips, pTransportVehicles);
  }
}

// ✅ KPI 03: Vehicle-wise Summary Table එක හදන Function එක
function renderKpi3VehicleTable_(year, month, pTransportVehicles) {
  const tbody = document.getElementById("kpi3VehicleTableBody");
  if (!tbody) return;

  const trips = cache.TripInfo || [];
  const fuelLogs = cache.FuelLogs || [];
  const standard = 10.0;
  
  const vehicleStats = {};
  pTransportVehicles.forEach(v => vehicleStats[v] = { km: 0, fuel: 0 });

  const isDateMatch = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getFullYear().toString() === year && d.getMonth().toString() === month;
  };

  // Km එකතු කරගන්න
  trips.forEach(t => {
    const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
    if (vehicleStats[vNo] && isDateMatch(t.Date)) {
      vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
    }
  });

  // Fuel එකතු කරගන්න
  fuelLogs.forEach(f => {
    const vNo = String(f.VehicleID || "").trim().toUpperCase();
    if (vehicleStats[vNo] && isDateMatch(f.Date)) {
      vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    }
  });

  // දත්ත තියෙන වාහන විතරක් අරගෙන, Efficiency එක අනුව Sort කරන්න
  let rows = Object.keys(vehicleStats).map(vNo => {
    const km = vehicleStats[vNo].km;
    const fuel = vehicleStats[vNo].fuel;
    const eff = fuel > 0 ? (km / fuel) : 0;
    return { vNo, km, fuel, eff };
  }).filter(v => v.fuel > 0 || v.km > 0); // දත්ත නැති වාහන අයින් කරන්න

  rows.sort((a, b) => b.eff - a.eff);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px;">No P-Transport vehicle data for this month.</td></tr>`;
    return;
  }

  let html = "";
  rows.forEach(r => {
    let cellClass = r.fuel === 0 ? "kpi-cell-no-data" : (r.eff >= standard ? "kpi-cell-achieved" : "kpi-cell-not-achieved");
    html += `
      <tr>
        <td style="font-weight:bold; font-family: var(--mono);">${r.vNo}</td>
        <td style="text-align: right;">${r.km > 0 ? r.km.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1}) : '-'}</td>
        <td style="text-align: right;">${r.fuel > 0 ? r.fuel.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1}) : '-'}</td>
        <td class="${cellClass}">${r.fuel > 0 ? r.eff.toFixed(2) : '-'}</td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
}

// ✅ KPI 03: Vehicle by Vehicle Efficiency Chart
function renderVehicleEfficiencyChart_(year, month, filteredTrips, pTransportVehicles) {
  const container = document.getElementById("vehicleEfficiencyChartContainer");
  if (!container) return;

  const vehicleStats = {};
  pTransportVehicles.forEach(v => vehicleStats[v] = { km: 0, fuel: 0 });
  
  filteredTrips.forEach(t => {
    const vNo = String(t["Vehicle Number"] || "").trim().toUpperCase();
    if (vehicleStats[vNo]) vehicleStats[vNo].km += Number(t["Total Trip (Km)"]) || 0;
  });
  
  const isDateMatch = (dateStr) => { if (!dateStr) return false; const d = new Date(dateStr); return d.getFullYear().toString() === year && d.getMonth().toString() === month; };

  (cache.FuelLogs || []).forEach(f => {
    if (isDateMatch(f.Date)) {
      const vNo = String(f.VehicleID || "").trim().toUpperCase();
      if (vehicleStats[vNo]) vehicleStats[vNo].fuel += Number(f.Liters) || 0;
    }
  });
  
  const chartData = [];
  Object.keys(vehicleStats).forEach(vNo => {
    const { km, fuel } = vehicleStats[vNo];
    const eff = fuel > 0 ? (km / fuel) : 0;
    if (fuel > 0) chartData.push({ vNo, km, fuel, eff }); // පෙන්නන්නේ fuel තියෙන ඒවා විතරයි
  });
  
  if (chartData.length === 0) {
    container.innerHTML = `<p class="hint" style="text-align:center;">No fuel consumption data for P-Transport vehicles this month.</p>`;
    return;
  }
  
  chartData.sort((a, b) => b.eff - a.eff);
  
  const labels = chartData.map(d => d.vNo);
  const values = chartData.map(d => d.eff);
  
  const barWidth = 40;
  const padL = 50, padR = 20, padT = 20, padB = 100; 
  const w = Math.max(800, chartData.length * (barWidth + 30) + padL + padR);
  const h = 300;
  
  const maxVal = Math.max(...values, 10) * 1.2; 
  const stepX = (w - padL - padR) / (values.length || 1);
  const standard = 10;
  const stdY = padT + (h - padT - padB) * (1 - standard / maxVal);

  const bars = values.map((v, i) => {
    const x = padL + (i * stepX) + (stepX - barWidth) / 2;
    const y = padT + (h - padT - padB) * (1 - v / maxVal);
    const height = Math.max(h - padB - y, 0);
    const color = v >= standard ? "#10b981" : "#ef4444";
    const d = chartData[i];
    
    return `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${color}" rx="3" opacity="0.85">
        <title>${d.vNo}\nEfficiency: ${d.eff.toFixed(2)} Km/L\nTotal Km: ${d.km.toFixed(1)}\nFuel: ${d.fuel.toFixed(1)} L</title>
      </rect>
      <text x="${x + barWidth / 2}" y="${y - 5}" text-anchor="middle" font-size="10" fill="${color}" font-weight="bold">${v.toFixed(1)}</text>
    `;
  }).join("");

  const axes = labels.map((m, i) => {
    const x = padL + (i * stepX) + stepX / 2;
    return `<text x="${x}" y="${h - 60}" text-anchor="end" font-size="10" fill="var(--muted)" transform="rotate(-45 ${x} ${h - 60})">${m}</text>`;
  }).join("");

  const yTicks = [];
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padT + (h - padT - padB) * (1 - val / maxVal);
    yTicks.push(`<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="4,4" />`);
    yTicks.push(`<text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${val.toFixed(1)}</text>`);
  }

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width: ${w}px; min-width: 100%; height: auto; overflow: visible;">
      ${yTicks.join("")}
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      
      <!-- Standard Line -->
      <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#64748b" stroke-width="2" stroke-dasharray="6,4" />
      <text x="${w - padR - 5}" y="${stdY - 6}" text-anchor="end" font-size="11" fill="#64748b" font-weight="bold">Standard: ${standard} Km/L</text>
      
      ${bars}
      ${axes}
    </svg>
  `;
}

// ==========================================
// ✅ NEW: KPI Charts Renderer (3 Charts at once)
// ==========================================
const kpiChartState_ = {
  kpi1: { view: 'monthly', type: 'line' },
  kpi2: { view: 'monthly', type: 'line' },
  kpi3: { view: 'monthly', type: 'line' }
};

function renderAllKpiCharts_(year, month) {
  const container = document.getElementById("kpiChartsGrid");
  if (!container) return;

  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuel = cache.FuelLogs || [];
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  // 1. KPI 01 Chart (Trips Completion Rate)
  const kpi1Data = getChartData_("kpi1", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi1Html = buildChartPanel_("kpi1", "KPI 01: Trips Completion Rate", kpi1Data, "#3B82F6", "%", 95);
  
  // 2. KPI 02 Chart (Trips per Driver)
  const kpi2Data = getChartData_("kpi2", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi2Html = buildChartPanel_("kpi2", "KPI 02: Trips per Driver", kpi2Data, "#8B5CF6", "", 5);
  
  // 3. KPI 03 Chart (Fuel Efficiency)
  const kpi3Data = getChartData_("kpi3", year, month, bookings, trips, fuel, pTransportVehicles);
  const kpi3Html = buildChartPanel_("kpi3", "KPI 03: Fuel Efficiency (P-Transport)", kpi3Data, "#F59E0B", "Km/L", 10);

  container.innerHTML = kpi1Html + kpi2Html + kpi3Html;

  // Chart Draw කරන්න
  drawKpiChartSVG_("kpi1", kpi1Data, "#3B82F6", 95, "%");
  drawKpiChartSVG_("kpi2", kpi2Data, "#8B5CF6", 5, "");
  drawKpiChartSVG_("kpi3", kpi3Data, "#F59E0B", 10, "Km/L");
}

// ✅ Chart Panel HTML එක හදන Function එක
function buildChartPanel_(kpiId, title, data, color, unit, standard) {
  const state = kpiChartState_[kpiId];
  
  return `
    <div class="kpi-chart-panel">
      <div class="chart-header-controls">
        <div class="chart-title-text">${title}</div>
        <div class="chart-controls-group">
          <select onchange="changeKpiChartState('${kpiId}', 'view', this.value)">
            <option value="monthly" ${state.view === 'monthly' ? 'selected' : ''}>Monthly</option>
            <option value="weekly" ${state.view === 'weekly' ? 'selected' : ''}>Weekly</option>
            <option value="quarterly" ${state.view === 'quarterly' ? 'selected' : ''}>Quarterly</option>
          </select>
          <select onchange="changeKpiChartState('${kpiId}', 'type', this.value)">
            <option value="line" ${state.type === 'line' ? 'selected' : ''}>📈 Line</option>
            <option value="column" ${state.type === 'column' ? 'selected' : ''}>📊 Column</option>
          </select>
        </div>
      </div>
      <div class="chart-body" id="kpiChartBody_${kpiId}" style="flex:1; min-height: 250px;"></div>
    </div>
  `;
}

// ✅ Chart Type එක / View එක මාරු කරද්දී වැඩ කරන එක
function changeKpiChartState(kpiId, key, value) {
  kpiChartState_[kpiId][key] = value;
  
  // දැනට තෝරාගෙන ඉන්න Year, Month එක ගන්නවා
  const year = document.getElementById("kpiFilterYear").value;
  const month = document.getElementById("kpiFilterMonth").value;
  
  // ආයේ Chart ටික විතරක් Render කරන්න
  const bookings = cache.Bookings || [];
  const trips = cache.TripInfo || [];
  const fuel = cache.FuelLogs || [];
  const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());

  const data = getChartData_(kpiId, year, month, bookings, trips, fuel, pTransportVehicles);
  const standard = kpiId === "kpi1" ? 95 : (kpiId === "kpi2" ? 5 : 10);
  const unit = kpiId === "kpi1" ? "%" : (kpiId === "kpi2" ? "" : "Km/L");
  const color = kpiId === "kpi1" ? "#3B82F6" : (kpiId === "kpi2" ? "#8B5CF6" : "#F59E0B");

  drawKpiChartSVG_(kpiId, data, color, standard, unit);
}

// ✅ දත්ත (Data) හදන Function එක (Monthly, Weekly, Quarterly)
function getChartData_(kpiId, year, month, bookings, trips, fuel, pTransportVehicles) {
  const view = kpiChartState_[kpiId].view;
  let labels = [];
  let dataPoints = [];

  if (view === "monthly") {
    labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let m = 0; m < 12; m++) {
      const mBookings = bookings.filter(b => { if(!b["From Date"]) return false; const d = new Date(b["From Date"]); return d.getFullYear().toString() === year && d.getMonth() === m; });
      const mTrips = trips.filter(t => { if(!t.Date) return false; const d = new Date(t.Date); return d.getFullYear().toString() === year && d.getMonth() === m; });
      const mFuel = fuel.filter(f => { if(!f.Date) return false; const d = new Date(f.Date); return d.getFullYear().toString() === year && d.getMonth() === m; });
      dataPoints.push(calcKpiValue_(kpiId, mBookings, mTrips, mFuel, pTransportVehicles));
    }
  } else if (view === "weekly") {
    // අවුරුද්දේ මුළු සති 53ම හදන්න
    labels = Array.from({ length: 53 }, (_, i) => `W${i + 1}`);
    const wBookings = Array.from({ length: 53 }, () => []);
    const wTrips = Array.from({ length: 53 }, () => []);
    const wFuel = Array.from({ length: 53 }, () => []);

    const getWeekIndex = (dateStr) => {
      if (!dateStr) return -1;
      const d = new Date(dateStr);
      if (d.getFullYear().toString() !== year) return -1;
      // අවුරුද්දේ කීවෙනි දවසද බලනවා
      const start = new Date(d.getFullYear(), 0, 1);
      const diff = d - start;
      const oneDay = 1000 * 60 * 60 * 24;
      const dayOfYear = Math.floor(diff / oneDay) + 1;
      // දවස අනුව සතිය තීරණය කරනවා (දවස් 7 බැගින්)
      return Math.floor((dayOfYear - 1) / 7);
    };

    bookings.forEach(b => { const idx = getWeekIndex(b["From Date"]); if (idx >= 0 && idx < 53) wBookings[idx].push(b); });
    trips.forEach(t => { const idx = getWeekIndex(t.Date); if (idx >= 0 && idx < 53) wTrips[idx].push(t); });
    fuel.forEach(f => { const idx = getWeekIndex(f.Date); if (idx >= 0 && idx < 53) wFuel[idx].push(f); });

    for (let w = 0; w < 53; w++) {
      dataPoints.push(calcKpiValue_(kpiId, wBookings[w], wTrips[w], wFuel[w], pTransportVehicles));
    }
  } else if (view === "quarterly") {
    labels = ["Q1", "Q2", "Q3", "Q4"];
    for (let q = 0; q < 4; q++) {
      const startM = q * 3, endM = startM + 2;
      const qBookings = bookings.filter(b => { if(!b["From Date"]) return false; const d = new Date(b["From Date"]); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      const qTrips = trips.filter(t => { if(!t.Date) return false; const d = new Date(t.Date); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      const qFuel = fuel.filter(f => { if(!f.Date) return false; const d = new Date(f.Date); return d.getFullYear().toString() === year && d.getMonth() >= startM && d.getMonth() <= endM; });
      dataPoints.push(calcKpiValue_(kpiId, qBookings, qTrips, qFuel, pTransportVehicles));
    }
  }
  return { labels, dataPoints };
}

// ✅ අගය ගණනය කරන Function එක
function calcKpiValue_(kpiId, bRows, tRows, fRows, pVeh) {
  if (kpiId === "kpi1") {
    return bRows.length > 0 ? (tRows.length / bRows.length) * 100 : 0;
  } else if (kpiId === "kpi2") {
    const drivers = new Set(tRows.map(t => t["Driver Name"]).filter(Boolean));
    return drivers.size > 0 ? (tRows.length / drivers.size) : 0;
  } else if (kpiId === "kpi3") {
    let km = 0, fuel = 0;
    tRows.forEach(t => { if (pVeh.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) km += Number(t["Total Trip (Km)"]) || 0; });
    fRows.forEach(f => { if (pVeh.includes(String(f.VehicleID || "").trim().toUpperCase())) fuel += Number(f.Liters) || 0; });
    return fuel > 0 ? (km / fuel) : 0;
  }
  return 0;
}

// ✅ SVG Chart එක අඳින Function එක (Line / Column) + Hover + Standard Line
function drawKpiChartSVG_(kpiId, data, color, standard, unit) {
  const container = document.getElementById(`kpiChartBody_${kpiId}`);
  if (!container) return;

  const type = kpiChartState_[kpiId].type;
  const labels = data.labels;
  const values = data.dataPoints;
  const w = 600, h = 250, padL = 50, padR = 20, padT = 20, padB = 40;
  
  const maxVal = Math.max(...values, standard) * 1.2;
  const stepX = (w - padL - padR) / (values.length - 1 || 1);
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / maxVal);
  const xFor = (i) => padL + stepX * i;
  const stdY = yFor(standard);

  let chartContent = "";

  if (type === "line") {
    const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
    const dots = values.map((v, i) => `
      <circle cx="${xFor(i)}" cy="${yFor(v)}" r="4" fill="${color}" stroke="#fff" stroke-width="2">
        <title>${labels[i]}: ${v.toFixed(2)}${unit}</title>
      </circle>
    `).join("");
    
    chartContent = `
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="3"></polyline>
      ${dots}
    `;
  } else {
    const stepXBar = (w - padL - padR) / values.length;
    const barWidth = stepXBar * 0.6;
    chartContent = values.map((v, i) => {
      const x = padL + (i * stepXBar) + (stepXBar - barWidth) / 2;
      const y = yFor(v);
      const height = Math.max(h - padB - y, 0);
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${color}" rx="3" opacity="0.85">
        <title>${labels[i]}: ${v.toFixed(2)}${unit}</title>
      </rect>`;
    }).join("");
  }

  const axes = labels.map((m, i) => {
    // ලේබල් 15කට වඩා තියෙනවා නම්, හැම 4කට වරක් විතරක් පෙන්නන්න
    if (labels.length > 15 && i % 4 !== 0 && i !== labels.length - 1) return "";
    
    const x = type === "line" ? xFor(i) : (padL + (i * ((w - padL - padR) / values.length)) + ((w - padL - padR) / values.length) / 2);
    return `<text x="${x}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--muted)">${m}</text>`;
  }).join("");

  const yTicks = [];
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = yFor(val);
    yTicks.push(`<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--line)" stroke-width="1" stroke-dasharray="4,4" />`);
    yTicks.push(`<text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${val.toFixed(0)}</text>`);
  }

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:100%; overflow:visible;">
      ${yTicks.join("")}
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="var(--line)" stroke-width="2" />
      
      <!-- Standard Line -->
      <line x1="${padL}" y1="${stdY}" x2="${w - padR}" y2="${stdY}" stroke="#ef4444" stroke-width="2" stroke-dasharray="6,4" />
      <text x="${w - padR - 5}" y="${stdY - 6}" text-anchor="end" font-size="11" fill="#ef4444" font-weight="bold">Std: ${standard}${unit}</text>
      
      ${chartContent}
      ${axes}
    </svg>
  `;
}

function renderKpiDashboard_() {
  // ✅ TripInfo Cache එකේ නැත්නම් ලෝඩ් කරගන්න
  if (!cache.TripInfo) {
    Api.list("TripInfo").then(data => {
      cache.TripInfo = data;
      renderKpiDashboard_(); 
    }).catch(e => console.warn("TripInfo load failed", e));
    return; 
  }

  // ✅ Detail View එක ඕපන් වෙලා තියෙනවා නම්, Main Dashboard එක අප්ඩේට් වෙන්න ඕන නෑ
  const detailView = document.getElementById("kpi-detail-view");
  if (detailView && detailView.style.display === "block") {
    renderKpiDetailData_(); return; 
  }

  // ✅ මෙතන ඉඳන් තියෙන ඔක්කොම try/catch එකක් ඇතුළේ තියමු
  try {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth().toString(); 

    const yearSelect = document.getElementById("kpiFilterYear");
    const monthSelect = document.getElementById("kpiFilterMonth");

    if (yearSelect && !yearSelect.dataset.populated) {
      const yearsSet = new Set(); yearsSet.add(currentYear);
      (cache.Bookings || []).forEach(b => { if (b["From Date"]) { const y = new Date(b["From Date"]).getFullYear(); if (!isNaN(y)) yearsSet.add(y); } });
      (cache.TripInfo || []).forEach(t => { if (t.Date) { const y = new Date(t.Date).getFullYear(); if (!isNaN(y)) yearsSet.add(y); } });
      const sortedYears = Array.from(yearsSet).sort((a,b) => b - a);
      yearSelect.innerHTML = sortedYears.map(y => `<option value="${y}">${y}</option>`).join("");
      yearSelect.value = currentYear.toString(); 
      yearSelect.dataset.populated = "true";
      yearSelect.addEventListener("change", () => renderKpiDashboard_());
    }

    if (monthSelect && !monthSelect.dataset.init) {
      monthSelect.value = currentMonth;
      monthSelect.dataset.init = "true"; 
      monthSelect.addEventListener("change", () => renderKpiDashboard_());
    }

    const filterYear = yearSelect?.value || currentYear.toString();
    const filterMonth = monthSelect?.value || currentMonth;
    const selectedKpis = getSelectedKpiValues_("kpiFilterNameWrap");
    const selectedStatuses = getSelectedKpiValues_("kpiFilterStatusWrap");

    const bookings = cache.Bookings || [];
    const trips = cache.TripInfo || [];

    const isDateMatch = (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return d.getFullYear().toString() === filterYear && d.getMonth().toString() === filterMonth;
    };

    const filteredBookings = bookings.filter(b => isDateMatch(b["From Date"]));
    const filteredTrips = trips.filter(t => isDateMatch(t.Date));

    // ==========================================
    // KPI 01: Trips Completion Rate
    // ==========================================
    const totalScheduled = filteredBookings.length;
    const totalCompleted = filteredTrips.length;

    let completionRate = 0;
    let kpi1Status = "No Data";
    if (totalScheduled > 0) {
      completionRate = (totalCompleted / totalScheduled) * 100;
      kpi1Status = completionRate >= 95 ? "Achieved" : "Not Achieved"; 
    }

    const kpi1Card = document.querySelector("#kpi1-value")?.closest('.kpi-card-pro');
    if (kpi1Card) {
      if (selectedKpis.includes("kpi1") && selectedStatuses.includes(kpi1Status)) kpi1Card.classList.remove("hidden");
      else kpi1Card.classList.add("hidden");

      setKpiCardState_(kpi1Card, kpi1Status);
      updateKpiDayDonut_("kpi1", filterYear, filterMonth);
      const k1Val = document.getElementById("kpi1-value");
      if (k1Val) k1Val.textContent = completionRate.toFixed(2);
      
      const k1Days = document.getElementById("kpi1-days");
      if (k1Days) k1Days.textContent = totalCompleted;

      const statusEl = document.getElementById("kpi1-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi1Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi1Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi1-donut");
      if (donut) {
        const offset = 314 - (314 * Math.min(completionRate, 100) / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi1Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (completionRate >= 50) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // ==========================================
    // KPI 02: Trips per Driver
    // ==========================================
    const activeDriversThisMonth = new Set(filteredTrips.map(t => t["Driver Name"]).filter(Boolean));
    const driverCount = activeDriversThisMonth.size;
    let tripsPerDriver = 0; let kpi2Status = "No Data";

    if (driverCount > 0) {
      tripsPerDriver = totalCompleted / driverCount;
      kpi2Status = tripsPerDriver >= 5 ? "Achieved" : "Not Achieved";
    }

    const kpi2Card = document.querySelector("#kpi2-value")?.closest('.kpi-card-pro');
    if (kpi2Card) {
      if (selectedKpis.includes("kpi2") && selectedStatuses.includes(kpi2Status)) kpi2Card.classList.remove("hidden");
      else kpi2Card.classList.add("hidden");

      setKpiCardState_(kpi2Card, kpi2Status);
      updateKpiDayDonut_("kpi2", filterYear, filterMonth);
      const k2Val = document.getElementById("kpi2-value");
      if (k2Val) k2Val.textContent = tripsPerDriver.toFixed(2);
      
      const k2Drivers = document.getElementById("kpi2-drivers");
      if (k2Drivers) k2Drivers.textContent = driverCount;

      const statusEl = document.getElementById("kpi2-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi2Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi2Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi2-donut");
      if (donut) {
        const maxVal = 5 * 2; 
        const pct = Math.min((tripsPerDriver / maxVal) * 100, 100);
        const offset = 314 - (314 * pct / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi2Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (tripsPerDriver >= 2.5) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // ==========================================
    // KPI 03: Fuel Efficiency (P-Transport Only)
    // ==========================================
    const pTransportVehicles = (cache.Vehicles || []).filter(v => String(v.Purpose || "").trim().toLowerCase() === "p-transport").map(v => String(v["Vehicle No"]).trim().toUpperCase());
    
    let totalKmP = 0;
    let totalFuelP = 0;

    if (pTransportVehicles.length > 0) {
      filteredTrips.forEach(t => {
        if (pTransportVehicles.includes(String(t["Vehicle Number"] || "").trim().toUpperCase())) {
          totalKmP += Number(t["Total Trip (Km)"]) || 0;
        }
      });

      (cache.FuelLogs || []).forEach(f => {
        if (isDateMatch(f.Date) && pTransportVehicles.includes(String(f.VehicleID || "").trim().toUpperCase())) {
          totalFuelP += Number(f.Liters) || 0;
        }
      });
    }

    let fuelEfficiency = 0;
    let kpi3Status = "No Data";

    if (totalFuelP > 0) {
      fuelEfficiency = totalKmP / totalFuelP;
      const standardEff = 10.0;
      kpi3Status = fuelEfficiency >= standardEff ? "Achieved" : "Not Achieved";
    }

    const kpi3Card = document.querySelector("#kpi3-value")?.closest('.kpi-card-pro');
    if (kpi3Card) {
      if (selectedKpis.includes("kpi3") && selectedStatuses.includes(kpi3Status)) kpi3Card.classList.remove("hidden");
      else kpi3Card.classList.add("hidden");

      setKpiCardState_(kpi3Card, kpi3Status);
      updateKpiDayDonut_("kpi3", filterYear, filterMonth);
      syncKpiStatusSheet_();
      const k3Val = document.getElementById("kpi3-value");
      if (k3Val) k3Val.textContent = fuelEfficiency.toFixed(2);
      
      const k3Km = document.getElementById("kpi3-km");
      if (k3Km) k3Km.textContent = totalKmP.toLocaleString();

      const statusEl = document.getElementById("kpi3-status");
      if (statusEl) {
        statusEl.className = "kpi-status-badge"; statusEl.style = ""; 
        if (kpi3Status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = `⚪ No Data`; }
        else if (kpi3Status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = `✅ Achieved`; }
        else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = `❌ Not Achieved`; }
      }

      const donut = document.getElementById("kpi3-donut");
      if (donut) {
        const standardEff = 10.0;
        const maxVal = standardEff * 2;
        const pct = Math.min((fuelEfficiency / maxVal) * 100, 100);
        const offset = 314 - (314 * pct / 100);
        donut.style.strokeDashoffset = offset;
        if (kpi3Status === "Achieved") donut.className.baseVal = "progress-circle";
        else if (fuelEfficiency >= standardEff * 0.5) donut.className.baseVal = "progress-circle warning";
        else donut.className.baseVal = "progress-circle danger";
      }
    }

    // KPIs created in the KPI Builder
    renderCustomKpiCards_(filterYear, filterMonth, selectedKpis, selectedStatuses);

    // ✅ අලුතෙන් Charts 3ම Render කරන්න
    if (typeof renderAllKpiCharts_ === "function") {
      renderAllKpiCharts_(filterYear, filterMonth);
    }

  } catch (err) {
    console.error("KPI Dashboard Render Error:", err);
  }
}

function applyDashboardTabPermissions_() {
  if (!currentUser) return;
  const allowed = (currentUser.allowedTabs || []).map(t => t.toLowerCase());
  const hasFullDash = allowed.length === 0 || allowed.includes("dashboard");
  const hasKpiOnly = allowed.includes("dashboard_kpi") && !hasFullDash;

  const tabBtns = document.querySelectorAll(".dash-tab-btn");
  if (!tabBtns.length) return;

  tabBtns.forEach(btn => {
    if (hasKpiOnly && btn.dataset.target !== "kpi") btn.style.display = "none"; 
    else btn.style.display = "block";
  });

  if (hasKpiOnly) {
    tabBtns.forEach(b => b.classList.remove("active"));
    const kpiBtn = document.querySelector('.dash-tab-btn[data-target="kpi"]');
    if (kpiBtn) kpiBtn.classList.add("active");
    document.getElementById("dash-kpi-section").style.display = "block";
    document.getElementById("dash-fleet-section").style.display = "none";
    document.getElementById("dash-vehicle-section").style.display = "none";
  }
}

function gauge(label, value, max, color, tooltipRows, cardClass) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const cardHtml = `<div class="gauge-card ${cardClass || ""}"><div class="gauge" style="--pct:${pct}; --ring-color:${color}"><span>${pct}%</span></div><div><div class="gauge-label">${label}</div><div class="gauge-value">${value}</div></div></div>`;
  if (!tooltipRows || !tooltipRows.length) return cardHtml;
  const tooltipHtml = `<div class="gauge-tooltip"><div class="tip-title">${label} — details</div>${tooltipRows.map(([k, v]) => `<div class="tip-row"><span>${k}</span><span>${v}</span></div>`).join("")}</div>`;
  return `<div class="gauge-card-wrap">${cardHtml}${tooltipHtml}</div>`;
}

function getVehicleTypeIcon(categoryKey) {
  const map = { Bikes: "🏍️", "Luxury Vehicles": "🚗", "Vans & Bus": "🚐", Lorry: "🚛", "Land Vehicles": "🚜" };
  return map[categoryKey] || "🚗";
}

function renderVehicleStatsCards() {
  const container = document.getElementById("vehicleStatsCards");
  if (!container) return;
  const vehicles = cache.Vehicles || [];
  const categories = [
    { key: "Bikes", types: ["cycle"], label: "Motor Bikes" },
    { key: "Luxury Vehicles", types: ["car", "jeep", "cab", "suv", "three"], label: "Light Vehicles" },
    { key: "Vans & Bus", types: ["van", "bus"], label: "Vans & Buses (transport)" },
    { key: "Lorry", types: ["lorry", "truck"], label: "Freezer Trucks & Lorries" },
    { key: "Land Vehicles", types: ["tractor", "excavator", "jcb", "backhoe", "machine"], label: "Land Vehicles" },
  ];

  let html = `<div class="stats-row">`;
  categories.forEach((cat) => {
    const filtered = vehicles.filter((v) => { const type = String(v.Type ?? "").toLowerCase().trim(); return cat.types.some((t) => type.includes(t)); });
    const total = filtered.length;
    const models = new Set(filtered.map((v) => String(v.Model ?? "").toLowerCase().trim()).filter((m) => m !== ""));
    const modelCount = models.size;
    const activeCount = filtered.filter((v) => (v.Status || "").trim() === "Active").length;
    const inServiceCount = filtered.filter((v) => (v.Status || "").trim() === "In Service").length;
    const inactiveCount = filtered.filter((v) => (v.Status || "").trim() === "Inactive").length;
    const safeKey = cat.key.replace(/'/g, "\\'"); const safeTypes = JSON.stringify(cat.types).replace(/"/g, '&quot;');

    html += `
      <div class="stat-card accent-${cat.key.toLowerCase().replace(/[^a-z]/g, "")}" onclick="filterVehiclesByType('${safeKey}', ${safeTypes})" style="cursor: pointer;">
        <div class="stat-icon">${getVehicleTypeIcon(cat.key)}</div>
        <div class="stat-content">
          <div class="stat-title">${cat.label}</div>
          <div class="stat-numbers"><span class="stat-total">${total}</span><span class="stat-label">Vehicles</span><span class="stat-models">${modelCount} Models</span></div>
          <div class="stat-status-row">
            <span class="stat-status active"><span class="dot-status"></span>${activeCount}</span>
            <span class="stat-status inservice"><span class="dot-status"></span>${inServiceCount}</span>
            <span class="stat-status inactive"><span class="dot-status"></span>${inactiveCount}</span>
          </div>
        </div>
      </div>
    `;
  });
  html += `</div>`;
  container.innerHTML = html;
}


// ===================================================================
// 10. FLEET CHARTS (Fuel Combo + Cost)
// ===================================================================
async function loadFleetFuelChart_() {
  try {
    const fuel = cache.FuelLogs || [];
    const years = getAvailableYears_(fuel, []);
    const yearSelect = document.getElementById("fleetFuelYear");
    const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
    const typeSelect = document.getElementById("fleetFuelType");
    const monthSelect = document.getElementById("fleetFuelMonth");
    
    if (!monthSelect.dataset.populated) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      monthSelect.innerHTML = `<option value="All" selected>All Months</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      monthSelect.dataset.populated = "true";
    }
    const rerender = () => renderFleetFuelCombo_(Number(yearSelect.value), typeSelect.value, monthSelect.value);
    yearSelect?.addEventListener("change", rerender); typeSelect?.addEventListener("change", rerender); monthSelect?.addEventListener("change", rerender);
    renderFleetFuelCombo_(defaultYear, "All", "All");
  } catch (err) {
    document.getElementById("fleetFuelComboChart").innerHTML = `<p class="hint">Couldn't load fuel chart (${err.message})</p>`;
  }
}

function renderFleetFuelCombo_(year, fuelType, monthVal) {
  const fuel = cache.FuelLogs || [];
  const isAllMonths = (!monthVal || monthVal === "All");
  const monthIdx = isAllMonths ? -1 : Number(monthVal);

  let dataLength = 12;
  let labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!isAllMonths) {
    dataLength = new Date(year, monthIdx + 1, 0).getDate();
    labels = Array.from({ length: dataLength }, (_, i) => String(i + 1));
  }

  const costTotals = new Array(dataLength).fill(0);
  const dieselQty = new Array(dataLength).fill(0);
  const petrolQty = new Array(dataLength).fill(0);

  fuel.forEach((r) => {
    if (!r.Date) return;
    const dt = new Date(r.Date);
    if (dt.getFullYear() !== year) return;
    let idx = -1;
    if (isAllMonths) idx = dt.getMonth();
    else { if (dt.getMonth() !== monthIdx) return; idx = dt.getDate() - 1; }
    costTotals[idx] += Number(r.Cost) || 0;
    if (r.Fueltype === "Diesel") dieselQty[idx] += Number(r.Liters) || 0;
    else if (r.Fueltype === "Petrol") petrolQty[idx] += Number(r.Liters) || 0;
  });

  const container = document.getElementById("fleetFuelComboChart");
  if (fuelType === "All") {
    container.innerHTML = comboChartSvg_(dieselQty, costTotals, labels, "fleetFuelComboSvg", petrolQty, 180);
    attachComboHover_("fleetFuelComboSvg", dieselQty, costTotals, petrolQty, 180);

    document.querySelectorAll('.interactive-legend .legend-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const cat = e.currentTarget.dataset.cat;
        fuelComboVisibility_[cat] = !fuelComboVisibility_[cat];
        if (!fuelComboVisibility_.diesel && !fuelComboVisibility_.petrol && !fuelComboVisibility_.cost) fuelComboVisibility_[cat] = true;
        renderFleetFuelCombo_(year, fuelType, monthVal);
      });
    });
  } else {
    const qtyTotals = (fuelType === "Diesel") ? dieselQty : petrolQty;
    container.innerHTML = comboChartSvg_(qtyTotals, costTotals, labels, "fleetFuelComboSvg", undefined, 180);
    attachComboHover_("fleetFuelComboSvg", qtyTotals, costTotals, undefined, 180);
  }
}

async function loadFleetTotalCostChart_() {
  try {
    const fuel = cache.FuelLogs || []; const lubricant = cache.Lubricant || []; const service = cache.Maintenance || [];
    const repair = cache.Repair || []; const license = cache.License || []; const insurance = cache.Insurance || []; const vehicles = cache.Vehicles || [];

    fleetCostData_ = { fuel, lubricant, service, repair, license, insurance, vehicles };
    const years = getAvailableYears_([...fuel, ...lubricant, ...service, ...repair], [...license, ...insurance]);
    
    const yearSelect = document.getElementById("fleetCostChartYear");
    const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");

    yearSelect?.addEventListener("change", (e) => { const y = Number(e.target.value); renderFleetTotalCostChart_(y); setupTopVehiclesMonthFilter_(y); });
    const typeSelect = document.getElementById("fleetCostChartType");
    typeSelect?.addEventListener("change", () => { renderFleetTotalCostChart_(Number(yearSelect.value)); });

    const monthSelect = document.getElementById("fleetCostChartMonth");
    if (!monthSelect.dataset.populated) {
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      monthSelect.innerHTML = `<option value="All" selected>All Months</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      monthSelect.dataset.populated = "true";
      monthSelect?.addEventListener("change", () => { renderFleetTotalCostChart_(Number(yearSelect.value)); });
    }
    
    renderFleetTotalCostChart_(defaultYear);
    setupTopVehiclesMonthFilter_(defaultYear);
  } catch (err) {
    document.getElementById("fleetCostChartContainer").innerHTML = `<p class="hint">Couldn't load chart (${err.message})</p>`;
  }
}

function renderFleetTotalCostChart_(year) {
  const d = fleetCostData_; if (!d) return;
  const chartType = document.getElementById("fleetCostChartType").value;
  const monthVal = document.getElementById("fleetCostChartMonth").value;
  const isAllMonths = (monthVal === "All");

  const formatMn = (v) => {
    if (v >= 1_000_000) return "Rs. " + (v / 1_000_000).toFixed(2) + " Mn";
    if (v >= 1_000) return "Rs. " + Math.round(v / 1000) + "K";
    return "Rs. " + Math.round(v);
  };

  if (chartType === "grand") {
    if (isAllMonths) {
      const monthTotals = new Array(12).fill(0);
      const addByDate = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) monthTotals[dt.getMonth()] += Number(r.Cost) || 0; }); };
      addByDate(d.fuel, "Date"); addByDate(d.lubricant, "Date"); addByDate(d.service, "Date"); addByDate(d.repair, "Date"); addByDate(d.license, "FromDate"); addByDate(d.insurance, "FromDate");
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(monthTotals, "#3B82F6", "fleetCostSvg", true, 10.5, undefined, 240, 950, formatMn);
    } else {
      const monthIdx = Number(monthVal); const daysInMonth = new Date(year, monthIdx + 1, 0).getDate(); const dailyTotals = new Array(daysInMonth).fill(0);
      const addByDate = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === monthIdx) { dailyTotals[dt.getDate() - 1] += Number(r.Cost) || 0; } }); };
      addByDate(d.fuel, "Date"); addByDate(d.lubricant, "Date"); addByDate(d.service, "Date"); addByDate(d.repair, "Date"); addByDate(d.license, "FromDate"); addByDate(d.insurance, "FromDate");
      const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      document.getElementById("fleetCostChartContainer").innerHTML = lineChartSvg_(dailyTotals, "#3B82F6", "fleetCostSvg", true, 9, undefined, 240, 950, formatMn, dayLabels);
    }
    return;
  }

  if (chartType === "category") {
    if (isAllMonths) {
      const fuelArr = new Array(12).fill(0); const lubeArr = new Array(12).fill(0); const servArr = new Array(12).fill(0); const repArr = new Array(12).fill(0);
      const addByDate = (rows, dateKey, arr) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) arr[dt.getMonth()] += Number(r.Cost) || 0; }); };
      addByDate(d.fuel, "Date", fuelArr); addByDate(d.lubricant, "Date", lubeArr); addByDate(d.service, "Date", servArr); addByDate(d.repair, "Date", repArr);
      document.getElementById("fleetCostChartContainer").innerHTML = stackedColumnChartSvg_(fuelArr, lubeArr, servArr, repArr);
      attachStackedBarHover_();
      document.querySelectorAll('.interactive-legend .legend-item').forEach(item => {
        item.addEventListener('click', (e) => {
          const cat = e.currentTarget.dataset.cat;
          chartCategoryVisibility_[cat] = !chartCategoryVisibility_[cat];
          if (!chartCategoryVisibility_.fuel && !chartCategoryVisibility_.lube && !chartCategoryVisibility_.service && !chartCategoryVisibility_.repair) chartCategoryVisibility_[cat] = true;
          renderFleetTotalCostChart_(year);
        });
      });
    } else {
      const monthIdx = Number(monthVal); const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const fuelArr = new Array(daysInMonth).fill(0); const lubeArr = new Array(daysInMonth).fill(0); const servArr = new Array(daysInMonth).fill(0); const repArr = new Array(daysInMonth).fill(0);
      const addByDate = (rows, dateKey, arr) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === monthIdx) { arr[dt.getDate() - 1] += Number(r.Cost) || 0; } }); };
      addByDate(d.fuel, "Date", fuelArr); addByDate(d.lubricant, "Date", lubeArr); addByDate(d.service, "Date", servArr); addByDate(d.repair, "Date", repArr);
      const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
      document.getElementById("fleetCostChartContainer").innerHTML = stackedColumnChartSvg_(fuelArr, lubeArr, servArr, repArr, dayLabels);
    }
  }
}

function stackedColumnChartSvg_(fuel, lube, service, repair, customLabels) {
  const months = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = 950, h = 240; const padL = 50, padR = 50, padT = 20, padB = 50; 
  const v = chartCategoryVisibility_;

  const totals = fuel.map((_, i) => { let t = 0; if (v.fuel) t += fuel[i]; if (v.lube) t += lube[i]; if (v.service) t += service[i]; if (v.repair) t += repair[i]; return t; });
  const maxVal = Math.max(...totals, 1);
  const stepX = (w - padL - padR) / months.length; const barWidth = Math.min(stepX * 0.45, 40);
  let bars = ""; const gap = 2; 

  for (let i = 0; i < months.length; i++) {
    const xPos = padL + (stepX * i) + (stepX / 2); const x = xPos - barWidth / 2; let currentY = h - padB;
    const hFuel = v.fuel ? (fuel[i] / maxVal) * (h - padT - padB) : 0;
    const hLube = v.lube ? (lube[i] / maxVal) * (h - padT - padB) : 0;
    const hServ = v.service ? (service[i] / maxVal) * (h - padT - padB) : 0;
    const hRep = v.repair ? (repair[i] / maxVal) * (h - padT - padB) : 0;

    if (hFuel > 0) { const hasTop = (hLube > 0 || hServ > 0 || hRep > 0); const drawH = hFuel - (hasTop ? gap : 0); const drawY = currentY - hFuel + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Fuel" data-value="${formatNumber_(fuel[i])}" data-color="#3B82F6" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#3B82F6"></rect>`; currentY -= hFuel; }
    if (hLube > 0) { const hasTop = (hServ > 0 || hRep > 0); const drawH = hLube - (hasTop ? gap : 0); const drawY = currentY - hLube + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Lubricant" data-value="${formatNumber_(lube[i])}" data-color="#8B5CF6" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#8B5CF6"></rect>`; currentY -= hLube; }
    if (hServ > 0) { const hasTop = (hRep > 0); const drawH = hServ - (hasTop ? gap : 0); const drawY = currentY - hServ + (hasTop ? gap : 0); bars += `<rect class="stacked-bar-segment" data-label="Service" data-value="${formatNumber_(service[i])}" data-color="#F59E0B" x="${x}" y="${drawY}" width="${barWidth}" height="${Math.max(0, drawH)}" fill="#F59E0B"></rect>`; currentY -= hServ; }
    if (hRep > 0) { bars += `<rect class="stacked-bar-segment" data-label="Repair" data-value="${formatNumber_(repair[i])}" data-color="#EF4444" x="${x}" y="${currentY - hRep}" width="${barWidth}" height="${hRep}" fill="#EF4444"></rect>`; currentY -= hRep; }
  }

  let axes = "";
  for (let i = 0; i < months.length; i++) { if (months.length > 15 && i % 5 !== 0 && i !== months.length - 1) continue; const xPos = padL + (stepX * i) + (stepX / 2); axes += `<text x="${xPos}" y="${h - 10}" text-anchor="middle" class="line-chart-axis-label">${months[i]}</text>`; }

  const legendHtml = `
    <div class="combo-legend interactive-legend" style="justify-content: center; margin-top: 10px;">
      <span class="legend-item ${v.fuel ? '' : 'inactive'}" data-cat="fuel"><span class="swatch" style="background:#3B82F6"></span>Fuel</span>
      <span class="legend-item ${v.lube ? '' : 'inactive'}" data-cat="lube"><span class="swatch" style="background:#8B5CF6"></span>Lubricant</span>
      <span class="legend-item ${v.service ? '' : 'inactive'}" data-cat="service"><span class="swatch" style="background:#F59E0B"></span>Service</span>
      <span class="legend-item ${v.repair ? '' : 'inactive'}" data-cat="repair"><span class="swatch" style="background:#EF4444"></span>Repair</span>
    </div>
  `;

  return `
    <svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      ${generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR).map(t => t.gridLine).join("")}
      <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB + 15}" />
      <line class="chart-axis-line" x1="${padL}" y1="${h - padB + 15}" x2="${w - padR}" y2="${h - padB + 15}" />
      ${generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR).map(t => t.textLabel).join("")}
      ${bars}
      ${axes}
    </svg>
    ${legendHtml}
  `;
}

function attachStackedBarHover_() {
  let tooltip = document.getElementById('bar-hover-tooltip');
  if (!tooltip) { tooltip = document.createElement('div'); tooltip.id = 'bar-hover-tooltip'; tooltip.className = 'bar-hover-tooltip'; document.body.appendChild(tooltip); }
  document.querySelectorAll('.stacked-bar-segment').forEach(seg => {
    seg.addEventListener('mouseenter', (e) => { tooltip.innerHTML = `<div class="tip-title" style="color:${seg.dataset.color}">${seg.dataset.label}</div><div class="tip-value">${seg.dataset.value}</div>`; tooltip.style.opacity = '1'; });
    seg.addEventListener('mousemove', (e) => { tooltip.style.left = (e.clientX + 15) + 'px'; tooltip.style.top = (e.clientY - 40) + 'px'; });
    seg.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
  });
}

function setupTopVehiclesMonthFilter_(year) {
  const monthSelect = document.getElementById("topVehiclesMonth");
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const availableMonths = new Set(); const d = fleetCostData_;
  if (d) {
    const checkRows = (rows, dateKey) => { rows.forEach((r) => { if (!r[dateKey]) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year) availableMonths.add(dt.getMonth()); }); };
    checkRows(d.fuel, "Date"); checkRows(d.lubricant, "Date"); checkRows(d.service, "Date"); checkRows(d.repair, "Date"); checkRows(d.license, "FromDate"); checkRows(d.insurance, "FromDate");
  }
  const sortedMonths = Array.from(availableMonths).sort((a, b) => a - b);
  monthSelect.innerHTML = sortedMonths.length ? sortedMonths.map((m) => `<option value="${m}">${monthNames[m]}</option>`).join("") : `<option value="">No data</option>`;
  monthSelect.onchange = () => renderTopVehiclesList_(year, Number(monthSelect.value));
  if (sortedMonths.length) renderTopVehiclesList_(year, sortedMonths[0]);
  else document.getElementById("topVehiclesList").innerHTML = `<p class="hint">No records for this year.</p>`;
}

function renderTopVehiclesList_(year, month) {
  const d = fleetCostData_; const container = document.getElementById("topVehiclesList"); if (!d) return;
  const vehicleData = {}; 
  const addCost = (rows, dateKey, catKey) => { rows.forEach((r) => { if (!r[dateKey] || !r.VehicleID) return; const dt = new Date(r[dateKey]); if (dt.getFullYear() === year && dt.getMonth() === month) { const c = Number(r.Cost) || 0; if (!vehicleData[r.VehicleID]) vehicleData[r.VehicleID] = { fuel: 0, lube: 0, service: 0, repair: 0, total: 0 }; vehicleData[r.VehicleID][catKey] += c; vehicleData[r.VehicleID].total += c; } }); };
  addCost(d.fuel, "Date", "fuel"); addCost(d.lubricant, "Date", "lube"); addCost(d.service, "Date", "service"); addCost(d.repair, "Date", "repair");

  const top10 = Object.entries(vehicleData).sort((a, b) => b[1].total - a[1].total).slice(0, 10);
  if (!top10.length) { container.innerHTML = `<p class="hint">No cost records for this month.</p>`; return; }
  const maxCost = Math.max(...top10.map(([, data]) => data.total), 1);

  container.innerHTML = top10.map(([vNo, data], i) => {
      const vehicleInfo = d.vehicles.find((v) => v["Vehicle No"] === vNo);
      const department = vehicleInfo ? vehicleInfo.Department || "—" : "—";
      const pct = (data.total / maxCost) * 100; 
      const total = data.total || 1;
      const fuelPct = (data.fuel / total) * 100; const lubePct = (data.lube / total) * 100; const servPct = (data.service / total) * 100; const repPct = (data.repair / total) * 100;
      const segments = `
        <span class="bar-seg seg-fuel" style="width:${fuelPct}%" title="Fuel: ${formatNumber_(data.fuel)}"></span>
        <span class="bar-seg seg-lube" style="width:${lubePct}%" title="Lubricant: ${formatNumber_(data.lube)}"></span>
        <span class="bar-seg seg-service" style="width:${servPct}%" title="Service: ${formatNumber_(data.service)}"></span>
        <span class="bar-seg seg-repair" style="width:${repPct}%" title="Repair: ${formatNumber_(data.repair)}"></span>
      `;
      return `<div class="top-vehicle-row">
        <span class="top-vehicle-rank">${i + 1}</span>
        <span class="top-vehicle-name" title="${vNo}">${vNo}</span>
        <span class="top-vehicle-bar-wrap"><span class="top-vehicle-bar-stack" style="width:${pct}%;">${segments}</span></span>
        <span class="top-vehicle-dept" title="${department}">${department}</span>
        <span class="top-vehicle-cost">${formatNumber_(data.total)}</span>
      </div>`;
    }).join("");
}

// ===================================================================
// 11. VEHICLE LOOKUP
// ===================================================================
async function initVehicleLookup_() {
  try {
    const vehicles = cache.Vehicles || (await Api.list("Vehicles"));
    cache.Vehicles = vehicles;
    setupVehicleCombobox_(vehicles);
    if (vehicles.length > 0) {
      const firstVehicleNo = vehicles[0]["Vehicle No"];
      const input = document.getElementById("vehicleLookupInput");
      if (input) input.value = firstVehicleNo;
      loadVehicleLookup_(firstVehicleNo);
    }
  } catch (err) {}
}

function setupVehicleCombobox_(vehicles) {
  const input = document.getElementById("vehicleLookupInput");
  const dropdown = document.getElementById("vehicleLookupDropdown");
  if (!input || !dropdown) return;
  const vehicleNumbers = vehicles.map((v) => v["Vehicle No"]).filter(Boolean);

  const renderList_ = (filterText) => {
    const filtered = filterText ? vehicleNumbers.filter((no) => no.toLowerCase().includes(filterText.toLowerCase())) : vehicleNumbers;
    dropdown.innerHTML = filtered.length ? filtered.map((no) => `<div class="combobox-item" data-value="${no}">${no}</div>`).join("") : `<div class="combobox-empty">No matching vehicles</div>`;
    dropdown.querySelectorAll(".combobox-item").forEach((item) => {
      item.addEventListener("mousedown", (e) => {
        e.preventDefault(); const vNo = item.dataset.value; input.value = vNo; dropdown.classList.remove("open"); loadVehicleLookup_(vNo);
      });
    });
  };

  input.addEventListener("focus", () => { renderList_(""); dropdown.classList.add("open"); });
  input.addEventListener("click", () => { renderList_(input.value); dropdown.classList.add("open"); });
  input.addEventListener("input", () => { renderList_(input.value); dropdown.classList.add("open"); });
  document.addEventListener("click", (e) => { if (!input.contains(e.target) && !dropdown.contains(e.target)) dropdown.classList.remove("open"); });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const match = vehicleNumbers.find((no) => no.toLowerCase() === input.value.toLowerCase()) || vehicleNumbers.find((no) => no.toLowerCase().includes(input.value.toLowerCase()));
      if (match) { input.value = match; dropdown.classList.remove("open"); loadVehicleLookup_(match); }
    }
  });
}

const vehicleLookupInput = document.getElementById("vehicleLookupInput");
if (vehicleLookupInput) { vehicleLookupInput.addEventListener("change", (e) => { const vNo = e.target.value.trim(); if (vNo) loadVehicleLookup_(vNo); }); }

async function loadVehicleLookup_(vehicleNo) {
  const resultsEl = document.getElementById("vehicleLookupResults");
  resultsEl.innerHTML = `<p class="hint">Loading ${vehicleNo}…</p>`;
  const cachedVeh = (cache.Vehicles || []).find((v) => String(v["Vehicle No"]) === vehicleNo);
  updateVehicleImage_(vehicleNo, cachedVeh);

  try {
    const [vehicles, drivers, fuel, lubricant, service, repair, license, insurance, accidents] = await Promise.all([
        cache.Vehicles || Api.list("Vehicles"), Api.list("Drivers"), Api.list("FuelLogs"), Api.list("Lubricant"),
        Api.list("Maintenance"), Api.list("Repair"), Api.list("License"), Api.list("Insurance"), Api.list("Accident")
      ]);

    const vehicle = vehicles.find((v) => String(v["Vehicle No"]) === vehicleNo);
    if (vehicle && !cachedVeh && currentVehicleImageNo_ === vehicleNo) updateVehicleImage_(vehicleNo, vehicle);
    if (!vehicle) { resultsEl.innerHTML = `<p class="hint">No vehicle found with that number.</p>`; return; }

    const matches = (rows) => rows.filter((r) => String(r.VehicleID) === vehicleNo);
    const driverMatch = drivers.find((d) => String(d.AssignedVehicle) === vehicleNo);
    const fuelRows = matches(fuel); const lubeRows = matches(lubricant); const serviceRows = matches(service);
    const repairRows = matches(repair); const licenseRows = matches(license); const insuranceRows = matches(insurance);
    const licenseRow = licenseRows.slice(-1)[0]; const insuranceRow = insuranceRows.slice(-1)[0]; const accidentRows = matches(accidents);

    currentVehicleLookup_ = { fuelRows, lubeRows, serviceRows, repairRows, licenseRows, insuranceRows, vehicleNo };
    const years = getAvailableYears_([...fuelRows, ...lubeRows, ...serviceRows, ...repairRows], [...licenseRows, ...insuranceRows]);
    const defaultYear = years[0];

    resultsEl.innerHTML = `
      <div class="lookup-grid">
        ${infoCard_("Vehicle Informations", [["Type", vehicle.Type], ["Model", vehicle.Model], ["Year", vehicle.Year], ["Status", vehicle.Status], ["Department", vehicle.Department], ["User", vehicle.User]])}
        ${infoCard_("Driver Informations", driverMatch ? [["Name", driverMatch.Name], ["NIC No", driverMatch.NICNO], ["License No", driverMatch.License], ["License Expiry Date", driverMatch.LicenseExpiryDate], ["Phone", driverMatch.Phone], ["Address", driverMatch.Address]] : [["Assigned driver", "Not assigned"]])}
        ${infoCard_("License", licenseRow ? [["License No", licenseRow.LicenseNo], ["From Date", licenseRow.FromDate], ["To Date", licenseRow.ToDate], ["Days to Expiry", licenseRow.LicenseExpiry], ["Cost (Rs.)", licenseRow.Cost]] : [["License", "No record"]])}
        ${infoCard_("Insurance", insuranceRow ? [["Company", insuranceRow.InsuranceCompany], ["Policy No", insuranceRow.PolicyNo], ["From Date", insuranceRow.FromDate], ["To Date", insuranceRow.ToDate], ["Days to Expiry", insuranceRow.InsuranceExpiry], ["Cost (Rs.)", insuranceRow.Cost]] : [["Insurance", "No record"]])}
      </div>

      <div class="panel vehicle-cost-trend-panel">
        <div class="chart-toolbar" style="margin-left:10px; margin-right:10px;"><h2 style="font-size:14px;">Monthly Total Cost Trend</h2><select id="costChartYear">${years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("")}</select></div>
        <div class="panel-body" id="costChartContainer"></div>
      </div>

      <div class="vehicle-charts-row">
        <div class="panel">
          <div class="chart-toolbar"><h2 style="font-size:14px;">Fuel History (${fuelRows.length})</h2><div style="display:flex; gap:8px;"><select id="vehicleFuelYear"></select><select id="vehicleFuelMonth"></select></div></div>
          <div class="panel-body" id="vehicleFuelComboChart">Loading…</div>
        </div>
        <div class="panel">
          <div class="chart-toolbar"><h2 style="font-size:14px;">Lubricant History (${lubeRows.length})</h2><div style="display:flex; gap:8px;"><select id="lubeCostYear"></select><select id="lubeCostMonth"></select></div></div>
          <div class="panel-body" id="lubeCostChart"></div>
        </div>
      </div>

      <div class="vehicle-charts-row">
        <div class="panel">
          <div class="chart-toolbar"><h2 style="font-size:14px;">Service History (${serviceRows.length})</h2><div style="display:flex; gap:8px;"><select id="serviceCostYear"></select><select id="serviceCostMonth"></select></div></div>
          <div class="panel-body" id="serviceCostChart"></div>
        </div>
        <div class="panel">
          <div class="chart-toolbar"><h2 style="font-size:14px;">Repair History (${repairRows.length})</h2><div style="display:flex; gap:8px;"><select id="repairCostYear"></select><select id="repairCostMonth"></select></div></div>
          <div class="panel-body" id="repairCostChart"></div>
        </div>
      </div>

      <div class="lookup-triple-row">
        <div class="panel"><div class="panel-head"><h2>Lubricant (${lubeRows.length})</h2></div><div class="panel-body table-scroll">${miniTable_(lubeRows, ["Date", "Category", "Model", "Quantity", "Cost"])}</div></div>
        <div class="panel"><div class="panel-head"><h2>Service (${serviceRows.length})</h2></div><div class="panel-body table-scroll">${miniTable_(serviceRows, ["Date", "ServiceType", "Cost", "NextDueDate"])}</div></div>
        <div class="panel"><div class="panel-head"><h2>Repair (${repairRows.length})</h2></div><div class="panel-body table-scroll">${miniTable_(repairRows, ["Date", "RepairArea", "Repair", "Cost"])}</div></div>
      </div>

      <div class="panel"><div class="panel-head"><h2>Accident History (${accidentRows.length})</h2></div><div class="panel-body table-scroll">${miniTable_(accidentRows, ["AccidentDate", "AccidentType", "Severity", "DamageCost", "Status "])}</div></div>
    `;

    renderMonthlyCostChart_(defaultYear);
    document.getElementById("costChartYear")?.addEventListener("change", (e) => { renderMonthlyCostChart_(Number(e.target.value)); });
    setupVehicleFuelFilters_(fuelRows);
    setupVehicleComboCharts_(lubeRows, serviceRows, repairRows);
  } catch (err) {
    resultsEl.innerHTML = `<p class="hint">Couldn't load vehicle history (${err.message})</p>`;
  }
}

function infoCard_(title, rows) {
  return `<div class="info-card"><h3>${title}</h3>${rows.map(([k, v]) => {
      const isCost = /cost/i.test(k); const display = isCost && v !== undefined && v !== "" ? formatNumber_(v) : v ?? "—";
      return `<div class="info-row"><span>${k}</span><span>${display}</span></div>`;
    }).join("")}</div>`;
}

function miniTable_(rows, columns) {
  if (!rows.length) return `<p class="hint">No records.</p>`;
  return `<table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${columns.map((c) => { const isCost = /cost/i.test(c); const val = r[c]; const display = isCost && val !== undefined && val !== "" ? formatNumber_(val) : val ?? ""; return `<td>${display}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
}


// ===================================================================
// 12. CHART HELPERS
// ===================================================================
function getAvailableYears_(datedRows, fromDatedRows) {
  const years = new Set([new Date().getFullYear()]);
  datedRows.forEach((r) => { if (r.Date) years.add(new Date(r.Date).getFullYear()); });
  fromDatedRows.forEach((r) => { if (r.FromDate) years.add(new Date(r.FromDate).getFullYear()); });
  return Array.from(years).sort((a, b) => b - a);
}

// Monthly Total Cost Trend — combo: 4 bars per month (Fuel / Lubricant / Service / Repair) + total line
function renderMonthlyCostChart_(year) {
  const d = currentVehicleLookup_; if (!d) return;
  const sumByMonth = (rows) => {
    const arr = new Array(12).fill(0);
    (rows || []).forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() === year) arr[dt.getMonth()] += Number(r.Cost) || 0; });
    return arr;
  };
  const series = [
    { name: "Fuel",      color: "#3B82F6", values: sumByMonth(d.fuelRows) },
    { name: "Lubricant", color: "#8B5CF6", values: sumByMonth(d.lubeRows) },
    { name: "Service",   color: "#F59E0B", values: sumByMonth(d.serviceRows) },
    { name: "Repair",    color: "#EF4444", values: sumByMonth(d.repairRows) },
  ];
  const totals = series[0].values.map((_, i) => series.reduce((s, x) => s + x.values[i], 0));
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const lineColor = "#14b8a6";

  const w = 1300, h = 260, padL = 55, padR = 20, padT = 16, padB = 28;
  const max = Math.max(...totals, 1) * 1.15;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const stepX = plotW / 12;
  const groupW = stepX * 0.78, barW = groupW / 4;
  const yFor = (v) => padT + plotH * (1 - v / max);
  const ticks = generateYAxisTicks_(max, h, padT, padB, w, padL, padR);

  let bars = "", labels = "", dots = "";
  const pts = [];
  months.forEach((m, i) => {
    const cx = padL + stepX * i + stepX / 2;
    const gx = cx - groupW / 2;
    series.forEach((s, k) => {
      const v = s.values[i];
      const bh = (v / max) * plotH;
      if (v > 0) bars += `<rect class="vc-bar" x="${gx + barW * k}" y="${padT + plotH - bh}" width="${Math.max(barW - 1, 1)}" height="${bh}" rx="2" fill="${s.color}" data-tip="${m} · ${s.name}: Rs. ${formatNumber_(v)}"></rect>`;
    });
    labels += `<text x="${cx}" y="${h - 8}" text-anchor="middle" class="line-chart-axis-label">${m}</text>`;
    pts.push([cx, yFor(totals[i])]);
    dots += `<circle class="vc-dot" cx="${cx}" cy="${yFor(totals[i])}" r="4" fill="${lineColor}" stroke="#fff" stroke-width="1.5" data-tip="${m} · Total: Rs. ${formatNumber_(totals[i])}"></circle>`;
  });
  const linePath = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");

  const container = document.getElementById("costChartContainer");
  container.innerHTML = `
    <div class="vc-wrap" style="position:relative;">
      <svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
        ${ticks.map(t => t.gridLine).join("")}
        <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
        <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
        ${ticks.map(t => t.textLabel).join("")}
        ${bars}
        <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"></path>
        ${dots}
        ${labels}
      </svg>
      <div class="combo-legend">
        ${series.map(s => `<span><span class="swatch" style="background:${s.color}"></span>${s.name}</span>`).join("")}
        <span><span class="swatch" style="background:${lineColor}; height:3px; vertical-align:middle;"></span>Total</span>
      </div>
      <div class="vc-tip" style="display:none;"></div>
    </div>`;

  const wrap = container.querySelector(".vc-wrap");
  const tip = wrap.querySelector(".vc-tip");
  wrap.querySelectorAll("[data-tip]").forEach((el) => {
    el.addEventListener("mouseenter", () => { tip.textContent = el.dataset.tip; tip.style.display = "block"; });
    el.addEventListener("mousemove", (e) => {
      const r = wrap.getBoundingClientRect();
      tip.style.left = Math.min(e.clientX - r.left + 12, r.width - tip.offsetWidth - 4) + "px";
      tip.style.top = (e.clientY - r.top - 34) + "px";
    });
    el.addEventListener("mouseleave", () => { tip.style.display = "none"; });
  });
}

function formatAxisValue_(v) {
  if (v === 0) return "0";
  if (v >= 1000000) return (v / 1000000).toFixed(1) + "M";
  if (v >= 1000) return (v / 1000).toFixed(0) + "K";
  return Math.round(v).toString();
}

function generateYAxisTicks_(maxVal, h, padT, padB, w, padL, padR) {
  const ticks = []; const steps = 4; 
  for (let i = 0; i <= steps; i++) {
    const val = (maxVal / steps) * i; const y = padT + (h - padT - padB) * (1 - i / steps); const label = formatAxisValue_(val);
    const gridLine = `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#eef1f7" stroke-width="1" stroke-dasharray="4,4" />`;
    const textLabel = `<text x="${padL - 8}" y="${y + 3}" text-anchor="end" class="line-chart-axis-label y-axis-label">${label}</text>`;
    ticks.push({ gridLine, textLabel });
  }
  return ticks;
}

function lineChartSvg_(values, color, svgId, showLabelBg, labelFontSize, counts, customH, customW, formatLabel, customLabels) {
  const fontSize = labelFontSize || 9.5;
  const monthLabels = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = customW || 640, h = customH || 100, padL = 50, padR = 50, padT = 16, padB = 28;
  const gradId = (svgId || "lineChart") + "-gradient";
  const chartColor = color || "var(--steel)";
  const max = Math.max(...values, 1) * 1.15;
  const stepX = (w - padL - padR) / values.length;
  const yFor = (v) => padT + (h - padT - padB) * (1 - v / max);
  const xFor = (i) => padL + (stepX * i) + (stepX / 2);
  const points = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(" ");
  const areaPoints = `${padL},${yFor(0)} ${points} ${w - padR},${yFor(0)}`;

  const yAxisTicks = generateYAxisTicks_(max, h, padT, padB, w, padL, padR);
  const yGridLines = yAxisTicks.map(t => t.gridLine).join("");
  const yLabels = yAxisTicks.map(t => t.textLabel).join("");

  const dots = values.map((v, i) => {
      const countText = counts ? ` (${counts[i]} record${counts[i] === 1 ? "" : "s"})` : "";
      const labelText = formatLabel ? formatLabel(v) : `Rs.${Math.round(v).toLocaleString("en-US")}`;
      return `<circle class="line-chart-dot" cx="${xFor(i)}" cy="${yFor(v)}" r="3.5"><title>${monthLabels[i]}: ${formatNumber_(v)}${countText}</title></circle>${v > 0 ? `<text class="line-chart-value-label" x="${xFor(i)}" y="${yFor(v) - 8}" text-anchor="middle" style="font-size:${fontSize}px">${labelText}</text>` : ""}`;
    }).join("");

  const axisLabels = monthLabels.map((m, i) => `<text class="line-chart-axis-label" x="${xFor(i)}" y="${h - 18}" text-anchor="middle">${m}</text>`).join("");

  return `<svg class="line-chart-svg" style="--chart-line-color:${chartColor}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    ${yGridLines}
    <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
    <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
    ${yLabels}
    <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:${chartColor};stop-opacity:0.65"/><stop offset="55%" style="stop-color:${chartColor};stop-opacity:0.25"/><stop offset="100%" style="stop-color:${chartColor};stop-opacity:0"/></linearGradient></defs>
    <polygon class="line-chart-area" style="fill:url(#${gradId})" points="${areaPoints}"></polygon>
    <polyline class="line-chart-path" points="${points}"></polyline>
    ${dots}
    ${axisLabels}
  </svg>`;
}

function comboChartGeometry_(qtyValues, costValues, qtyValues2, customH) {
  const w = 700, h = customH || 240, padL = 60, padR = 60, padT = 20, padB = 50;
  const allQty = qtyValues2 ? qtyValues.concat(qtyValues2) : qtyValues;
  const maxQty = Math.max(...allQty, 1) * 1.2; const maxCost = Math.max(...costValues, 1) * 1.2;
  const stepX = (w - padL - padR) / qtyValues.length;
  return { w, h, padT, padB, padL, padR, xFor: (i) => padL + stepX * i + (stepX / 2), yForQty: (v) => padT + (h - padT - padB) * (1 - v / maxQty), yForCost: (v) => padT + (h - padT - padB) * (1 - v / maxCost), barWidth: qtyValues2 ? stepX * 0.36 : stepX * 0.42 };
}

function smoothLinePath_(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1]; const p1 = points[i]; const p2 = points[i + 1]; const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6; const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6; const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function comboChartSvg_(qtyValues, costValues, customLabels, svgId, qtyValues2, customH, opts) {
  const unit = (opts && opts.unit !== undefined) ? opts.unit : " Ltr";
  const qtyLegend = (opts && opts.qtyLabel) || "Quantity (Ltr)";
  const monthLabels = customLabels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isFleet = (svgId === "fleetFuelComboSvg" && qtyValues2 !== undefined);
  const v = isFleet ? fuelComboVisibility_ : { diesel: true, petrol: true, cost: true };
  const displayDiesel = v.diesel ? qtyValues : qtyValues.map(() => 0);
  const displayPetrol = v.petrol && qtyValues2 ? qtyValues2 : (qtyValues2 ? qtyValues2.map(() => 0) : undefined);
  const geo = comboChartGeometry_(displayDiesel, costValues, displayPetrol, customH);

  const bars = displayPetrol ? displayDiesel.map((val, i) => {
      const gap = geo.barWidth * 0.15; const x1 = geo.xFor(i) - geo.barWidth - gap / 2; const x2 = geo.xFor(i) + gap / 2; const v2 = displayPetrol[i];
      const y1 = geo.yForQty(val); const h1 = Math.max(geo.h - geo.padB - y1, 0); const y2 = geo.yForQty(v2); const h2 = Math.max(geo.h - geo.padB - y2, 0);
      return `<rect class="combo-bar combo-bar-a" x="${x1}" y="${y1}" width="${geo.barWidth}" height="${h1}" rx="3"></rect>${val > 0 ? `<text class="combo-bar-label" x="${x1 + geo.barWidth / 2}" y="${y1 - 6}" text-anchor="middle">${Math.round(val)}${unit}</text>` : ""}<rect class="combo-bar combo-bar-b" x="${x2}" y="${y2}" width="${geo.barWidth}" height="${h2}" rx="3"></rect>${v2 > 0 ? `<text class="combo-bar-label" x="${x2 + geo.barWidth / 2}" y="${y2 - 6}" text-anchor="middle">${Math.round(v2)}${unit}</text>` : ""}`;
    }).join("") : displayDiesel.map((val, i) => {
      const barY = geo.yForQty(val); const barH = Math.max(geo.h - geo.padB - barY, 0);
      return `<rect class="combo-bar" x="${geo.xFor(i) - geo.barWidth / 2}" y="${barY}" width="${geo.barWidth}" height="${barH}" rx="3"></rect>${val > 0 ? `<text class="combo-bar-label" x="${geo.xFor(i)}" y="${barY - 6}" text-anchor="middle">${Math.round(val)}${unit}</text>` : ""}`;
    }).join("");

  const linePoints = costValues.map((val, i) => ({ x: geo.xFor(i), y: geo.yForCost(val) }));
  const linePath = v.cost ? smoothLinePath_(linePoints) : "";
  const axisLabels = monthLabels.map((m, i) => { if (monthLabels.length > 15 && i % 5 !== 0 && i !== monthLabels.length - 1) return ""; return `<text class="combo-axis-label" x="${geo.xFor(i)}" y="${geo.h - 22}" text-anchor="middle">${m}</text>`; }).join("");
  const hoverElements = v.cost ? `<circle id="${svgId || "fleetFuelComboSvg"}-dot" class="combo-hover-dot" r="3"></circle><rect id="${svgId || "fleetFuelComboSvg"}-label-bg" class="combo-hover-label-bg"></rect><text id="${svgId || "fleetFuelComboSvg"}-label" class="combo-hover-label"></text>` : "";

  const legendHtml = `
    <div class="combo-legend interactive-legend" style="justify-content: center;">
      ${isFleet ? `
        <span class="legend-item ${v.diesel ? '' : 'inactive'}" data-cat="diesel"><span class="swatch" style="background:rgb(10, 10, 141)"></span>Diesel Qty</span>
        <span class="legend-item ${v.petrol ? '' : 'inactive'}" data-cat="petrol"><span class="swatch" style="background:rgb(74, 186, 247)"></span>Petrol Qty</span>
        <span class="legend-item ${v.cost ? '' : 'inactive'}" data-cat="cost"><span class="swatch" style="background:rgb(54, 119, 249)"></span>Total Cost</span>
      ` : `<span><span class="swatch" style="background:rgb(10, 10, 141)"></span>${qtyLegend}</span><span><span class="swatch" style="background:rgb(54, 119, 249)"></span>Cost (Rs.)</span>`}
    </div>
  `;

  return `
    <svg class="combo-chart-svg" id="${svgId || 'fleetFuelComboSvg'}" viewBox="0 0 ${geo.w} ${geo.h}" xmlns="http://www.w3.org/2000/svg">
      ${generateYAxisTicks_(Math.max(...costValues, 1) * 1.2, geo.h, geo.padT, geo.padB, geo.w, geo.padL, geo.padR).map(t => t.gridLine).join("")}
      <line class="chart-axis-line" x1="${geo.padL}" y1="${geo.padT}" x2="${geo.padL}" y2="${geo.h - geo.padB + 15}" />
      <line class="chart-axis-line" x1="${geo.padL}" y1="${geo.h - geo.padB + 15}" x2="${geo.w - geo.padR}" y2="${geo.h - geo.padB + 15}" />
      ${generateYAxisTicks_(Math.max(...costValues, 1) * 1.2, geo.h, geo.padT, geo.padB, geo.w, geo.padL, geo.padR).map(t => t.textLabel).join("")}
      ${bars}
      ${v.cost ? `<path class="combo-line-path" d="${linePath}"></path>` : ""}
      ${axisLabels}
      ${hoverElements}
    </svg>
    ${legendHtml}
  `;
}

function attachComboHover_(svgId, qtyValues, costValues, qtyValues2, customH) {
  if (svgId === "fleetFuelComboSvg" && !fuelComboVisibility_.cost) return;
  const svg = document.getElementById(svgId); const dot = document.getElementById(`${svgId}-dot`); const label = document.getElementById(`${svgId}-label`); const labelBg = document.getElementById(`${svgId}-label-bg`);
  if (!svg || !dot || !label || !labelBg) return;
  const geo = comboChartGeometry_(qtyValues, costValues, qtyValues2, customH);

  svg.addEventListener("mousemove", (e) => {
    const rect = svg.getBoundingClientRect(); const scaleX = geo.w / rect.width; const mouseXInSvg = (e.clientX - rect.left) * scaleX;
    let nearest = 0, minDist = Infinity;
    costValues.forEach((_, i) => { const dist = Math.abs(geo.xFor(i) - mouseXInSvg); if (dist < minDist) { minDist = dist; nearest = i; } });
    const cx = geo.xFor(nearest); const cy = geo.yForCost(costValues[nearest]); const text = formatNumber_(costValues[nearest]);

    dot.setAttribute("cx", cx); dot.setAttribute("cy", cy); dot.style.display = "block";
    label.textContent = text; label.setAttribute("text-anchor", "middle"); label.setAttribute("dominant-baseline", "middle"); label.style.display = "block";

    const textWidth = label.getComputedTextLength(); const paddingX = 8; const boxHeight = 16; const boxWidth = textWidth + paddingX * 2;
    const boxX = cx - boxWidth / 2; const boxY = cy - boxHeight - 6;
    label.setAttribute("x", cx); label.setAttribute("y", boxY + boxHeight / 2);
    labelBg.setAttribute("x", boxX); labelBg.setAttribute("y", boxY); labelBg.setAttribute("width", boxWidth); labelBg.setAttribute("height", boxHeight); labelBg.setAttribute("rx", 3); labelBg.style.display = "block";
  });
  svg.addEventListener("mouseleave", () => { dot.style.display = "none"; label.style.display = "none"; labelBg.style.display = "none"; });
}

const VEH_CHART_H_ = 280; // Individual Analysis chart height (viewBox units)

// Lubricant / Service / Repair — same combo style as Fuel History (bars + cost line, Year + Month filters)
function setupVehicleComboCharts_(lubeRows, serviceRows, repairRows) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const configs = [
    { rows: lubeRows,    prefix: "lube",    svgId: "lubeComboSvg",    unit: " Ltr", qtyLabel: "Qty (Ltr)",      qtyOf: (r) => Number(r.Quantity) || 0 },
    { rows: serviceRows, prefix: "service", svgId: "serviceComboSvg", unit: "",     qtyLabel: "Service count", qtyOf: () => 1 },
    { rows: repairRows,  prefix: "repair",  svgId: "repairComboSvg",  unit: "",     qtyLabel: "Repair count",  qtyOf: () => 1 },
  ];
  configs.forEach((cfg) => {
    const yearSel = document.getElementById(cfg.prefix + "CostYear");
    const monthSel = document.getElementById(cfg.prefix + "CostMonth");
    const container = document.getElementById(cfg.prefix + "CostChart");
    if (!yearSel || !monthSel || !container) return;
    const years = getAvailableYears_(cfg.rows, []);
    yearSel.innerHTML = years.map((y) => `<option value="${y}" ${y === years[0] ? "selected" : ""}>${y}</option>`).join("");
    monthSel.innerHTML = `<option value="All" selected>All (Monthly view)</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");

    const render = () => {
      const year = Number(yearSel.value); const month = monthSel.value;
      const isAll = month === "All";
      const n = isAll ? 12 : new Date(year, Number(month) + 1, 0).getDate();
      const labels = isAll ? undefined : Array.from({ length: n }, (_, i) => String(i + 1));
      const qty = new Array(n).fill(0); const cost = new Array(n).fill(0);
      cfg.rows.forEach((r) => {
        if (!r.Date) return; const dt = new Date(r.Date);
        if (dt.getFullYear() !== year) return;
        if (!isAll && dt.getMonth() !== Number(month)) return;
        const idx = isAll ? dt.getMonth() : dt.getDate() - 1;
        qty[idx] += cfg.qtyOf(r); cost[idx] += Number(r.Cost) || 0;
      });
      container.innerHTML = comboChartSvg_(qty, cost, labels, cfg.svgId, undefined, VEH_CHART_H_, { unit: cfg.unit, qtyLabel: cfg.qtyLabel });
      attachComboHover_(cfg.svgId, qty, cost, undefined, VEH_CHART_H_);
    };
    yearSel.addEventListener("change", render); monthSel.addEventListener("change", render);
    render();
  });
}

function setupVehicleFuelFilters_(fuelRows) {
  const years = getAvailableYears_(fuelRows, []);
  const yearSelect = document.getElementById("vehicleFuelYear");
  const monthSelect = document.getElementById("vehicleFuelMonth");
  const defaultYear = years[0];
  yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  monthSelect.innerHTML = `<option value="All" selected>All (Monthly view)</option>` + monthNames.map((m, i) => `<option value="${i}">${m}</option>`).join("");

  const rerender = () => renderVehicleFuelChart_(fuelRows, Number(yearSelect.value), monthSelect.value);
  yearSelect?.addEventListener("change", rerender); monthSelect?.addEventListener("change", rerender);
  renderVehicleFuelChart_(fuelRows, defaultYear, "All");
}

function renderVehicleFuelChart_(fuelRows, year, month) {
  const container = document.getElementById("vehicleFuelComboChart");
  if (month === "All") {
    const qtyTotals = new Array(12).fill(0); const costTotals = new Array(12).fill(0);
    fuelRows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; qtyTotals[dt.getMonth()] += Number(r.Liters) || 0; costTotals[dt.getMonth()] += Number(r.Cost) || 0; });
    container.innerHTML = comboChartSvg_(qtyTotals, costTotals, undefined, "vehicleFuelComboSvg", undefined, VEH_CHART_H_);
    attachComboHover_("vehicleFuelComboSvg", qtyTotals, costTotals, undefined, VEH_CHART_H_);
    return;
  }
  const monthIndex = Number(month); const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const qtyTotals = new Array(daysInMonth).fill(0); const costTotals = new Array(daysInMonth).fill(0);
  const dayLabels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
  fuelRows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year || dt.getMonth() !== monthIndex) return; const dayIdx = dt.getDate() - 1; qtyTotals[dayIdx] += Number(r.Liters) || 0; costTotals[dayIdx] += Number(r.Cost) || 0; });
  container.innerHTML = comboChartSvg_(qtyTotals, costTotals, dayLabels, "vehicleFuelComboSvg", undefined, VEH_CHART_H_);
  attachComboHover_("vehicleFuelComboSvg", qtyTotals, costTotals, undefined, VEH_CHART_H_);
}

function setupTripleCostCharts_(lubeRows, serviceRows, repairRows, years) {
  const configs = [
    { rows: lubeRows, yearSelectId: "lubeCostYear", containerId: "lubeCostChart", svgId: "lubeCostSvg", color: "#2D6A6A" },
    { rows: serviceRows, yearSelectId: "serviceCostYear", containerId: "serviceCostChart", svgId: "serviceCostSvg", color: "#D98A3D" },
    { rows: repairRows, yearSelectId: "repairCostYear", containerId: "repairCostChart", svgId: "repairCostSvg", color: "#C0564A" }
  ];
  configs.forEach((cfg) => {
    const yearSelect = document.getElementById(cfg.yearSelectId); const defaultYear = years[0];
    yearSelect.innerHTML = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
    const render = () => renderSingleCostLineChart_(cfg.rows, Number(yearSelect.value), cfg.color, cfg.containerId, cfg.svgId, 9.5);
    yearSelect?.addEventListener("change", render); render();
  });
}

function renderSingleCostLineChart_(rows, year, color, containerId, svgId, fontSize) {
  const monthTotals = new Array(12).fill(0); const monthCounts = new Array(12).fill(0);
  rows.forEach((r) => { if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() === year) { monthTotals[dt.getMonth()] += Number(r.Cost) || 0; monthCounts[dt.getMonth()] += 1; } });
  document.getElementById(containerId).innerHTML = lineChartSvg_(monthTotals, color, svgId, undefined, fontSize, monthCounts, 220, 700);
}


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


// ===================================================================
// 14. VEHICLE IMAGES
// ===================================================================
// Storage: Google Drive (via Apps Script). Vehicles sheet columns:
//   "Image" (photo 1), "Image 2", "Image 3"  → Drive thumbnail URLs.
// Upload/remove happens in Vehicle Master (Images button).
// Individual Analysis only shows the photos (click = lightbox).
const VEHICLE_IMAGE_COLS_ = ["Image", "Image 2", "Image 3"];

function vehicleImageUrls_(row) {
  return VEHICLE_IMAGE_COLS_.map((c) => (row && row[c]) ? String(row[c]) : "");
}
// Drive thumbnail size swap (small for thumbs, big for lightbox)
function imgSized_(url, size) { return url ? url.replace(/sz=w\d+/, "sz=w" + size) : url; }

let currentVehicleImageNo_ = null;
let photoViewerUrls_ = [];
let photoViewerIdx_ = 0;

// ---------- Individual Analysis: photos only ----------
function updateVehicleImage_(vehicleNo, row) {
  const box = document.getElementById("vehiclePhotos"); if (!box) return;
  currentVehicleImageNo_ = vehicleNo;
  const urls = vehicleImageUrls_(row).filter(Boolean);

  const render = (list) => {
    if (currentVehicleImageNo_ !== vehicleNo) return; // user switched vehicle meanwhile
    photoViewerUrls_ = list;
    if (!list.length) { box.innerHTML = `<span class="vehicle-image-placeholder" style="display:block; text-align:center; padding:20px;">🚗 No Image</span>`; return; }
    box.innerHTML = list.map((u, i) => `<img class="vehicle-photo-thumb" data-idx="${i}" src="${imgSized_(u, 400)}" alt="Vehicle photo ${i + 1}" title="Click to enlarge">`).join("");
    box.querySelectorAll(".vehicle-photo-thumb").forEach((im) => {
      im.addEventListener("click", () => openPhotoViewer_(Number(im.dataset.idx)));
      im.addEventListener("error", () => { im.remove(); });
    });
  };

  if (urls.length) { render(urls); return; }

  // Legacy fallback: local images/vehicles/<VehicleNo>.jpg|png
  box.innerHTML = "";
  const safe = vehicleNo.replace(/[^a-zA-Z0-9]/g, "");
  const probe = (exts) => {
    if (!exts.length) { render([]); return; }
    const src = `images/vehicles/${safe}.${exts[0]}`;
    const im = new Image();
    im.onload = () => render([src]);
    im.onerror = () => probe(exts.slice(1));
    im.src = src;
  };
  probe(["jpg", "png"]);
}

// ---------- Lightbox ----------
function openPhotoViewer_(idx) {
  if (!photoViewerUrls_.length) return;
  photoViewerIdx_ = idx;
  showPhotoViewer_();
  document.getElementById("photoLightbox").classList.add("open");
}
function showPhotoViewer_() {
  const n = photoViewerUrls_.length;
  photoViewerIdx_ = (photoViewerIdx_ + n) % n;
  const u = photoViewerUrls_[photoViewerIdx_];
  document.getElementById("lightboxImg").src = u.startsWith("http") ? imgSized_(u, 1600) : u;
  document.getElementById("lightboxCount").textContent = n > 1 ? `${photoViewerIdx_ + 1} / ${n}` : "";
  document.getElementById("lightboxPrev").style.display = n > 1 ? "" : "none";
  document.getElementById("lightboxNext").style.display = n > 1 ? "" : "none";
}
function closePhotoViewer_() { document.getElementById("photoLightbox")?.classList.remove("open"); }

(function setupPhotoLightbox_() {
  const lb = document.getElementById("photoLightbox"); if (!lb) return;
  document.getElementById("lightboxClose").addEventListener("click", closePhotoViewer_);
  document.getElementById("lightboxPrev").addEventListener("click", (e) => { e.stopPropagation(); photoViewerIdx_--; showPhotoViewer_(); });
  document.getElementById("lightboxNext").addEventListener("click", (e) => { e.stopPropagation(); photoViewerIdx_++; showPhotoViewer_(); });
  lb.addEventListener("click", (e) => { if (e.target === lb) closePhotoViewer_(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closePhotoViewer_();
    else if (e.key === "ArrowLeft") { photoViewerIdx_--; showPhotoViewer_(); }
    else if (e.key === "ArrowRight") { photoViewerIdx_++; showPhotoViewer_(); }
  });
})();

// ---------- Vehicle Master: Images column + upload modal ----------
function resizeImageToJpegBase64_(file, maxSize = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("This file is not a valid image"));
      im.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(im.width, im.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(im.width * scale); canvas.height = Math.round(im.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality).split(",")[1]);
      };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

let imagesModalVehicleNo_ = null;
let imagesModalSlot_ = 1;

function vehicleRowByNo_(vehicleNo) {
  return (cache.Vehicles || []).find((v) => String(v["Vehicle No"]) === String(vehicleNo));
}

function openVehicleImagesModal_(vehicleNo) {
  imagesModalVehicleNo_ = vehicleNo;
  document.getElementById("vehicleImagesTitle").textContent = `🖼 Images — ${vehicleNo}`;
  renderVehicleImageSlots_();
  document.getElementById("vehicleImagesBackdrop").classList.add("open");
}
function closeVehicleImagesModal_() {
  document.getElementById("vehicleImagesBackdrop")?.classList.remove("open");
  // refresh the button counts in the table
  if (MODULES.vehicles && document.getElementById("tbody-vehicles")) {
    const s = document.getElementById("search-vehicles");
    paintRows("vehicles", s ? s.value : "");
  }
}

function renderVehicleImageSlots_(busySlot) {
  const row = vehicleRowByNo_(imagesModalVehicleNo_) || {};
  const urls = vehicleImageUrls_(row);
  document.getElementById("vehicleImageSlots").innerHTML = urls.map((u, i) => {
    const slot = i + 1; const busy = busySlot === slot;
    return `<div class="vimg-slot">
      <div class="vimg-preview">${u ? `<img src="${imgSized_(u, 400)}" alt="Photo ${slot}">` : `<span>No photo</span>`}</div>
      <div class="vimg-label">Photo ${slot}</div>
      <div class="vimg-actions">
        <button type="button" class="btn btn-amber" data-act="upload" data-slot="${slot}" ${busySlot ? "disabled" : ""}>${busy ? "Uploading…" : (u ? "Replace" : "Upload")}</button>
        ${u ? `<button type="button" class="btn" data-act="remove" data-slot="${slot}" ${busySlot ? "disabled" : ""}>Remove</button>` : ""}
      </div>
    </div>`;
  }).join("");
}

(function setupVehicleImagesModal_() {
  const backdrop = document.getElementById("vehicleImagesBackdrop");
  const fileInput = document.getElementById("vehicleImageFile");
  if (!backdrop || !fileInput) return;
  document.getElementById("vehicleImagesCloseBtn").addEventListener("click", closeVehicleImagesModal_);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeVehicleImagesModal_(); });

  document.getElementById("vehicleImageSlots").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-act]"); if (!btn) return;
    const slot = Number(btn.dataset.slot);
    if (btn.dataset.act === "upload") { imagesModalSlot_ = slot; fileInput.click(); return; }
    if (btn.dataset.act === "remove") {
      if (!confirm(`Remove photo ${slot} of ${imagesModalVehicleNo_}?`)) return;
      renderVehicleImageSlots_(slot);
      try {
        await Api._post({ sheet: "Vehicles", action: "deleteImage", data: { vehicleNo: imagesModalVehicleNo_, slot } });
        const row = vehicleRowByNo_(imagesModalVehicleNo_); if (row) row[VEHICLE_IMAGE_COLS_[slot - 1]] = "";
      } catch (err) { alert("⚠️ Could not remove the image.\n\n" + err.message); }
      renderVehicleImageSlots_();
    }
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0]; fileInput.value = "";
    const vehicleNo = imagesModalVehicleNo_; const slot = imagesModalSlot_;
    if (!file || !vehicleNo) return;
    if (!file.type.startsWith("image/")) { alert("Please choose an image file (JPG / PNG)."); return; }
    renderVehicleImageSlots_(slot);
    try {
      const base64 = await resizeImageToJpegBase64_(file);
      const res = await Api._post({ sheet: "Vehicles", action: "uploadImage", data: { vehicleNo, slot, mimeType: "image/jpeg", base64 } });
      const row = vehicleRowByNo_(vehicleNo); if (row) row[VEHICLE_IMAGE_COLS_[slot - 1]] = res.url + "&t=" + Date.now();
    } catch (err) {
      alert("⚠️ Image upload failed.\n\n" + err.message);
    }
    renderVehicleImageSlots_();
  });
})();


// ===================================================================
// 15. LIVE TRACKING
// ===================================================================
async function loadTracking() {
  if (!map) {
    map = L.map("map").setView([7.8731, 80.7718], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
  }
  const select = document.getElementById("trackVehicleSelect");
  try {
    const vehicles = cache.Vehicles || (await Api.list("Vehicles"));
    cache.Vehicles = vehicles;
    select.innerHTML = vehicles.map((v) => `<option value="${v["Vehicle No"]}">${v["Vehicle No"]} — ${v.Type || ""}</option>`).join("");
  } catch (err) { select.innerHTML = `<option>Couldn't load vehicles</option>`; }

  try {
    const points = await Api.list("Tracking"); markersLayer.clearLayers();
    const latest = {}; points.forEach((p) => (latest[p.VehicleID] = p));
    const rows = Object.values(latest);
    rows.forEach((p) => { if (!p.Latitude || !p.Longitude) return; L.marker([Number(p.Latitude), Number(p.Longitude)]).addTo(markersLayer).bindPopup(`<b>${p.VehicleID}</b><br>${p.Timestamp}`); });
    document.getElementById("trackList").innerHTML = rows.length ? rows.map((p) => `<p>🚚 <b>${p.VehicleID}</b> — last seen ${p.Timestamp}</p>`).join("") : "<p>No positions reported yet.</p>";
  } catch (err) { document.getElementById("trackList").innerHTML = `Couldn't load positions (${err.message})`; }
}

document.getElementById("pushLocationBtn")?.addEventListener("click", () => {
  const vehicleId = document.getElementById("trackVehicleSelect").value;
  const status = document.getElementById("pushStatus");
  if (!vehicleId) { status.textContent = "Select a vehicle first."; return; }
  if (!navigator.geolocation) { status.textContent = "Geolocation isn't supported."; return; }

  status.textContent = "Getting position…";
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await Api.add("Tracking", { VehicleID: vehicleId, Latitude: pos.coords.latitude, Longitude: pos.coords.longitude, Speed: pos.coords.speed || 0, Timestamp: new Date().toLocaleString() });
        status.textContent = "Position sent ✓"; loadTracking();
      } catch (err) { status.textContent = "Couldn't send: " + err.message; }
    },
    (err) => (status.textContent = "Location error: " + err.message), { enableHighAccuracy: true }
  );
});


// ===================================================================
// 16. MAINTENANCE / LICENSE-INSURANCE SUBTABS
// ===================================================================
function renderMaintenanceGroup() {
  const subtabs = document.querySelectorAll("#maintenanceSubtabs .subtab-btn");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("maintenance");
  let firstAllowed = null;
  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase();
    const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; }
    else { btn.style.display = "none"; }
    btn.onclick = () => { subtabs.forEach((b) => b.classList.toggle("active", b === btn)); renderModule(btn.dataset.submodule, "maintenanceContent"); };
  });
  if (!firstAllowed) { document.getElementById("maintenanceContent").innerHTML = `<p class="hint">No permission to view Maintenance.</p>`; return; }
  const activeBtn = document.querySelector("#maintenanceSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") { firstAllowed.click(); } else { activeBtn.click(); }
}

function renderLicenseInsuranceGroup() {
  const subtabs = document.querySelectorAll("#licenseInsuranceSubtabs .subtab-btn");
  const viz = document.getElementById("licenseVisualization");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("licenseinsurance");
  let firstAllowed = null;
  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase();
    const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; }
    else { btn.style.display = "none"; }
    btn.onclick = async () => {
      subtabs.forEach((b) => b.classList.toggle("active", b === btn));
      const submodule = btn.dataset.submodule;
      if (submodule === "License") { if (viz) viz.style.display = "block"; await renderModule(submodule, "licenseInsuranceContent"); await renderLicenseVisualization(); }
      else { if (viz) viz.style.display = "none"; await renderModule(submodule, "licenseInsuranceContent"); }
    };
  });
  if (!firstAllowed) { document.getElementById("licenseInsuranceContent").innerHTML = `<p class="hint">No permission to view License/Insurance.</p>`; return; }
  const activeBtn = document.querySelector("#licenseInsuranceSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") { firstAllowed.click(); } else { activeBtn.click(); }
}

function formatDateStr_(d) {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, "0"); const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function renderLicenseVisualization() {
  const container = document.getElementById("licenseVisualization"); if (!container) return;
  if (!cache.Vehicles || cache.Vehicles.length === 0) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { console.warn("Vehicles load failed for visualization", err); } }
  if (!cache.License) { try { cache.License = await Api.list("License"); } catch (err) { console.warn("License load failed for visualization", err); } }

  const licenseRows = cache.License || []; const vehicles = cache.Vehicles || [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const totalVehicles = vehicles.length;

  const latestByVehicle = {};
  licenseRows.forEach(r => { if (!r.VehicleID || !r.ToDate) return; const existing = latestByVehicle[r.VehicleID]; if (!existing || new Date(r.ToDate) > new Date(existing.ToDate)) latestByVehicle[r.VehicleID] = r; });

  const currentYear = new Date().getFullYear(); const nextYear = currentYear + 1;
  const updatedNextYearCount = Object.values(latestByVehicle).filter(r => new Date(r.ToDate).getFullYear() >= nextYear).length;
  const remainingCount = Math.max(totalVehicles - updatedNextYearCount, 0);

  const next7Days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(d.getDate() + i); const dateStr = formatDateStr_(d);
    const vehiclesThatDay = Object.values(latestByVehicle).filter(r => String(r.ToDate).split("T")[0] === dateStr);
    next7Days.push({ day: i + 1, date: dateStr, vehicles: vehiclesThatDay });
  }
  const next7Total = next7Days.reduce((sum, d) => sum + d.vehicles.length, 0);

  const expiredVehicles = Object.values(latestByVehicle).filter(r => { const toDate = new Date(r.ToDate); toDate.setHours(0, 0, 0, 0); return toDate < today; }).sort((a, b) => new Date(a.ToDate) - new Date(b.ToDate));

  const dayNumbersHtml = next7Days.map(d => {
    const hasVehicles = d.vehicles.length > 0;
    const isActive = currentLicenseDateFilter_?.type === 'date' && currentLicenseDateFilter_.date === d.date;
    return `<span class="day-num ${hasVehicles ? "has-vehicles" : ""} ${d.day === 1 ? "today" : ""} ${isActive ? "active-filter" : ""}" onclick="filterLicenseByDate('${d.date}')" title="Click to filter">0${d.day}</span>`;
  }).join("");

  container.innerHTML = `
    <div class="license-visualization">
      <div class="license-viz-card card-total ${currentLicenseDateFilter_ === null ? 'active-filter' : ''}" onclick="filterLicenseByCard('total')" style="cursor:pointer;" title="Click to show all">
        <div class="viz-card-title">🚗 Total Vehicles</div><div class="viz-card-count">${totalVehicles}</div><div class="viz-card-sub">Fleet size</div>
      </div>
      <div class="license-viz-card card-updated ${currentLicenseDateFilter_?.type === 'updatedNextYear' ? 'active-filter' : ''}" onclick="filterLicenseByCard('updatedNextYear')" style="cursor:pointer;" title="Click to filter updated">
        <div class="viz-card-title">✅ Updated (${nextYear})</div><div class="viz-card-count">${updatedNextYearCount}</div><div class="viz-card-sub">Renewed to ${nextYear}</div>
      </div>
      <div class="license-viz-card card-remaining ${currentLicenseDateFilter_?.type === 'remaining' ? 'active-filter' : ''}" onclick="filterLicenseByCard('remaining')" style="cursor:pointer;" title="Click to filter remaining">
        <div class="viz-card-title">⏳ Remaining</div><div class="viz-card-count">${remainingCount}</div><div class="viz-card-sub">Still to update</div>
      </div>
      <div class="license-viz-card card-7days">
        <div class="viz-card-title">📅 Expiring in Next 7 Days</div><div class="viz-card-count">${next7Total}</div><div class="day-numbers-row">${dayNumbersHtml}</div>
      </div>
      <div class="license-viz-card card-expired ${currentLicenseDateFilter_?.type === 'expired' ? 'active-filter' : ''}" onclick="filterLicenseByExpired()" style="cursor:pointer;" title="Click to filter expired">
        <div class="viz-card-title">🔴 Expired</div><div class="viz-card-count">${expiredVehicles.length}</div><div class="expired-hint">Click to view list →</div>
      </div>
    </div>
  `;
}

function filterLicenseByDate(dateStr) {
  if (currentLicenseDateFilter_?.type === 'date' && currentLicenseDateFilter_.date === dateStr) currentLicenseDateFilter_ = null;
  else currentLicenseDateFilter_ = { type: 'date', date: dateStr };
  applyLicenseFilter_();
}

function filterLicenseByExpired() {
  if (currentLicenseDateFilter_?.type === 'expired') currentLicenseDateFilter_ = null;
  else currentLicenseDateFilter_ = { type: 'expired' };
  applyLicenseFilter_();
}

function filterLicenseByCard(type) {
  if (type === 'total') currentLicenseDateFilter_ = null;
  else { if (currentLicenseDateFilter_?.type === type) currentLicenseDateFilter_ = null; else currentLicenseDateFilter_ = { type: type }; }
  applyLicenseFilter_();
}

function applyLicenseFilter_() {
  const resetBtn = document.getElementById("resetLicenseFilterBtn");
  if (resetBtn) resetBtn.style.display = currentLicenseDateFilter_ ? 'block' : 'none';
  renderLicenseVisualization();
  const searchInput = document.getElementById('search-License');
  paintRows('License', searchInput ? searchInput.value : "");
}

// ===================================================================
// 17. CHART ZOOM
// ===================================================================
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".chart-zoom-btn"); if (!btn) return;
  const targetId = btn.dataset.zoomTarget; const dir = btn.dataset.zoomDir;
  const current = chartZoomLevels_[targetId] || 1; const next = dir === "in" ? Math.min(current + 0.5, 4) : Math.max(current - 0.5, 1);
  chartZoomLevels_[targetId] = next;
  const inner = document.getElementById(targetId); if (inner) inner.style.width = `${next * 100}%`;
});


// ===================================================================
// 18. FUEL OVERVIEW
// ===================================================================
// ---- Lubricant Management overview: cards + charts (same look as Fuel Management) ----
async function renderLubricantOverview() {
  const container = document.getElementById("lubeOverview"); if (!container) return;
  if (!cache.Vehicles) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { cache.Vehicles = []; } }
  const rows = cache.Lubricant || []; const vehicles = cache.Vehicles || [];
  const qtyOf = (r) => Number(r.Quantity) || 0, costOf = (r) => Number(r.Cost) || 0;
  const catOf = (r) => String(r.Category || "").toLowerCase().trim();

  let engQty = 0, engCost = 0, gearQty = 0, gearCost = 0;
  rows.forEach((r) => { if (catOf(r) === "engine oil") { engQty += qtyOf(r); engCost += costOf(r); } else if (catOf(r) === "gear oil") { gearQty += qtyOf(r); gearCost += costOf(r); } });

  const categories = [
    { label: "Bikes", icon: "🏍️", types: ["cycle"] }, { label: "Light", icon: "🚗", types: ["car", "jeep", "cab", "suv"] },
    { label: "Vans & Bus", icon: "🚐", types: ["van", "bus"] }, { label: "Lorry", icon: "🚛", types: ["lorry", "truck"] },
    { label: "Land", icon: "🚜", types: ["tractor", "excavator", "jcb", "backhoe"] }
  ];
  const vehicleTypeMap = {};
  vehicles.forEach((v) => { vehicleTypeMap[String(v["Vehicle No"]).trim()] = (v.Type || "").toLowerCase().trim(); });
  const totals = categories.map((cat) => {
    let qty = 0, cost = 0, count = 0;
    rows.forEach((r) => { const vType = vehicleTypeMap[String(r.VehicleID || "").trim()] || ""; if (vType && cat.types.some((t) => vType.includes(t))) { qty += qtyOf(r); cost += costOf(r); count += 1; } });
    return { ...cat, qty, cost, count };
  });
  const maxQty = Math.max(...totals.map((c) => c.qty), 1);
  const barsHtml = totals.map((cat) => `
      <div class="fuel-type-col">
        <div class="fuel-type-tooltip"><div class="tip-title">${cat.icon} ${cat.label}</div><div class="tip-row"><span>Qty:</span><span>${formatLiters_(cat.qty)} Ltr</span></div><div class="tip-row"><span>Cost:</span><span>${formatNumber_(cat.cost)}</span></div><div class="tip-row"><span>Entries:</span><span>${cat.count}</span></div></div>
        <div class="fuel-type-bar-wrap"><div class="fuel-type-bar" style="height: ${(cat.qty / maxQty) * 100}%;"></div></div>
        <div class="fuel-type-col-label">${cat.icon}</div>
      </div>`).join("");

  const yearsSet = new Set([new Date().getFullYear()]); rows.forEach((r) => { if (r.Date) yearsSet.add(new Date(r.Date).getFullYear()); });
  const years = Array.from(yearsSet).sort((a, b) => b - a);
  const yearOptions = years.map((y, i) => `<option value="${y}" ${i === 0 ? "selected" : ""}>${y}</option>`).join("");

  let deloQty = 0, deloCost = 0, velQty = 0, velCost = 0;
  rows.forEach((r) => { const m = String(r.Model || "").toLowerCase().trim(); if (m === "delo") { deloQty += qtyOf(r); deloCost += costOf(r); } else if (m === "velvoline") { velQty += qtyOf(r); velCost += costOf(r); } });
  const money = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });

  container.innerHTML = `
    <div class="fuel-cards">
      <div class="fuel-card diesel"><div class="fuel-card-title">🛢️ Engine Oil</div><div class="fuel-card-qty">${formatLiters_(engQty)} Ltr</div><div class="fuel-card-cost">Rs. ${money(engCost)}</div></div>
      <div class="fuel-card petrol"><div class="fuel-card-title">⚙️ Gear Oil</div><div class="fuel-card-qty">${formatLiters_(gearQty)} Ltr</div><div class="fuel-card-cost">Rs. ${money(gearCost)}</div></div>
    </div>
    <div class="fuel-chart-container"><div class="fuel-chart-title">By Vehicle Type</div><div class="fuel-chart-body"><div class="fuel-type-bars">${barsHtml}</div></div></div>
    <div class="fuel-monthly-container">
      <div class="fuel-monthly-head"><div class="fuel-monthly-title">Monthly Lubricant Type — Qty</div><select id="lubeMonthlyYear">${yearOptions}</select></div>
      <div class="fuel-monthly-body" id="lubeMonthlyBody"></div>
      <div class="fuel-monthly-legend"><span><span class="swatch" style="background:#1F3556"></span>Engine Oil</span><span><span class="swatch" style="background:#A67C37"></span>Gear Oil</span></div>
    </div>
    <div class="fuel-location-container"><div class="fuel-location-title">By Model</div><div class="fuel-location-body" id="lubeModelBody"></div></div>
  `;

  renderLocationPieChart_(deloQty, velQty, deloCost, velCost, { bodyId: "lubeModelBody", a: "Delo", b: "Velvoline" });
  const sel = document.getElementById("lubeMonthlyYear");
  const drawMonthly = () => renderMonthlyLubeLineChart_(Number(sel.value));
  sel?.addEventListener("change", drawMonthly); drawMonthly();
}

function renderMonthlyLubeLineChart_(year) {
  const body = document.getElementById("lubeMonthlyBody"); if (!body) return;
  const engQty = new Array(12).fill(0), engCost = new Array(12).fill(0), gearQty = new Array(12).fill(0), gearCost = new Array(12).fill(0);
  (cache.Lubricant || []).forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; const m = dt.getMonth();
    const q = Number(r.Quantity) || 0, c = Number(r.Cost) || 0, cat = String(r.Category || "").toLowerCase().trim();
    if (cat === "engine oil") { engQty[m] += q; engCost[m] += c; } else if (cat === "gear oil") { gearQty[m] += q; gearCost[m] += c; }
  });
  body.innerHTML = dualLineChartSvg_(engQty, gearQty, engCost, gearCost, { a: "Engine Oil", b: "Gear Oil" });
  body.querySelectorAll(".fuel-monthly-point-group").forEach((g) => {
    const tip = g.querySelector(".fuel-monthly-point-tooltip"); if (!tip) return;
    g.addEventListener("mouseenter", () => tip.setAttribute("opacity", "1"));
    g.addEventListener("mouseleave", () => tip.setAttribute("opacity", "0"));
  });
}

async function renderFuelOverview() {
  const container = document.getElementById("fuelOverview"); if (!container) return;
  if (!cache.Vehicles) { try { cache.Vehicles = await Api.list("Vehicles"); } catch (err) { cache.Vehicles = []; } }

  const fuelLogs = cache.FuelLogs || []; const vehicles = cache.Vehicles || [];
  let dieselQty = 0, dieselCost = 0; let petrolQty = 0, petrolCost = 0;

  fuelLogs.forEach((r) => {
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const type = (r.Fueltype || "").toLowerCase().trim();
    if (type === "diesel") { dieselQty += qty; dieselCost += cost; } else if (type === "petrol") { petrolQty += qty; petrolCost += cost; }
  });

  const categories = [
    { label: "Bikes", icon: "🏍️", types: ["cycle"] }, { label: "Light", icon: "🚗", types: ["car", "jeep", "cab", "suv"] },
    { label: "Vans & Bus", icon: "🚐", types: ["van", "bus"] }, { label: "Lorry", icon: "🚛", types: ["lorry", "truck"] },
    { label: "Land", icon: "🚜", types: ["tractor", "excavator", "jcb", "backhoe"] }
  ];

  const vehicleTypeMap = {};
  vehicles.forEach((v) => { vehicleTypeMap[String(v["Vehicle No"]).trim()] = (v.Type || "").toLowerCase().trim(); });

  const categoryTotals = categories.map((cat) => {
    let qty = 0, cost = 0, count = 0;
    fuelLogs.forEach((r) => {
      const vNo = String(r.VehicleID || "").trim(); const vType = vehicleTypeMap[vNo] || "";
      if (vType && cat.types.some((t) => vType.includes(t))) { qty += Number(r.Liters) || 0; cost += Number(r.Cost) || 0; count += 1; }
    });
    return { ...cat, qty, cost, count };
  });

  const maxQty = Math.max(...categoryTotals.map((c) => c.qty), 1);
  const barsHtml = categoryTotals.map((cat) => {
      const pct = (cat.qty / maxQty) * 100;
      return `
      <div class="fuel-type-col">
        <div class="fuel-type-tooltip"><div class="tip-title">${cat.icon} ${cat.label}</div><div class="tip-row"><span>Qty:</span><span>${formatLiters_(cat.qty)} Ltr</span></div><div class="tip-row"><span>Cost:</span><span>${formatNumber_(cat.cost)}</span></div><div class="tip-row"><span>Entries:</span><span>${cat.count}</span></div></div>
        <div class="fuel-type-bar-wrap"><div class="fuel-type-bar" style="height: ${pct}%;"></div></div>
        <div class="fuel-type-col-label">${cat.icon}</div>
      </div>`;
    }).join("");

  const yearsSet = new Set([new Date().getFullYear()]); fuelLogs.forEach((r) => { if (r.Date) yearsSet.add(new Date(r.Date).getFullYear()); });
  const years = Array.from(yearsSet).sort((a, b) => b - a); const defaultYear = years[0];
  const yearOptions = years.map((y) => `<option value="${y}" ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");

  let insideQty = 0, insideCost = 0, outsideQty = 0, outsideCost = 0;
  fuelLogs.forEach((r) => {
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const loc = (r.Location || "").toLowerCase().replace(/\s/g, "");
    if (loc.includes("out")) { outsideQty += qty; outsideCost += cost; } else if (loc.includes("in")) { insideQty += qty; insideCost += cost; }
  });

  container.innerHTML = `
    <div class="fuel-cards">
      <div class="fuel-card diesel"><div class="fuel-card-title">⛽ Diesel</div><div class="fuel-card-qty">${formatLiters_(dieselQty)} Ltr</div><div class="fuel-card-cost">Rs. ${Number(dieselCost).toLocaleString("en-US", { maximumFractionDigits: 0 })}</div></div>
      <div class="fuel-card petrol"><div class="fuel-card-title">⛽ Petrol</div><div class="fuel-card-qty">${formatLiters_(petrolQty)} Ltr</div><div class="fuel-card-cost">Rs. ${Number(petrolCost).toLocaleString("en-US", { maximumFractionDigits: 0 })}</div></div>
    </div>
    <div class="fuel-chart-container"><div class="fuel-chart-title">By Vehicle Type</div><div class="fuel-chart-body"><div class="fuel-type-bars">${barsHtml}</div></div></div>
    <div class="fuel-monthly-container">
      <div class="fuel-monthly-head"><div class="fuel-monthly-title">Monthly Fuel Type — Qty</div><select id="fuelMonthlyYear">${yearOptions}</select></div>
      <div class="fuel-monthly-body" id="fuelMonthlyBody"></div>
      <div class="fuel-monthly-legend"><span><span class="swatch" style="background:#1F3556"></span>Diesel</span><span><span class="swatch" style="background:#A67C37"></span>Petrol</span></div>
    </div>
    <div class="fuel-location-container"><div class="fuel-location-title">By Location</div><div class="fuel-location-body" id="fuelLocationBody"></div></div>
  `;

  renderLocationPieChart_(insideQty, outsideQty, insideCost, outsideCost);
  const yearSelect = document.getElementById("fuelMonthlyYear");
  const renderMonthly = () => { renderMonthlyFuelLineChart_(Number(yearSelect.value)); };
  yearSelect?.addEventListener("change", renderMonthly); renderMonthly();
}

function renderMonthlyFuelLineChart_(year) {
  const body = document.getElementById("fuelMonthlyBody"); if (!body) return;
  const fuelLogs = cache.FuelLogs || [];
  const dieselQty = new Array(12).fill(0); const dieselCost = new Array(12).fill(0); const petrolQty = new Array(12).fill(0); const petrolCost = new Array(12).fill(0);

  fuelLogs.forEach((r) => {
    if (!r.Date) return; const dt = new Date(r.Date); if (dt.getFullYear() !== year) return; const m = dt.getMonth();
    const qty = Number(r.Liters) || 0; const cost = Number(r.Cost) || 0; const type = (r.Fueltype || "").toLowerCase().trim();
    if (type === "diesel") { dieselQty[m] += qty; dieselCost[m] += cost; } else if (type === "petrol") { petrolQty[m] += qty; petrolCost[m] += cost; }
  });

  body.innerHTML = dualLineChartSvg_(dieselQty, petrolQty, dieselCost, petrolCost);
  body.querySelectorAll(".fuel-monthly-point-group").forEach((g) => {
    const tooltip = g.querySelector(".fuel-monthly-point-tooltip"); if (!tooltip) return;
    g.addEventListener("mouseenter", () => tooltip.setAttribute("opacity", "1"));
    g.addEventListener("mouseleave", () => tooltip.setAttribute("opacity", "0"));
  });
}

function dualLineChartSvg_(qty1, qty2, cost1, cost2, labels) {
  labels = Object.assign({ a: "Diesel", b: "Petrol" }, labels || {});
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const w = 500, h = 130; const padL = 30, padR = 30, padT = 10, padB = 22;
  const maxVal = Math.max(...qty1, ...qty2, 1) * 1.15; const stepX = (w - padL - padR) / 11;
  const xFor = (i) => padL + stepX * i; const yFor = (v) => padT + (h - padT - padB) * (1 - v / maxVal);
  const pathFor = (arr) => arr.map((v, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(v)}`).join(" ");

  const pointsFor = (qtyArr, costArr, cls, label) => qtyArr.map((v, i) => {
        const cx = xFor(i); const cy = yFor(v); const monthName = months[i];
        const qtyText = Number(qtyArr[i]).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " Ltr";
        const costText = "Rs. " + Number(costArr[i]).toLocaleString("en-US", { maximumFractionDigits: 0 });
        const tipW = 75, tipH = 50; const tipX = cx - tipW / 2; const tipY = cy - tipH - 10;
        return `
        <g class="fuel-monthly-point-group">
          <circle cx="${cx}" cy="${cy}" r="12" fill="transparent" style="cursor:pointer"></circle>
          <circle class="fuel-monthly-dot ${cls}" cx="${cx}" cy="${cy}" r="2.5"></circle>
          <g class="fuel-monthly-point-tooltip ${cls}" opacity="0" style="pointer-events:none">
            <rect x="${tipX}" y="${tipY}" width="${tipW}" height="${tipH}" rx="5" fill="#14233B" opacity="0.96"></rect>
            <text x="${cx}" y="${tipY + 13}" text-anchor="middle" class="fuel-monthly-tip-title">${monthName} — ${label}</text>
            <text x="${tipX + 8}" y="${tipY + 26}" class="fuel-monthly-tip-row">Qty :</text>
            <text x="${tipX + tipW - 8}" y="${tipY + 26}" text-anchor="end" class="fuel-monthly-tip-value">${qtyText}</text>
            <text x="${tipX + 8}" y="${tipY + 37}" class="fuel-monthly-tip-row">Cost:</text>
            <text x="${tipX + tipW - 8}" y="${tipY + 37}" text-anchor="end" class="fuel-monthly-tip-value">${costText}</text>
          </g>
        </g>`;
      }).join("");

  const axisLabels = months.map((m, i) => `<text class="fuel-monthly-axis" x="${xFor(i)}" y="${h - 6}" text-anchor="middle">${m}</text>`).join("");
  const gridLines = [0.25, 0.5, 0.75].map((p) => { const y = padT + (h - padT - padB) * p; return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#eef1f7" stroke-width="1" stroke-dasharray="3,3"></line>`; }).join("");

  return `
    <svg class="fuel-monthly-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <line class="chart-axis-line" x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" />
      <line class="chart-axis-line" x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" />
      ${gridLines}
      <path class="fuel-monthly-line diesel" d="${pathFor(qty1)}"></path>
      <path class="fuel-monthly-line petrol" d="${pathFor(qty2)}"></path>
      ${pointsFor(qty1, cost1, "diesel", labels.a)}
      ${pointsFor(qty2, cost2, "petrol", labels.b)}
      ${axisLabels}
    </svg>`;
}

function renderLocationPieChart_(insideQty, outsideQty, insideCost, outsideCost, o) {
  o = Object.assign({ bodyId: "fuelLocationBody", a: "In Side", b: "Out Side" }, o || {});
  const body = document.getElementById(o.bodyId); if (!body) return;
  const total = insideQty + outsideQty; const r = 32; const circumference = 2 * Math.PI * r;
  const insidePct = total > 0 ? insideQty / total : 0; const insideLen = circumference * insidePct; const outsideLen = circumference - insideLen;
  const fmtQty = (v) => Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtCost = (v) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });

  body.innerHTML = `
    <svg class="fuel-location-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="${r}" fill="none" stroke="#eef1f7" stroke-width="14"/>
      ${total > 0 ? `
        <circle class="slice" cx="50" cy="50" r="${r}" fill="none" stroke="#1F3556" stroke-width="14" stroke-dasharray="${insideLen} ${circumference - insideLen}" stroke-dashoffset="0" transform="rotate(-90 50 50)"><title>${o.a}: ${fmtQty(insideQty)} Ltr / Rs.${fmtCost(insideCost)}</title></circle>
        <circle class="slice" cx="50" cy="50" r="${r}" fill="none" stroke="#A67C37" stroke-width="14" stroke-dasharray="${outsideLen} ${insideLen}" stroke-dashoffset="${-insideLen}" transform="rotate(-90 50 50)"><title>${o.b}: ${fmtQty(outsideQty)} Ltr / Rs.${fmtCost(outsideCost)}</title></circle>` : ""}
      <text x="50" y="48" text-anchor="middle" class="pie-center-value">${Math.round(total)}</text>
      <text x="50" y="58" text-anchor="middle" class="pie-center-label">LTR</text>
    </svg>
    <div class="fuel-location-legend"><span class="legend-chip"><span class="swatch" style="background:#1F3556"></span>${o.a}</span><span class="legend-chip"><span class="swatch" style="background:#A67C37"></span>${o.b}</span></div>
  `;
}


// ===================================================================
// 19. USER SETTINGS VIEW
// ===================================================================
const settingsBtn = document.getElementById("settingsBtn");

(function initSettingsVisibility_() {
  if (!currentUser || !settingsBtn) return;
  const isAdmin = String(currentUser.role || "").toLowerCase() === "admin" || String(currentUser.username || "").toLowerCase() === "admin";
  if (isAdmin) settingsBtn.style.display = "flex";
})();

if (settingsBtn) { settingsBtn.addEventListener("click", () => showSettingsView_()); }

const _origShowView = showView;
showView = function (key) {
  if (key === "settings") {
    navItems.forEach((b) => b.classList.remove("active"));
    views.forEach((v) => v.classList.toggle("active", v.id === "view-settings"));
    viewTitle.textContent = "User Settings";
    sidebar.classList.remove("open");
    renderSettingsView_(); return;
  }
  _origShowView(key);
};

async function showSettingsView_() { showView("settings"); }

async function renderSettingsView_() {
  const root = document.getElementById("view-settings"); if (!root) return;

  root.innerHTML = `
    <div class="view-head"><h1>👥 User Settings</h1><p class="sub">Manage user accounts, passwords and per-tab access permissions.</p></div>
    <div class="toolbar"><input type="search" placeholder="Search users…" id="search-users"><button class="btn btn-primary" id="saveUsersBtn">💾 Save All Changes</button></div>
    <div class="panel"><div class="panel-body table-scroll" id="usersListContainer"><p class="hint">Loading users…</p></div></div>
    <p id="usersSaveStatus" class="hint" style="margin-top:8px;"></p>
  `;

  document.getElementById("search-users")?.addEventListener("input", (e) => { paintUsersList_(e.target.value); });
  document.getElementById("saveUsersBtn")?.addEventListener("click", saveUserChanges_);

  usersCache_ = null; Object.keys(pendingChanges_).forEach((k) => delete pendingChanges_[k]);

  try { usersCache_ = await Api.list("Users"); paintUsersList_(""); }
  catch (err) { document.getElementById("usersListContainer").innerHTML = `<p class="hint">❌ Couldn't load users — ${err.message}</p>`; }
}

const SETTINGS_TABS_ = [
  { key: "dashboard", label: "Dashboard (Full)", icon: "📊" }, { key: "dashboard_kpi", label: "Dashboard > KPI", icon: "📈" },
  { key: "vehicles", label: "Vehicle Master", icon: "🚗" }, { key: "employees", label: "Employees (Full)", icon: "👨‍✈️" },
  { key: "drivers", label: "Employees > Drivers", icon: "🚙" }, { key: "mechanics", label: "Employees > Mechanics", icon: "🔧" },
  { key: "fuel", label: "Fuel", icon: "⛽" }, { key: "Lubricant", label: "Lubricant", icon: "🛢️" },
  { key: "maintenance", label: "Maintenance (Full)", icon: "🛠️" }, { key: "serviceRecords", label: "Maintenance > Service", icon: "⚙️" },
  { key: "repairParts", label: "Maintenance > Repair", icon: "🔨" }, { key: "licenseInsurance", label: "License & Ins. (Full)", icon: "🛡️" },
  { key: "License", label: "License & Ins. > License", icon: "📄" }, { key: "Insurance", label: "License & Ins. > Insurance", icon: "🛡️" },
  { key: "Accident", label: "Accident", icon: "⚠️" }, { key: "tracking", label: "Tracking", icon: "📍" },
  { key: "bookings", label: "Vehicle Booking", icon: "📅" }, { key: "jobcards", label: "Workshop Jobs", icon: "🛠️" },
  { key: "jobrequests", label: "Job Requests", icon: "📝" }, { key: "attendance", label: "Attendance", icon: "⏱️" },
  { key: "attendance_transport", label: "Attendance > Transport", icon: "🚌" }, { key: "attendance_automobile", label: "Attendance > Automobile", icon: "🔧" },
  { key: "tripInfo", label: "Trip Info", icon: "🛣️" }
];

function paintUsersList_(filterText) {
  const container = document.getElementById("usersListContainer"); if (!container) return;
  if (!usersCache_ || !usersCache_.length) { container.innerHTML = `<p class="hint">No users found.</p>`; return; }
  const rows = usersCache_.filter((u) => JSON.stringify(u).toLowerCase().includes((filterText || "").toLowerCase()));
  if (!rows.length) { container.innerHTML = `<p class="hint">No matching users.</p>`; return; }

  container.innerHTML = rows.map((u) => renderUserCard_(u)).join("");
  container.querySelectorAll(".user-card").forEach((card) => {
    const id = card.dataset.id;
    const origUser = usersCache_.find((x) => String(x.ID ?? x.Id ?? x.id) === String(id));
    const pwdInput = card.querySelector(".pwd-input");
    pwdInput.addEventListener("input", () => {
      if (pwdInput.value.trim() !== "") { setPending_(id, "Password", pwdInput.value); card.classList.add("user-changed"); }
      else { clearPending_(id, "Password"); checkCardChanged_(card, id); }
    });

    card.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        const group = cb.dataset.group; const colName = groupToColumn_(group);
        const origValue = origUser ? String(origUser[colName] || "") : "";
        const origArr = origValue.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        const currentArr = getCurrentCheckboxValue_(card, group);
        const changed = !arraysEqual_(currentArr.map((s) => s.toLowerCase()), origArr);
        if (changed) { setPending_(id, colName, currentArr.join(",")); card.classList.add("user-changed"); }
        else { clearPending_(id, colName); checkCardChanged_(card, id); }
      });
    });
  });
}

function renderUserCard_(u) {
  const id = u.ID ?? u.Id ?? u.id;
  const pwd = pendingChanges_[id]?.Password ?? "";
  const isAdmin = String(u.Role || "").toLowerCase() === "admin";
  const allowedArr = String(u.AllowedTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const noEditArr = String(u.NoEditTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const noDeleteArr = String(u.NoDeleteTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const isAllAllowed = allowedArr.length === 0;

  const checkboxesFor_ = (group, arr, isAllAllowed) => SETTINGS_TABS_.map((t) => {
      const checked = group === "allowed" ? isAllAllowed || arr.includes(t.key.toLowerCase()) : arr.includes(t.key.toLowerCase());
      return `<label class="perm-chip ${group}" title="${t.label}"><input type="checkbox" data-group="${group}" data-tab="${t.key}" ${checked ? "checked" : ""}><span class="perm-icon">${t.icon}</span><span class="perm-label">${t.label}</span></label>`;
    }).join("");

  return `
    <div class="user-card" data-id="${id}">
      <div class="user-card-head">
        <div class="user-card-title"><span class="user-avatar">${(u.Username || "?")[0].toUpperCase()}</span><span class="user-uname">${u.Username || ""}</span><span class="user-role ${isAdmin ? "admin" : "staff"}">${u.Role || "Staff"}</span></div>
        <label class="user-pwd-field"><span>🔑 Password</span><input type="text" class="pwd-input" value="${pwd}" placeholder="••••••• (unchanged)"></label>
      </div>
      <div class="perm-section"><div class="perm-section-title allowed-title">✅ Allowed Tabs</div><div class="perm-chip-row">${checkboxesFor_("allowed", allowedArr, isAllAllowed)}</div></div>
      <div class="perm-section"><div class="perm-section-title noedit-title">✏️ No Edit Tabs</div><div class="perm-chip-row">${checkboxesFor_("noedit", noEditArr, false)}</div></div>
      <div class="perm-section"><div class="perm-section-title nodelete-title">🗑️ No Delete Tabs</div><div class="perm-chip-row">${checkboxesFor_("nodelete", noDeleteArr, false)}</div></div>
    </div>`;
}

function groupToColumn_(group) { if (group === "allowed") return "AllowedTabs"; if (group === "noedit") return "NoEditTabs"; if (group === "nodelete") return "NoDeleteTabs"; return ""; }
function getCurrentCheckboxValue_(card, group) { const boxes = card.querySelectorAll(`input[data-group="${group}"]:checked`); return Array.from(boxes).map((b) => b.dataset.tab); }
function arraysEqual_(a, b) { if (a.length !== b.length) return false; const sa = [...a].sort(); const sb = [...b].sort(); return sa.every((v, i) => v === sb[i]); }
function setPending_(id, col, value) { if (!pendingChanges_[id]) pendingChanges_[id] = {}; pendingChanges_[id][col] = value; }
function clearPending_(id, col) { if (pendingChanges_[id]) { delete pendingChanges_[id][col]; if (Object.keys(pendingChanges_[id]).length === 0) delete pendingChanges_[id]; } }
function checkCardChanged_(card, id) { if (!pendingChanges_[id] || Object.keys(pendingChanges_[id]).length === 0) card.classList.remove("user-changed"); }

async function saveUserChanges_() {
  const status = document.getElementById("usersSaveStatus"); const btn = document.getElementById("saveUsersBtn");
  const ids = Object.keys(pendingChanges_);
  if (!ids.length) { status.textContent = "වෙනස්කම් නැහැ."; status.style.color = "#888"; return; }

  btn.disabled = true; btn.textContent = "Saving…"; status.textContent = "";
  let ok = 0, fail = 0;

  for (const id of ids) {
    const original = usersCache_.find((u) => String(u.ID ?? u.Id ?? u.id) === String(id));
    if (!original) { fail++; continue; }
    const changes = pendingChanges_[id];
    const payload = { ID: original.ID ?? original.Id ?? original.id, Username: original.Username, Role: original.Role || "Staff", AllowedTabs: changes.AllowedTabs !== undefined ? changes.AllowedTabs : original.AllowedTabs || "", NoEditTabs: changes.NoEditTabs !== undefined ? changes.NoEditTabs : original.NoEditTabs || "", NoDeleteTabs: changes.NoDeleteTabs !== undefined ? changes.NoDeleteTabs : original.NoDeleteTabs || "" };
    if (changes.Password !== undefined && changes.Password !== "") payload.Password = changes.Password;

    try { await Api.update("Users", payload, currentUser.username); ok++; }
    catch (err) { fail++; console.error("Failed to update user", id, err); }
  }

  btn.disabled = false; btn.textContent = "💾 Save All Changes";
  if (fail === 0) { status.textContent = `✅ ${ok} user updated successfully.`; status.style.color = "#16a34a"; }
  else { status.textContent = `⚠️ ${ok} succeeded, ${fail} failed.`; status.style.color = "#d97706"; }

  try { usersCache_ = await Api.list("Users"); Object.keys(pendingChanges_).forEach((k) => delete pendingChanges_[k]); paintUsersList_(document.getElementById("search-users").value); } catch (_) {}
}


// ===================================================================
// KPI BUILDER — admins create new KPIs from inside the system
// Sheet "KPI Defs": KPI No | KPI Name | Purpose | Unit | Standard | Direction | Formula | Status
// "Formula" holds JSON: { op, a: metric, b: metric }  metric = { tab, agg, field, filters[] }
// ===================================================================
const KPI_DATA_TABS_ = {
  "Vehicle Master":   { sheet: "Vehicles", dateField: null, fields: [["Vehicle No","Vehicle No","text"],["Type","Type","text"],["Model","Model","text"],["Make","Make","text"],["Year","Year","num"],["FuelType","Fuel Type","text"],["Department","Department","text"],["Purpose","Purpose","text"],["Username","User/Driver","text"],["Status","Status","text"]] },
  "Drivers":          { sheet: "Drivers", dateField: null, fields: [["Name","Driver Name","text"],["Position","Position","text"],["Department","Department","text"],["Status","Status","text"],["AssignedVehicle","Assigned Plate No","text"]] },
  "Fuel Management":  { sheet: "FuelLogs", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["Fueltype","Fuel Type","text"],["Fuelcategory","Fuel Category","text"],["Liters","Quantity (Ltr)","num"],["Cost","Cost (Rs.)","num"],["Odometer","Odometer (km)","num"],["Location","Location","text"]] },
  "Lubricant":        { sheet: "Lubricant", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["Category","Category","text"],["Model","Model","text"],["Quantity","Quantity (Ltr)","num"],["Cost","Cost (Rs.)","num"],["Odometer","Odometer","num"]] },
  "Service Records":  { sheet: "Maintenance", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["ServiceType","Service Type","text"],["Cost","Cost (Rs.)","num"],["NextDueKM","Next Due (Km)","num"]] },
  "Repair Records":   { sheet: "Repair", dateField: "Date", fields: [["VehicleID","Vehicle No","text"],["RepairArea","Repair Area","text"],["Repair","Repair","text"],["Cost","Cost (Rs.)","num"]] },
  "License":          { sheet: "License", dateField: "ToDate", fields: [["VehicleID","Vehicle No","text"],["License","License checked","text"],["Emission","Emission checked","text"],["Fitness","Fitness checked","text"],["LicenseExpiry","Days to Expiry","num"]] },
  "Insurance":        { sheet: "Insurance", dateField: "ToDate", fields: [["VehicleID","Vehicle No","text"],["InsuranceCompany","Insurance Co.","text"],["Type","Type","text"],["Cost","Cost (Rs.)","num"],["InsuranceExpiry","Days to Expiry","num"]] },
  "Accident Recorder":{ sheet: "Accident", dateField: "AccidentDate", fields: [["VehicleID","Vehicle No","text"],["Driver","Driver","text"],["AccidentType","Accident Type","text"],["Severity","Severity","text"],["DamageCost","Damage Cost (Rs.)","num"],["Status ","Status","text"]] },
  "Vehicle Booking":  { sheet: "Bookings", dateField: "From Date", fields: [["Vehicle No","Vehicle No","text"],["Transport Type","Transport Type","text"],["Driver Name","Driver Name","text"],["Department","Department","text"],["Status","Status","text"],["Requested By","Requested By","text"]] },
  "Trip Information": { sheet: "TripInfo", dateField: "Date", fields: [["Vehicle Number","Vehicle No","text"],["Driver Name","Driver Name","text"],["Helper Name","Helper Name","text"],["Trip Type","Trip Type","text"],["Total Trip (Km)","Total Trip (Km)","num"],["Fuel Quantity","Fuel Quantity","num"],["Inspected","Inspected By","text"],["External damage","External damage","text"],["Mechanical defects","Mechanical defects","text"],["Accidents","Accidents","text"]] },
  "Workshop Jobs":    { sheet: "JobCards", dateField: "Date", fields: [["Vehicle No","Vehicle No","text"],["Job Type","Job Type","text"],["Priority","Priority","text"],["Status","Status","text"],["Requested By","Requested By","text"],["Assigned To","Mechanic","text"],["Final Cost","Final Cost (Rs.)","num"],["Department","Department","text"]] },
  "Attendance":       { sheet: "Attendance", dateField: "Date", fields: [["Department","Department","text"],["Employee Name","Employee","text"],["Status","Status","text"]] },
};
const KPI_DEFS_SHEET = "KPI Defs";
const KPI_OPS_ = {
  ratio100: { label: "A ÷ B × 100  (percentage)", needsB: true },
  ratio:    { label: "A ÷ B  (ratio / average)", needsB: true },
  single:   { label: "A only", needsB: false },
  diff:     { label: "A − B", needsB: true },
  sum:      { label: "A + B", needsB: true },
};
let kpiCustomDefs_ = [];
let kpiChartLowerIsBetter_ = false;

function kpiDefById_(id) { return kpiCustomDefs_.find((d) => d.id === id) || null; }
function kpiMeets_(v, standard) { return kpiChartLowerIsBetter_ ? v <= standard : v >= standard; }
function isKpiAdmin_() { return String((currentUser && currentUser.role) || "").toLowerCase() === "admin"; }
function kpiOrderIds_() { return ["kpi1", "kpi2", "kpi3"].concat(kpiCustomDefs_.map((d) => d.id)); }
function kpiIsPercent_(id) { const d = kpiDefById_(id); return id === "kpi1" || (d && d.unit.trim() === "%"); }

// ---------- data engine ----------
function kpiNum_(v) { const n = parseFloat(String(v === undefined || v === null ? "" : v).replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; }

function kpiFilterPass_(row, f) {
  const raw = row[f.field]; const a = String(raw === undefined || raw === null ? "" : raw).trim().toLowerCase(); const b = String(f.value || "").trim().toLowerCase();
  switch (f.op) {
    case "=": return a === b;
    case "!=": return a !== b;
    case "contains": return a.includes(b);
    case ">": return kpiNum_(raw) > kpiNum_(f.value);
    case "<": return kpiNum_(raw) < kpiNum_(f.value);
    default: return true;
  }
}

// Rows of a tab that fall in the period {year, month, day?, week?} (tabs without a date are not period-based)
function kpiRowsInPeriod_(src, rows, p) {
  if (!src.dateField) return rows;
  const ym = `${p.year}-${String(Number(p.month) + 1).padStart(2, "0")}`;
  return rows.filter((r) => {
    const d = String(r[src.dateField] || "").slice(0, 10);
    if (!d.startsWith(ym)) return false;
    if (p.day) return d === `${ym}-${String(p.day).padStart(2, "0")}`;
    if (p.week !== undefined && p.week !== null) return Math.floor((Number(d.slice(8, 10)) - 1) / 7) === p.week;
    return true;
  });
}

function kpiEvalMetric_(m, p) {
  const src = KPI_DATA_TABS_[m.tab]; if (!src) return { value: 0, count: 0 };
  let rows = kpiRowsInPeriod_(src, cache[src.sheet] || [], p);
  (m.filters || []).forEach((f) => { if (f.field) rows = rows.filter((r) => kpiFilterPass_(r, f)); });
  const count = rows.length;
  if (m.agg === "count") return { value: count, count };
  if (m.agg === "distinct") return { value: new Set(rows.map((r) => String(r[m.field] || "").trim()).filter(Boolean)).size, count };
  const nums = rows.map((r) => kpiNum_(r[m.field]));
  const total = nums.reduce((s, n) => s + n, 0);
  return { value: m.agg === "avg" ? (count ? total / count : 0) : total, count };
}

function kpiEvalDef_(def, p) {
  const f = def.formula; const A = kpiEvalMetric_(f.a, p); const B = f.b ? kpiEvalMetric_(f.b, p) : { value: 0, count: 0 };
  let value = 0, hasData = false;
  if (f.op === "single") { value = A.value; hasData = A.count > 0; }
  else if (f.op === "ratio100" || f.op === "ratio") { hasData = B.value > 0; value = hasData ? (A.value / B.value) * (f.op === "ratio100" ? 100 : 1) : 0; }
  else if (f.op === "diff") { value = A.value - B.value; hasData = A.count > 0 || B.count > 0; }
  else if (f.op === "sum") { value = A.value + B.value; hasData = A.count > 0 || B.count > 0; }
  return { a: A.value, b: f.b ? B.value : null, value, hasData };
}

function kpiStatusOf_(def, res) {
  if (!res.hasData) return "No Data";
  const ok = def.dir === "lower" ? res.value <= def.standard : res.value >= def.standard;
  return ok ? "Achieved" : "Not Achieved";
}

function kpiMetricText_(m) {
  const src = KPI_DATA_TABS_[m.tab]; if (!src) return "?";
  const fl = (src.fields.find((x) => x[0] === m.field) || [])[1] || m.field;
  let t = m.agg === "count" ? `Number of ${m.tab} records` : (m.agg === "sum" ? `Total ${fl}` : (m.agg === "avg" ? `Average ${fl}` : `Number of different ${fl}`));
  t += ` (${m.tab})`;
  const fs = (m.filters || []).filter((f) => f.field).map((f) => {
    const lbl = (src.fields.find((x) => x[0] === f.field) || [])[1] || f.field;
    const op = { "=": "is", "!=": "is not", "contains": "contains", ">": ">", "<": "<" }[f.op] || f.op;
    return `${lbl} ${op} "${f.value}"`;
  });
  return fs.length ? `${t} where ${fs.join(" and ")}` : t;
}
function kpiFormulaText_(def) {
  const f = def.formula; const a = kpiMetricText_(f.a), b = f.b ? kpiMetricText_(f.b) : "";
  if (f.op === "single") return `= ${a}`;
  if (f.op === "ratio100") return `= (${a} ÷ ${b}) × 100`;
  if (f.op === "ratio") return `= ${a} ÷ ${b}`;
  if (f.op === "diff") return `= ${a} − ${b}`;
  return `= ${a} + ${b}`;
}

function kpiCustomDayCounts_(def, year, month) {
  const y = Number(year), m = Number(month); const now = new Date();
  const dim = new Date(y, m + 1, 0).getDate();
  let lastDay = 0;
  if (y === now.getFullYear() && m === now.getMonth()) lastDay = now.getDate();
  else if (y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth())) lastDay = dim;
  const counts = { achieved: 0, notAchieved: 0, noData: 0, total: 0 };
  for (let day = 1; day <= lastDay; day++) {
    if (new Date(y, m, day).getDay() === 0) continue; // Sundays excluded
    const st = kpiStatusOf_(def, kpiEvalDef_(def, { year: y, month: m, day }));
    counts.total++;
    if (st === "Achieved") counts.achieved++; else if (st === "Not Achieved") counts.notAchieved++; else counts.noData++;
  }
  return counts;
}

// ---------- load definitions + the sheets they need ----------
async function loadKpiDefs_() {
  try { cache[KPI_DEFS_SHEET] = await Api.list(KPI_DEFS_SHEET); } catch (e) { cache[KPI_DEFS_SHEET] = cache[KPI_DEFS_SHEET] || []; }
  kpiCustomDefs_ = (cache[KPI_DEFS_SHEET] || []).filter((r) => String(r.Status || "Active") !== "Retired").map((r) => {
    let f = null; try { f = JSON.parse(r.Formula); } catch (e) {}
    if (!f || !f.a) return null;
    const n = parseInt(String(r["KPI No"]).replace(/\D/g, ""), 10); if (isNaN(n)) return null;
    return { id: "kpi" + n, n, no: String(r["KPI No"]), name: String(r["KPI Name"] || ""), purpose: String(r.Purpose || ""), unit: String(r.Unit || ""),
             standard: Number(r.Standard) || 0, dir: String(r.Direction || "Higher").toLowerCase().startsWith("l") ? "lower" : "higher", formula: f };
  }).filter(Boolean).sort((a, b) => a.n - b.n);
  kpiCustomDefs_.forEach((d) => { KPI_META_[d.id] = { no: d.no, name: d.name }; });
  await kpiEnsureSheets_(kpiCustomDefs_.flatMap((d) => [d.formula.a, d.formula.b].filter(Boolean).map((m) => m.tab)));
}
async function kpiEnsureSheets_(tabs) {
  const need = [...new Set(tabs)].map((t) => KPI_DATA_TABS_[t] && KPI_DATA_TABS_[t].sheet).filter((s) => s && !cache[s]);
  await Promise.all(need.map(async (s) => { try { cache[s] = await Api.list(s); } catch (e) { cache[s] = []; } }));
}

// ---------- dashboard cards for custom KPIs ----------
function kpiCustomCardHtml_(d) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const titleJs = esc(`${d.no}: ${d.name}`).replace(/'/g, "\\'");
  return `<div class="kpi-card-pro" data-custom="1" onclick="openKpiDetail_('${d.id}', '${titleJs}')" style="cursor: pointer;">
    <div class="kpi-top-row"><span class="kpi-icon">📊</span><div class="kpi-toggle"></div></div>
    <div class="kpi-label-number">${esc(d.no)}</div>
    <div class="kpi-title-pro">${esc(d.name)}</div>
    <div class="kpi-value-row"><span class="kpi-value-pro" id="${d.id}-value">0.00</span><span class="kpi-unit">${esc(d.unit)}</span></div>
    <div class="kpi-badge-row">
      <div class="kpi-badge-standard">STANDARD: <span>${d.dir === "lower" ? "≤ " : ""}${d.standard.toFixed(2)}${esc(d.unit.trim() === "%" ? "%" : "")}</span></div>
      <div class="kpi-status-badge" id="${d.id}-status" style="background:#e2e8f0; color:#64748b;">⚪ No Data</div>
    </div>
    <div class="kpi-progress-line"></div>
    <div class="kpi-donut-wrap">
      <div class="kpi-donut">
        <svg viewBox="0 0 120 120"><circle class="bg-circle" cx="60" cy="60" r="50"></circle><circle class="progress-circle" id="${d.id}-donut" cx="60" cy="60" r="50"></circle></svg>
        <div class="kpi-donut-text"><div class="kpi-donut-value" id="${d.id}-days">0</div><div class="kpi-donut-label">Days</div></div>
      </div>
    </div>
  </div>`;
}

function renderCustomKpiCards_(year, month, selectedKpis, selectedStatuses) {
  const container = document.getElementById("kpiCardsContainer"); if (!container) return;
  // remove cards of KPIs that no longer exist
  container.querySelectorAll('.kpi-card-pro[data-custom="1"]').forEach((c) => {
    const idm = c.querySelector(".kpi-value-pro")?.id.replace("-value", "");
    if (!kpiDefById_(idm)) c.remove();
  });
  // keep the "All KPIs" filter list in step
  const dd = document.querySelector("#kpiFilterNameWrap .kpi-ms-dropdown");
  if (dd) {
    dd.querySelectorAll('label[data-custom-kpi]').forEach((l) => { if (!kpiDefById_(l.dataset.customKpi)) l.remove(); });
    kpiCustomDefs_.forEach((d) => {
      if (dd.querySelector(`label[data-custom-kpi="${d.id}"]`)) return;
      const lab = document.createElement("label"); lab.className = "kpi-ms-item"; lab.dataset.customKpi = d.id;
      lab.innerHTML = `<input type="checkbox" value="${d.id}" checked onchange="updateKpiMultiSelect('kpiFilterNameWrap')"> ${d.name.replace(/</g, "&lt;")}`;
      dd.appendChild(lab);
    });
  }

  kpiCustomDefs_.forEach((d) => {
    let card = document.querySelector(`#${d.id}-value`)?.closest(".kpi-card-pro");
    if (!card) { container.insertAdjacentHTML("beforeend", kpiCustomCardHtml_(d)); card = document.querySelector(`#${d.id}-value`).closest(".kpi-card-pro"); }

    const res = kpiEvalDef_(d, { year, month });
    const status = kpiStatusOf_(d, res);
    if (selectedKpis.includes(d.id) && selectedStatuses.includes(status)) card.classList.remove("hidden"); else card.classList.add("hidden");

    setKpiCardState_(card, status);
    updateKpiDayDonut_(d.id, year, month);
    const dc = kpiCustomDayCounts_(d, year, month);
    const daysEl = document.getElementById(d.id + "-days"); if (daysEl) daysEl.textContent = dc.total;
    const valEl = document.getElementById(d.id + "-value"); if (valEl) valEl.textContent = res.value.toFixed(2);

    const statusEl = document.getElementById(d.id + "-status");
    if (statusEl) {
      statusEl.className = "kpi-status-badge"; statusEl.style = "";
      if (status === "No Data") { statusEl.style.background = "#e2e8f0"; statusEl.style.color = "#64748b"; statusEl.innerHTML = "⚪ No Data"; }
      else if (status === "Achieved") { statusEl.classList.add("achieved"); statusEl.innerHTML = "✅ Achieved"; }
      else { statusEl.classList.add("not-achieved"); statusEl.innerHTML = "❌ Not Achieved"; }
    }
  });
  applyKpiToggleStates_();
}

// ---------- individual (detail) view for a custom KPI ----------
function renderCustomKpiDetail_(year, month, content) {
  const d = kpiDefById_(currentKpiDetailId_); if (!d) return;
  const res = kpiEvalDef_(d, { year, month });
  const status = kpiStatusOf_(d, res);
  const statusClass = status === "Achieved" ? "achieved" : (status === "Not Achieved" ? "not-achieved" : "no-data");
  const statusIcon = status === "Achieved" ? "✅" : (status === "Not Achieved" ? "❌" : "⚪");
  const op = d.formula.op;
  const calc = op === "single" ? `= ${res.a.toLocaleString()}` :
    `= ${res.a.toLocaleString()} ${op === "diff" ? "−" : (op === "sum" ? "+" : "÷")} ${Number(res.b).toLocaleString()}${op === "ratio100" ? " × 100" : ""} = ${res.value.toFixed(2)}${d.unit}`;
  const unitTxt = d.unit ? (d.unit.trim() === "%" ? "%" : " " + d.unit) : "";

  content.innerHTML = `
    ${renderNewKpiHeader({
      title: `${d.no} — ${d.name}`,
      subtitle: d.purpose || "Custom KPI",
      statusClass, statusText: status, statusIcon,
      overall: res.value.toFixed(2), standard: (d.dir === "lower" ? "≤ " : "") + d.standard.toFixed(2), unit: unitTxt,
      formulaText: kpiFormulaText_(d), formulaCalc: calc,
      progressPercent: Math.min((res.value / ((d.standard || 1) * 2)) * 100, 100), standardPercent: 50,
      year, month
    })}
    <div class="kpi-chart-controls">
      <div class="kpi-view-toggles">
        <button id="kpiChartDailyBtn" class="kpi-toggle-btn active" onclick="toggleKpiChartView('daily')">Daily</button>
        <button id="kpiChartWeeklyBtn" class="kpi-toggle-btn" onclick="toggleKpiChartView('weekly')">Weekly</button>
      </div>
      <select id="kpiChartTypeSelect" class="kpi-filter-select" onchange="renderKpiTrendChart_()">
        <option value="line">📈 Line Chart</option>
        <option value="column">📊 Column Chart</option>
      </select>
    </div>
    <div class="kpi-chart-container" id="kpiTrendChartContainer"></div>`;
  renderKpiTrendChart_();
}

// ===================================================================
// KPI MANAGER (admin): list + builder form
// ===================================================================
function kpiMgrEls_() { return { bd: document.getElementById("kpiBuilderBackdrop"), body: document.getElementById("kpiBuilderBody"), title: document.getElementById("kpiBuilderTitle") }; }
function openKpiManager_() { const e = kpiMgrEls_(); if (!e.bd) return; renderKpiManagerList_(); e.bd.classList.add("open"); }
function closeKpiManager_() { document.getElementById("kpiBuilderBackdrop")?.classList.remove("open"); }

function renderKpiManagerList_() {
  const e = kpiMgrEls_(); e.title.textContent = "Manage KPIs";
  const rows = (cache[KPI_DEFS_SHEET] || []);
  const body = rows.length ? `<div class="table-scroll"><table class="kpi-mgr-table"><thead><tr><th>KPI No</th><th>Name</th><th>Standard</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map((r) => {
      const retired = String(r.Status || "Active") === "Retired";
      return `<tr><td><b>${r["KPI No"]}</b></td><td>${r["KPI Name"] || ""}<div class="kpi-mgr-sub">${r.Purpose || ""}</div></td>
        <td>${String(r.Direction || "Higher").toLowerCase().startsWith("l") ? "≤" : "≥"} ${r.Standard}${r.Unit ? " " + r.Unit : ""}</td>
        <td><span class="kpi-mgr-pill ${retired ? "off" : "on"}">${retired ? "Retired" : "Active"}</span></td>
        <td class="kpi-mgr-actions"><button type="button" class="btn" data-act="toggle" data-no="${r["KPI No"]}">${retired ? "Activate" : "Retire"}</button>
        <button type="button" class="btn" data-act="delete" data-no="${r["KPI No"]}">Delete</button></td></tr>`;
    }).join("")}</tbody></table></div>` : `<p class="hint" style="padding:6px 0 14px;">No custom KPIs yet. KPI 01 to KPI 03 are built into the system.</p>`;
  e.body.innerHTML = `<p class="form-intro">Create KPIs without any coding. A new KPI appears on the dashboard as soon as you save it.</p>
    ${body}<div style="margin-top:14px;"><button type="button" class="btn btn-primary" id="kpiMgrNewBtn">+ Create New KPI</button></div>`;
  document.getElementById("kpiMgrNewBtn").onclick = () => renderKpiBuilderForm_();
  e.body.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => kpiMgrAction_(b.dataset.act, b.dataset.no)));
}

async function kpiMgrAction_(act, no) {
  const username = (currentUser && currentUser.username) || "";
  try {
    if (act === "delete") { if (!confirm(`Delete ${no} permanently? Its card disappears from the dashboard.`)) return; await Api.remove(KPI_DEFS_SHEET, no); }
    else { const row = (cache[KPI_DEFS_SHEET] || []).find((r) => String(r["KPI No"]) === no); const retired = String((row && row.Status) || "Active") === "Retired"; await Api.update(KPI_DEFS_SHEET, { "KPI No": no, Status: retired ? "Active" : "Retired" }, username); }
    await loadKpiDefs_(); renderKpiManagerList_(); renderKpiDashboard_();
  } catch (err) { alert("⚠️ " + err.message); }
}

const kbOptions_ = (arr, sel) => arr.map(([v, l]) => `<option value="${String(v).replace(/"/g, "&quot;")}" ${v === sel ? "selected" : ""}>${l}</option>`).join("");

function kbMetricHtml_(k, title) {
  return `<div class="kb-metric" id="kb-${k}">
    <div class="kb-metric-title">${title}</div>
    <div class="kb-row"><label>Data source (tab)<select class="kb-tab"><option value="">Select a tab…</option>${Object.keys(KPI_DATA_TABS_).map((t) => `<option>${t}</option>`).join("")}</select></label>
      <label>Measure<select class="kb-agg"><option value="count">Count of records</option><option value="sum">Sum of a field</option><option value="avg">Average of a field</option><option value="distinct">Count of different values</option></select></label>
      <label class="kb-field-wrap" style="display:none;">Field<select class="kb-field"></select></label></div>
    <div class="kb-filters"></div>
    <button type="button" class="kb-add-filter">+ Add filter</button>
  </div>`;
}

function renderKpiBuilderForm_() {
  const e = kpiMgrEls_(); e.title.textContent = "Create a New KPI";
  e.body.innerHTML = `<form id="kbForm" class="kb-form" autocomplete="off">
    <div class="kb-section">1. Basics</div>
    <label class="field"><span>KPI Name *</span><input id="kb-name" required placeholder="e.g. Accident-Free Trips Rate"></label>
    <label class="field"><span>Purpose *</span><small class="field-hint">What does it measure, and what will it help us improve?</small><textarea id="kb-purpose" rows="2" required style="padding:10px;border:1px solid var(--line);border-radius:8px;font-family:var(--body);font-size:14px;resize:vertical;"></textarea></label>
    <div class="kb-row">
      <label>Unit<input id="kb-unit" list="kb-units" placeholder="%, Km/L, Rs., trips…"><datalist id="kb-units"><option value="%"><option value="Km/L"><option value="Rs."><option value="trips"><option value="days"><option value="count"></datalist></label>
      <label>Standard (target) *<input id="kb-standard" type="number" step="any" required placeholder="e.g. 95"></label>
      <label>Achieved when<select id="kb-dir"><option value="higher">Value is at or above the standard (≥)</option><option value="lower">Value is at or below the standard (≤)</option></select></label>
    </div>
    <div class="kb-section">2. Formula</div>
    <label class="field"><span>Calculation</span><select id="kb-op">${Object.entries(KPI_OPS_).map(([v, o]) => `<option value="${v}">${o.label}</option>`).join("")}</select></label>
    ${kbMetricHtml_("a", "Value A")}
    <div id="kb-b-wrap">${kbMetricHtml_("b", "Value B")}</div>
    <div class="kb-preview" id="kb-preview">Fill in the formula to see a preview for the current month.</div>
    <div class="kb-actions"><button type="button" class="btn" id="kb-cancel">Cancel</button><button type="submit" class="btn btn-primary" id="kb-save">Save KPI</button></div>
  </form>`;

  const form = document.getElementById("kbForm");
  const syncOp = () => { const needsB = KPI_OPS_[document.getElementById("kb-op").value].needsB; document.getElementById("kb-b-wrap").style.display = needsB ? "" : "none"; };
  document.getElementById("kb-op").addEventListener("change", () => { syncOp(); kbPreview_(); });
  syncOp();
  ["a", "b"].forEach((k) => kbWireMetric_(k));
  form.addEventListener("input", kbDebouncedPreview_); form.addEventListener("change", kbDebouncedPreview_);
  document.getElementById("kb-cancel").onclick = renderKpiManagerList_;
  form.addEventListener("submit", kbSave_);
}

function kbWireMetric_(k) {
  const box = document.getElementById("kb-" + k);
  const tabSel = box.querySelector(".kb-tab"), aggSel = box.querySelector(".kb-agg"), fieldSel = box.querySelector(".kb-field"), fieldWrap = box.querySelector(".kb-field-wrap"), filters = box.querySelector(".kb-filters");
  const fieldsOf = () => (KPI_DATA_TABS_[tabSel.value] || { fields: [] }).fields;
  const refresh = () => {
    const agg = aggSel.value; const needsField = agg !== "count";
    fieldWrap.style.display = needsField ? "" : "none";
    const list = fieldsOf().filter((f) => agg === "sum" || agg === "avg" ? f[2] === "num" : true);
    fieldSel.innerHTML = list.map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join("") || `<option value="">(no suitable field)</option>`;
    filters.querySelectorAll(".kb-filter-row select.kb-f-field").forEach((s) => { const cur = s.value; s.innerHTML = fieldsOf().map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join(""); if (cur) s.value = cur; });
  };
  tabSel.addEventListener("change", refresh); aggSel.addEventListener("change", refresh);
  box.querySelector(".kb-add-filter").addEventListener("click", () => {
    if (!tabSel.value) { alert("Select a data source tab first."); return; }
    if (filters.children.length >= 3) { alert("You can add up to 3 filters."); return; }
    const row = document.createElement("div"); row.className = "kb-filter-row";
    row.innerHTML = `<select class="kb-f-field">${fieldsOf().map((f) => `<option value="${f[0].replace(/"/g, "&quot;")}">${f[1]}</option>`).join("")}</select>
      <select class="kb-f-op"><option value="=">is</option><option value="!=">is not</option><option value="contains">contains</option><option value=">">greater than</option><option value="<">less than</option></select>
      <input class="kb-f-val" placeholder="value"><button type="button" class="kb-f-del" title="Remove">✕</button>`;
    row.querySelector(".kb-f-del").onclick = () => { row.remove(); kbDebouncedPreview_(); };
    filters.appendChild(row);
  });
  refresh();
}

function kbReadMetric_(k) {
  const box = document.getElementById("kb-" + k);
  const tab = box.querySelector(".kb-tab").value, agg = box.querySelector(".kb-agg").value, field = box.querySelector(".kb-field").value;
  const filters = Array.from(box.querySelectorAll(".kb-filter-row")).map((r) => ({ field: r.querySelector(".kb-f-field").value, op: r.querySelector(".kb-f-op").value, value: r.querySelector(".kb-f-val").value.trim() })).filter((f) => f.field && f.value !== "");
  return { tab, agg, field: agg === "count" ? "" : field, filters };
}
function kbReadSpec_() {
  const op = document.getElementById("kb-op").value; const needsB = KPI_OPS_[op].needsB;
  return { op, a: kbReadMetric_("a"), b: needsB ? kbReadMetric_("b") : undefined };
}
function kbSpecError_(spec) {
  const chk = (m, nm) => { if (!m.tab) return `Select a data source tab for ${nm}.`; if (m.agg !== "count" && !m.field) return `Select a field for ${nm}.`; return ""; };
  return chk(spec.a, "Value A") || (spec.b ? chk(spec.b, "Value B") : "");
}

let kbPreviewTimer_ = null;
function kbDebouncedPreview_() { clearTimeout(kbPreviewTimer_); kbPreviewTimer_ = setTimeout(kbPreview_, 350); }
async function kbPreview_() {
  const box = document.getElementById("kb-preview"); if (!box) return;
  const spec = kbReadSpec_(); const err = kbSpecError_(spec);
  if (err) { box.className = "kb-preview"; box.textContent = "Fill in the formula to see a preview for the current month."; return; }
  box.textContent = "Calculating…";
  await kpiEnsureSheets_([spec.a.tab].concat(spec.b ? [spec.b.tab] : []));
  const now = new Date();
  const def = { formula: spec, dir: document.getElementById("kb-dir").value, standard: Number(document.getElementById("kb-standard").value) || 0, unit: document.getElementById("kb-unit").value };
  const res = kpiEvalDef_(def, { year: now.getFullYear(), month: now.getMonth() });
  const st = document.getElementById("kb-standard").value === "" ? null : kpiStatusOf_(def, res);
  box.className = "kb-preview ok";
  box.innerHTML = `<b>Preview (this month):</b> A = ${res.a.toLocaleString()}${res.b !== null ? `, B = ${Number(res.b).toLocaleString()}` : ""} → <b>${res.hasData ? res.value.toFixed(2) + " " + def.unit : "No data yet"}</b>${st ? ` &nbsp;(${st})` : ""}<div class="kb-preview-sub">${kpiFormulaText_(def)}</div>`;
}

async function kbSave_(ev) {
  ev.preventDefault();
  const spec = kbReadSpec_(); const err = kbSpecError_(spec); if (err) { alert(err); return; }
  const std = document.getElementById("kb-standard").value;
  const saveBtn = document.getElementById("kb-save"); saveBtn.disabled = true; saveBtn.textContent = "Saving…";
  try {
    const rows = cache[KPI_DEFS_SHEET] || [];
    const maxNo = Math.max(3, ...rows.map((r) => parseInt(String(r["KPI No"]).replace(/\D/g, ""), 10) || 0));
    const no = "KPI " + String(maxNo + 1).padStart(2, "0");
    const rec = { "KPI No": no, "KPI Name": document.getElementById("kb-name").value.trim(), Purpose: document.getElementById("kb-purpose").value.trim(),
      Unit: document.getElementById("kb-unit").value.trim(), Standard: Number(std), Direction: document.getElementById("kb-dir").value === "lower" ? "Lower" : "Higher",
      Formula: JSON.stringify(spec), Status: "Active" };
    await Api.add(KPI_DEFS_SHEET, rec, (currentUser && currentUser.username) || "");
    await loadKpiDefs_(); renderKpiManagerList_(); renderKpiDashboard_();
    alert(`✅ ${no} created. It is now on the KPI dashboard.`);
  } catch (e2) {
    alert("⚠️ Could not save the KPI.\n\n" + e2.message + "\n\nCheck that the Google Sheet tab \"KPI Defs\" exists with the correct headers.");
    saveBtn.disabled = false; saveBtn.textContent = "Save KPI";
  }
}

(function setupKpiManagerModal_() {
  const bd = document.getElementById("kpiBuilderBackdrop"); if (!bd) return;
  document.getElementById("kpiBuilderClose")?.addEventListener("click", closeKpiManager_);
  bd.addEventListener("click", (e) => { if (e.target === bd) closeKpiManager_(); });
})();

// ===================================================================
// VEHICLE REPORT — Vehicle Master › Print column
// Full vehicle details + the four Individual Analysis cards
// (Vehicle / Driver / License / Insurance), as a preview with Print and Save as PDF.
// ===================================================================
let vehicleReportHtml_ = "";
let vehicleReportNo_ = "";

const VR_ESC_ = (s) => String(s === undefined || s === null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function vehicleReportCss_() {
  return `
  .vr{ font-family: Arial, Helvetica, sans-serif; color:#1b2430; font-size:12.5px; line-height:1.45; width:100%; background:#fff; }
  .vr *{ box-sizing:border-box; }
  .vr-head{ display:flex; justify-content:space-between; align-items:flex-end; gap:16px; padding-bottom:12px; border-bottom:3px solid #00245E; }
  .vr-co{ font-size:18px; font-weight:700; color:#00245E; margin:0; }
  .vr-co small{ display:block; font-size:11.5px; font-weight:400; color:#5b6573; margin-top:2px; }
  .vr-doc{ text-align:right; }
  .vr-doc h1{ margin:0; font-size:20px; letter-spacing:.04em; text-transform:uppercase; color:#1b2430; }
  .vr-doc div{ font-size:11px; color:#5b6573; margin-top:2px; }
  .vr-hero{ display:flex; gap:16px; align-items:stretch; margin:16px 0 14px; }
  .vr-id{ flex:1; background:#f4f7fb; border:1px solid #dbe4ff; border-radius:10px; padding:14px 16px; display:flex; flex-direction:column; justify-content:center; gap:6px; }
  .vr-id .no{ font-family:'Courier New',monospace; font-size:26px; font-weight:700; color:#00245E; letter-spacing:.04em; }
  .vr-id .sub{ color:#5b6573; font-size:12.5px; }
  .vr-badges{ display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; }
  .vr-b{ display:inline-block; padding:2px 10px; border-radius:999px; font-size:11px; font-weight:700; border:1px solid transparent; }
  .vr-b.ok{ background:#dcfce7; color:#15803d; border-color:#86efac; } .vr-b.warn{ background:#fef3c7; color:#b45309; border-color:#fcd34d; }
  .vr-b.bad{ background:#fee2e2; color:#b91c1c; border-color:#fca5a5; } .vr-b.grey{ background:#eef1f7; color:#5b6573; border-color:#cbd5e1; }
  .vr-photos{ display:flex; gap:8px; flex:1.15; }
  .vr-photos img, .vr-photos .none{ flex:1; min-width:0; height:120px; object-fit:cover; border-radius:8px; border:1px solid #dbe4ff; background:#f4f7fb; }
  .vr-photos .none{ display:flex; align-items:center; justify-content:center; color:#8b95a5; font-size:12px; }
  .vr-sec{ margin:0 0 14px; break-inside:avoid; page-break-inside:avoid; }
  .vr-sec h2{ margin:0 0 6px; padding:5px 10px; background:#00245E; color:#fff; font-size:12px; letter-spacing:.08em; text-transform:uppercase; border-radius:6px; }
  .vr-grid{ display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); border:1px solid #dbe4ff; border-radius:8px; overflow:hidden; }
  .vr-grid.two{ grid-template-columns:repeat(2, minmax(0,1fr)); }
  .vr-cell{ padding:7px 10px; border-right:1px solid #e8edf7; border-bottom:1px solid #e8edf7; min-height:44px; }
  .vr-cell .k{ font-size:10px; font-weight:700; color:#6b7686; text-transform:uppercase; letter-spacing:.05em; }
  .vr-cell .v{ font-size:13px; font-weight:600; color:#1b2430; margin-top:2px; word-break:break-word; }
  .vr-cell .v.empty{ color:#9aa4b2; font-weight:400; }
  .vr-note{ padding:10px 12px; border:1px dashed #cbd5e1; border-radius:8px; color:#6b7686; font-size:12px; }
  .vr-foot{ display:flex; justify-content:space-between; gap:12px; margin-top:16px; padding-top:8px; border-top:1px solid #dbe4ff; font-size:10.5px; color:#6b7686; }
  .vr-sign{ display:flex; justify-content:space-between; gap:24px; margin-top:34px; }
  .vr-sign div{ flex:1; border-top:1px solid #1b2430; text-align:center; padding-top:4px; font-size:11px; color:#4b5563; }
  `;
}

function vrCell_(k, v) {
  const empty = v === undefined || v === null || String(v).trim() === "";
  return `<div class="vr-cell"><div class="k">${VR_ESC_(k)}</div><div class="v ${empty ? "empty" : ""}">${empty ? "—" : VR_ESC_(v)}</div></div>`;
}

async function vrPhotoSources_(vehicle) {
  const urls = vehicleImageUrls_(vehicle).filter(Boolean).map((u) => imgSized_(u, 500));
  if (urls.length) return urls;
  const safe = String(vehicle["Vehicle No"] || "").replace(/[^a-zA-Z0-9]/g, "");
  const probe = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(src); im.onerror = () => res(""); im.src = src; });
  const found = (await Promise.all([`images/vehicles/${safe}.jpg`, `images/vehicles/${safe}.png`].map(probe))).filter(Boolean);
  return found.slice(0, 1);
}

function vrExpiry_(row) {
  if (!row || !row.ToDate) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const to = new Date(row.ToDate); to.setHours(0, 0, 0, 0);
  if (isNaN(to)) return null;
  const days = Math.round((to - today) / 86400000);
  if (days < 0) return { days, text: `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`, cls: "bad" };
  if (days === 0) return { days, text: "Expires today", cls: "bad" };
  if (days <= 10) return { days, text: `${days} day${days === 1 ? "" : "s"} left`, cls: "warn" };
  return { days, text: `${days} days left`, cls: "ok" };
}

async function buildVehicleReport_(vehicleNo) {
  if (!cache.Vehicles) cache.Vehicles = await Api.list("Vehicles");
  const vehicle = (cache.Vehicles || []).find((v) => String(v["Vehicle No"]) === String(vehicleNo));
  if (!vehicle) throw new Error("Vehicle not found.");
  const load = async (key, sheet) => { if (!cache[key]) { try { cache[key] = await Api.list(sheet); } catch (e) { cache[key] = []; } } return cache[key]; };
  const [drivers, licenses, insurances] = await Promise.all([load("Drivers", "Drivers"), load("License", "License"), load("Insurance", "Insurance")]);
  const driver = (drivers || []).find((d) => String(d.AssignedVehicle) === String(vehicleNo));
  const lic = (licenses || []).filter((r) => String(r.VehicleID) === String(vehicleNo)).slice(-1)[0];
  const ins = (insurances || []).filter((r) => String(r.VehicleID) === String(vehicleNo)).slice(-1)[0];
  const photos = await vrPhotoSources_(vehicle);

  const lx = vrExpiry_(lic), ix = vrExpiry_(ins);
  const status = String(vehicle.Status || "").trim();
  const stCls = status === "Active" ? "ok" : (status === "In Service" ? "warn" : (status === "Inactive" ? "bad" : "grey"));
  const fmtDate = (d) => (d ? String(d).split("T")[0] : "");
  const now = new Date();
  const stamp = now.toLocaleString("en-GB", { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const user = (currentUser && currentUser.username) || "";

  const masterFields = MODULES.vehicles.fields.filter((f) => !f.auto && !f.hidden && f.key !== "Status");
  const photoHtml = photos.length
    ? photos.map((u) => `<img src="${VR_ESC_(u)}" alt="Vehicle photo">`).join("")
    : `<div class="none">No photo available</div>`;

  const licHtml = lic
    ? `<div class="vr-grid">${vrCell_("License No", lic.LicenseNo)}${vrCell_("From Date", fmtDate(lic.FromDate))}${vrCell_("To Date", fmtDate(lic.ToDate))}
       ${vrCell_("Days to Expiry", lx ? lx.text : lic.LicenseExpiry)}${vrCell_("Emission test", lic.Emission)}${vrCell_("Fitness", lic.Fitness)}${vrCell_("Cost (Rs.)", lic.Cost)}</div>`
    : `<div class="vr-note">No license record for this vehicle.</div>`;
  const insHtml = ins
    ? `<div class="vr-grid">${vrCell_("Company", ins.InsuranceCompany)}${vrCell_("Policy No", ins.PolicyNo)}${vrCell_("Type", ins.Type)}
       ${vrCell_("From Date", fmtDate(ins.FromDate))}${vrCell_("To Date", fmtDate(ins.ToDate))}${vrCell_("Days to Expiry", ix ? ix.text : ins.InsuranceExpiry)}${vrCell_("Cost (Rs.)", ins.Cost)}</div>`
    : `<div class="vr-note">No insurance record for this vehicle.</div>`;
  const drvHtml = driver
    ? `<div class="vr-grid">${vrCell_("Name", driver.Name)}${vrCell_("MPL No", driver.MPLNO)}${vrCell_("NIC No", driver.NICNO)}${vrCell_("Driver License No", driver.License)}
       ${vrCell_("License Expiry Date", fmtDate(driver.LicenseExpiryDate))}${vrCell_("Phone", driver.Phone)}${vrCell_("Position", driver.Position)}${vrCell_("Status", driver.Status)}${vrCell_("Address", driver.Address)}</div>`
    : `<div class="vr-note">No driver is assigned to this vehicle in the Drivers list.</div>`;

  return `<div class="vr">
    <div class="vr-head">
      <div><h2 class="vr-co">Imo Chicken &amp; Agro (Pvt) Ltd<small>Transport Department</small></h2></div>
      <div class="vr-doc"><h1>Vehicle Report</h1><div>Generated ${VR_ESC_(stamp)}${user ? " by " + VR_ESC_(user) : ""}</div></div>
    </div>

    <div class="vr-hero">
      <div class="vr-id">
        <div class="no">${VR_ESC_(vehicle["Vehicle No"])}</div>
        <div class="sub">${VR_ESC_([vehicle.Make, vehicle.Model, vehicle.Year].filter(Boolean).join(" · ") || vehicle.Type || "")}</div>
        <div class="vr-badges">
          <span class="vr-b ${stCls}">${VR_ESC_(status || "No status")}</span>
          ${lx ? `<span class="vr-b ${lx.cls}">License: ${VR_ESC_(lx.text)}</span>` : `<span class="vr-b grey">License: no record</span>`}
          ${ix ? `<span class="vr-b ${ix.cls}">Insurance: ${VR_ESC_(ix.text)}</span>` : `<span class="vr-b grey">Insurance: no record</span>`}
        </div>
      </div>
      <div class="vr-photos">${photoHtml}</div>
    </div>

    <div class="vr-sec"><h2>1. Vehicle information</h2>
      <div class="vr-grid">${masterFields.map((f) => vrCell_(f.label, vehicle[f.key])).join("")}${vrCell_("Status", status)}</div></div>
    <div class="vr-sec"><h2>2. Driver information</h2>${drvHtml}</div>
    <div class="vr-sec"><h2>3. License</h2>${licHtml}</div>
    <div class="vr-sec"><h2>4. Insurance</h2>${insHtml}</div>

    <div class="vr-sign"><div>Prepared by</div><div>Transport Officer</div><div>Authorised by</div></div>
    <div class="vr-foot"><span>Fleet Watch — Vehicle Monitoring System</span><span>${VR_ESC_(vehicle["Vehicle No"])} · ${VR_ESC_(stamp)}</span></div>
  </div>`;
}

async function openVehicleReport_(vehicleNo) {
  const bd = document.getElementById("vehicleReportBackdrop"); if (!bd) return;
  const sheet = document.getElementById("vehicleReportSheet");
  document.getElementById("vehicleReportTitle").textContent = `Vehicle Report — ${vehicleNo}`;
  sheet.innerHTML = `<div class="vr-loading">Preparing report…</div>`;
  bd.classList.add("open");
  vehicleReportNo_ = vehicleNo;
  try {
    vehicleReportHtml_ = await buildVehicleReport_(vehicleNo);
    sheet.innerHTML = `<style>${vehicleReportCss_()}</style>${vehicleReportHtml_}`;
    const imgs = Array.from(sheet.querySelectorAll(".vr-photos img"));
    imgs.forEach((im, i) => {
      im.style.cursor = "zoom-in"; im.title = "Click to enlarge";
      im.addEventListener("click", () => { photoViewerUrls_ = imgs.map((x) => x.getAttribute("src")); openPhotoViewer_(i); });
    });
  } catch (err) {
    sheet.innerHTML = `<div class="vr-loading" style="color:#b91c1c;">Could not prepare the report: ${VR_ESC_(err.message)}</div>`;
    vehicleReportHtml_ = "";
  }
}
function closeVehicleReport_() { document.getElementById("vehicleReportBackdrop")?.classList.remove("open"); }

function printVehicleReport_(asPdf) {
  if (!vehicleReportHtml_) return;
  if (asPdf) alert("In the print window that opens, choose “Save as PDF” as the destination, then press Save.");
  const title = `Vehicle-Report-${vehicleReportNo_.replace(/[^A-Za-z0-9-]/g, "")}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
    <style>@page{ size:A4; margin:12mm; } body{ margin:0; -webkit-print-color-adjust:exact; print-color-adjust:exact; } ${vehicleReportCss_()}</style></head>
    <body>${vehicleReportHtml_}</body></html>`;
  const w = window.open("", "_blank");
  const go = (win) => {
    const imgs = Array.from(win.document.images);
    const ready = Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = r; }))));
    Promise.race([ready, new Promise((r) => setTimeout(r, 4000))]).then(() => { win.focus(); win.print(); });
  };
  if (w) { w.document.write(html); w.document.close(); go(w); return; }
  // pop-up blocked → print from a hidden frame instead
  const fr = document.createElement("iframe");
  fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(fr);
  fr.contentDocument.open(); fr.contentDocument.write(html); fr.contentDocument.close();
  go(fr.contentWindow);
  setTimeout(() => fr.remove(), 60000);
}

(function setupVehicleReportModal_() {
  const bd = document.getElementById("vehicleReportBackdrop"); if (!bd) return;
  document.getElementById("vehicleReportClose")?.addEventListener("click", closeVehicleReport_);
  document.getElementById("vehicleReportPrintBtn")?.addEventListener("click", () => printVehicleReport_(false));
  document.getElementById("vehicleReportPdfBtn")?.addEventListener("click", () => printVehicleReport_(true));
  bd.addEventListener("click", (e) => { if (e.target === bd) closeVehicleReport_(); });
})();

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
        if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview();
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
// ===================================================================
// 20. INIT
// ===================================================================
(async function init() {
  const statusEl = document.getElementById("apiStatus");
  try {
    const isConnected = await Api.ping();
    statusEl.textContent = isConnected ? "✅ connected" : "❌ not connected";
    statusEl.style.color = isConnected ? "var(--green)" : "var(--red)";
    if (!isConnected) console.warn("⚠️ API not reachable. Check API_URL in config.js");
  } catch (err) { statusEl.textContent = "❌ error: " + err.message; statusEl.style.color = "var(--red)"; }
  loadDashboard();
})();

// ===================================================================
// 21. VEHICLE BOOKING & CALENDAR VIEW
// ===================================================================
let bookingCalendar = null;

async function loadBookingsView() {
  const calendarEl = document.getElementById("bookingCalendar"); if (!calendarEl) return;
  const driverFilter = document.getElementById("bookFilterDriver");
  if (driverFilter && !driverFilter.dataset.populated) {
    try {
      const drivers = cache.Drivers || (await Api.list("Drivers")); cache.Drivers = drivers;
      const driverNames = drivers.map(d => d.Name).filter(Boolean);
      driverFilter.innerHTML = `<option value="All">All Drivers</option>` + driverNames.map(d => `<option value="${d}">${d}</option>`).join("");
      driverFilter.dataset.populated = "true";
    } catch (err) { console.warn("Drivers load failed", err); }
  }

  if (!bookingCalendar) {
    bookingCalendar = new FullCalendar.Calendar(calendarEl, {
      initialView: 'dayGridMonth',
      headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek' },
      height: 'auto', events: [],
      dateClick: function(info) { loadBookingsForDate(info.dateStr); },
      eventClick: function(info) { const d = info.event.startStr.split('T')[0]; loadBookingsForDate(d); }
    });
    bookingCalendar.render();
  }
  await fetchAndRenderBookings_();
}

async function fetchAndRenderBookings_() {
  try {
    const bookings = await Api.list("Bookings"); cache.Bookings = bookings;
    const tripInfo = await Api.list("TripInfo"); cache.TripInfo = tripInfo;
    const bookingsByDate = {};
    const formatDate = (dateObj) => { const y = dateObj.getFullYear(); const m = String(dateObj.getMonth() + 1).padStart(2, '0'); const d = String(dateObj.getDate()).padStart(2, '0'); return `${y}-${m}-${d}`; };

    bookings.forEach(b => {
      if (!b["From Date"] || !b["To Date"]) return;
      if (b.Status === "Rejected") return; 
      let start = new Date(b["From Date"]); let end = new Date(b["To Date"]);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = formatDate(d);
        if (!bookingsByDate[dateStr]) bookingsByDate[dateStr] = [];
        bookingsByDate[dateStr].push(b);
      }
    });

    const events = Object.keys(bookingsByDate).map(dateStr => {
      const dayBookings = bookingsByDate[dateStr]; const count = dayBookings.length;
      const hasPending = dayBookings.some(b => b.Status === "Pending");
      const bgColor = hasPending ? "#d97706" : "#16a34a";
      const countStr = count.toString().padStart(2, '0'); const title = `${countStr} Booking${count > 1 ? 's' : ''}`;
      return { title: title, start: dateStr, allDay: true, backgroundColor: bgColor, borderColor: bgColor, textColor: '#ffffff' };
    });

    bookingCalendar.removeAllEvents(); bookingCalendar.addEventSource(events);
  } catch (err) { console.error("Bookings load error:", err); }
}

function loadBookingsForDate(dateStr) {
  const titleEl = document.getElementById("selectedDateTitle"); const listEl = document.getElementById("bookingDetailsList");
  if (!dateStr) { titleEl.textContent = `Select a date`; return; }
  titleEl.textContent = `Bookings: ${dateStr}`;
  
  const vFilter = (document.getElementById("bookFilterVehicle")?.value || "").toLowerCase().trim();
  const dFilter = document.getElementById("bookFilterDriver")?.value || "All";
  const tFilter = document.getElementById("bookFilterTime")?.value || "All";

  const bookings = (cache.Bookings || []).filter(b => {
    const isDateMatch = dateStr >= b["From Date"] && dateStr <= b["To Date"]; if (!isDateMatch) return false;
    const isVehicleMatch = String(b["Vehicle No"] || "").toLowerCase().includes(vFilter); if (!isVehicleMatch) return false;
    if (dFilter !== "All") { if (String(b["Driver Name"] || "").trim() !== dFilter) return false; }
    if (tFilter !== "All") {
      const fromTime = b["From Time"] || "00:00"; const hour = parseInt(fromTime.split(":")[0], 10);
      if (tFilter === "Morning" && (hour < 6 || hour >= 12)) return false;
      if (tFilter === "Afternoon" && (hour < 12 || hour >= 18)) return false;
      if (tFilter === "Evening" && hour < 18) return false;
    }
    return true;
  });

  if (!bookings.length) { listEl.innerHTML = `<div class="expiring-empty"><span style="font-size:24px; margin-bottom:8px;">📭</span><p>No bookings found for this filter.</p></div>`; return; }

  listEl.innerHTML = bookings.map(b => {
    const statusClass = b.Status === "Approved" ? "status-approved" : (b.Status === "Rejected" ? "status-rejected" : "status-pending");
    const showActions = b.Status === "Pending";
    const hasTripInfo = (cache.TripInfo || []).some(t => String(t.BookingID) === String(b.ID));

    const formatTime = (timeStr) => {
      if (!timeStr) return "--:--"; let timeOnly = timeStr;
      if (typeof timeStr === "string" && timeStr.includes("T")) timeOnly = timeStr.split("T")[1].substring(0, 5);
      if (typeof timeOnly === "string" && timeOnly.includes(":")) {
        let [h, m] = timeOnly.split(":"); h = parseInt(h, 10); let ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ampm}`;
      }
      return timeStr;
    };
    const bJson = JSON.stringify(b).replace(/'/g, "&apos;");

    return `
      <div class="booking-item" data-booking-id="${b.ID}">
        <div class="booking-item-header" style="align-items: flex-start;">
          <div style="display: flex; flex-direction: column; gap: 2px;"><span class="booking-vehicle" style="font-size: 15px;">${b["Vehicle No"]}</span>${b["Booking Number"] ? `<span style="font-size: 10.5px; font-family: var(--mono); color: var(--muted); font-weight: 700;">${b["Booking Number"]}</span>` : ''}</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="booking-time-pill">🕒 ${formatTime(b["From Time"])} - ${formatTime(b["To Time"])}</span>
            <button onclick='openForm("bookings", ${bJson})' title="Edit Booking" style="background:none; border:none; cursor:pointer; font-size:14px; color:#3B82F6; padding:0;">✎</button>
            <button onclick="deleteBooking('${b.ID}')" title="Delete Booking" style="background:none; border:none; cursor:pointer; font-size:14px; color:#EF4444; padding:0;">🗑</button>
          </div>
        </div>
        <div class="booking-details-grid">
          <span>Driver:</span> <span><b>${b["Driver Name"] || "Not Assigned"}</b></span>
          <span>Requested By:</span> <span>${b["Requested By"]} (${b["Department"]})</span>
          <span>Destination:</span> <span>${b["Destination"]}</span>
          <span>Purpose:</span> <span>${b["Purpose"]}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; gap:6px; align-items:center;">
            <span class="booking-status-badge ${statusClass}">${b.Status}</span>
            ${hasTripInfo ? `<span class="badge badge-green" style="font-size:9px; padding:3px 8px; border-radius:12px;">✅ Trip Updated</span>` : ""}
          </div>
          ${b["Approved By"] ? `<span style="font-size:10px; color:var(--muted);">By: ${b["Approved By"]}</span>` : ""}
        </div>
        ${showActions ? `<div class="booking-actions"><button class="btn-approve" onclick="updateBookingStatus('${b.ID}', 'Approved')">Approve</button><button class="btn-reject" onclick="updateBookingStatus('${b.ID}', 'Rejected')">Reject</button></div>` : ""}
        ${b.Status === "Approved" ? `<div class="booking-actions" style="margin-top: 10px;"><button class="btn-trip-info" onclick='openTripInfoModal(${JSON.stringify(b).replace(/'/g, "&apos;")})'>🚗 Update Trip Information</button></div>` : ""}
      </div>`;
  }).join("");
}

async function updateBookingStatus(id, newStatus) {
  if (!confirm(`Are you sure you want to mark this as ${newStatus}?`)) return;
  const booking = cache.Bookings.find(b => String(b.ID) === String(id)); if (!booking) return;
  try {
    const payload = { ID: id, Status: newStatus, "Approved By": currentUser.username };
    await Api.update("Bookings", payload, currentUser.username);
    await fetchAndRenderBookings_();
    const titleText = document.getElementById("selectedDateTitle").textContent;
    const dateStr = titleText.replace("Bookings: ", "");
    if (dateStr && dateStr !== "Select a date") loadBookingsForDate(dateStr);
  } catch (err) { alert("Couldn't update status: " + err.message); }
}

async function deleteBooking(id) {
  if (!confirm("Are you sure you want to delete this booking?")) return;
  const booking = cache.Bookings.find(b => String(b.ID) === String(id)); if (!booking) return;
  try {
    await Api.remove("Bookings", id);
    cache.Bookings = cache.Bookings.filter(b => String(b.ID) !== String(id));
    const el = document.querySelector(`.booking-item[data-booking-id="${id}"]`); if (el) el.remove();
    const fromDate = new Date(booking["From Date"]); const toDate = new Date(booking["To Date"]);
    for (let d = new Date(fromDate); d <= toDate; d.setDate(d.getDate() + 1)) updateCalendarEventForDate_(formatDateStr_(d));
  } catch (err) { alert("Failed to delete booking: " + err.message); }
}

function generateNextBookingNumber_() {
  const now = new Date(); const yyyy = now.getFullYear(); const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `BK-${yyyy}-${mm}-`; const bookings = cache.Bookings || []; let maxSeq = 0;
  bookings.forEach(b => { const bNum = String(b["Booking Number"] || ""); if (bNum.startsWith(prefix)) { const seq = parseInt(bNum.replace(prefix, ""), 10); if (!isNaN(seq) && seq > maxSeq) maxSeq = seq; } });
  return prefix + String(maxSeq + 1).padStart(3, '0');
}

async function generateNextTripNumber_() {
  if (!cache.TripInfo) { try { cache.TripInfo = await Api.list("TripInfo"); } catch (e) { cache.TripInfo = []; } }
  const now = new Date(); const yyyy = now.getFullYear(); const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `TRP-${yyyy}-${mm}-`; const trips = cache.TripInfo || []; let maxSeq = 0;
  trips.forEach(t => { const tNum = String(t["Trip Number"] || ""); if (tNum.startsWith(prefix)) { const seq = parseInt(tNum.replace(prefix, ""), 10); if (!isNaN(seq) && seq > maxSeq) maxSeq = seq; } });
  return prefix + String(maxSeq + 1).padStart(3, '0');
}

async function openTripInfoModal(data, isEdit = false) {
  document.getElementById("tripInfoModalBackdrop").classList.add("open");
  const modalBody = document.getElementById("tripInfoModalBody");
  const modalTitle = document.getElementById("tripInfoModalTitle");
  const isEmergency = !data;

  let tripNo, bId, bNum, tripDate, tripType, vNo, dName;

  if (isEdit) {
    modalTitle.textContent = `Edit Trip: ${data["Trip Number"]}`;
    tripNo = data["Trip Number"]; bId = data["BookingID"]; bNum = data["Booking Number"];
    tripDate = data["Date"]; tripType = data["Trip Type"]; vNo = data["Vehicle Number"]; dName = data["Driver Name"];
  } else if (!isEmergency) {
    modalTitle.textContent = `Update Trip: ${data["Vehicle No"]}`;
    modalBody.innerHTML = `<div style="text-align:center; padding:20px; color:#666;">Generating Trip Number...</div>`;
    tripNo = await generateNextTripNumber_(); bId = data.ID; bNum = data["Booking Number"] || "";
    tripDate = data["From Date"] || todayISO_(); tripType = data["Transport Type"] || ""; vNo = data["Vehicle No"] || ""; dName = data["Driver Name"] || "";
  } else {
    modalTitle.textContent = `Add Emergency Trip`;
    modalBody.innerHTML = `<div style="text-align:center; padding:20px; color:#666;">Generating Trip Number...</div>`;
    tripNo = await generateNextTripNumber_(); bId = ""; bNum = "— Emergency —"; tripDate = todayISO_(); tripType = ""; vNo = ""; dName = "";

    if (!cache.Vehicles || cache.Vehicles.length === 0) try { cache.Vehicles = await Api.list("Vehicles"); } catch (e) {}
    if (!cache.Drivers || cache.Drivers.length === 0) try { cache.Drivers = await Api.list("Drivers"); } catch (e) {}
  }

  let vehicleHtml = `<input type="text" name="Vehicle Number" required value="${vNo}" readonly style="background:#f0f0f0;">`;
  let driverHtml = `<input type="text" name="Driver Name" value="${dName}" readonly style="background:#f0f0f0;">`;

  if (isEmergency) {
    vehicleHtml = `<select name="Vehicle Number" required style="padding:9px 11px; border:1px solid var(--line); border-radius:8px; font-size:14px;"><option value="">— Select Vehicle —</option>${cache.Vehicles.map(v => `<option value="${v['Vehicle No']}">${v['Vehicle No']}</option>`).join('')}</select>`;
    const availableDrivers = cache.Drivers.filter(d => String(d.Status).trim() === "Active");
    driverHtml = `<select name="Driver Name" style="padding:9px 11px; border:1px solid var(--line); border-radius:8px; font-size:14px;"><option value="">— Select Driver —</option>${availableDrivers.map(d => `<option value="${d.Name}">${d.Name}</option>`).join('')}</select>`;
  }

  modalBody.innerHTML = `
    <form id="tripInfoForm" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
      <input type="hidden" name="ID" value="${isEdit ? data.ID : ""}">
      <input type="hidden" name="BookingID" value="${bId}">
      
      <label class="field"><span>Booking Number</span><input type="text" name="Booking Number" value="${bNum}" readonly style="background:#f0f0f0; font-weight:bold; color:var(--steel);"></label>
      <label class="field"><span>Trip Number</span><input type="text" name="Trip Number" value="${tripNo}" readonly style="background:#f0f0f0; font-weight:bold; color:var(--steel);"></label>
      <label class="field"><span>Date *</span><input type="date" name="Date" required value="${tripDate}"></label>
      <label class="field"><span>Trip Type</span><input type="text" name="Trip Type" value="${tripType}" placeholder="e.g. Delivery"></label>
      <label class="field"><span>Vehicle Number *</span>${vehicleHtml}</label>
      <label class="field"><span>Driver Name</span>${driverHtml}</label>
      <label class="field"><span>Helper Name</span><input type="text" name="Helper Name" value="${isEdit ? (data["Helper Name"] || "") : ""}"></label>
      <label class="field"><span>Load Weight</span><input type="text" name="Load Weight" value="${isEdit ? (data["Load Weight"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>Location & Route</span><input type="text" name="Location & Route" value="${isEdit ? (data["Location & Route"] || "") : ""}"></label>
      <label class="field"><span>Out Time</span><input type="time" name="Out Time" value="${isEdit ? (data["Out Time"] || "") : ""}"></label>
      <label class="field"><span>In Time</span><input type="time" name="In Time" value="${isEdit ? (data["In Time"] || "") : ""}"></label>
      <label class="field"><span>Odometer Start</span><input type="number" name="Odometer Start" id="odoStart" value="${isEdit ? (data["Odometer Start"] || "") : ""}"></label>
      <label class="field"><span>Odometer End</span><input type="number" name="Odometer End" id="odoEnd" value="${isEdit ? (data["Odometer End"] || "") : ""}"></label>
      <label class="field"><span>Total Trip (Km)</span><input type="number" name="Total Trip (Km)" id="totalTrip" readonly style="background:#eef1f7; font-weight:bold;" value="${isEdit ? (data["Total Trip (Km)"] || "") : ""}"></label>
      <label class="field"><span>Fuel Quantity</span><input type="text" name="Fuel Quantity" value="${isEdit ? (data["Fuel Quantity"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>Fuel Receipt No</span><input type="text" name="Fuel Receipt No" value="${isEdit ? (data["Fuel Receipt No"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>Inspected By</span><input type="text" name="Inspected" value="${isEdit ? (data["Inspected"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>External damage</span><input type="text" name="External damage" value="${isEdit ? (data["External damage"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>Mechanical defects</span><input type="text" name="Mechanical defects" value="${isEdit ? (data["Mechanical defects"] || "") : ""}"></label>
      <label class="field" style="grid-column: span 2;"><span>Accidents</span><input type="text" name="Accidents" value="${isEdit ? (data["Accidents"] || "") : ""}"></label>
      <div style="grid-column: span 2; display: flex; gap: 10px; margin-top: 10px;">
        <button type="button" class="btn" style="flex:1; background:#eef1f7; color:#333;" onclick="document.getElementById('tripInfoModalBackdrop').classList.remove('open')">Cancel</button>
        <button type="submit" class="btn btn-primary" style="flex:2;" id="saveTripInfoBtn">Save Trip Info</button>
      </div>
    </form>
  `;

  const odoStart = document.getElementById("odoStart"); const odoEnd = document.getElementById("odoEnd"); const totalTrip = document.getElementById("totalTrip");
  const calcKm = () => {
    if (odoStart.value && odoEnd.value) { const dist = Number(odoEnd.value) - Number(odoStart.value); totalTrip.value = dist > 0 ? dist : 0; }
    else totalTrip.value = "";
  };
  odoStart.addEventListener("input", calcKm); odoEnd.addEventListener("input", calcKm); calcKm();

  document.getElementById("tripInfoForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("saveTripInfoBtn"); btn.disabled = true; btn.textContent = "Saving...";
    const formData = new FormData(e.target); const submitData = Object.fromEntries(formData.entries());

    try {
      if (isEdit) { await Api.update("TripInfo", submitData, currentUser.username); alert("✅ Trip Information updated successfully!"); }
      else { await Api.add("TripInfo", submitData, currentUser.username); alert("✅ Trip Information saved successfully!"); }
      
      document.getElementById("tripInfoModalBackdrop").classList.remove("open");
      
      if (!cache.TripInfo) cache.TripInfo = [];
      if (isEdit) { const idx = cache.TripInfo.findIndex(t => String(t.ID) === String(submitData.ID)); if (idx !== -1) cache.TripInfo[idx] = submitData; }
      else cache.TripInfo.push(submitData);

      if (document.getElementById("view-tripInfo").classList.contains("active")) renderModule("tripInfo"); 

      // ✅ Booking පැත්තේ තියෙන දත්ත Refresh වෙන්න (එතකොට 'Trip Updated' බැජ් එක එයි)
      const titleText = document.getElementById("selectedDateTitle").textContent;
      if (titleText.startsWith("Bookings: ")) {
        const dateStr = titleText.replace("Bookings: ", "");
        loadBookingsForDate(dateStr);
      }

      // ✅ Trip Info දාම KPI Cards සහ Charts ටික ඉබේම අප්ඩේට් වෙන්න
      if (dashboardLoaded_) {
        renderDashboardDOM_(); // මේකෙන් ඔක්කොම අප්ඩේට් වෙනවා
      }

    } catch (err) { alert("❌ Failed to save: " + err.message); btn.disabled = false; btn.textContent = "Save Trip Info"; }
  });
}

async function openTripReportModal() {
  reportPreviewReset_("tripReportModal");
  const driverSelect = document.getElementById("tripReportDriver");
  driverSelect.innerHTML = `<option value="All">All Drivers</option>`;
  try {
    const trips = cache.TripInfo || (await Api.list("TripInfo")); cache.TripInfo = trips;
    const uniqueDrivers = [...new Set(trips.map(t => t["Driver Name"]).filter(Boolean))].sort();
    driverSelect.innerHTML += uniqueDrivers.map(d => `<option value="${d}">${d}</option>`).join("");
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("tripReportFromDate").value = today;
    document.getElementById("tripReportToDate").value = today;
    document.getElementById("tripReportModal").classList.add("open");
  } catch (err) { alert("Failed to load trip data: " + err.message); }
}

function generateTripReport_(format) {
  const fromDate = document.getElementById("tripReportFromDate").value;
  const toDate = document.getElementById("tripReportToDate").value;
  const driverFilter = document.getElementById("tripReportDriver").value;

  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }

  const trips = (cache.TripInfo || []).filter(t => {
    const d = t["Date"] || ""; const dMatch = d >= fromDate && d <= toDate;
    const drMatch = driverFilter === "All" || t["Driver Name"] === driverFilter;
    return dMatch && drMatch;
  }).sort((a, b) => String(a["Date"]).localeCompare(String(b["Date"])));

  if (!trips.length) { if (format === "preview") { reportPreviewEmpty_("tripReportModal", "No trip records found for the selected filters."); return; } alert("No trip records found for the selected filters."); return; }

  const isAllDrivers = (driverFilter === "All");
  const headers = ["S/No", "Trip No", "Date", "Vehicle No"];
  if (isAllDrivers) headers.push("Driver name");
  headers.push("Helper name", "Trip type", "Location", "Out time", "Trip (Km)", "In time");

  let tableRows = "";
  trips.forEach((t, i) => {
    let cols = [i + 1, t["Trip Number"] || "-", t["Date"] || "-", t["Vehicle Number"] || "-"];
    if (isAllDrivers) cols.push(t["Driver Name"] || "-");
    cols.push(t["Helper Name"] || "-", t["Trip Type"] || "-", t["Location & Route"] || "-", formatTime12_(t["Out Time"]) || "-", t["Total Trip (Km)"] || "-", formatTime12_(t["In Time"]) || "-");
    tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  });

  const titleHtml = !isAllDrivers ? `<h3 style="text-align:left; margin-bottom:10px; color:#00245E;">Driver: ${driverFilter}</h3>` : "";

  if (format === "preview") {
    showReportPreview_("tripReportModal", {
      title: "Trip Information Report",
      meta: `${fromDate} to ${toDate} · ${isAllDrivers ? "All drivers" : driverFilter} · ${trips.length} trip${trips.length === 1 ? "" : "s"}`,
      headers, tableRows,
      onExcel: () => generateTripReport_("excel"), onPdf: () => generateTripReport_("pdf")
    });
    return;
  }

  if (format === "pdf") {
    const printContent = `
      <html><head><title>Trip Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: center; color: #00245E; margin-bottom: 5px; } p { text-align: center; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head>
      <body><h2>Trip Information Report</h2><p>From ${fromDate} To ${toDate}</p>${titleHtml}<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head>
      <body><h2>Trip Information Report</h2><p>From ${fromDate} To ${toDate}</p>${titleHtml}<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `Trip_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("tripInfoModalCloseBtn")?.addEventListener("click", () => { document.getElementById("tripInfoModalBackdrop").classList.remove("open"); });
  document.getElementById("downloadTripExcelBtn")?.addEventListener("click", () => generateTripReport_("excel"));
  document.getElementById("downloadTripPdfBtn")?.addEventListener("click", () => generateTripReport_("pdf"));

  const vFilterInput = document.getElementById("bookFilterVehicle"); const tFilterSelect = document.getElementById("bookFilterTime");
  if (vFilterInput && tFilterSelect) {
    const applyFilter = () => { const titleText = document.getElementById("selectedDateTitle").textContent; const dateStr = titleText.replace("Bookings: ", ""); if (dateStr !== "Select a date") loadBookingsForDate(dateStr); };
    vFilterInput.addEventListener("input", applyFilter); tFilterSelect.addEventListener("change", applyFilter);
    document.getElementById("bookFilterDriver")?.addEventListener("change", applyFilter);
  }
});

// ===================================================================
// 22. BOOKING REPORT DOWNLOAD (CSV / PDF)
// ===================================================================
document.addEventListener("DOMContentLoaded", () => {
  const reportBtn = document.getElementById("downloadReportBtn");
  const reportModal = document.getElementById("reportModalBackdrop");
  const closeReportBtn = document.getElementById("closeReportModalBtn");
  const csvBtn = document.getElementById("downloadCsvBtn");
  const pdfBtn = document.getElementById("downloadPdfBtn");

  if (reportBtn && reportModal) {
    reportBtn.addEventListener("click", () => {
      const today = new Date().toISOString().split("T")[0];
      if (!document.getElementById("reportFromDate").value) { document.getElementById("reportFromDate").value = today; document.getElementById("reportToDate").value = today; }
      reportModal.classList.add("open");
    });
    closeReportBtn.addEventListener("click", () => reportModal.classList.remove("open"));

    const getFilteredBookings_ = () => {
      const fromDate = document.getElementById("reportFromDate").value; const toDate = document.getElementById("reportToDate").value;
      if (!fromDate || !toDate) { alert("Please select both dates."); return null; }
      return (cache.Bookings || []).filter(b => (b["From Date"] <= toDate && b["To Date"] >= fromDate));
    };

    csvBtn.addEventListener("click", () => {
      const data = getFilteredBookings_(); if (!data) return;
      if (data.length === 0) { alert("No bookings found for this date range."); return; }
      const headers = ["ID", "Vehicle No", "Driver Name", "Requested By", "Department", "From Date", "From Time", "To Date", "To Time", "Destination", "Purpose", "Status", "Approved By"];
      const csvRows = []; csvRows.push(headers.join(","));
      data.forEach(b => { const row = headers.map(h => { let val = b[h] === undefined || b[h] === null ? "" : b[h].toString(); return `"${val.replace(/"/g, '""')}"`; }); csvRows.push(row.join(",")); });
      const csvContent = "\uFEFF" + csvRows.join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" }); const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = `Booking_Report_${document.getElementById("reportFromDate").value}_to_${document.getElementById("reportToDate").value}.csv`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
    });

    pdfBtn.addEventListener("click", () => {
      const data = getFilteredBookings_(); if (!data) return;
      if (data.length === 0) { alert("No bookings found for this date range."); return; }
      const fromDate = document.getElementById("reportFromDate").value; const toDate = document.getElementById("reportToDate").value;
      let tableRows = data.map(b => `<tr><td>${b["Vehicle No"]}</td><td>${b["Requested By"]}</td><td>${b["Department"]}</td><td>${b["From Date"]} ${b["From Time"] || ""}</td><td>${b["To Date"]} ${b["To Time"] || ""}</td><td>${b["Destination"]}</td><td>${b["Status"]}</td></tr>`).join("");
      const printContent = `<html><head><title>Booking Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: center; color: #00245E; margin-bottom: 5px; } p { text-align: center; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>Vehicle Booking Report</h2><p>From ${fromDate} To ${toDate}</p><table><thead><tr><th>Vehicle No</th><th>Driver Name</th><th>Requested By</th><th>Department</th><th>From</th><th>To</th><th>Destination</th><th>Status</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
      const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
      setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    });
  }
});

function filterVehiclesByType(categoryKey, typesArray) {
  if (typeof typesArray === 'string') { try { typesArray = JSON.parse(typesArray); } catch(e) { typesArray = []; } }
  if (currentVehicleTypeFilter_ && currentVehicleTypeFilter_.key === categoryKey) currentVehicleTypeFilter_ = null;
  else currentVehicleTypeFilter_ = { key: categoryKey, types: typesArray };

  document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active-filter'));
  const resetBtn = document.getElementById("resetVehicleFilterBtn");
  if (currentVehicleTypeFilter_) { const activeCard = document.querySelector(`.stat-card.accent-${categoryKey.toLowerCase().replace(/[^a-z]/g, '')}`); if (activeCard) activeCard.classList.add('active-filter'); if (resetBtn) resetBtn.style.display = 'block'; }
  else { if (resetBtn) resetBtn.style.display = 'none'; }
  const searchInput = document.getElementById('search-vehicles'); paintRows('vehicles', searchInput ? searchInput.value : "");
}

// ===================================================================
// 23. WORKSHOP JOBS (KANBAN BOARD)
// ===================================================================
function renderJobBoardFromCache_() {
  const board = document.getElementById("kanbanBoard"); if (!board) return;
  const jobs = cache.JobCards || [];
  updateJobNotifBadge();
  const pending = jobs.filter(j => !j.Status || j.Status === "Pending");
  const inProgress = jobs.filter(j => j.Status === "In Progress");
  const completed = jobs.filter(j => j.Status === "Completed");
  board.innerHTML = `${renderKanbanColumn_("Pending", "pending", pending)}${renderKanbanColumn_("In Progress", "progress", inProgress)}${renderKanbanColumn_("Completed", "completed", completed)}`;
}

async function loadJobCardsView() {
  const board = document.getElementById("kanbanBoard"); if (!board) return;
  const hasBoard = !!board.querySelector(".kanban-col");
  if (!hasBoard) board.innerHTML = `<div class="hint" style="padding:20px;">Loading Jobs...</div>`;   // only on the very first load
  try {
    cache.JobCards = await Api.list("JobCards");
    renderJobBoardFromCache_();
  } catch (err) {
    if (!hasBoard) board.innerHTML = `<div class="hint" style="padding:20px; color:red;">Failed to load jobs: ${err.message}</div>`;
  }
}


function openJobReportModal() {
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("jobReportFromDate").value = today; document.getElementById("jobReportToDate").value = today;
  document.getElementById("jobReportStatus").value = "All";
  jobReportState_ = null;
  const res = document.getElementById("jobReportResult"); if (res) { res.style.display = "none"; res.innerHTML = ""; }
  document.getElementById("jobReportModal").classList.remove("wide");
  document.getElementById("jobReportModal").classList.add("open");
}

// ---- Workshop Jobs report: filters → "Run Report" → preview (Download Excel / PDF sit above the report) ----
// ---- shared "Run Report → preview" helpers (Trip / Attendance / generic tab reports) ----
function reportPreviewReset_(modalId) { const r = document.getElementById(modalId + "Result"); if (r) { r.style.display = "none"; r.innerHTML = ""; } }
function reportPreviewEmpty_(modalId, msg) {
  const r = document.getElementById(modalId + "Result"); if (!r) return;
  r.style.display = "flex"; r.innerHTML = `<div class="hint" style="padding:24px; text-align:center;">${msg}</div>`;
}
function showReportPreview_(modalId, o) {
  const r = document.getElementById(modalId + "Result"); if (!r) return;
  r.style.display = "flex";
  r.innerHTML = `
    <div class="rep-toolbar">
      <div class="rep-title"><b>${o.title}</b><span>${o.meta}</span></div>
      <div class="rep-actions">
        <button type="button" class="btn btn-primary" data-rp="excel">Download Excel</button>
        <button type="button" class="btn btn-amber" data-rp="pdf">Download PDF</button>
      </div>
    </div>
    <div class="table-scroll rep-table"><table><thead><tr>${o.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${o.tableRows}</tbody></table></div>`;
  r.querySelector('[data-rp="excel"]').onclick = o.onExcel;
  r.querySelector('[data-rp="pdf"]').onclick = o.onPdf;
  // if a filter is changed after the report was run, the downloads are switched off until it is run again
  const modal = document.getElementById(modalId);
  const stale = () => {
    r.querySelectorAll("[data-rp]").forEach((b) => { b.disabled = true; });
    const t = r.querySelector(".rep-title span");
    if (t && !t.dataset.stale) { t.dataset.stale = "1"; t.textContent += " · filters changed, press Run Report again"; }
  };
  modal.querySelectorAll(".rep-filter-row input, .rep-filter-row select").forEach((el) => { el.onchange = stale; el.oninput = stale; });
}

let jobReportState_ = null;   // the filters of the report that is currently on screen

function jobReportRows_(fromDate, toDate, statusFilter) {
  return (cache.JobCards || []).filter(j => { const d = j["Date"] || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || j.Status === statusFilter; return dMatch && sMatch; })
    .sort((a, b) => String(a["Date"]).localeCompare(String(b["Date"])));
}

function runJobReport_() {
  const fromDate = document.getElementById("jobReportFromDate").value; const toDate = document.getElementById("jobReportToDate").value;
  const statusFilter = document.getElementById("jobReportStatus").value;
  const out = document.getElementById("jobReportResult");
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }
  const jobs = jobReportRows_(fromDate, toDate, statusFilter);
  jobReportState_ = { fromDate, toDate, statusFilter };
  document.getElementById("jobReportModal").classList.add("wide");

  const headers = ["S/No", "Job No", "Date", "Vehicle No", "Job Type", "Requested By", "Mechanic", "Status", "Cost"];
  let totalCost = 0;
  const rows = jobs.map((j, i) => {
    const jobNo = String(j.ID).startsWith("AMJ-") ? j.ID : `AMJ-${String(j.ID).padStart(6, "0")}`;
    const costVal = Number(j["Final Cost"]) || 0; totalCost += costVal;
    const cols = [i + 1, jobNo, j["Date"] || "-", j["Vehicle No"] || "-", j["Job Type"] || "-", j["Requested By"] || "-", j["Assigned To"] || "-", j.Status || "Pending", costVal > 0 ? `Rs. ${costVal.toLocaleString()}` : "-"];
    return `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  }).join("");

  out.style.display = "flex";
  out.innerHTML = `
    <div class="rep-toolbar">
      <div class="rep-title"><b>Workshop Jobs Report</b><span>${fromDate} to ${toDate} · Status: ${statusFilter} · ${jobs.length} job${jobs.length === 1 ? "" : "s"}${jobs.length ? ` · Total Rs. ${totalCost.toLocaleString()}` : ""}</span></div>
      <div class="rep-actions">
        <button type="button" class="btn btn-primary" id="downloadJobExcelBtn" ${jobs.length ? "" : "disabled"}>Download Excel</button>
        <button type="button" class="btn btn-amber" id="downloadJobPdfBtn" ${jobs.length ? "" : "disabled"}>Download PDF</button>
      </div>
    </div>
    ${jobs.length ? `<div class="table-scroll rep-table"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}
      <tr style="background:#fffbeb; font-weight:bold;"><td colspan="8" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td></tr></tbody></table></div>`
      : `<div class="hint" style="padding:24px; text-align:center;">No job records found for the selected filters.</div>`}`;
  document.getElementById("downloadJobExcelBtn")?.addEventListener("click", () => generateJobReport_("excel"));
  document.getElementById("downloadJobPdfBtn")?.addEventListener("click", () => generateJobReport_("pdf"));
}

// Downloads the report that was run (same filters as the preview on screen)
function generateJobReport_(format) {
  if (!jobReportState_) { runJobReport_(); if (!jobReportState_) return; }
  generateJobReportFile_(format, jobReportState_.fromDate, jobReportState_.toDate, jobReportState_.statusFilter);
}

function generateJobReportFile_(format, fromDate, toDate, statusFilter) {  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }
  const jobs = (cache.JobCards || []).filter(j => { const d = j["Date"] || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || j.Status === statusFilter; return dMatch && sMatch; }).sort((a, b) => String(a["Date"]).localeCompare(String(b["Date"])));
  if (!jobs.length) { alert("No job records found for the selected filters."); return; }

  const headers = ["S/No", "Job No", "Date", "Vehicle No", "Job Type", "Requested By", "Mechanic", "Status", "Cost"];
  let tableRows = ""; let totalCost = 0;

  jobs.forEach((j, i) => {
    const jobNo = String(j.ID).startsWith("AMJ-") ? j.ID : `AMJ-${String(j.ID).padStart(6, '0')}`;
    const costVal = Number(j["Final Cost"]) || 0; totalCost += costVal; const costStr = costVal > 0 ? `Rs. ${costVal.toLocaleString()}` : "-";
    const cols = [i + 1, jobNo, j["Date"] || "-", j["Vehicle No"] || "-", j["Job Type"] || "-", j["Requested By"] || "-", j["Assigned To"] || "-", j.Status || "Pending", costStr];
    tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  });

  tableRows += `<tr style="background:#fffbeb; font-weight:bold;"><td colspan="8" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td></tr>`;

  if (format === "pdf") {
    const printContent = `<html><head><title>Workshop Jobs Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>Workshop Jobs Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>Workshop Jobs Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `Workshop_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

// Searchable vehicle picker used by the Fuel / Lubricant / Service / Repair reports.
// The chosen value lives in the hidden input #genRepVehicle ("All" or a vehicle number).
function setupVehicleSearch_(vehicleNos) {
  const text = document.getElementById("genRepVehicleText"), hidden = document.getElementById("genRepVehicle"), list = document.getElementById("genRepVehicleList");
  const norm = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  let hi = -1, shown = [];
  hidden.value = "All"; text.value = "";

  const commit = (v) => {
    hidden.value = v; text.value = v === "All" ? "" : v; list.style.display = "none"; hi = -1;
    hidden.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const render = () => {
    const q = norm(text.value);
    shown = vehicleNos.filter((v) => !q || norm(v).includes(q));
    const items = [`<div class="vs-item vs-all" data-v="All">All Vehicles</div>`].concat(
      shown.map((v, i) => `<div class="vs-item ${i === hi ? "on" : ""}" data-v="${v}">${v}</div>`));
    if (!shown.length && q) items.push(`<div class="vs-empty">No vehicle matches “${text.value.replace(/</g, "&lt;")}”</div>`);
    list.innerHTML = items.join(""); list.style.display = "block";
  };
  text.oninput = () => { hi = -1; render(); };
  text.onfocus = () => { text.select(); render(); };
  text.onclick = () => render();
  text.onkeydown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hi + 1, shown.length - 1); render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); hi = Math.max(hi - 1, 0); render(); }
    else if (e.key === "Enter") { e.preventDefault(); const pick = shown[hi >= 0 ? hi : 0]; if (pick) commit(pick); else if (!text.value.trim()) commit("All"); }
    else if (e.key === "Escape") { list.style.display = "none"; }
  };
  list.onmousedown = (e) => { const it = e.target.closest(".vs-item"); if (it) { e.preventDefault(); commit(it.dataset.v); } };
  text.onblur = () => {
    list.style.display = "none";
    const t = text.value.trim();
    if (!t) { if (hidden.value !== "All") commit("All"); return; }
    const exact = vehicleNos.filter((v) => norm(v) === norm(t));
    const part = vehicleNos.filter((v) => norm(v).includes(norm(t)));
    const pick = exact[0] || (part.length === 1 ? part[0] : "");
    if (pick) { if (hidden.value !== pick) commit(pick); else text.value = pick; }
    else text.value = hidden.value === "All" ? "" : hidden.value;      // no clear match → keep the last valid choice
  };
}
function openGenericReportModal(key, title) {
  reportPreviewReset_("genericReportModal");
  activeModuleKey = key; document.getElementById("genericReportTitle").textContent = `📄 Download ${title} Report`;
  const today = new Date().toISOString().split("T")[0]; document.getElementById("genRepFromDate").value = today; document.getElementById("genRepToDate").value = today;
  const empFiltersDiv = document.getElementById("genRepEmpFilters"); const posSelect = document.getElementById("genRepPosition"); const statSelect = document.getElementById("genRepStatus");

  if (key === "drivers" || key === "mechanics") {
    empFiltersDiv.style.display = "contents";
    const dept = key === "drivers" ? "Transport" : "Automobile"; const empData = (cache.Drivers || []).filter(r => String(r.Department || "").trim() === dept);
    const positions = [...new Set(empData.map(r => r.Position).filter(Boolean))].sort(); const statuses = [...new Set(empData.map(r => r.Status).filter(Boolean))].sort();
    posSelect.innerHTML = `<option value="All">All Positions</option>` + positions.map(p => `<option value="${p}">${p}</option>`).join("");
    statSelect.innerHTML = `<option value="All">All Status</option>` + statuses.map(s => `<option value="${s}">${s}</option>`).join("");
  } else { empFiltersDiv.style.display = "none"; }

  // Vehicle filter for the cost / history tabs: searchable list (All Vehicles or one vehicle number)
  const vehField = document.getElementById("genRepVehicleBox").closest(".vsearch-field");
  if (["fuel", "Lubricant", "serviceRecords", "repairParts"].includes(key)) {
    const rowsForTab = cache[MODULES[key].sheet] || [];
    setupVehicleSearch_([...new Set(rowsForTab.map(r => String(r.VehicleID || "").trim()).filter(Boolean))].sort());
    vehField.style.display = "";
  } else { setupVehicleSearch_([]); vehField.style.display = "none"; }  document.getElementById("genericReportModal").classList.add("open");
}

function generateGenericReport_(format) {
  const key = activeModuleKey; const fromDate = document.getElementById("genRepFromDate").value; const toDate = document.getElementById("genRepToDate").value;
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }

  const mod = MODULES[key]; let rows = cache[mod.sheet] || [];
  const dateKeyMap = { fuel: "Date", Lubricant: "Date", serviceRecords: "Date", repairParts: "Date", Accident: "AccidentDate", License: "ToDate", Insurance: "ToDate", drivers: "Enterd Date & Time", mechanics: "Enterd Date & Time" };
  const dateKey = dateKeyMap[key] || "Date";

  rows = rows.filter(r => { const d = String(r[dateKey] || ""); return d >= fromDate && d <= toDate; }).sort((a, b) => String(a[dateKey]).localeCompare(String(b[dateKey])));
  const vehKey = ["fuel", "Lubricant", "serviceRecords", "repairParts"].includes(key) ? (document.getElementById("genRepVehicle").value || "All") : "All";
  if (vehKey !== "All") rows = rows.filter(r => String(r.VehicleID || "").trim() === vehKey);
  const vehTxt = vehKey !== "All" ? ` | Vehicle: ${vehKey}` : "";
  if (!rows.length) { if (format === "preview") { reportPreviewEmpty_("genericReportModal", "No records found for the selected date range."); return; } alert("No records found for the selected date range."); return; }

  let headers = []; let colKeys = []; let costKey = "";

  if (key === "fuel") { headers = ["S/No", "Date", "Vehicle No", "Fuel Type", "Category", "Quantity (Ltr)", "Cost (Rs.)", "Odometer", "Location"]; colKeys = ["S/No", "Date", "VehicleID", "Fueltype", "Fuelcategory", "Liters", "Cost", "Odometer", "Location"]; costKey = "Cost"; }
  else if (key === "Lubricant") { headers = ["S/No", "Date", "Vehicle No", "Category", "Model", "Quantity (Ltr)", "Cost (Rs.)", "Odometer"]; colKeys = ["S/No", "Date", "VehicleID", "Category", "Model", "Quantity", "Cost", "Odometer"]; costKey = "Cost"; }
  else if (key === "serviceRecords") { headers = ["S/No", "Date", "Vehicle No", "Service Type", "Cost (Rs.)", "Next Due Date", "Next Due (Km)"]; colKeys = ["S/No", "Date", "VehicleID", "ServiceType", "Cost", "NextDueDate", "NextDueKM"]; costKey = "Cost"; }
  else if (key === "repairParts") { headers = ["S/No", "Date", "Vehicle No", "Job Card No", "Repair Area", "Repair", "Cost (Rs.)", "Remarks"]; colKeys = ["S/No", "Date", "VehicleID", "JobCardNo", "RepairArea", "Repair", "Cost", "Remarks"]; costKey = "Cost"; }
  else if (key === "Accident") { headers = ["S/No", "Accident Date", "Vehicle No", "Driver", "Location", "Type", "Severity", "Damage Cost (Rs.)", "Status", "Police No"]; colKeys = ["S/No", "AccidentDate", "VehicleID", "Driver", "AccidentLocation", "AccidentType", "Severity", "DamageCost", "Status ", "PoliceReportNo"]; costKey = "DamageCost"; }
  else if (key === "License") { headers = ["S/No", "Vehicle No", "User/Driver", "License", "Emission", "Fitness", "From Date", "To Date", "Days to Expiry", "Cost (Rs.)"]; colKeys = ["S/No", "VehicleID", "User", "License", "Emission", "Fitness", "FromDate", "ToDate", "LicenseExpiry", "Cost"]; costKey = "Cost"; }
  else if (key === "Insurance") { headers = ["S/No", "Vehicle No", "User/Driver", "Company", "Type", "Policy No", "From Date", "To Date", "Days to Expiry", "Cost (Rs.)"]; colKeys = ["S/No", "VehicleID", "User", "InsuranceCompany", "Type", "PolicyNo", "FromDate", "ToDate", "InsuranceExpiry", "Cost"]; costKey = "Cost"; }
  else if (key === "drivers") { headers = ["S/No", "Driver Name", "MPL No", "NIC No", "Phone", "Position", "Assigned Vehicle", "License Expiry", "Status"]; colKeys = ["S/No", "Name", "MPLNO", "NICNO", "Phone", "Position", "AssignedVehicle", "LicenseExpiryDate", "Status"]; costKey = ""; }
  else if (key === "mechanics") { headers = ["S/No", "Mechanic Name", "NIC No", "Phone", "Specialization", "Status"]; colKeys = ["S/No", "Name", "NICNO", "Phone", "License", "Status"]; costKey = ""; }

  let tableRows = ""; let totalCost = 0; let costColIndex = -1;

  rows.forEach((r, i) => {
    let cols = colKeys.map((k, idx) => {
      if (k === "S/No") return i + 1;
      let val = r[k] || "-";
      if (k === costKey) {
        costColIndex = idx; const num = Number(val);
        if (!isNaN(num)) { totalCost += num; return num.toLocaleString(); }
      }
      return val;
    });
    tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  });

  if (costColIndex !== -1 && key !== "Accident") {
    const emptyCellsBefore = costColIndex; const emptyCellsAfter = headers.length - costColIndex - 1;
    tableRows += `<tr style="font-weight:bold; background:#fffbeb;"><td colspan="${emptyCellsBefore}" style="text-align:right;">Total Cost:</td><td>Rs. ${totalCost.toLocaleString()}</td><td colspan="${emptyCellsAfter}"></td></tr>`;
  }

  if (format === "preview") {
    showReportPreview_("genericReportModal", {
      title: `${mod.title} Report`,
      meta: `${fromDate} to ${toDate}${vehKey !== "All" ? " · " + vehKey : " · All vehicles"} · ${rows.length} record${rows.length === 1 ? "" : "s"}${costKey ? ` · Total Rs. ${totalCost.toLocaleString()}` : ""}`,
      headers, tableRows,
      onExcel: () => generateGenericReport_("excel"), onPdf: () => generateGenericReport_("pdf")
    });
    return;
  }
  if (format === "pdf") {
    const printContent = `<html><head><title>${mod.title} Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>${mod.title} Report</h2><p>From ${fromDate} To ${toDate}${vehTxt}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>${mod.title} Report</h2><p>From ${fromDate} To ${toDate}${vehTxt}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${mod.title.replace(/\s/g, '_')}_Report${vehKey !== "All" ? "_" + vehKey.replace(/[^A-Za-z0-9]/g, "") : ""}_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

// Priority filter for the Pending and In Progress columns (All / High / Medium / Low)
const kanbanPrioFilter_ = { pending: "All", progress: "All" };
document.addEventListener("click", (e) => {
  const b = e.target.closest(".kb-prio-btn"); if (!b) return;
  kanbanPrioFilter_[b.dataset.col] = b.dataset.p;
  renderJobBoardFromCache_();
});
function kanbanPrioBar_(type, items) {
  const cur = kanbanPrioFilter_[type] || "All";
  const prioOf = (j) => (["High", "Medium", "Low"].includes(j.Priority) ? j.Priority : "Medium");
  const cnt = (p) => p === "All" ? items.length : items.filter(j => prioOf(j) === p).length;
  return `<div class="kb-prio-filter">${["All", "High", "Medium", "Low"].map(p =>
    `<button type="button" class="kb-prio-btn p-${p.toLowerCase()} ${cur === p ? "on" : ""}" data-col="${type}" data-p="${p}">${p}<i>${cnt(p)}</i></button>`).join("")}</div>`;
}

// Completed column: period filter (default = completed in the last 7 days)
const kanbanDoneFilter_ = { preset: "7d", from: "", to: "" };
const KANBAN_DONE_PRESETS_ = [["7d", "Last 7 days"], ["month", "Current month"], ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["year", "Current year"], ["3y", "Last 3 years"], ["all", "All days"], ["custom", "Custom range"]];
const kbYmd_ = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function filterRangeOf_(f) {
  const n = new Date(); const t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const back = (fn) => { const d = new Date(t); fn(d); return kbYmd_(d); };
  switch (f.preset) {
    case "7d": return { from: back(d => d.setDate(d.getDate() - 7)), to: "" };
    case "month": return { from: kbYmd_(new Date(t.getFullYear(), t.getMonth(), 1)), to: "" };
    case "3m": return { from: back(d => d.setMonth(d.getMonth() - 3)), to: "" };
    case "6m": return { from: back(d => d.setMonth(d.getMonth() - 6)), to: "" };
    case "year": return { from: `${t.getFullYear()}-01-01`, to: "" };
    case "3y": return { from: back(d => d.setFullYear(d.getFullYear() - 3)), to: "" };
    case "custom": return { from: f.from, to: f.to };
    default: return { from: "", to: "" };     // all days
  }
}
function kanbanDoneRange_() { return filterRangeOf_(kanbanDoneFilter_); }
function kanbanDoneRows_(items) {
  const r = kanbanDoneRange_();
  const dateOf = (j) => String(j["Complete Date"] || j["Date"] || "").slice(0, 10);
  return items.filter(j => { const d = dateOf(j); if (!r.from && !r.to) return true; if (!d) return false; return (!r.from || d >= r.from) && (!r.to || d <= r.to); })
    .sort((a, b) => String(b["Complete Date"] || b["Date"] || "").localeCompare(String(a["Complete Date"] || a["Date"] || "")));   // newest first
}
function kanbanDoneBar_(shown, total) {
  const r = kanbanDoneRange_();
  return `<div class="kb-done-filter">
    <select class="kb-done-ctl" data-k="preset" title="Show jobs completed in">${KANBAN_DONE_PRESETS_.map(([v, l]) => `<option value="${v}" ${kanbanDoneFilter_.preset === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <input type="date" class="kb-done-ctl" data-k="from" title="From" value="${r.from || ""}">
    <input type="date" class="kb-done-ctl" data-k="to" title="To" value="${r.to || ""}">
  </div>`;
}
document.addEventListener("change", (e) => {
  const c = e.target.closest && e.target.closest(".kb-done-ctl"); if (!c) return;
  const bar = c.closest(".kb-done-filter");
  const from = bar.querySelector('[data-k="from"]').value, to = bar.querySelector('[data-k="to"]').value;
  if (c.dataset.k === "preset") {
    kanbanDoneFilter_.preset = c.value;
    if (c.value === "custom") { kanbanDoneFilter_.from = from; kanbanDoneFilter_.to = to; }
  } else { kanbanDoneFilter_.preset = "custom"; kanbanDoneFilter_.from = from; kanbanDoneFilter_.to = to; }   // picking a date = custom range
  renderJobBoardFromCache_();
});

function renderKanbanColumn_(title, type, items) {
  const allItems = items;
  const filterable = type === "pending" || type === "progress";
  const isDone = type === "completed";
  if (filterable) {
    const f = kanbanPrioFilter_[type] || "All";
    if (f !== "All") items = items.filter(j => (["High", "Medium", "Low"].includes(j.Priority) ? j.Priority : "Medium") === f);
  }
  if (isDone) items = kanbanDoneRows_(items);
  const cardsHtml = items.map(job => {
    const priorityClass = job.Priority === "High" ? "priority-high" : (job.Priority === "Low" ? "priority-low" : "priority-medium");
    const jobNo = String(job.ID).startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
    let actions = "";
    if (type === "pending") actions = `<button class="btn-start" onclick="openStartJobModal('${job.ID}')" style="flex: 1;">▶ Start</button>`;
    else if (type === "progress") actions = `<button class="btn-edit-job" onclick='openForm("jobcards", ${JSON.stringify(job).replace(/'/g, "&apos;")})'>✎ Edit</button><button class="btn-complete" onclick="moveJobStatus('${job.ID}', 'Completed')">✔ Complete</button>`;
    else {
      let durationText = "Done";
      if (job["Start Date"] && job["Complete Date"]) {
        const start = new Date(job["Start Date"].replace(" ", "T")); const end = new Date(job["Complete Date"].replace(" ", "T")); const diffMs = end - start;
        if (isNaN(diffMs) || diffMs < 0) durationText = "Done";
        else {
          // days / hours / minutes, so a quick repair shows "25m" or "1h 20m" instead of "0h"
          const diffDays = Math.floor(diffMs / 86400000); const diffHrs = Math.floor((diffMs % 86400000) / 3600000); const diffMins = Math.floor((diffMs % 3600000) / 60000);
          const parts = [];
          if (diffDays > 0) parts.push(`${diffDays}d`);
          if (diffHrs > 0) parts.push(`${diffHrs}h`);
          if (diffMins > 0 && diffDays === 0) parts.push(`${diffMins}m`);      // minutes only for jobs under a day
          durationText = `⏱ ${parts.length ? parts.join(" ") : "< 1m"}`;
        }
      }
      actions = `<button class="btn-edit-job" disabled style="flex:1; background:#e0e7ff; color:#3730a3;">${durationText}</button>`;
    }

    return `
      <div class="job-card ${priorityClass}">
        <div class="job-card-head"><span class="job-card-vno">🚗 ${job["Vehicle No"]}</span><span class="job-card-type">${jobNo}</span></div>
        <div class="job-card-details">
          <div class="detail-row"><span>Req:</span> ${job["Requested By"]}</div>
          <div class="detail-row"><span>Req. date:</span> ${job["Date"] || ""}</div>
          ${job["Required By"] ? `<div class="detail-row"><span>Needed by:</span> <b>${String(job["Required By"]).split("T")[0]}</b></div>` : ""}
          ${job.Inspection ? `<div class="detail-row"><span>Inspection:</span> <b>${job.Inspection}</b></div>` : ""}
          <div class="detail-row"><span>Job type:</span> ${job["Job Type"] || "Other"}</div>
          ${job.Type && (job["Job Type"] === "Repair" || job["Job Type"] === "Service") ? `<div class="detail-row"><span>${job["Job Type"] === "Service" ? "Service type" : "Repair area"}:</span> <b>${job.Type}</b></div>` : ""}
          <div class="detail-row"><span>Description:</span> ${job.Description || "No description"}</div>
          <div class="detail-row"><span>Priority:</span> ${job.Priority || "Medium"}</div>
          ${job["Remarks"] ? `<div class="detail-row"><span>Remark:</span> ${job["Remarks"]}</div>` : ""}
          ${job["Other Details"] ? `<div class="detail-row"><span>Other:</span> ${job["Other Details"]}</div>` : ""}
          ${(type === "progress" || type === "completed") && job["Assigned To"] ? `<div class="detail-row" style="margin-top:4px; border-top:1px dashed #eee; padding-top:4px;"><span>Mechanic:</span> <b>${job["Assigned To"]}</b></div>` : ""}
          ${(type === "progress" || type === "completed") && job["Start Date"] ? `<div class="detail-row"><span>Started:</span> ${job["Start Date"]}</div>` : ""}
          ${type === "completed" && job["Complete Date"] ? `<div class="detail-row"><span>Ended:</span> ${job["Complete Date"]}</div><div class="detail-row" style="margin-top:2px;"><span>Duration:</span> <b style="color:#b45309;">⏱️ ${calculateJobDuration_(job["Start Date"], job["Complete Date"])}</b></div>` : ""}
          ${type === "completed" && job["Feedback"] ? `<div class="detail-row feedback-row" style="margin-top:4px; border-top:1px dashed #eee; padding-top:4px;"><span>Feedback:</span> <span class="feedback-text">⭐ ${job["Feedback"]}</span></div>` : ""}
        </div>
        <div class="job-card-footer">
          <div class="job-card-actions">${actions}</div>
          <button class="btn-print-job" onclick='printJobCard(${JSON.stringify(job).replace(/'/g, "&apos;")})' title="Print Job Card">🖨️</button>
        </div>
      </div>`;
  }).join("");

  const emptyMsg = filterable && allItems.length && !items.length ? "No jobs with this priority." : (isDone && allItems.length && !items.length ? "No completed jobs in this period." : "No jobs here.");
  return `<div class="kanban-col"><div class="kanban-col-head ${type}">${title}<span class="badge">${items.length}</span></div>${filterable ? kanbanPrioBar_(type, allItems) : ""}${isDone ? kanbanDoneBar_() : ""}<div class="kanban-cards-wrap">${cardsHtml || `<div class="hint" style="text-align:center; margin-top:20px;">${emptyMsg}</div>`}</div></div>`;
}

async function openStartJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("startJobNo").textContent = job.ID.startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  document.getElementById("startJobModal").classList.add("open");
  document.getElementById("submitStartJobBtn").onclick = () => submitJobStart(id);

  // Assigned Mechanic = Active mechanics (Employees → Mechanics: Automobile department)
  const sel = document.getElementById("startJobMechanic");
  sel.innerHTML = `<option value="">Loading mechanics…</option>`;
  try { if (!cache.Drivers) cache.Drivers = await Api.list("Drivers"); } catch (e) { /* list stays empty */ }
  const names = [...new Set((cache.Drivers || [])
    .filter(d => String(d.Department || "").trim() === "Automobile" && String(d.Status || "Active").trim() === "Active")
    .map(d => String(d.Name || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const current = String(job["Assigned To"] || "").trim();
  if (current && !names.includes(current)) names.unshift(current);                 // keep an already assigned name even if now inactive
  sel.innerHTML = `<option value="">Select a mechanic…</option>` + names.map(n => `<option value="${n.replace(/"/g, "&quot;")}" ${n === current ? "selected" : ""}>${n}</option>`).join("");
  if (!names.length) sel.innerHTML = `<option value="">No active mechanics found</option>`;
}

async function submitJobStart(id) {
  const mechanic = document.getElementById("startJobMechanic").value.trim();
  if (!mechanic) { alert("Please select the mechanic to start the job."); return; }
  const btn = document.getElementById("submitStartJobBtn"); const originalText = btn.textContent;
  btn.disabled = true; btn.textContent = "Starting...";
  try {
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16); 
    const payload = { ID: id, Status: "In Progress", "Assigned To": mechanic, "Start Date": now };
    await Api.update("JobCards", payload, currentUser.username);
    document.getElementById("startJobModal").classList.remove("open");
    updateJobCardIncremental_(payload);
    btn.disabled = false; btn.textContent = originalText;
  } catch (err) { alert("Failed to start job: " + err.message); btn.disabled = false; btn.textContent = originalText; }
}

function updateJobCardIncremental_(jobUpdate) {
  const idx = cache.JobCards.findIndex(j => String(j.ID) === String(jobUpdate.ID));
  if (idx !== -1) cache.JobCards[idx] = { ...cache.JobCards[idx], ...jobUpdate };
  else cache.JobCards.push(jobUpdate);
  const merged = idx !== -1 ? cache.JobCards[idx] : jobUpdate;
  const existingCard = document.querySelector(`.job-card[data-job-id="${merged.ID}"]`);
  if (!existingCard) { loadJobCardsView(); return; }

  const currentCol = existingCard.closest('.kanban-col'); const colHead = currentCol?.querySelector('.kanban-col-head');
  const currentType = colHead?.classList.contains('progress') ? 'progress' : colHead?.classList.contains('completed') ? 'completed' : 'pending';
  const targetType = (merged.Status === "Completed") ? "completed" : (merged.Status === "In Progress") ? "progress" : "pending";
  const newHtml = buildJobCardHtml_(merged, targetType);

  if (currentType === targetType) { existingCard.outerHTML = newHtml; }
  else {
    existingCard.remove();
    const targetColHead = document.querySelector(`.kanban-col-head.${targetType}`); const targetCol = targetColHead?.closest('.kanban-col');
    if (targetCol) { const wrap = targetCol.querySelector('.kanban-cards-wrap'); const hint = wrap.querySelector('.hint'); if (hint) hint.remove(); wrap.insertAdjacentHTML("afterbegin", newHtml); }
    refreshKanbanCounts_();
  }
}

function refreshKanbanCounts_() {
  document.querySelectorAll('.kanban-col').forEach(col => {
    const count = col.querySelectorAll('.job-card').length; const badge = col.querySelector('.kanban-col-head .badge'); if (badge) badge.textContent = count;
    const wrap = col.querySelector('.kanban-cards-wrap');
    if (count === 0 && !wrap.querySelector('.hint')) wrap.insertAdjacentHTML("beforeend", `<div class="hint" style="text-align:center; margin-top:20px;">No jobs here.</div>`);
  });
}

function openJobNotifModal() { renderJobNotifTable(); document.getElementById("jobNotifModal").classList.add("open"); }

function notifPriorityPill_(p) {
  const v = ["High", "Medium", "Low"].includes(p) ? p : "Medium";
  const c = { High: ["#fee2e2", "#b91c1c"], Medium: ["#fef3c7", "#b45309"], Low: ["#dcfce7", "#15803d"] }[v];
  return `<span style="display:inline-block; padding:2px 10px; border-radius:999px; font-size:12px; font-weight:700; background:${c[0]}; color:${c[1]};">${v}</span>`;
}
function renderJobNotifTable() {
  const body = document.getElementById("jobNotifBody"); const requested = (cache.JobCards || []).filter(j => j.Status === "Requested");
  if (!requested.length) { body.innerHTML = `<div class="hint" style="padding:20px; text-align:center;">No new job requests from Transport.</div>`; return; }
  body.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Vehicle</th><th>Req By</th><th>Description</th><th>Priority</th><th>Needed by</th><th>Date</th><th>Action</th></tr></thead><tbody>${requested.map(j => `<tr><td><b>${j["Vehicle No"]}</b></td><td>${j["Requested By"]}</td><td>${j["Description"]}</td><td>${notifPriorityPill_(j.Priority)}</td><td>${j["Required By"] ? String(j["Required By"]).split("T")[0] : "—"}</td><td>${j["Date"]}</td><td><button class="btn btn-primary" style="padding:4px 10px; font-size:12px;" onclick="openAcceptJobModal('${j.ID}')">Accept</button></td></tr>`).join("")}</tbody></table></div>`;
}

function openAcceptJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("acceptJobNo").textContent = job.ID.startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  document.getElementById("acceptJobOther").value = "";
  const ynGroup = document.getElementById("acceptJobInspection");
  const ynBoxes = ynGroup.querySelectorAll('input[type="checkbox"]');
  ynBoxes.forEach((b) => { b.checked = (b.value === job.Inspection); });
  ynBoxes.forEach((b) => { b.onchange = () => { if (b.checked) ynBoxes.forEach((o) => { if (o !== b) o.checked = false; }); }; });   // only one of Yes / No
  document.getElementById("acceptJobModal").classList.add("open"); document.getElementById("submitAcceptJobBtn").onclick = () => submitAcceptJob(id);
}

async function submitAcceptJob(id) {
  const btn = document.getElementById("submitAcceptJobBtn"); btn.disabled = true; btn.textContent = "Accepting...";
  const otherDetails = document.getElementById("acceptJobOther").value;
  const inspBox = document.querySelector('#acceptJobInspection input:checked');
  if (!inspBox) { alert("Please tick Yes or No for Inspection."); btn.disabled = false; btn.textContent = "Accept & Send to Pending"; return; }
  const inspection = inspBox.value;
  try {
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16);
    const payload = { ID: id, Status: "Pending", Inspection: inspection, "Other Details": otherDetails, "Accepted By": currentUser.username, "Accepted Date": now };
    await Api.update("JobCards", payload, currentUser.username);
    const idx = cache.JobCards.findIndex(j => String(j.ID) === String(id));
    if (idx !== -1) cache.JobCards[idx] = { ...cache.JobCards[idx], ...payload };
    document.getElementById("acceptJobModal").classList.remove("open");
    renderJobNotifTable(); loadJobCardsView(); updateJobNotifBadge();
    btn.disabled = false; btn.textContent = "Accept & Send to Pending";
  } catch (err) { alert("Failed to accept job: " + err.message); btn.disabled = false; btn.textContent = "Accept & Send to Pending"; }
}

function updateJobNotifBadge() {
  const badge = document.getElementById("jobNotifBadge"); if (!badge) return;
  const requestedCount = (cache.JobCards || []).filter(j => j.Status === "Requested").length;
  if (requestedCount > 0) { badge.textContent = requestedCount; badge.style.display = "block"; }
  else badge.style.display = "none";
}

async function moveJobStatus(id, newStatus) {
  if (newStatus === "In Progress") { openStartJobModal(id); return; }
  if (newStatus === "Completed") { openCompleteJobModal(id); return; }
  try { const payload = { ID: id, Status: newStatus }; await Api.update("JobCards", payload, currentUser.username); updateJobCardIncremental_(payload); }
  catch (err) { alert("Failed to update status: " + err.message); }
}

// ---- Complete Job: "Used Materials" table (S/No, Material, Qty, Unit price, Total cost) ----
let completeMatSaved_ = 0;   // rows already written to the Materials sheet (so a retry does not duplicate them)

function matAddRow_(v) {
  const body = document.getElementById("matBody"); if (!body) return;
  v = v || {};
  const tr = document.createElement("tr");
  tr.innerHTML = `<td class="mat-sno"></td>
    <td><input type="text" class="mat-name" placeholder="e.g. Brake pad" value="${String(v.material || "").replace(/"/g, "&quot;")}"></td>
    <td><input type="number" class="mat-qty" min="0" step="any" placeholder="0" value="${v.qty ?? ""}"></td>
    <td><input type="number" class="mat-price" min="0" step="any" placeholder="0.00" value="${v.price ?? ""}"></td>
    <td class="mat-total">0.00</td>
    <td><button type="button" class="mat-del" title="Remove this row">✕</button></td>`;
  tr.querySelector(".mat-qty").addEventListener("input", matRecalc_);
  tr.querySelector(".mat-price").addEventListener("input", matRecalc_);
  tr.querySelector(".mat-del").addEventListener("click", () => { if (body.children.length > 1) { tr.remove(); matRecalc_(); } else { tr.querySelectorAll("input").forEach(i => { i.value = ""; }); matRecalc_(); } });
  body.appendChild(tr);
  matRecalc_();
}
function matRecalc_() {
  const body = document.getElementById("matBody"); if (!body) return;
  let grand = 0;
  Array.from(body.children).forEach((tr, i) => {
    tr.querySelector(".mat-sno").textContent = i + 1;
    const q = Number(tr.querySelector(".mat-qty").value) || 0, p = Number(tr.querySelector(".mat-price").value) || 0;
    const t = q * p; grand += t;
    tr.querySelector(".mat-total").textContent = t.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    tr.querySelector(".mat-del").style.visibility = body.children.length > 1 ? "visible" : "hidden";
  });
  const g = document.getElementById("matGrand"); if (g) g.textContent = grand.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function matCollect_() {
  const rows = []; let problem = "";
  Array.from(document.getElementById("matBody").children).forEach((tr, i) => {
    const material = tr.querySelector(".mat-name").value.trim();
    const qtyRaw = tr.querySelector(".mat-qty").value, priceRaw = tr.querySelector(".mat-price").value;
    if (!material && qtyRaw === "" && priceRaw === "") return;                       // empty row → skipped
    if (!material) { problem = `Row ${i + 1}: please enter the material name.`; return; }
    const qty = Number(qtyRaw), price = Number(priceRaw);
    if (!(qty > 0)) { problem = `Row ${i + 1}: please enter the quantity.`; return; }
    if (priceRaw === "" || isNaN(price) || price < 0) { problem = `Row ${i + 1}: please enter the unit price.`; return; }
    rows.push({ material, qty, price, total: Math.round(qty * price * 100) / 100 });
  });
  return { rows, problem };
}

function openCompleteJobModal(id) {
  const job = cache.JobCards.find(j => String(j.ID) === String(id)); if (!job) return;
  document.getElementById("completeJobNo").textContent = job.ID;
  document.getElementById("completeJobRemarks").value = ""; document.getElementById("completeJobFeedback").value = "";
  completeMatSaved_ = 0;
  document.getElementById("matBody").innerHTML = ""; matAddRow_();                    // one empty row to start with
  document.getElementById("matAddBtn").onclick = () => { matAddRow_(); const last = document.getElementById("matBody").lastElementChild; last?.querySelector(".mat-name")?.focus(); };
  document.getElementById("completeJobModal").classList.add("open");
  document.getElementById("submitCompleteJobBtn").onclick = () => submitJobCompletion(id);
}

// Completed job → Service Records (Job Type = Service) or Repair Records (Job Type = Repair)
async function createServiceRepairRecord_(job, jobNo, cost, remarks, dateStr) {
  const type = String(job["Job Type"] || "").trim();
  const user = (currentUser && currentUser.username) || "";
  if (type === "Service") {
    const rec = { JobCardNo: jobNo, VehicleID: job["Vehicle No"], ServiceType: job.Type || "", Date: dateStr, Cost: cost };
    const res = await Api.add("Maintenance", rec, user);
    if (cache.Maintenance) cache.Maintenance.push({ ID: res.id, ...rec });
    return "service";
  }
  if (type === "Repair") {
    const rec = { JobCardNo: jobNo, VehicleID: job["Vehicle No"], Date: dateStr, RepairArea: job.Type || "", Repair: job.Description || "", Cost: cost, Remarks: remarks || "" };
    const res = await Api.add("Repair", rec, user);
    if (cache.Repair) cache.Repair.push({ ID: res.id, ...rec });
    return "repair";
  }
  return "";   // Inspection / Other → nothing to record
}

async function submitJobCompletion(id) {
  const remarks = document.getElementById("completeJobRemarks").value; const feedback = document.getElementById("completeJobFeedback").value;
  const { rows, problem } = matCollect_();
  if (problem) { alert(problem); return; }
  const btn = document.getElementById("submitCompleteJobBtn"); const label = btn.textContent;
  btn.disabled = true; btn.textContent = "Saving…";
  try {
    const job = cache.JobCards.find(j => String(j.ID) === String(id)) || {};
    const jobNo = String(id).startsWith("AMJ-") ? String(id) : `AMJ-${String(id).padStart(6, "0")}`;
    // 1) materials → "Materials" sheet (one row per material)
    for (let i = completeMatSaved_; i < rows.length; i++) {
      const r = rows[i];
      await Api.add("Materials", { "S/No": i + 1, "Job No": jobNo, "Material": r.material, "Qty": r.qty, "Unit price": r.price, "Total cost": r.total }, currentUser.username);
      completeMatSaved_ = i + 1;
    }
    // 2) complete the job; Final Cost = sum of the materials (keeps the job report totals working)
    const grand = Math.round(rows.reduce((s, r) => s + r.total, 0) * 100) / 100;
    const tz = "Asia/Colombo"; const now = new Date().toLocaleString("sv-SE", { timeZone: tz }).replace("T", " ").slice(0, 16);
    const payload = { ID: id, Status: "Completed", "Complete Date": now, "Final Cost": grand, "Remarks": remarks, "Feedback": feedback };
    await Api.update("JobCards", payload, currentUser.username);

    // a completed Service / Repair job is also written to the Service / Repair records (Service & Maintenance tab)
    let recordNote = "";
    try { recordNote = await createServiceRepairRecord_(job, jobNo, grand, remarks, now.slice(0, 10)); }
    catch (recErr) { recordNote = `The job is completed, but its Service / Repair record could not be saved: ${recErr.message}`; }

    document.getElementById("completeJobModal").classList.remove("open"); loadJobCardsView();
    if (recordNote && recordNote.startsWith("The job is completed")) alert("⚠️ " + recordNote);
  } catch (err) {
    alert("Failed to complete job: " + err.message + (completeMatSaved_ ? `\n\n${completeMatSaved_} material row(s) were already saved. Press the button again to continue.` : "\n\nCheck that the Google Sheet tab \"Materials\" exists with the correct headers."));
  } finally { btn.disabled = false; btn.textContent = label; }
}
async function printJobCard(job) {
  const jobNo = String(job.ID).startsWith("AMJ-") ? job.ID : `AMJ-${String(job.ID).padStart(6, '0')}`;
  const printWindow = window.open('', '_blank');           // opened first, so the browser does not block it
  if (!printWindow) { alert("Please allow pop-ups for this site to print the job card."); return; }
  printWindow.document.write(`<p style="font-family:Arial,sans-serif; padding:30px; color:#555;">Preparing job card…</p>`);

  // Completed jobs: materials used (from the "Materials" sheet)
  let materials = [];
  if (job.Status === "Completed") {
    try { cache.Materials = await Api.list("Materials"); } catch (e) { /* sheet missing → print without materials */ }
    materials = (cache.Materials || []).filter(m => String(m["Job No"] || "").trim() === jobNo)
      .sort((a, b) => (Number(a["S/No"]) || 0) - (Number(b["S/No"]) || 0));
  }
  const esc = (t) => String(t === undefined || t === null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = (n) => (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const matTotal = materials.reduce((s, m) => s + (Number(m["Total cost"]) || 0), 0);
  const materialsHtml = materials.length ? `
      <div class="mat-block"><h3>Materials Used</h3>
        <table class="mat"><thead><tr><th style="width:50px;">S/No</th><th>Material</th><th style="width:70px;">Qty</th><th style="width:110px;">Unit price (Rs.)</th><th style="width:120px;">Total cost (Rs.)</th></tr></thead>
        <tbody>${materials.map((m, i) => `<tr><td style="text-align:center;">${m["S/No"] || i + 1}</td><td>${esc(m["Material"])}</td><td style="text-align:right;">${esc(m["Qty"])}</td><td style="text-align:right;">${money(m["Unit price"])}</td><td style="text-align:right;">${money(m["Total cost"])}</td></tr>`).join("")}
        <tr class="tot"><td colspan="4" style="text-align:right;">Total</td><td style="text-align:right;">${money(matTotal)}</td></tr></tbody></table></div>` : "";

  const fmtDT = (v) => String(v || "").replace("T", " ").slice(0, 16);
  const workItems = [
    job["Assigned To"] ? ["Mechanic", esc(job["Assigned To"])] : null,
    job["Start Date"] ? ["Started", esc(fmtDT(job["Start Date"]))] : null,
    job.Status === "Completed" && job["Complete Date"] ? ["Completed", esc(fmtDT(job["Complete Date"]))] : null
  ].filter(Boolean);
  const workHtml = workItems.length ? `<div class="work-strip">${workItems.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>` : "";

  const remarksHtml = job["Remarks"] ? `<div class="desc-box"><h3>Remarks</h3><p>${job["Remarks"]}</p></div>` : "";
  const feedbackHtml = job["Feedback"] ? `<div class="desc-box fb"><h3>Mechanic Feedback</h3><p>⭐ ${job["Feedback"]}</p></div>` : "";
  const remarksRow = (remarksHtml || feedbackHtml) ? `<div class="two-col"><div class="col-remarks">${remarksHtml}</div><div class="col-feedback">${feedbackHtml}</div></div>` : "";

  const printContent = `<html><head><title>Job Card - ${jobNo}</title><style>body { font-family: Arial, sans-serif; padding: 40px; color: #333; } .header { text-align: center; border-bottom: 2px solid #00245E; padding-bottom: 20px; margin-bottom: 20px; } .header h1 { margin: 0; color: #00245E; font-size: 24px; } .header p { margin: 5px 0 0; font-size: 14px; color: #666; } .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 30px; } .info-item { font-size: 14px; } .info-item b { display: inline-block; width: 120px; color: #555; } .desc-box { border: 1px solid #ddd; padding: 15px; border-radius: 8px; min-height: 100px; } .desc-box h3 { margin: 0 0 10px 0; font-size: 14px; color: #00245E; border-bottom: 1px solid #eee; padding-bottom: 5px; } .desc-box p { margin: 0; font-size: 14px; } .desc-box.fb { border-color: #fbbf24; background-color: #fffbeb; } .desc-box.fb h3 { color: #d97706; } .work-strip { display: flex; gap: 10px; margin-top: 15px; } .work-strip > div { flex: 1; border: 1px solid #ddd; border-radius: 8px; padding: 8px 12px; background: #f9fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; } .work-strip span { display: block; font-size: 10.5px; color: #6b7686; text-transform: uppercase; letter-spacing: .05em; font-weight: 700; } .work-strip b { font-size: 14px; color: #1b2430; } .mat-block { margin-top: 15px; } .mat-block h3 { margin: 0 0 8px; font-size: 14px; color: #00245E; } table.mat { width: 100%; border-collapse: collapse; font-size: 13px; } table.mat th { background: #00245E; color: #fff; padding: 7px 8px; text-align: left; border: 1px solid #00245E; -webkit-print-color-adjust: exact; print-color-adjust: exact; } table.mat td { padding: 6px 8px; border: 1px solid #ddd; } table.mat tr.tot td { font-weight: bold; background: #f4f7fb; -webkit-print-color-adjust: exact; print-color-adjust: exact; } .two-col { display: flex; gap: 15px; align-items: flex-start; margin-top: 15px; } .col-remarks { flex: 1; min-width: 0; } .col-feedback { flex: 0 0 25%; max-width: 25%; } .col-remarks .desc-box, .col-feedback .desc-box { min-height: 70px; } .signatures { display: flex; justify-content: space-between; margin-top: 60px; } .sig-line { border-top: 1px solid #333; width: 200px; text-align: center; padding-top: 5px; font-size: 12px; }</style></head>
    <body><div class="header"><h1>Imo Chicken & Agro (Pvt) Ltd</h1><p>Automobile Department - Job Card</p></div>
      <div class="info-grid"><div class="info-item"><b>Job No:</b> ${jobNo}</div><div class="info-item"><b>Date:</b> ${job.Date || ""}</div><div class="info-item"><b>Vehicle No:</b> ${job["Vehicle No"]}</div><div class="info-item"><b>Job Type:</b> ${job["Job Type"] || ""}</div>${job.Type && (job["Job Type"] === "Repair" || job["Job Type"] === "Service") ? `<div class="info-item"><b>${job["Job Type"] === "Service" ? "Service Type" : "Repair Area"}:</b> ${job.Type}</div>` : ""}<div class="info-item"><b>Requested By:</b> ${job["Requested By"]}</div><div class="info-item"><b>Priority:</b> ${job.Priority || ""}</div>${job.Inspection ? `<div class="info-item"><b>Inspection:</b> ${job.Inspection}</div>` : ""}${job["Required By"] ? `<div class="info-item"><b>Needed By:</b> ${String(job["Required By"]).split("T")[0]}</div>` : ""}</div>
      <div class="desc-box"><h3>Description / Issue</h3><p>${job.Description || "No description provided."}</p></div>
      ${job["Other Details"] ? `<div class="desc-box" style="margin-top: 15px;"><h3>Other repairs / issues after inspection</h3><p>${job["Other Details"]}</p></div>` : ""}
      ${workHtml}
      ${materialsHtml}
      ${remarksRow}
      <div class="signatures"><div class="sig-line">Transport Officer</div><div class="sig-line">Automobile Head</div><div class="sig-line">Mechanic</div></div>
    </body></html>`;
  printWindow.document.open(); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
  setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
}


async function openAttReportModal() {
  reportPreviewReset_("attReportModal");
  const empSelect = document.getElementById("attRepEmployee"); empSelect.innerHTML = `<option value="All">All Employees</option>`;
  try {
    const today = new Date().toISOString().split("T")[0]; document.getElementById("attRepFromDate").value = today; document.getElementById("attRepToDate").value = today; document.getElementById("attRepStatus").value = "All";
    const attendance = cache.Attendance || (await Api.list("Attendance")); cache.Attendance = attendance;
    // only the employees of the department that is open (Transport tab → Transport staff, Automobile tab → Automobile staff)
    const deptNow = String(attendanceDept_).trim();
    const fromRecords = attendance.filter(a => String(a.Department || "").trim() === deptNow).map(a => a["Employee Name"]);
    const fromStaff = (cache.Drivers || []).filter(d => String(d.Department || "").trim() === deptNow).map(d => d.Name);
    const uniqueEmployees = [...new Set([...fromRecords, ...fromStaff].filter(Boolean))].sort();
    empSelect.innerHTML += uniqueEmployees.map(e => `<option value="${e}">${e}</option>`).join("");
    document.getElementById("attReportModal").classList.add("open");
  } catch (err) { alert("Failed to load attendance data: " + err.message); }
}

function generateAttendanceReport_(format) {
  const fromDate = document.getElementById("attRepFromDate").value; const toDate = document.getElementById("attRepToDate").value;
  const statusFilter = document.getElementById("attRepStatus").value; const empFilter = document.getElementById("attRepEmployee").value;
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }

  const records = (cache.Attendance || []).filter(a => { const d = String(a.Date) || ""; const dMatch = d >= fromDate && d <= toDate; const sMatch = statusFilter === "All" || a.Status === statusFilter; const eMatch = empFilter === "All" || a["Employee Name"] === empFilter; const deptMatch = String(a.Department || "").trim() === String(attendanceDept_).trim(); return dMatch && sMatch && eMatch && deptMatch; }).sort((a, b) => { if (a.Date !== b.Date) return String(a.Date).localeCompare(String(b.Date)); return String(a["Employee Name"]).localeCompare(String(b["Employee Name"])); });
  if (!records.length) { if (format === "preview") { reportPreviewEmpty_("attReportModal", "No attendance records found for the selected filters."); return; } alert("No attendance records found for the selected filters."); return; }

  const headers = ["S/No", "Date", "Employee Name", "Department", "Status", "In Time", "Out Time"];
  let tableRows = "";
  records.forEach((r, i) => { const cols = [i + 1, r.Date || "-", r["Employee Name"] || "-", r.Department || "-", r.Status || "-", r["In Time"] || "-", r["Out Time"] || "-"]; tableRows += `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`; });

  if (format === "preview") {
    showReportPreview_("attReportModal", {
      title: `${attendanceDept_} Department Attendance Report`,
      meta: `${fromDate} to ${toDate} · ${records.length} record${records.length === 1 ? "" : "s"}`,
      headers, tableRows,
      onExcel: () => generateAttendanceReport_("excel"), onPdf: () => generateAttendanceReport_("pdf")
    });
    return;
  }
  if (format === "pdf") {
    const printContent = `<html><head><title>${attendanceDept_} Attendance Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>${attendanceDept_} Department Attendance Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter} | Employee: ${empFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const printWindow = window.open('', '_blank'); printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  } else if (format === "excel") {
    const excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>${attendanceDept_} Department Attendance Report</h2><p>From ${fromDate} To ${toDate} | Status: ${statusFilter} | Employee: ${empFilter}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${attendanceDept_}_Attendance_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}

// ===================================================================
// 25. ATTENDANCE QUICK MARKING
// ===================================================================
async function loadAttendanceView() {
  const grid = document.getElementById("attendanceGrid"); const datePicker = document.getElementById("attendanceDate");
  if (!grid || !datePicker) return;
  datePicker.value = attendanceDate_;

  datePicker.addEventListener("change", (e) => { attendanceDate_ = e.target.value; renderAttendanceGrid(); });
  document.getElementById("prevDateBtn")?.addEventListener("click", () => { const d = new Date(attendanceDate_); d.setDate(d.getDate() - 1); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); attendanceDate_ = `${y}-${m}-${day}`; datePicker.value = attendanceDate_; renderAttendanceGrid(); });
  document.getElementById("nextDateBtn")?.addEventListener("click", () => { const d = new Date(attendanceDate_); d.setDate(d.getDate() + 1); const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); attendanceDate_ = `${y}-${m}-${day}`; datePicker.value = attendanceDate_; renderAttendanceGrid(); });

  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase());
  const hasFull = allowed.length === 0 || allowed.includes("attendance");
  const allowedDepts = [];
  if (hasFull) { allowedDepts.push("transport", "automobile"); }
  else { if (allowed.includes("attendance_transport")) allowedDepts.push("transport"); if (allowed.includes("attendance_automobile")) allowedDepts.push("automobile"); }

  if (allowedDepts.length === 0) { grid.innerHTML = `<div class="hint" style="color:red; text-align:center; margin-top:20px;">You do not have permission to view Attendance.</div>`; return; }

  const tabBtns = document.querySelectorAll("#attendanceDeptTabs .dash-tab-btn"); let isDefaultSet = false;
  tabBtns.forEach(btn => {
    const deptKey = btn.dataset.dept.toLowerCase(); const hasAccess = allowedDepts.includes(deptKey);
    if (hasAccess) {
      btn.style.display = "inline-block";
      if (!isDefaultSet) { if (!allowedDepts.includes(attendanceDept_.toLowerCase())) attendanceDept_ = btn.dataset.dept; tabBtns.forEach(b => b.classList.remove("active")); btn.classList.add("active"); isDefaultSet = true; }
    } else btn.style.display = "none";
    btn.addEventListener("click", () => { tabBtns.forEach(b => b.classList.remove("active")); btn.classList.add("active"); attendanceDept_ = btn.dataset.dept; const reportTitle = document.getElementById("attReportTitle"); if (reportTitle) reportTitle.textContent = `📊 ${attendanceDept_} Dept Report:`; renderAttendanceGrid(); });
  });

  grid.innerHTML = `<div class="hint">Loading attendance data...</div>`;
  try {
    const [drivers, attendance] = await Promise.all([cache.Drivers || Api.list("Drivers"), Api.list("Attendance")]);
    cache.Drivers = drivers; cache.Attendance = attendance; renderAttendanceGrid();
  } catch (err) { grid.innerHTML = `<div class="hint" style="color:red;">Failed to load attendance: ${err.message}</div>`; }
}

function renderAttendanceGrid() {
  const grid = document.getElementById("attendanceGrid"); const bulkSaveBtn = document.getElementById("bulkSaveBtn"); if (!grid) return;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  const isLocked = attendanceDate_ < limitDateStr;
  let employees = (cache.Drivers || []).filter(d => { const dept = String(d.Department || "").trim(); const status = String(d.Status || "Active").trim(); return dept === attendanceDept_ && status === "Active"; });
  const todaysAtt = (cache.Attendance || []).filter(a => String(a.Date) === attendanceDate_ && a.Department === attendanceDept_);

  if (!employees.length) { grid.innerHTML = `<div class="hint" style="text-align:center; margin-top:20px;">No active employees found in ${attendanceDept_} Department.</div>`; if (bulkSaveBtn) bulkSaveBtn.style.display = "none"; return; }
  if (bulkSaveBtn) bulkSaveBtn.style.display = isLocked ? "none" : "block"; 

  let lockBanner = "";
  if (isLocked) { lockBanner = `<div style="grid-column: 1 / -1; background: #fee2e2; color: #b91c1c; padding: 12px; border-radius: 8px; font-size: 13px; font-weight: bold; margin-bottom: 10px; border: 1px solid #fca5a5; text-align: center;">🔒 Editing is locked. You can only edit attendance for today and yesterday.</div>`; }

  grid.innerHTML = lockBanner + employees.map(emp => {
    const empName = emp.Name; const record = todaysAtt.find(a => String(a["Employee Name"]) === String(empName));
    const status = record ? record.Status : "Present";
    const cleanTime = (timeStr, defaultVal) => { if (!timeStr) return defaultVal; let t = String(timeStr); if (t.includes("1899")) return defaultVal; if (t.includes(":") && t.length > 5) return t.substring(0, 5); return t; };
    const inTime = record ? cleanTime(record["In Time"], "08:00") : "08:00"; const outTime = record ? cleanTime(record["Out Time"], "17:00") : "17:00"; const recId = record ? record.ID : "";
    const statuses = ["Present", "Absent", "Half Day", "Leave"]; const disabledAttr = isLocked ? "disabled" : ""; const disabledStyle = isLocked ? "opacity: 0.6; cursor: not-allowed;" : "";

    return `
      <div class="att-card" data-name="${empName}" data-id="${recId}" style="${disabledStyle}">
        <div class="att-header"><span class="att-emp-name">👤 ${empName}</span><span class="att-emp-dept">${emp.Department || "N/A"}</span></div>
        <div class="att-buttons">${statuses.map(s => `<button class="att-btn ${status === s ? 'active' : ''}" data-status="${s}" ${disabledAttr} onclick="markAttendance(this, '${empName}', '${s}')">${s}</button>`).join("")}</div>
        <div class="att-times"><label>In Time<input type="time" value="${inTime}" ${disabledAttr} onchange="updateAttTime(this, '${empName}', 'In Time', this.value)"></label><label>Out Time<input type="time" value="${outTime}" ${disabledAttr} onchange="updateAttTime(this, '${empName}', 'Out Time', this.value)"></label></div>
      </div>`;
  }).join("");
}

async function saveAllDefaults_() {
  const btn = document.getElementById("bulkSaveBtn"); if (!btn) return;
  const originalText = btn.textContent; btn.disabled = true; btn.textContent = "Saving all..."; btn.style.opacity = "0.7";
  let savedCount = 0; const cards = document.querySelectorAll(".att-card");

  for (let card of cards) {
    const recId = card.dataset.id; const empName = card.dataset.name;
    if (!recId) {
      try {
        const payload = { Date: attendanceDate_, Department: attendanceDept_, "Employee Name": empName, Status: "Present", "In Time": "08:00", "Out Time": "17:00" };
        const res = await Api.add("Attendance", payload, currentUser.username);
        payload.ID = res.id; if (!cache.Attendance) cache.Attendance = []; cache.Attendance.push(payload); card.dataset.id = res.id; savedCount++;
      } catch (err) { console.error("Failed to save default for " + empName, err); }
    }
  }
  btn.disabled = false; btn.textContent = originalText; btn.style.opacity = "1";
  if (savedCount > 0) alert(`✅ Saved ${savedCount} default attendance records!`); else alert("All employees already have records for this date.");
}

async function markAttendance(btn, empName, newStatus) {
  const card = btn.closest(".att-card"); const recId = card.dataset.id;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  if (attendanceDate_ < limitDateStr) { alert("🔒 This date is locked. You cannot edit attendance older than 2 days."); return; }
  
  card.querySelectorAll(".att-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active");
  try {
    if (recId) {
      const payload = { ID: recId, Status: newStatus }; await Api.update("Attendance", payload, currentUser.username);
      const idx = cache.Attendance.findIndex(a => String(a.ID) === String(recId)); if (idx !== -1) cache.Attendance[idx].Status = newStatus;
    } else {
      const payload = { Date: attendanceDate_, Department: attendanceDept_, "Employee Name": empName, Status: newStatus, "In Time": "", "Out Time": "" };
      const res = await Api.add("Attendance", payload, currentUser.username);
      payload.ID = res.id; cache.Attendance.push(payload); card.dataset.id = res.id;
    }
  } catch (err) { alert("Failed to mark attendance: " + err.message); renderAttendanceGrid(); }
}

async function updateAttTime(input, empName, field, value) {
  const card = input.closest(".att-card"); const recId = card.dataset.id;
  const today = new Date(); const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2); const limitDateStr = twoDaysAgo.toLocaleDateString('en-CA');
  if (attendanceDate_ < limitDateStr) { alert("🔒 This date is locked. You cannot edit attendance older than 2 days."); return; }
  if (!recId) { alert("Please mark attendance status first before adding time."); input.value = ""; return; }

  try {
    const payload = { ID: recId, [field]: value }; await Api.update("Attendance", payload, currentUser.username);
    const idx = cache.Attendance.findIndex(a => String(a.ID) === String(recId)); if (idx !== -1) cache.Attendance[idx][field] = value;
  } catch (err) { alert("Failed to update time: " + err.message); }
}

function applySubTabPermissions_(containerId, mainKey, subTabs) {
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase()); const hasFullAccess = allowed.length === 0 || allowed.includes(mainKey.toLowerCase());
  const buttons = document.querySelectorAll(`#${containerId} .subtab-btn`); let firstAllowedBtn = null;
  buttons.forEach(btn => { const subKey = btn.dataset.submodule.toLowerCase(); const hasAccess = hasFullAccess || allowed.includes(subKey); if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowedBtn) firstAllowedBtn = btn; } else btn.style.display = "none"; });
  if (firstAllowedBtn && !document.querySelector(`#${containerId} .subtab-btn.active`)) firstAllowedBtn.click();
}

function renderEmployeesGroup() {
  const subtabs = document.querySelectorAll("#employeeSubtabs .subtab-btn");
  const allowed = (currentUser?.allowedTabs || []).map(t => t.toLowerCase()); const hasFull = allowed.length === 0 || allowed.includes("employees");
  let firstAllowed = null;

  subtabs.forEach((btn) => {
    const subKey = btn.dataset.submodule.toLowerCase(); const hasAccess = hasFull || allowed.includes(subKey);
    if (hasAccess) { btn.style.display = "inline-block"; if (!firstAllowed) firstAllowed = btn; } else btn.style.display = "none";
    btn.onclick = () => {
      subtabs.forEach((b) => b.classList.toggle("active", b === btn));
      const moduleKey = btn.dataset.submodule === "drivers" ? "drivers" : "mechanics";
      const mainTitle = document.querySelector("#view-employees .view-head h1"); if (mainTitle) mainTitle.textContent = moduleKey === "drivers" ? "Employee Master (Drivers)" : "Employee Master (Mechanics)";
      renderModule(moduleKey, "employeeContent");
    };
  });

  if (!firstAllowed) { document.getElementById("employeeContent").innerHTML = `<p class="hint">No permission to view Employees.</p>`; return; }
  const activeBtn = document.querySelector("#employeeSubtabs .subtab-btn.active");
  if (!activeBtn || activeBtn.style.display === "none") firstAllowed.click(); else activeBtn.click();
}

function navigateToExpiringItem(type, vehicleNo) {
  showView("licenseInsurance");
  const subtabs = document.querySelectorAll("#licenseInsuranceSubtabs .subtab-btn");
  subtabs.forEach(btn => btn.classList.toggle("active", btn.dataset.submodule === type));
  pendingHighlightVehicle_ = vehicleNo;
  delete cache[type];
  const contentDiv = document.getElementById("licenseInsuranceContent"); if (contentDiv) contentDiv.dataset.renderedKey = "";
  renderModule(type, "licenseInsuranceContent");
}

function calculateJobDuration_(startStr, endStr) {
  if (!startStr || !endStr) return "N/A";
  const start = new Date(startStr.replace(" ", "T")); const end = new Date(endStr.replace(" ", "T")); const diffMs = end - start;
  if (diffMs < 0) return "Invalid dates"; if (diffMs === 0) return "0 mins";
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)); const diffHrs = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)); const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  let result = []; if (diffDays > 0) result.push(`${diffDays} day${diffDays > 1 ? 's' : ''}`); if (diffHrs > 0) result.push(`${diffHrs} hr${diffHrs > 1 ? 's' : ''}`); if (diffMins > 0) result.push(`${diffMins} min${diffMins > 1 ? 's' : ''}`);
  return result.length > 0 ? result.join(" ") : "0 mins";
}

function openColumnFilter(event, tableKey, colKey, type) {
  event.stopPropagation(); currentFilterCol_ = { tableKey, colKey, type };
  const popup = document.getElementById("filterPopup"); const content = document.getElementById("filterPopupContent"); const rect = event.target.getBoundingClientRect();
  const allRows = cache[MODULES[tableKey].sheet] || []; const uniqueValues = [...new Set(allRows.map(r => String(r[colKey] || "").trim()).filter(v => v !== ""))];

  uniqueValues.sort((a, b) => {
    const isNumA = !isNaN(Number(a)) && String(a).trim() !== ""; const isNumB = !isNaN(Number(b)) && String(b).trim() !== "";
    if (type === 'number' || (isNumA && isNumB)) return Number(a) - Number(b);
    if (type === 'date') return String(a).localeCompare(String(b));
    return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
  });

  const filterKey = `${tableKey}_${colKey}`; let currentSelections = activeColumnFilters_[filterKey] || [];
  if (!Array.isArray(currentSelections)) currentSelections = [currentSelections];

  let checkboxesHtml = "";
  if (uniqueValues.length > 0) { checkboxesHtml = uniqueValues.map(val => `<label class="filter-checkbox-item"><input type="checkbox" value="${val}" ${currentSelections.includes(val) ? "checked" : ""}><span>${val}</span></label>`).join(""); }
  else checkboxesHtml = `<p class="hint" style="text-align:center;">No data available</p>`;

  content.innerHTML = `
    <label style="font-size:12px; font-weight:bold; margin-bottom:8px; display:block; color:var(--navy);">Filter ${MODULES[tableKey].fields.find(f=>f.key===colKey)?.label || colKey}</label>
    <div style="display:flex; gap:8px; margin-bottom:8px;"><button type="button" class="btn" style="padding:2px 8px; font-size:10px; background:#eef1f7; color:#333;" onclick="toggleAllCheckboxes(true)">Select All</button><button type="button" class="btn" style="padding:2px 8px; font-size:10px; background:#eef1f7; color:#333;" onclick="toggleAllCheckboxes(false)">Clear All</button></div>
    <input type="text" id="filterSearchInput" class="filter-search-input" placeholder="Search list..." oninput="filterCheckboxList_(this.value)">
    <div class="filter-checkbox-list">${checkboxesHtml}</div>`;
  popup.style.display = "block"; popup.style.left = rect.left + "px"; popup.style.top = (rect.bottom + window.scrollY + 5) + "px";
}

function toggleAllCheckboxes(checked) { document.querySelectorAll(".filter-checkbox-list input[type='checkbox']").forEach(cb => cb.checked = checked); }

function filterCheckboxList_(searchTerm) {
  const term = searchTerm.toLowerCase().trim(); const items = document.querySelectorAll(".filter-checkbox-item");
  items.forEach(item => { const text = item.querySelector("span").textContent.toLowerCase(); if (text.includes(term)) item.style.display = "flex"; else item.style.display = "none"; });
}

document.addEventListener("click", (e) => { const popup = document.getElementById("filterPopup"); if (popup && !popup.contains(e.target)) popup.style.display = "none"; });

function applyColumnFilter() {
  if (!currentFilterCol_) return;
  const checkboxes = document.querySelectorAll(".filter-checkbox-list input[type='checkbox']"); const selectedVals = Array.from(checkboxes).filter(cb => cb.checked).map(cb => cb.value);
  const filterKey = `${currentFilterCol_.tableKey}_${currentFilterCol_.colKey}`;
  if (selectedVals.length > 0) activeColumnFilters_[filterKey] = selectedVals; else delete activeColumnFilters_[filterKey];
  document.getElementById("filterPopup").style.display = "none";
  const searchInput = document.getElementById(`search-${currentFilterCol_.tableKey}`); paintRows(currentFilterCol_.tableKey, searchInput ? searchInput.value : "");
}

function clearColumnFilter() { toggleAllCheckboxes(false); applyColumnFilter(); }

document.addEventListener("DOMContentLoaded", () => {
  const tooltip = document.getElementById("sidebar-tooltip"); if (!tooltip) return;
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("mouseenter", (e) => {
      const isCollapsed = document.getElementById("sidebar").classList.contains("collapsed"); if (!isCollapsed) return;
      const tooltipText = item.getAttribute("data-tooltip"); if (!tooltipText) return;
      tooltip.textContent = tooltipText;
      const rect = item.getBoundingClientRect(); tooltip.style.left = (rect.right + 15) + "px"; tooltip.style.top = (rect.top + rect.height / 2) + "px"; tooltip.style.opacity = "1";
    });
    item.addEventListener("mouseleave", () => tooltip.style.opacity = "0");
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const themeToggleBtn = document.getElementById("themeToggleBtn"); if (!themeToggleBtn) return;
  const savedTheme = localStorage.getItem("vms_theme");
  if (savedTheme === "dark") { document.documentElement.setAttribute("data-theme", "dark"); themeToggleBtn.textContent = "☀️"; }
  else { document.documentElement.removeAttribute("data-theme"); themeToggleBtn.textContent = "🌙"; }

  themeToggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) { document.documentElement.removeAttribute("data-theme"); localStorage.setItem("vms_theme", "light"); themeToggleBtn.textContent = "🌙"; }
    else { document.documentElement.setAttribute("data-theme", "dark"); localStorage.setItem("vms_theme", "dark"); themeToggleBtn.textContent = "☀️"; }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("downloadJobExcelBtn")?.addEventListener("click", () => generateJobReport_("excel"));
  document.getElementById("downloadJobPdfBtn")?.addEventListener("click", () => generateJobReport_("pdf"));
  document.getElementById("downloadAttExcelBtn")?.addEventListener("click", () => generateAttendanceReport_("excel"));
  document.getElementById("downloadAttPdfBtn")?.addEventListener("click", () => generateAttendanceReport_("pdf"));
});