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
      { key: "Odometer", label: "Odometer (km)", type: "number" },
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
  Tyre: {
    sheet: "Tyre",
    title: "Tyre Management",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "JobCardNo", label: "Job Card No", type: "text" },
      { key: "VehicleID", label: "Vehicle No", type: "text" },
      { key: "Date", label: "Date", type: "date" },
      { key: "Position", label: "Tyre Position", type: "select", options: ["-", "Front Left", "Front Right", "Rear Left", "Rear Right", "Spare"] },
      { key: "Brand", label: "Tyre Brand", type: "text" },
      { key: "Size", label: "Tyre Size", type: "text" },
      { key: "Quantity", label: "Quantity", type: "number" },
      { key: "Cost", label: "Cost (Rs.LKR)", type: "number" },
      { key: "Odometer", label: "Odometer", type: "number" },
    ],
  },
  Battery: {
    sheet: "Battery",
    title: "Battery Management",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "JobCardNo", label: "Job Card No", type: "text" },
      { key: "VehicleID", label: "Vehicle No", type: "text" },
      { key: "Date", label: "Date", type: "date" },
      { key: "Brand", label: "Battery Brand", type: "text" },
      { key: "Model", label: "Battery Model / Capacity", type: "text" },
      { key: "Quantity", label: "Quantity", type: "number" },
      { key: "Cost", label: "Cost (Rs.LKR)", type: "number" },
      { key: "Odometer", label: "Odometer", type: "number" },
    ],
  },
  iou: {
    sheet: "IOU 1",
    title: "IOU Recorder",
    singular: "New Record",
    idField: "ID",
    fields: [
      { key: "ID", label: "ID", auto: true },
      { key: "Date", label: "Date", type: "date", required: true },
      { key: "IOU No", label: "IOU No", type: "text", required: true },
      { key: "Description", label: "Description", type: "text" },
      { key: "IOU Amount", label: "IOU Amount", type: "number", required: true },
      { key: "TotalBill", label: "Total Bill Amount", type: "iou_total", auto: true },
      { key: "Balance", label: "Balance Amount", type: "iou_balance", auto: true },
      { key: "View", label: "Add Bill", type: "iou_view", auto: true },
      { key: "Status", label: "Status", type: "text", auto: true },
      { key: "Settle Date", label: "Settle Date", type: "text", auto: true },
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
      { key: "Odometer", label: "Odometer (km)", type: "number" },
      { key: "Requested By", label: "Requested By", type: "text", required: true },
      { key: "Date", label: "Date", type: "date" },
      { key: "Inspection", label: "Inspection", type: "yesno" },
      { key: "Job Type", label: "Job Type", type: "select", options: ["Repair", "Service", "Inspection", "Other"] },
      { key: "Type", label: "Type", type: "jobdetail" },
      { key: "Description", label: "Description / Issue", type: "text", required: true },
      { key: "Priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { key: "Assigned To", label: "Assigned To (Mechanic)", type: "text" },
      { key: "Expected Return Date", label: "Vehicle Return Date", type: "date" },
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
      { key: "Odometer", label: "Odometer (km)", type: "number" },
      { key: "Requested By", label: "Requested By", type: "text", required: true },
      { key: "Date", label: "Date", type: "date" },
      { key: "Job Type", label: "Job Type", type: "select", options: ["Repair", "Service", "Inspection", "Other"] },
      { key: "Description", label: "Description / Issue", type: "text", required: true },
      { key: "Priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { key: "Required By", label: "Required By", type: "date" },
      { key: "Driver Name", label: "Driver / User", type: "text", readonly: true },
      { key: "Department", label: "Department", type: "text", readonly: true },
      { key: "Status", label: "Status", type: "text", auto: true },
      { key: "Expected Return Date", label: "Vehicle Return Date", type: "date", auto: true },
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

