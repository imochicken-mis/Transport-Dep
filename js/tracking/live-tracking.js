// ===================================================================
// 15. LIVE TRACKING
// ===================================================================
async function loadTracking() {
  if (!map) {
    map = L.map("map").setView([7.8731, 80.7718], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
  }
  const select = document.getElementById("trackVehicleSelect");
  try {
    const vehicles = cache.Vehicles || (await Api.list("Vehicles"));
    cache.Vehicles = vehicles;
    select.innerHTML = vehicles.map((v) => `<option value="${v["Vehicle No"]}">${v["Vehicle No"]} — ${v.Type || ""}</option>`).join("");
  } catch (err) { select.innerHTML = `<option>Couldn't load vehicles</option>`; }

  try {
    const points = await Api.list("Tracking"); markersLayer.clearLayers();
    const latest = {}; points.forEach((p) => (latest[p.VehicleID] = p));
    const rows = Object.values(latest);
    rows.forEach((p) => { if (!p.Latitude || !p.Longitude) return; L.marker([Number(p.Latitude), Number(p.Longitude)]).addTo(markersLayer).bindPopup(`<b>${p.VehicleID}</b><br>${p.Timestamp}`); });
    document.getElementById("trackList").innerHTML = rows.length ? rows.map((p) => `<p>🚚 <b>${p.VehicleID}</b> — last seen ${p.Timestamp}</p>`).join("") : "<p>No positions reported yet.</p>";
  } catch (err) { document.getElementById("trackList").innerHTML = `Couldn't load positions (${err.message})`; }
}

document.getElementById("pushLocationBtn")?.addEventListener("click", () => {
  const vehicleId = document.getElementById("trackVehicleSelect").value;
  const status = document.getElementById("pushStatus");
  if (!vehicleId) { status.textContent = "Select a vehicle first."; return; }
  if (!navigator.geolocation) { status.textContent = "Geolocation isn't supported."; return; }

  status.textContent = "Getting position…";
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await Api.add("Tracking", { VehicleID: vehicleId, Latitude: pos.coords.latitude, Longitude: pos.coords.longitude, Speed: pos.coords.speed || 0, Timestamp: new Date().toLocaleString() });
        status.textContent = "Position sent ✓"; loadTracking();
      } catch (err) { status.textContent = "Couldn't send: " + err.message; }
    },
    (err) => (status.textContent = "Location error: " + err.message), { enableHighAccuracy: true }
  );
});


