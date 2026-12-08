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

