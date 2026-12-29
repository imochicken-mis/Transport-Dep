// ===================================================================
// KPI ANALYSIS PAGE — tab row: "Overall Dashboard" + one tab for each KPI of the department on screen
// ===================================================================
function kpiTabInfo_(id) {
  const d = kpiDefById_(id);
  if (d) return { no: kpiShownNo_(d), name: d.name };
  const names = { kpi1: "Trips Completion Rate", kpi2: "Trips per Driver", kpi3: "Fuel Efficiency" };
  return { no: "KPI 0" + id.slice(3), name: names[id] || "" };
}

function renderKpiPageTabs_() {
  const bar = document.getElementById("kpiPageTabs"); if (!bar) return;
  const ids = kpiIdsOfDept_(), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  bar.querySelectorAll(".kpi-page-tab[data-kpi]:not([data-kpi=''])").forEach((b) => b.remove());
  const html = ids.map((id) => { const k = kpiTabInfo_(id); return `<button type="button" class="kpi-page-tab" data-kpi="${esc(id)}" title="${esc(k.name)}">${esc(k.no)}</button>`; }).join("");
  bar.querySelector(".kpi-page-tab[data-kpi='']").insertAdjacentHTML("afterend", html);
  markKpiPageTab_();
}

function markKpiPageTab_() {
  const open = currentKpiDetailId_ || "";
  document.querySelectorAll("#kpiPageTabs .kpi-page-tab").forEach((b) => b.classList.toggle("active", b.dataset.kpi === open));
  // the KPI heading card sticks just under the tab row
  const h = document.getElementById("kpiPageTabs")?.offsetHeight;
  if (h) document.getElementById("view-kpi").style.setProperty("--kpi-tabs-h", h + "px");
}

document.getElementById("kpiPageTabs")?.addEventListener("click", (e) => {
  const dept = e.target.closest(".kpi-dept-btn");
  // another department while one KPI is open: back to that department's overview (the switch itself is in kpi-dept.js)
  if (dept && currentKpiDetailId_ && dept.dataset.dept !== kpiDept_) { closeKpiDetail(); renderKpiDashboard_(); return; }
  const tab = e.target.closest(".kpi-page-tab"); if (!tab) return;
  const id = tab.dataset.kpi;
  if (!id) { if (currentKpiDetailId_) { closeKpiDetail(); renderKpiDashboard_(); } return; }
  if (id === currentKpiDetailId_) return;
  const k = kpiTabInfo_(id);
  openKpiDetail_(id, `${k.no} — ${k.name}`, !!currentKpiDetailId_);   // switching KPI keeps the chosen Year / Month
  markKpiPageTab_();
});

// keep the tabs in step with the cards, the department buttons and the open KPI
(function () {
  const dept = applyKpiDeptCards_, open = openKpiDetail_, close = closeKpiDetail;
  applyKpiDeptCards_ = function () { const r = dept.apply(this, arguments); renderKpiPageTabs_(); return r; };
  openKpiDetail_ = function () { const r = open.apply(this, arguments); markKpiPageTab_(); return r; };
  closeKpiDetail = function () { const r = close.apply(this, arguments); markKpiPageTab_(); return r; };
})();
renderKpiPageTabs_();
