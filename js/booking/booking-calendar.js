// ===================================================================
// 21. VEHICLE BOOKING — mini calendar + day list + week / month / day grid + booking pop-up card
// ===================================================================
let bookingCalendar = null;
let bkSelected_ = "";     // day picked in the mini calendar / grid (yyyy-mm-dd)
let bkMiniMonth_ = null;  // 1st day of the month the mini calendar shows
let bkShowAll_ = false;   // day list: first 3 or all
let bkOpenId_ = "";       // booking shown in the pop-up card

// booking texts can come from the public form, so everything is escaped before it is put on the page
const bkEsc_ = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bkPad_ = (n) => String(n).padStart(2, "0");
const bkYmd_ = (d) => `${d.getFullYear()}-${bkPad_(d.getMonth() + 1)}-${bkPad_(d.getDate())}`;
const bkDay_ = (v) => String(v || "").slice(0, 10);
const bkTime_ = (v) => { let t = String(v || ""); if (t.includes("T")) t = t.split("T")[1]; const m = t.match(/^(\d{1,2}):(\d{2})/); return m ? `${bkPad_(m[1])}:${m[2]}` : ""; };
const bkTime12_ = (v) => { const t = bkTime_(v); if (!t) return "--:--"; const [h, m] = t.split(":").map(Number); return `${bkPad_(h % 12 || 12)}${m ? ":" + bkPad_(m) : ""} ${h >= 12 ? "PM" : "AM"}`; };
const bkNiceDate_ = (ymd) => new Date(ymd + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
const bkStatus_ = (b) => String(b.Status || "Pending");
const bkStatusLabel_ = (s) => (s === "Approved" ? "Accepted" : s);
const bkFind_ = (id) => (cache.Bookings || []).find((b) => String(b.ID) === String(id));
const bkOnDay_ = (b, ymd) => ymd >= bkDay_(b["From Date"]) && ymd <= bkDay_(b["To Date"]);

async function loadBookingsView() {
  const calendarEl = document.getElementById("bookingCalendar"); if (!calendarEl) return;
  const driverFilter = document.getElementById("bookFilterDriver");
  if (driverFilter && !driverFilter.dataset.populated) {
    try {
      const drivers = cache.Drivers || (await Api.list("Drivers")); cache.Drivers = drivers;
      driverFilter.innerHTML = `<option value="All">All Drivers</option>` + drivers.map((d) => d.Name).filter(Boolean).map((n) => `<option value="${bkEsc_(n)}">${bkEsc_(n)}</option>`).join("");
      driverFilter.dataset.populated = "true";
    } catch (err) { console.warn("Drivers load failed", err); }
  }

  if (!bkSelected_) bkSelected_ = bkYmd_(new Date());
  if (!bkMiniMonth_) bkMiniMonth_ = new Date(bkSelected_.slice(0, 7) + "-01T00:00");

  if (!bookingCalendar) {
    const viewSel = document.getElementById("bkViewSelect");
    if (viewSel && window.matchMedia("(max-width: 700px)").matches) viewSel.value = "timeGridDay";   // a week does not fit a phone
    bookingCalendar = new FullCalendar.Calendar(calendarEl, {
      initialView: document.getElementById("bkViewSelect")?.value || "timeGridWeek",
      headerToolbar: false, firstDay: 1, height: 660, nowIndicator: true, allDaySlot: false,
      slotDuration: "01:00:00", scrollTime: "07:00:00",
      views: { dayGridMonth: { dayMaxEvents: 3 } },
      slotLabelContent: (a) => `${bkPad_(a.date.getHours() % 12 || 12)} ${a.date.getHours() >= 12 ? "PM" : "AM"}`,
      dayHeaderContent: (a) => {
        const day = a.date.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
        return a.view.type === "dayGridMonth" ? day : `${day} ${a.date.getDate()}`;
      },
      eventContent: (a) => {
        const b = a.event.extendedProps.b, time = `${bkTime12_(b["From Time"])} - ${bkTime12_(b["To Time"])}`;
        if (a.view.type === "dayGridMonth") return { html: `<div class="bk-ev-line"><b>${bkEsc_(b["Vehicle No"])}</b> ${bkTime12_(b["From Time"])}</div>` };
        return { html: `<div class="bk-ev-body"><b>${bkEsc_(b["Vehicle No"] || "Vehicle")}</b><span>${time}</span><span>${bkEsc_(b.Destination || b["Driver Name"] || "")}</span></div>` };
      },
      datesSet: (info) => {
        const mid = new Date((info.view.currentStart.getTime() + info.view.currentEnd.getTime() - 86400000) / 2);
        document.getElementById("bkTitle").textContent = mid.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      },
      dateClick: (info) => bkSelectDate_(info.dateStr.slice(0, 10)),
      eventClick: (info) => { bkOpenId_ = info.event.id; bkSelectDate_(bkYmd_(info.event.start)); },
    });
    bookingCalendar.render();
  } else bookingCalendar.updateSize();
  await fetchAndRenderBookings_();
}

async function fetchAndRenderBookings_() {
  try {
    cache.Bookings = await Api.list("Bookings");
    cache.TripInfo = await Api.list("TripInfo");
  } catch (err) { console.error("Bookings load error:", err); }
  bkRender_();
}

// search box + time + driver + status buttons
function bkFiltered_() {
  const q = (document.getElementById("bookFilterVehicle")?.value || "").toLowerCase().trim();
  const driver = document.getElementById("bookFilterDriver")?.value || "All";
  const time = document.getElementById("bookFilterTime")?.value || "All";
  const status = document.querySelector("#bookStatusBtns .bk-status-btn.active")?.dataset.status || "All";
  return (cache.Bookings || []).filter((b) => {
    if (!b["From Date"] || !b["To Date"]) return false;
    if (status !== "All" && bkStatus_(b) !== status) return false;
    if (q && ![b["Vehicle No"], b["Booking Number"], b.Destination, b["Requested By"], b["Driver Name"]].some((v) => String(v || "").toLowerCase().includes(q))) return false;
    if (driver !== "All" && String(b["Driver Name"] || "").trim() !== driver) return false;
    if (time !== "All") {
      const hour = parseInt(bkTime_(b["From Time"]) || "0", 10);
      if (time === "Morning" && (hour < 6 || hour >= 12)) return false;
      if (time === "Afternoon" && (hour < 12 || hour >= 18)) return false;
      if (time === "Evening" && hour < 18) return false;
    }
    return true;
  });
}

// rejected bookings leave the calendar unless the "Rejected" button asks for them
function bkCalendarRows_() {
  const status = document.querySelector("#bookStatusBtns .bk-status-btn.active")?.dataset.status || "All";
  return bkFiltered_().filter((b) => status === "Rejected" || bkStatus_(b) !== "Rejected");
}

function bkRender_() {
  if (!bookingCalendar) return;
  const events = bkCalendarRows_().map((b) => ({
    id: String(b.ID), start: `${bkDay_(b["From Date"])}T${bkTime_(b["From Time"]) || "00:00"}`, end: `${bkDay_(b["To Date"])}T${bkTime_(b["To Time"]) || "23:59"}`,
    classNames: ["bk-ev", "bk-ev-" + bkStatus_(b).toLowerCase()].concat(String(b.ID) === bkOpenId_ ? ["bk-ev-open"] : []),
    display: "block", extendedProps: { b },
  }));
  bookingCalendar.removeAllEventSources(); bookingCalendar.addEventSource(events);
  bkRenderMini_(); bkRenderList_(); bkRenderCard_();
}

function bkSelectDate_(ymd, move) {
  if (ymd !== bkSelected_) bkShowAll_ = false;
  bkSelected_ = ymd; bkMiniMonth_ = new Date(ymd.slice(0, 7) + "-01T00:00");
  if (move && bookingCalendar) bookingCalendar.gotoDate(ymd);
  bkRender_();
}
function loadBookingsForDate(dateStr) { if (dateStr) bkSelectDate_(dateStr, true); }

function bkRenderMini_() {
  const box = document.getElementById("bkMini"); if (!box || !bkMiniMonth_) return;
  const y = bkMiniMonth_.getFullYear(), m = bkMiniMonth_.getMonth(), today = bkYmd_(new Date()), rows = bkCalendarRows_();
  document.getElementById("bkMiniMonth").textContent = bkMiniMonth_.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  let html = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<span class="bk-mini-dow">${d}</span>`).join("");
  html += "<span></span>".repeat((new Date(y, m, 1).getDay() + 6) % 7);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const ymd = `${y}-${bkPad_(m + 1)}-${bkPad_(d)}`;
    const cls = [ymd === bkSelected_ ? "sel" : "", ymd === today ? "today" : "", rows.some((b) => bkOnDay_(b, ymd)) ? "has" : ""].join(" ").trim();
    html += `<button type="button" class="${cls}" data-date="${ymd}">${d}</button>`;
  }
  box.innerHTML = html;
}

function bkRenderList_() {
  const listEl = document.getElementById("bookingDetailsList"); if (!listEl || !bkSelected_) return;
  document.getElementById("selectedDateTitle").textContent = bkNiceDate_(bkSelected_);
  const rows = bkFiltered_().filter((b) => bkOnDay_(b, bkSelected_)).sort((a, b) => bkTime_(a["From Time"]).localeCompare(bkTime_(b["From Time"])));
  if (!rows.length) { listEl.innerHTML = `<p class="bk-empty">📭 No bookings on this day.</p>`; return; }
  listEl.innerHTML = (bkShowAll_ ? rows : rows.slice(0, 3)).map((b) => {
    const driver = String(b["Driver Name"] || "").trim();
    return `<button type="button" class="bk-item" data-open="${bkEsc_(b.ID)}">
      <span class="bk-avatar bk-av-${bkStatus_(b).toLowerCase()}">${bkEsc_(driver ? driver[0].toUpperCase() : "?")}</span>
      <span class="bk-item-text"><b>${bkEsc_(driver || "No driver yet")}</b><small>${bkEsc_(b["Vehicle No"])}</small></span>
      <span class="bk-item-time"><i class="bk-dot bk-av-${bkStatus_(b).toLowerCase()}" title="${bkEsc_(bkStatusLabel_(bkStatus_(b)))}"></i>${bkTime_(b["From Time"]) || "--:--"} - ${bkTime_(b["To Time"]) || "--:--"}</span>
    </button>`;
  }).join("") + (rows.length > 3 ? `<button type="button" class="bk-seeall" data-seeall>${bkShowAll_ ? "Show Less ↑" : `See All (${rows.length}) →`}</button>` : "");
}

function bkRenderCard_() {
  const card = document.getElementById("bkCard"); if (!card) return;
  const b = bkOpenId_ && bkFind_(bkOpenId_);
  if (!b) { card.hidden = true; card.innerHTML = ""; return; }
  const status = bkStatus_(b), hasTrip = (cache.TripInfo || []).some((t) => String(t.BookingID) === String(b.ID));
  const from = `${bkNiceDate_(bkDay_(b["From Date"]))}, ${bkTime12_(b["From Time"])}`;
  const to = bkDay_(b["From Date"]) === bkDay_(b["To Date"]) ? bkTime12_(b["To Time"]) : `${bkNiceDate_(bkDay_(b["To Date"]))}, ${bkTime12_(b["To Time"])}`;
  card.innerHTML = `
    <div class="bk-card-head"><div><h3>${bkEsc_(b["Vehicle No"] || "Vehicle")}</h3><small>${bkEsc_(b["Booking Number"] || "")}</small></div>
      <button type="button" class="bk-arrow" data-act="close" title="Close">×</button></div>
    <button type="button" class="bk-row bk-row-btn" data-act="edit"><span>✎</span><div><b>Edit Schedule</b></div></button>
    <div class="bk-row"><span>📍</span><div><b>${bkEsc_(b.Destination || "No destination")}</b><small>${bkEsc_(b.Purpose || "")}</small></div></div>
    <div class="bk-row"><span>🕒</span><div><b>${from}</b><small>→ ${to}</small></div></div>
    <div class="bk-row"><span>👤</span><div><b>${bkEsc_(b["Driver Name"] || "Driver not assigned")}</b><small>Requested by ${bkEsc_(b["Requested By"] || "—")}${b.Department ? ` (${bkEsc_(b.Department)})` : ""}</small></div></div>
    <div class="bk-card-status"><span class="bk-badge bk-av-${status.toLowerCase()}">${bkEsc_(bkStatusLabel_(status))}</span>
      ${hasTrip ? `<span class="bk-badge bk-av-approved">✅ Trip Updated</span>` : ""}${b["Approved By"] ? `<small>By: ${bkEsc_(b["Approved By"])}</small>` : ""}</div>
    <div class="bk-card-actions">
      <button type="button" class="bk-link-danger" data-act="delete">Delete</button>
      ${status === "Pending" ? `<button type="button" class="bk-ghost" data-act="reject">Reject</button><button type="button" class="bk-primary" data-act="approve">Accept</button>` : ""}
      ${status === "Approved" ? `<button type="button" class="bk-primary" data-act="trip">🚗 Trip Information</button>` : ""}
    </div>`;
  card.hidden = false;
}

function bkCardAction_(act) {
  const b = bkFind_(bkOpenId_);
  if (act === "close" || !b) { bkOpenId_ = ""; return bkRender_(); }
  if (act === "edit") openForm("bookings", b);
  else if (act === "approve") updateBookingStatus(b.ID, "Approved");
  else if (act === "reject") updateBookingStatus(b.ID, "Rejected");
  else if (act === "trip") openTripInfoModal(b);
  else if (act === "delete") deleteBooking(b.ID);
}

async function updateBookingStatus(id, newStatus) {
  if (!confirm(`Are you sure you want to mark this as ${newStatus}?`)) return;
  if (!bkFind_(id)) return;
  try {
    const payload = { ID: id, Status: newStatus, "Approved By": currentUser.username };
    await Api.update("Bookings", payload, currentUser.username);
    await fetchAndRenderBookings_();
  } catch (err) { alert("Couldn't update status: " + err.message); }
}

async function deleteBooking(id) {
  if (!confirm("Are you sure you want to delete this booking?")) return;
  if (!bkFind_(id)) return;
  try {
    await Api.remove("Bookings", id);
    cache.Bookings = cache.Bookings.filter((b) => String(b.ID) !== String(id));
    bkOpenId_ = ""; bkRender_();
  } catch (err) { alert("Failed to delete booking: " + err.message); }
}

document.addEventListener("DOMContentLoaded", () => {
  const view = document.getElementById("view-bookings"); if (!view) return;
  view.addEventListener("click", (e) => {
    const t = e.target, pick = (sel) => t.closest(sel);
    if (pick("#bkCard")) { const a = pick("[data-act]"); if (a) bkCardAction_(a.dataset.act); return; }
    if (pick("[data-date]")) return bkSelectDate_(pick("[data-date]").dataset.date, true);
    if (pick("[data-open]")) { bkOpenId_ = pick("[data-open]").dataset.open; return bkRender_(); }
    if (pick("[data-seeall]")) { bkShowAll_ = !bkShowAll_; return bkRenderList_(); }
    if (pick("[data-mini]")) { bkMiniMonth_ = new Date(bkMiniMonth_.getFullYear(), bkMiniMonth_.getMonth() + Number(pick("[data-mini]").dataset.mini), 1); return bkRenderMini_(); }
    if (pick("[data-cal]") && bookingCalendar) { const act = pick("[data-cal]").dataset.cal; bookingCalendar[act](); if (act === "today") bkSelectDate_(bkYmd_(new Date())); return; }
    if (pick(".bk-status-btn")) {
      view.querySelectorAll("#bookStatusBtns .bk-status-btn").forEach((b) => b.classList.toggle("active", b === pick(".bk-status-btn")));
      return bkRender_();
    }
    if (pick("#bkFilterToggle")) { const bar = document.getElementById("bkFilterBar"); bar.hidden = !bar.hidden; pick("#bkFilterToggle").classList.toggle("on", !bar.hidden); return; }
    if (bkOpenId_ && !pick(".fc-event")) { bkOpenId_ = ""; bkRender_(); }   // click elsewhere closes the card
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bkOpenId_) { bkOpenId_ = ""; bkRender_(); } });
  ["bookFilterVehicle", "bookFilterTime", "bookFilterDriver"].forEach((id) => document.getElementById(id)?.addEventListener(id === "bookFilterVehicle" ? "input" : "change", bkRender_));
  document.getElementById("bkViewSelect")?.addEventListener("change", (e) => bookingCalendar?.changeView(e.target.value, bkSelected_ || undefined));
});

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

      bkRender_();   // booking screen shows the "Trip Updated" badge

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

});

