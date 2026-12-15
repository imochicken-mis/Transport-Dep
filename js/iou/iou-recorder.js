// ===================================================================
// IOU RECORDER (Automobile Dep)
// Sheet "IOU 1": the IOUs.   Sheet "IOU 2": the bills of each IOU (linked by IOU No).
// ===================================================================
function iouNum_(v) { return Number(String(v == null ? "" : v).replace(/,/g, "")) || 0; }
function iouMoney_(v) { return iouNum_(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function iouEsc_(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function iouKey_(s) { return String(s == null ? "" : s).trim().toLowerCase(); }

function iouBillsOf_(iouNo) {
  const k = iouKey_(iouNo);
  return (cache["IOU 2"] || []).filter((b) => iouKey_(b["IOU No"]) === k);
}
function iouTotalBills_(iouNo) { return iouBillsOf_(iouNo).reduce((s, b) => s + iouNum_(b["Bill Amount"]), 0); }

// Table cells for the computed columns (called from statusCell in format-crud.js)
function iouCell_(type, row) {
  const total = iouTotalBills_(row["IOU No"]);
  if (type === "iou_total") return `<b style="display:block; cursor:pointer;" title="Double click to view the bills" ondblclick='openIouView_(${JSON.stringify(String(row["IOU No"] || "")).replace(/'/g, "&apos;")}, "bills")'>${iouMoney_(total)}</b>`;
  if (type === "iou_balance") {
    const bal = iouNum_(row["IOU Amount"]) - total;
    return `<b style="color:${bal < 0 ? "#dc2626" : (bal === 0 ? "#16a34a" : "#0f172a")}">${iouMoney_(bal)}</b>`;
  }
  if (type === "iou_view") {
    const n = iouBillsOf_(row["IOU No"]).length;
    return `<button type="button" class="btn" style="padding:4px 10px; font-size:12px;" onclick='openIouView_(${JSON.stringify(String(row["IOU No"] || "")).replace(/'/g, "&apos;")}, "add")'>➕ Add Bill (${n})</button>`;
  }
  return "";
}

// mode "bills": the bills of the IOU (double click on Total Bill Amount).  mode "add": only the new-bill form (Add Bill button).
async function openIouView_(iouNo, mode) {
  mode = mode === "add" ? "add" : "bills";
  let host = document.getElementById("iouViewBackdrop");
  if (!host) {
    host = document.createElement("div");
    host.className = "modal-backdrop"; host.id = "iouViewBackdrop";
    host.addEventListener("click", (e) => { if (e.target === host) host.classList.remove("open"); });
    document.body.appendChild(host);
  }
  host.dataset.mode = mode;
  if (mode === "add") {
    host.innerHTML = `<div class="modal" style="width:min(760px, 96vw); max-width:min(760px, 96vw); max-height:92vh; display:flex; flex-direction:column; overflow:hidden;">
      <div class="modal-head"><h3>${iouEsc_(iouNo)} — Add Bill</h3><button class="modal-close" id="iouViewClose">✕</button></div>
      <div class="modal-body" style="display:block; flex:1; min-height:0; overflow:auto;"><div id="iouBillFormBox"></div></div></div>`;
    host.classList.add("open");
    document.getElementById("iouViewClose").onclick = () => host.classList.remove("open");
    iouAddBillForm_(iouNo);
    return;
  }
  host.innerHTML = `<div class="modal" style="width:min(1200px, 96vw); max-width:min(1200px, 96vw); height:92vh; max-height:92vh; display:flex; flex-direction:column; overflow:hidden;">
    <div class="modal-head"><h3>${iouEsc_(iouNo)} — Bills</h3><div style="display:flex; gap:10px; align-items:center;"><button class="btn" type="button" id="iouPrintBtn">🖨 Print PDF</button><button class="modal-close" id="iouViewClose">✕</button></div></div>
    <div class="modal-body" style="display:block; flex:1; min-height:0; overflow:auto;"><div id="iouBillFormBox"></div><div id="iouViewBody"><p class="hint">Loading…</p></div></div></div>`;
  host.classList.add("open");
  document.getElementById("iouViewClose").onclick = () => host.classList.remove("open");
  document.getElementById("iouPrintBtn").onclick = () => iouPrintBills_(iouNo);

  try { cache["IOU 2"] = await Api.list("IOU 2"); } catch (err) { document.getElementById("iouViewBody").innerHTML = `<p class="hint">Couldn't load bills: ${iouEsc_(err.message)}</p>`; return; }
  const iou = (cache["IOU 1"] || []).find((r) => iouKey_(r["IOU No"]) === iouKey_(iouNo)) || {};
  const bills = iouBillsOf_(iouNo);
  const total = bills.reduce((s, b) => s + iouNum_(b["Bill Amount"]), 0);
  const bal = iouNum_(iou["IOU Amount"]) - total;
  const cols = ["Date", "IOU No", "Description", "Bill No", "MG No", "Bill Amount", "Location", "Department", "Project", "Attachment"];
  const fmtDate = (v) => String(v || "").slice(0, 10);
  const body = bills.length
    ? bills.map((b, bi) => `<tr>${cols.map((c) => `<td${c === "Bill Amount" ? ' style="text-align:right"' : ""}>${c === "Bill Amount" ? iouMoney_(b[c]) : (c === "Attachment" ? iouAttachCell_(b[c], bi) : iouEsc_(c === "Date" ? fmtDate(b[c]) : b[c]))}</td>`).join("")}${iouActionsCell_(iouNo, bi)}</tr>`).join("")
    : `<tr><td colspan="${cols.length + 1}">No bills recorded for this IOU yet.</td></tr>`;
  const stat = (label, val, color) => `<div style="flex:1; min-width:150px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 12px;"><div style="font-size:11px; color:#64748b; font-weight:700; text-transform:uppercase;">${label}</div><div style="font-size:16px; font-weight:700; color:${color || "#0f172a"}">${val}</div></div>`;
  document.getElementById("iouViewBody").innerHTML = `
    <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
      ${stat("IOU Amount", "LKR " + iouMoney_(iou["IOU Amount"]))}
      ${stat("Total Bill Amount", "LKR " + iouMoney_(total))}
      ${stat("Balance Amount", "LKR " + iouMoney_(bal), bal < 0 ? "#dc2626" : "#16a34a")}
      ${stat("Bills", bills.length)}
    </div>
    <div class="table-scroll" style="overflow:auto;"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}<th></th></tr></thead><tbody>${body}</tbody>
    ${bills.length ? `<tfoot><tr><td colspan="5" style="text-align:right; font-weight:700;">Total</td><td style="text-align:right; font-weight:700;">${iouMoney_(total)}</td><td colspan="5"></td></tr></tfoot>` : ""}</table></div>`;

  // keep the main table's Total / Balance in step with the latest bills
  const search = document.getElementById("search-iou");
  if (document.getElementById("tbody-iou")) paintRows("iou", search ? search.value : "");
}

// ---- + Add Bill (inside the View window) ----
function iouAddBillForm_(iouNo, billIdx) {
  const box = document.getElementById("iouBillFormBox"); if (!box) return;
  const editing = billIdx !== undefined && billIdx !== null ? iouBillsOf_(iouNo)[billIdx] : null;
  if (!editing && box.dataset.open === "1") { box.innerHTML = ""; box.dataset.open = ""; return; }
  box.dataset.open = "1";
  const inp = "padding:7px 9px; border:1px solid #cbd5e1; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;";
  const f = (label, name, extra) => `<label style="display:flex; flex-direction:column; gap:3px; font-size:12px; font-weight:700; color:#475569;">${label}<input name="${name}" ${extra || ""} style="${inp}"></label>`;
  const iou = (cache["IOU 1"] || []).find((r) => iouKey_(r["IOU No"]) === iouKey_(iouNo)) || {};
  box.innerHTML = `<form id="iouBillForm" style="border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:12px; background:#f8fafc;">
    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:10px;">
      ${f("Date", "Date", `type="date" required value="${typeof todayISO_ === "function" ? todayISO_() : ""}"`)}
      ${f("IOU No", "IOU No", `readonly value="${iouEsc_(iouNo)}" style="background:#eef2f7;"`)}
      ${f("Description", "Description")}
      ${f("Bill No", "Bill No")}
      ${f("MG No", "MG No")}
      ${f("Bill Amount", "Bill Amount", `type="number" step="0.01" min="0" required`)}
      ${f("Location", "Location")}
      ${f("Department", "Department", `value="${iouEsc_(iou["Department"] || "")}"`)}
      ${f("Project", "Project")}
      <label style="display:flex; flex-direction:column; gap:3px; font-size:12px; font-weight:700; color:#475569;">Attachment (bill image)<input type="file" id="iouBillFile" accept="image/*" style="font-size:12px;"></label>
    </div>
    <div style="margin-top:10px; display:flex; gap:8px;">
      <button class="btn btn-primary" type="submit" id="iouBillSave">Save Bill</button>
      <button class="btn" type="button" id="iouBillCancel">Cancel</button>
    </div></form>`;
  if (editing) { const fm = document.getElementById("iouBillForm"); ["Date","Description","Bill No","MG No","Bill Amount","Location","Department","Project"].forEach((k) => { if (fm.elements[k]) fm.elements[k].value = k === "Date" ? String(editing[k] || "").slice(0, 10) : (editing[k] ?? ""); }); document.getElementById("iouBillSave").textContent = "Update Bill"; box.dataset.open = "1"; box.scrollIntoView({ block: "start" }); }
  const addOnly = document.getElementById("iouViewBackdrop")?.dataset.mode === "add";
  document.getElementById("iouBillCancel").onclick = () => { if (addOnly) { document.getElementById("iouViewBackdrop").classList.remove("open"); return; } box.innerHTML = ""; box.dataset.open = ""; };
  document.getElementById("iouBillForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), data = {};
    fd.forEach((v, k) => { data[k] = String(v).trim(); });
    const btn = document.getElementById("iouBillSave"); btn.disabled = true; btn.textContent = "Saving…";
    try {
      const file = document.getElementById("iouBillFile")?.files[0];
      if (file) {
        if (!file.type.startsWith("image/")) throw new Error("Please choose an image file (JPG / PNG).");
        btn.textContent = "Uploading image…";
        const base64 = await resizeImageToJpegBase64_(file);
        const up = await Api._post({ sheet: "IOU 2", action: "uploadBillImage", data: { iouNo, mimeType: "image/jpeg", base64 } });
        data["Attachment"] = up.url;
      }
      const who = (typeof currentUser !== "undefined" && currentUser && currentUser.username) || "";
      if (editing) { if (!data["Attachment"]) data["Attachment"] = editing["Attachment"] || ""; data.ID = editing.ID; await Api.update("IOU 2", data, who); }
      else await Api.add("IOU 2", data, who);
      if (addOnly) {                      // form-only window: close it and refresh the main table's totals
        document.getElementById("iouViewBackdrop").classList.remove("open");
        try { cache["IOU 2"] = await Api.list("IOU 2"); } catch (err) {}
        const search = document.getElementById("search-iou");
        if (document.getElementById("tbody-iou")) paintRows("iou", search ? search.value : "");
      } else await openIouView_(iouNo, "bills");          // reload the bills + totals
    } catch (err) { btn.disabled = false; btn.textContent = "Save Bill"; alert("Couldn't save: " + err.message); }
  };
}

// ---- Attachment (bill image) column ----
let iouViewerUrls_ = [];
function iouAttachCell_(url, billIdx) {
  if (!url) return `<span style="color:#94a3b8">—</span>`;
  return `<button type="button" class="btn" style="padding:4px 10px; font-size:12px;" onclick="iouOpenBillImage_(${billIdx})">👁 View</button>`;
}
// click on a thumbnail → same lightbox as the vehicle photos (only bills that have an image)
function iouOpenBillImage_(billIdx) {
  const iouNo = (document.querySelector("#iouViewBackdrop h3")?.textContent || "").replace(/\s+—\s+Bills.*$/, "").trim();
  const bills = iouBillsOf_(iouNo);
  const withImg = bills.map((b, i) => ({ i, u: b["Attachment"] })).filter((x) => x.u);
  iouViewerUrls_ = withImg.map((x) => String(x.u));
  const at = withImg.findIndex((x) => x.i === billIdx);
  if (!iouViewerUrls_.length) return;
  photoViewerUrls_ = iouViewerUrls_;
  openPhotoViewer_(Math.max(at, 0));
}

// ---- Edit / Delete buttons of a bill row ----
function iouActionsCell_(iouNo, bi) {
  const noEdit = (currentUser && currentUser.noEditTabs) || [], noDel = (currentUser && currentUser.noDeleteTabs) || [];
  const no = JSON.stringify(String(iouNo)).replace(/"/g, "&quot;");
  return `<td class="row-actions" style="white-space:nowrap;">
    ${noEdit.includes("iou") ? "" : `<button type="button" title="Edit" onclick="iouAddBillForm_(${no}, ${bi})">✎</button>`}
    ${noDel.includes("iou") ? "" : `<button type="button" title="Delete" onclick="iouDeleteBill_(${no}, ${bi})">🗑</button>`}
  </td>`;
}
async function iouDeleteBill_(iouNo, bi) {
  const b = iouBillsOf_(iouNo)[bi]; if (!b) return;
  if (!confirm("Delete this bill" + (b["Bill No"] ? " (Bill No " + b["Bill No"] + ")" : "") + "?")) return;
  try { await Api.remove("IOU 2", b.ID); await openIouView_(iouNo); }
  catch (err) { alert("Couldn't delete: " + err.message); }
}

// ---- Print PDF of one IOU with its bills (browser print dialog -> Save as PDF) ----
function iouPrintBills_(iouNo) {
  const iou = (cache["IOU 1"] || []).find((r) => iouKey_(r["IOU No"]) === iouKey_(iouNo)) || {};
  const bills = iouBillsOf_(iouNo);
  const total = bills.reduce((s, b) => s + iouNum_(b["Bill Amount"]), 0);
  const bal = iouNum_(iou["IOU Amount"]) - total;
  const cols = ["Date", "Description", "Bill No", "MG No", "Bill Amount", "Location", "Department", "Project", "Attachment"];
  const rows = bills.map((b, i) => `<tr><td>${i + 1}</td>${cols.map((c) => `<td${c === "Bill Amount" ? ' style="text-align:right"' : ""}>${c === "Bill Amount" ? iouMoney_(b[c]) : (c === "Attachment" ? (b[c] ? "Yes" : "—") : iouEsc_(c === "Date" ? String(b[c] || "").slice(0, 10) : b[c]))}</td>`).join("")}</tr>`).join("")
    || `<tr><td colspan="${cols.length + 1}" style="text-align:center">No bills recorded.</td></tr>`;
  const html = `<html><head><title>${iouEsc_(iouNo)}</title><style>
    body{font-family:Arial,sans-serif;padding:20px;color:#0f172a} h2{margin:0 0 4px;color:#00245E} p{margin:2px 0;font-size:12px;color:#555}
    .sum{display:flex;gap:10px;margin:14px 0} .sum div{flex:1;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:12px} .sum b{display:block;font-size:15px;margin-top:2px}
    table{width:100%;border-collapse:collapse;font-size:11px} th,td{border:1px solid #cbd5e1;padding:5px 6px;text-align:left} th{background:#e2e8f0}
    tfoot td{font-weight:bold;background:#f8fafc} @page{size:A4 landscape;margin:12mm}</style></head><body>
    <h2>${iouEsc_(iouNo)}</h2>
    <p>Date: ${iouEsc_(String(iou["Date"] || "").slice(0, 10))}${iou["Description"] ? " · " + iouEsc_(iou["Description"]) : ""}${iou["Status"] ? " · Status: " + iouEsc_(iou["Status"]) : ""}</p>
    <div class="sum"><div>IOU Amount<b>LKR ${iouMoney_(iou["IOU Amount"])}</b></div><div>Total Bill Amount<b>LKR ${iouMoney_(total)}</b></div><div>Balance Amount<b>LKR ${iouMoney_(bal)}</b></div><div>Bills<b>${bills.length}</b></div></div>
    <table><thead><tr><th>#</th>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>
    ${bills.length ? `<tfoot><tr><td colspan="5" style="text-align:right">Total</td><td style="text-align:right">${iouMoney_(total)}</td><td colspan="4"></td></tr></tfoot>` : ""}</table>
    <p style="margin-top:14px">Printed: ${new Date().toLocaleString()}</p></body></html>`;
  const w = window.open("", "_blank"); if (!w) { alert("Please allow pop-ups to print."); return; }
  w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
}
