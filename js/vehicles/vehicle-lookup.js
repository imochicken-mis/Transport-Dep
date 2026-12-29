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
    const mine = (dept, rows) => (deptShows_(dept) ? matches(rows) : []);
    const driverMatch = drivers.find((d) => String(d.AssignedVehicle) === vehicleNo);
    const fuelRows = mine("Transport", fuel); const lubeRows = mine("Automobile", lubricant); const serviceRows = mine("Automobile", service);
    const repairRows = mine("Automobile", repair); const licenseRows = mine("Transport", license); const insuranceRows = mine("Transport", insurance);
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

    hideOtherDeptBlocks_(resultsEl);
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



// Individual Analysis: remove the cards / panels that belong to the department not logged into
function hideOtherDeptBlocks_(root) {
  root.querySelectorAll(".info-card, .panel").forEach((box) => {
    const title = (box.querySelector("h2, h3")?.textContent || "").trim();
    if ((!deptShows_("Transport") && /^(Driver|License|Insurance|Fuel|Accident)/.test(title)) ||
        (!deptShows_("Automobile") && /^(Lubricant|Service|Repair)/.test(title))) box.style.display = "none";
  });
}
