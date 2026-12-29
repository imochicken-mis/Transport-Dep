// ===================================================================
// 8. MODAL FORM
// ===================================================================
const modalBackdrop = document.getElementById("modalBackdrop");
const modalForm = document.getElementById("modalForm");
const modalTitle = document.getElementById("modalTitle");
document.getElementById("modalCloseBtn")?.addEventListener("click", closeForm);

// "1" / "12" / "amj-5" → AMJ-000001 / AMJ-000012 / AMJ-000005 (anything else is left as typed)
const JOBCARD_SHORTCUT_MODULES_ = ["Lubricant", "Tyre", "Battery"];
function normalizeJobCardNo_(v) {
  const s = String(v || "").trim();
  const m = s.match(/^(?:amj[\s-]*)?(\d+)$/i);
  return m ? `AMJ-${m[1].padStart(6, "0")}` : s;
}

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
        if (key === "jobcards" && !existing && f.key === "Expected Return Date") return "";   // set when the job is started
        // New Job Request from Workshop Jobs: these two are filled in later (accept / complete), so they are not asked here
        if (key === "jobcards" && !existing && f.key === "Other Details") return "";
        // Remarks is filled when the job is completed (Final Remarks), so it is not asked when creating or editing a job
        if (key === "jobcards" && f.key === "Remarks") return "";
        if ((key === "jobcards" || key === "jobrequests") && f.key === "Requested By" && !existing) {
          return `<label class="field"><span>${f.label}</span><input name="${f.key}" value="${currentUser.username}" readonly style="background:#f0f0f0; cursor:not-allowed;"></label>`;
        }

        const val = existing ? existing[f.key] ?? "" : "";
        // Odometer: asked when a new job is added (it updates the vehicle), and editable in Vehicle Master
        if (f.key === "Odometer" && ["jobcards", "jobrequests", "vehicles"].includes(key)) {
          if (existing && key !== "vehicles") return "";
          return `<label class="field"><span>${f.label}</span><input type="number" name="Odometer" min="1" step="1" inputmode="numeric" value="${val}" placeholder="Current meter reading">${key === "vehicles" ? "" : `<small class="field-hint odo-hint"></small>`}</label>`;
        }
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

  // Lubricant / Tyre / Battery: typing just "1" in Job Card No becomes AMJ-000001
  if (JOBCARD_SHORTCUT_MODULES_.includes(key)) {
    const jcInput = modalForm.querySelector('[name="JobCardNo"]');
    if (jcInput) {
      jcInput.placeholder = "e.g. 1  →  AMJ-000001";
      jcInput.addEventListener("blur", () => { jcInput.value = normalizeJobCardNo_(jcInput.value); });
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

  // New job: show the vehicle's last odometer reading under the Odometer box
  if ((key === "jobcards" || key === "jobrequests") && !existing) {
    const vInput = modalForm.querySelector('[name="Vehicle No"]'), hint = modalForm.querySelector(".odo-hint");
    if (vInput && hint) {
      const show = () => { const last = lastOdometerOf_(vInput.value); hint.textContent = last ? `Last reading: ${last.toLocaleString()} km` : ""; };
      ["input", "change", "blur"].forEach((ev) => vInput.addEventListener(ev, show));
      modalForm.querySelector('[name="Odometer"]').addEventListener("focus", show);
      if (!cache.Vehicles) Api.list("Vehicles").then((rows) => { cache.Vehicles = rows; show(); }).catch(() => {});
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

// Highest odometer reading known for a vehicle: Vehicle Master, or the fuel records already loaded (0 = none)
function lastOdometerOf_(vehicleNo) {
  const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const want = norm(vehicleNo); if (!want) return 0;
  const vehicle = (cache.Vehicles || []).find((v) => norm(v["Vehicle No"]) === want);
  return Math.max(0, Number(vehicle?.Odometer) || 0, ...(cache.FuelLogs || []).filter((r) => norm(r.VehicleID) === want).map((r) => Number(r.Odometer) || 0));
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
  try { cache.Attendance = await Api.list("Attendance"); } catch (e) { cache.Attendance = cache.Attendance || []; }   // drivers on Leave / Absent are not offered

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
    // drivers marked Absent / Leave on any day of the booking are not available either
    (cache.Attendance || []).forEach(a => {
      const st = String(a.Status || "").trim().toLowerCase(); const d = String(a.Date || "").slice(0, 10);
      if ((st === "absent" || st === "leave") && d >= fDate && d <= tDate && a["Employee Name"]) busyDrivers.add(String(a["Employee Name"]).trim().toUpperCase());
    });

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

  // IOU Recorder: IOU No must be unique
  if (activeModuleKey === "iou") {
    const inp = modalForm.querySelector('[name="IOU No"]');
    const no = String(data["IOU No"] || "").trim().toLowerCase();
    let list = cache["IOU 1"] || [];
    try { list = await Api.list("IOU 1"); cache["IOU 1"] = list; } catch (err) {}
    const editingId = modalForm.dataset.id;
    const dup = list.some((r) => String(r["IOU No"] || "").trim().toLowerCase() === no && (!editingId || String(r.ID) !== String(editingId)));
    if (dup) {
      if (inp) {
        inp.style.border = "2px solid #dc2626"; inp.style.background = "#fef2f2"; inp.focus();
        let msg = inp.parentElement.querySelector(".iou-dup-msg");
        if (!msg) { msg = document.createElement("small"); msg.className = "iou-dup-msg"; msg.style.cssText = "color:#dc2626; font-weight:700;"; inp.insertAdjacentElement("afterend", msg); }
        msg.textContent = "This IOU No already exists.";
        inp.addEventListener("input", () => { inp.style.border = ""; inp.style.background = ""; msg.remove(); }, { once: true });
      }
      submitBtn.disabled = false; submitBtn.textContent = originalText;
      return;
    }
  }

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

  if (JOBCARD_SHORTCUT_MODULES_.includes(activeModuleKey) && data["JobCardNo"]) data["JobCardNo"] = normalizeJobCardNo_(data["JobCardNo"]);

  Object.keys(data).forEach((key) => { if (data[key] === "") delete data[key]; });

  if (modalForm.dataset.defaultDept) data["Department"] = modalForm.dataset.defaultDept;
  if (activeModuleKey === "drivers" || activeModuleKey === "mechanics") { if (!data["Status"]) data["Status"] = "Active"; }

  // new job: a reading lower than the last one is usually a typing mistake
  const isNewJobForm = !modalForm.dataset.id && (activeModuleKey === "jobcards" || activeModuleKey === "jobrequests");
  if (isNewJobForm && data["Odometer"]) {
    const odo = Number(data["Odometer"]), last = lastOdometerOf_(data["Vehicle No"]);
    const stop = !(odo > 0 && odo <= 5000000) ? (alert("Please check the odometer reading (km)."), true)
      : odo < last && !confirm(`The odometer (${odo.toLocaleString()} km) is lower than the last reading (${last.toLocaleString()} km).\n\nPress OK only if it is correct.`);
    if (stop) { submitBtn.disabled = false; submitBtn.textContent = originalText; return; }
  }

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

      if (isNewJobForm && data["Odometer"]) {
        if (response.odometerSaved) {
          const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
          const vehicle = (cache.Vehicles || []).find((v) => norm(v["Vehicle No"]) === norm(data["Vehicle No"]));
          if (vehicle) vehicle.Odometer = Number(data["Odometer"]);
        } else alert("⚠️ The job is saved, but the vehicle's odometer was not updated.\n\nCheck the vehicle number, or ask the admin to update the Apps Script (Code.gs) and deploy a new version.");
      }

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
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview(); if (key === "serviceRecords" || key === "repairParts") renderMaintOverview(key);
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
    if (key === "fuel") renderFuelOverview(); if (key === "Lubricant") renderLubricantOverview(); if (key === "serviceRecords" || key === "repairParts") renderMaintOverview(key);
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
  loadExpiringPanels_();
  loadFleetTotalCostChart_();
  loadFleetFuelChart_();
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

  // Both buttons sit at the right end of the "KPI Analysis Overview Dashboard" heading row.
  // Admins also get "Manage KPIs" (create / retire / delete custom KPIs). The heading (and these) hides while one KPI is open.
  const titleRow = header.querySelector(".kpi-title-row");
  if (!titleRow) return;
  const stack = document.createElement("div");
  stack.id = "kpi-header-actions";
  btn.style.marginLeft = "0"; btn.style.alignSelf = "center";
  if (isKpiAdmin_()) {
    const mb = document.createElement("button");
    mb.id = "kpi-manage-btn"; mb.type = "button"; mb.textContent = "⚙ Manage KPIs";
    mb.style.cssText = btn.style.cssText.replace(/background:[^;]+;/, "background: #0f766e;");
    mb.addEventListener("click", openKpiManager_);
    stack.appendChild(mb);
  }
  stack.appendChild(btn);
  titleRow.appendChild(stack);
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
  legend.title = `Working days (excl. Sundays): ${c.total}`;
  legend.innerHTML = `
    <span class="kpi-day-legend-item" title="Achieved"><span class="kpi-dot" style="background:#16a34a"></span><b>${c.achieved}</b></span>
    <span class="kpi-day-legend-item" title="Not Achieved"><span class="kpi-dot" style="background:#dc2626"></span><b>${c.notAchieved}</b></span>
    <span class="kpi-day-legend-item" title="No Data"><span class="kpi-dot" style="background:#94a3b8"></span><b>${c.noData}</b></span>`;
}

