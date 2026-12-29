// ===================================================================
// VEHICLE COST REPORT — PDF download (jsPDF). Falls back to the print window ("Save as PDF")
// when the library did not load, or the records hold text its fonts cannot draw (e.g. Sinhala).
// ===================================================================
const crPdfText_ = (s) => String(s ?? "").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...");

function crReportData_() {
  const s = crSummary_(), v = crState_.vehicle;
  const cats = s.cats.filter((c) => c.on && c.amount);
  const notes = [];
  const off = s.cats.filter((c) => !c.on && c.amount).map((c) => c.cat.label);
  if (off.length) notes.push(`Not included in this report: ${off.join(", ")}`);
  if (s.noCost) notes.push(`${s.noCost} record(s) in this period have no cost entered`);
  if (crState_.failed.length) notes.push(`WARNING: could not load ${crState_.failed.join(", ")} - those costs are missing`);
  return {
    vehicle: String(v["Vehicle No"]),
    info: crJoin_(v.Make, v.Model, v.Type, v.Department),
    period: `${s.from} to ${crState_.to}`,
    by: `Generated ${new Date().toLocaleString("sv-SE").slice(0, 16)} by ${currentUser?.username || ""}`,
    total: crMoney_(s.total),
    summary: cats.map((c) => [c.cat.label, String(c.count), crMoney_(c.amount), `${((c.amount / s.total) * 100).toFixed(1)}%`]),
    records: s.used.slice().reverse().map((r) => [r.date, r.cat.label, r.desc || "-", crMoney_(r.amount)]),   // oldest first
    notes,
    file: `VehicleCost_${String(v["Vehicle No"]).replace(/[^A-Za-z0-9]+/g, "-")}_${s.from}_${crState_.to}.pdf`,
  };
}

function crDownloadPdf_() {
  if (!crState_.vehicle) return;
  const d = crReportData_();
  const JsPdf = window.jspdf && window.jspdf.jsPDF;
  const plain = crPdfText_([d.vehicle, d.info, d.by, ...d.records.flat()].join(" "));
  if (!JsPdf || !JsPdf.API.autoTable || /[^\u0000-\u00FF]/.test(plain)) { crPrintReport_(d); return; }

  const doc = new JsPdf({ unit: "pt", format: "a4" }), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40;
  doc.setFillColor(0, 36, 94); doc.rect(0, 0, W, 78, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.text("Imo Chicken & Agro (Pvt) Ltd", M, 36);
  doc.setFont("helvetica", "normal"); doc.setFontSize(11.5); doc.text("Vehicle Cost Report", M, 56);

  doc.setTextColor(20); doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text(crPdfText_(d.vehicle), M, 112);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(100);
  doc.text(crPdfText_(d.info), M, 128); doc.text(`Period: ${d.period}`, M, 142); doc.text(crPdfText_(d.by), M, 156);
  doc.text("TOTAL COST (LKR)", W - M, 112, { align: "right" });
  doc.setTextColor(0, 36, 94); doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.text(d.total, W - M, 136, { align: "right" });

  const base = { margin: { left: M, right: M, bottom: 46 }, styles: { fontSize: 9, cellPadding: 5 }, headStyles: { fillColor: [0, 36, 94] },
    footStyles: { fillColor: [232, 238, 250], textColor: 20, fontStyle: "bold" }, showFoot: "lastPage" };
  const right = (cols) => (h) => { if (cols.includes(h.column.index)) h.cell.styles.halign = "right"; };
  doc.autoTable({ ...base, startY: 176, head: [["Category", "Records", "Amount (LKR)", "Share"]], body: d.summary,
    foot: [["Total", String(d.records.length), d.total, "100%"]], didParseCell: right([1, 2, 3]) });
  doc.autoTable({ ...base, startY: doc.lastAutoTable.finalY + 22, head: [["Date", "Category", "Details", "Cost (LKR)"]],
    body: d.records.map((r) => r.map(crPdfText_)), foot: [["Total", "", "", d.total]],
    columnStyles: { 0: { cellWidth: 66 }, 1: { cellWidth: 92 }, 3: { cellWidth: 88 } }, didParseCell: right([3]) });

  if (d.notes.length) {
    let y = doc.lastAutoTable.finalY + 18;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(110);
    d.notes.forEach((n) => { const lines = doc.splitTextToSize(crPdfText_(n), W - M * 2); if (y + lines.length * 11 > H - 40) { doc.addPage(); y = 50; } doc.text(lines, M, y); y += lines.length * 11 + 2; });
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(130); doc.text(`Fleet Watch · ${crPdfText_(d.vehicle)}`, M, H - 20); doc.text(`Page ${i} of ${pages}`, W - M, H - 20, { align: "right" }); }
  doc.save(d.file);
}

function crPrintReport_(d) {
  const w = window.open("", "_blank");
  if (!w) { alert("Please allow pop-ups for this site to save the report."); return; }
  const table = (head, rows, foot, nums) => {
    const cells = (tag, row) => row.map((c, i) => `<${tag}${nums.includes(i) ? ' class="n"' : ""}>${crEsc_(c)}</${tag}>`).join("");
    return `<table><thead><tr>${cells("th", head)}</tr></thead><tbody>${rows.map((r) => `<tr>${cells("td", r)}</tr>`).join("")}<tr class="t">${cells("td", foot)}</tr></tbody></table>`;
  };
  w.document.write(`<html><head><title>${crEsc_(d.file.replace(/\.pdf$/, ""))}</title><style>
    body{font-family:Arial,sans-serif;padding:28px;color:#1b2430} h1{margin:0;color:#00245e;font-size:20px} h2{margin:4px 0 14px;font-size:14px;font-weight:400;color:#555}
    .top{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #00245e;padding-bottom:10px;margin-bottom:14px} .top b{font-size:20px;color:#00245e}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px} th{background:#00245e;color:#fff;text-align:left;padding:6px 8px} td{border:1px solid #ddd;padding:5px 8px}
    .n{text-align:right;white-space:nowrap} .t td{font-weight:700;background:#eef3ff} p{font-size:11px;color:#666;margin:3px 0} *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>
    <h1>Imo Chicken &amp; Agro (Pvt) Ltd</h1><h2>Vehicle Cost Report</h2>
    <div class="top"><div><b>${crEsc_(d.vehicle)}</b><p>${crEsc_(d.info)}</p><p>Period: ${crEsc_(d.period)}</p><p>${crEsc_(d.by)}</p></div><div class="n"><p>TOTAL COST (LKR)</p><b>${crEsc_(d.total)}</b></div></div>
    ${table(["Category", "Records", "Amount (LKR)", "Share"], d.summary, ["Total", String(d.records.length), d.total, "100%"], [1, 2, 3])}
    ${table(["Date", "Category", "Details", "Cost (LKR)"], d.records, ["Total", "", "", d.total], [3])}
    ${d.notes.map((n) => `<p>${crEsc_(n)}</p>`).join("")}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}
