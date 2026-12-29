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
// ---- Hide / Show the cards + charts above a table (remembered per tab) ----
function overviewIdOf_(key) {
  if (key === "vehicles") return "vehicleStatsCards";
  if (key === "fuel") return "fuelOverview";
  if (key === "Lubricant") return "lubeOverview";
  if (key === "serviceRecords" || key === "repairParts") return `maintOverview-${key}`;
  if (key === "License") return "licenseVisualization";
  return "";
}
function overviewHidden_(key) { try { return localStorage.getItem("ov_hidden_" + key) === "1"; } catch (e) { return false; } }
function applyOverviewState_(key) {
  const el = document.getElementById(overviewIdOf_(key)); if (!el) return;
  const hidden = overviewHidden_(key);
  el.classList.toggle("overview-hidden", hidden);
  const b = document.getElementById("ovBtn-" + key); if (b) b.textContent = hidden ? "👁 Show Overview" : "🙈 Hide Overview";
}
function toggleOverview_(key) {
  try { localStorage.setItem("ov_hidden_" + key, overviewHidden_(key) ? "0" : "1"); } catch (e) {}
  applyOverviewState_(key);
}

// Service / Repair / License sit under a shared page heading (the table's own heading row is hidden there),
// so their Hide/Show Overview button goes to the right end of that page heading, beside the sub-tab buttons.
function placeOverviewBtnInOuterHead_(key, target) {
  if (target !== "maintenanceContent" && target !== "licenseInsuranceContent") return;
  const subtabs = document.getElementById(target === "maintenanceContent" ? "maintenanceSubtabs" : "licenseInsuranceSubtabs");
  if (!subtabs) return;
  subtabs.querySelectorAll(".ov-outer-btn").forEach((b) => b.remove());
  const btn = document.getElementById("ovBtn-" + key);
  if (!btn) return;
  btn.classList.add("ov-outer-btn"); btn.style.marginLeft = "12px";
  subtabs.appendChild(btn);
}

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
    } else if (key === "serviceRecords" || key === "repairParts") {
      cardsHtml = `<div id="maintOverview-${key}" class="fuel-overview"></div>`;
    }

    const isSubModule = (resolvedTarget === "employeeContent");
const titleHtml = isSubModule ? "" : `
  <div class="view-head" style="display: flex; justify-content: space-between; align-items: center;">
    <h1 style="display: flex; align-items: baseline; gap: 16px; flex: 1; min-width: 0;">
      <span>${mod.title}</span>
      ${key === 'vehicles' ? `<span id="vehicleTotalCount" style="margin-left: auto; font-size: inherit; font-weight: 500; color: var(--muted, #64748b); white-space: nowrap;">Total: 0</span>` : ''}
    </h1>
    <div style="margin-left: 16px;">
      ${overviewIdOf_(key) ? `<button class="btn" id="ovBtn-${key}" type="button" onclick="toggleOverview_('${key}')" style="padding: 6px 12px; font-size: 13px;">${overviewHidden_(key) ? "👁 Show Overview" : "🙈 Hide Overview"}</button>` : ""}
      ${key === 'vehicles' ? `<button class="btn" id="resetVehicleFilterBtn" style="display:none; background:#00245E; color:white; padding: 6px 12px; font-size: 13px;">Show All Types</button>` : ''}
      ${key === 'License' ? `<button class="btn" id="resetLicenseFilterBtn" style="display:none; background:#00245E; color:white; padding: 6px 12px; font-size: 13px;">Show All Licenses</button>` : ''}
      ${key === 'tripInfo' ? `<button class="btn btn-amber" onclick="openTripReportModal()" style="padding: 6px 12px; font-size: 13px;">📥 Report</button>` : ''}
    </div>
  </div>
`;

    const reportTabs = ['fuel', 'Lubricant', 'Tyre', 'Battery', 'iou', 'serviceRecords', 'repairParts', 'Accident', 'License', 'Insurance', 'drivers', 'mechanics', 'jobrequests'];
    const showReportBtn = reportTabs.includes(key);

    root.innerHTML = `
      ${titleHtml}
      ${cardsHtml}
      <div class="toolbar">
        ${TABLE_DATE_FIELDS_[key]
          ? `<div class="tb-left"><input type="search" placeholder="Search ID or Vehicle No…" id="search-${key}" list="sl-${key}" autocomplete="off">${tableDateBarHtml_(key)}</div>`
          : `<input type="search" placeholder="Search ID or Vehicle No…" id="search-${key}" list="sl-${key}" autocomplete="off">`}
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

    applyOverviewState_(key);
    placeOverviewBtnInOuterHead_(key, resolvedTarget);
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
    if (key === "iou") { try { cache["IOU 2"] = await Api.list("IOU 2"); } catch (e) { cache["IOU 2"] = []; } }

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
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview(); if (key === "serviceRecords" || key === "repairParts") renderMaintOverview(key);

    root.dataset.rendered = "true";
  } catch (err) {
    const tbody = document.getElementById(`tbody-${key}`);
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="${mod.fields.filter((f) => !f.hidden).length + 1}">❌ Couldn't load data — ${err.message}</td></tr>`;
    }
  }
}

