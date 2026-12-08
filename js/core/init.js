// ===================================================================
// 20. INIT
// ===================================================================
(async function init() {
  const statusEl = document.getElementById("apiStatus");
  try {
    const isConnected = await Api.ping();
    statusEl.textContent = isConnected ? "✅ connected" : "❌ not connected";
    statusEl.style.color = isConnected ? "var(--green)" : "var(--red)";
    if (!isConnected) console.warn("⚠️ API not reachable. Check API_URL in config.js");
  } catch (err) { statusEl.textContent = "❌ error: " + err.message; statusEl.style.color = "var(--red)"; }
  loadDashboard();
})();

