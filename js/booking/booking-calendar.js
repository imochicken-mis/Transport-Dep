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

  const sFilter = document.querySelector("#bookStatusBtns .bk-status-btn.active")?.dataset.status || "All";

  const bookings = (cache.Bookings || []).filter(b => {
    if (sFilter !== "All" && String(b.Status || "Pending") !== sFilter) return false;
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
    // Pending / Accepted / Rejected toggle buttons (click again to clear)
    document.querySelectorAll("#bookStatusBtns .bk-status-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const wasActive = btn.classList.contains("active");
        document.querySelectorAll("#bookStatusBtns .bk-status-btn").forEach(b => b.classList.remove("active"));
        if (!wasActive) btn.classList.add("active");
        applyFilter();
      });
    });
  }
});