// ---- Period filter beside the search box (Fuel / Lubricant tables): same presets as the Workshop "Completed" column ----
const TABLE_DATE_FIELDS_ = { fuel: "Date", Lubricant: "Date", Tyre: "Date", Battery: "Date", serviceRecords: "Date", repairParts: "Date", iou: "Date" };
const tableDateFilter_ = { fuel: { preset: "7d", from: "", to: "" }, Lubricant: { preset: "7d", from: "", to: "" }, Tyre: { preset: "7d", from: "", to: "" }, Battery: { preset: "7d", from: "", to: "" }, serviceRecords: { preset: "7d", from: "", to: "" }, repairParts: { preset: "7d", from: "", to: "" }, iou: { preset: "7d", from: "", to: "" } };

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

  rows = searchByIdOrVehicle_(key, rows, filterText);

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
        ${mod.fields.filter((f) => !f.hidden).map((f) => `<td>${f.key === "ID" ? displayId_(key, r[f.key]) : statusCell(f, r[f.key], r)}</td>`).join("")}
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
    ${mod.fields.filter((f) => !f.hidden).map((f) => `<td>${f.key === "ID" ? displayId_(key, row[f.key]) : statusCell(f, row[f.key], row)}</td>`).join("")}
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
  if (field.type === "iou_total" || field.type === "iou_balance" || field.type === "iou_view") return iouCell_(field.type, row || {});
  if (field.key === "IOU Amount") return iouMoney_(value);
  if (field.key === "Date" && row && row["IOU No"] !== undefined && value) return String(value).slice(0, 10);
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



// ---------- entry ID shown with the tab's prefix: 8 → "FUEL-8" ----------
// Display only: the Google Sheet keeps the plain number, so edit / delete keep working.
// IDs that already contain letters ("TST-F8") are shown as they are. Change the prefixes here.
const ID_PREFIX_ = { vehicles: "VEH", drivers: "DRV", mechanics: "MEC", fuel: "FUEL", Lubricant: "LUB", Tyre: "TYR", Battery: "BAT",
  serviceRecords: "SRV", repairParts: "REP", License: "LIC", Insurance: "INS", Accident: "ACC", tripInfo: "TRIP", bookings: "BKG", iou: "IOU" };
function displayId_(key, id) {
  const s = String(id ?? "").trim();
  if (!/^\d+$/.test(s)) return s;
  if (key === "jobrequests" || key === "jobcards") return `AMJ-${s.padStart(6, "0")}`;   // same job number as the job cards
  return `${ID_PREFIX_[key] || String(key).slice(0, 3).toUpperCase()}-${s}`;
}

// ---------- table search: only the entry ID or the vehicle number, with suggestions ----------
const vehicleNosOf_ = (r) => [r["Vehicle No"], r.VehicleID, r["Vehicle Number"], r.AssignedVehicle].map((v) => String(v || "").trim()).filter(Boolean);
const looseKey_ = (s) => String(s).toLowerCase().replace(/[\s-]/g, "");          // "cab1234" finds "CAB-1234"

function searchByIdOrVehicle_(key, rows, text) {
  fillSearchSuggestions_(key);
  const q = looseKey_(text || ""); if (!q) return rows;
  const idOf = (r) => looseKey_(displayId_(key, r.ID));
  const exact = rows.filter((r) => idOf(r) === q);                                // picking "FUEL-1" must not also list FUEL-10, 11 …
  if (exact.length) return exact;
  return rows.filter((r) => idOf(r).includes(q) || vehicleNosOf_(r).some((v) => looseKey_(v).includes(q)));
}

function fillSearchSuggestions_(key) {
  let list = document.getElementById("sl-" + key);
  if (!list) { list = document.createElement("datalist"); list.id = "sl-" + key; document.body.appendChild(list); }
  const all = cache[MODULES[key].sheet] || [];
  const values = [...new Set([...all.flatMap(vehicleNosOf_), ...all.map((r) => displayId_(key, r.ID)).filter(Boolean)])];
  const html = values.map((v) => `<option value="${String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></option>`).join("");
  if (list.dataset.html !== html) { list.innerHTML = html; list.dataset.html = html; }
}
