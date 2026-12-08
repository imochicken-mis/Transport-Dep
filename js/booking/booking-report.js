// ===================================================================
// 22. BOOKING REPORT (date range -> Run Report -> preview, Excel / PDF)
// ===================================================================
const BOOKING_REPORT_HEADERS_ = ["S/No", "Booking No", "Vehicle No", "Driver Name", "Requested By", "Department", "From", "To", "Destination", "Status"];

function bookingReportRows_(fromDate, toDate) {
  return (cache.Bookings || [])
    .filter(b => String(b["From Date"] || "") <= toDate && String(b["To Date"] || "") >= fromDate)
    .sort((a, b) => String(a["From Date"]).localeCompare(String(b["From Date"])));
}
function bookingReportTable_(rows) {
  return rows.map((b, i) => {
    const cols = [i + 1, b["Booking Number"] || "-", b["Vehicle No"] || "-", b["Driver Name"] || "-", b["Requested By"] || "-", b["Department"] || "-",
      `${b["From Date"] || ""} ${b["From Time"] || ""}`.trim(), `${b["To Date"] || ""} ${b["To Time"] || ""}`.trim(), b["Destination"] || "-", b["Status"] || "-"];
    return `<tr>${cols.map(c => `<td>${c}</td>`).join("")}</tr>`;
  }).join("");
}
function runBookingReport_(format) {
  const fromDate = document.getElementById("reportFromDate").value, toDate = document.getElementById("reportToDate").value;
  if (!fromDate || !toDate) { alert("Please select both From and To dates."); return; }
  const rows = bookingReportRows_(fromDate, toDate);
  if (!rows.length) {
    if (format === "preview") { reportPreviewEmpty_("reportModalBackdrop", "No bookings found for the selected date range."); return; }
    alert("No bookings found for the selected date range."); return;
  }
  const headers = BOOKING_REPORT_HEADERS_, tableRows = bookingReportTable_(rows);
  if (format === "preview") {
    showReportPreview_("reportModalBackdrop", {
      title: "Vehicle Booking Report", meta: `${fromDate} to ${toDate} · ${rows.length} booking${rows.length === 1 ? "" : "s"}`,
      headers, tableRows, onExcel: () => runBookingReport_("excel"), onPdf: () => runBookingReport_("pdf")
    });
    return;
  }
  if (format === "pdf") {
    const html = `<html><head><title>Vehicle Booking Report</title><style>body { font-family: Arial, sans-serif; padding: 20px; } h2 { text-align: left; color: #00245E; margin-bottom: 5px; } p { text-align: left; font-size: 12px; color: #555; margin-top: 0; margin-bottom: 20px; } table { width: 100%; border-collapse: collapse; font-size: 11px; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; } th { background-color: #00245E; color: white; }</style></head><body><h2>Vehicle Booking Report</h2><p>From ${fromDate} To ${toDate}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const w = window.open('', '_blank'); w.document.write(html); w.document.close(); w.focus();
    setTimeout(() => { w.print(); w.close(); }, 500);
  } else if (format === "excel") {
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #000; padding: 5px; text-align: left; } th { background-color: #00245E; color: #fff; }</style></head><body><h2>Vehicle Booking Report</h2><p>From ${fromDate} To ${toDate}</p><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "application/vnd.ms-excel" }));
    const link = document.createElement("a"); link.href = url; link.download = `Booking_Report_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }
}
document.addEventListener("DOMContentLoaded", () => {
  const reportBtn = document.getElementById("downloadReportBtn");
  const reportModal = document.getElementById("reportModalBackdrop");
  if (!reportBtn || !reportModal) return;
  reportBtn.addEventListener("click", () => {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("reportFromDate").value = today; document.getElementById("reportToDate").value = today;
    reportPreviewReset_("reportModalBackdrop");
    reportModal.classList.add("open");
  });
  document.getElementById("closeReportModalBtn")?.addEventListener("click", () => reportModal.classList.remove("open"));
  document.getElementById("runBookingReportBtn")?.addEventListener("click", () => runBookingReport_("preview"));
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

