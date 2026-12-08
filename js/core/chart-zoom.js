// ===================================================================
// 17. CHART ZOOM
// ===================================================================
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".chart-zoom-btn"); if (!btn) return;
  const targetId = btn.dataset.zoomTarget; const dir = btn.dataset.zoomDir;
  const current = chartZoomLevels_[targetId] || 1; const next = dir === "in" ? Math.min(current + 0.5, 4) : Math.max(current - 0.5, 1);
  chartZoomLevels_[targetId] = next;
  const inner = document.getElementById(targetId); if (inner) inner.style.width = `${next * 100}%`;
});


