// ===================================================================
// 19. USER SETTINGS VIEW
// ===================================================================
const settingsBtn = document.getElementById("settingsBtn");

(function initSettingsVisibility_() {
  if (!currentUser || !settingsBtn) return;
  const isAdmin = String(currentUser.role || "").toLowerCase() === "admin";
  if (isAdmin) settingsBtn.style.display = "flex";
})();

if (settingsBtn) { settingsBtn.addEventListener("click", () => showSettingsView_()); }

const _origShowView = showView;
showView = function (key) {
  if (key === "settings") {
    navItems.forEach((b) => b.classList.remove("active"));
    views.forEach((v) => v.classList.toggle("active", v.id === "view-settings"));
    viewTitle.textContent = "User Settings";
    sidebar.classList.remove("open");
    renderSettingsView_(); return;
  }
  _origShowView(key);
};

async function showSettingsView_() { showView("settings"); }

async function renderSettingsView_() {
  const root = document.getElementById("view-settings"); if (!root) return;

  root.innerHTML = `
    <div class="view-head"><h1>👥 User Settings</h1><p class="sub">Manage user accounts, passwords and per-tab access permissions.</p></div>
    <div class="subtabs" id="settingsTabs" style="margin-bottom:14px;"><button type="button" class="subtab-btn active" data-stab="users">User Access</button><button type="button" class="subtab-btn" data-stab="forms">P/Form Links</button></div>
    <div id="setTabForms" style="display:none;">
    <div class="panel" style="margin-bottom:16px;"><div class="panel-head"><h2>🔗 Public Request Forms (no login)</h2></div>
      <div class="panel-body">
        ${[["All Forms (one link, 4 buttons)", "forms", "Share this one link: it shows buttons for Job Request, Vehicle Booking, Fuel Refill and IOU."], ["Job Request form", "jobrequest", "For drivers / staff to send a job request to the workshop."], ["Vehicle Booking form", "booking", "For staff to request a vehicle. It arrives as a Pending booking."], ["Fuel Refill form", "fuel", "For drivers / vehicle users to record a refill. It goes straight into Fuel Management."], ["IOU form (PIN protected)", "iou", "To record a new IOU or add a bill to an IOU. Staff need the PIN."]].map(([label, page, hint]) => {
          const url = `${API_URL}?page=${page}`;
          return `<div class="form-link-row">
            <div class="form-link-info"><b>${label}</b><span class="hint" style="margin:0;">${hint}</span></div>
            <input type="text" readonly value="${url}" class="form-link-input" onclick="this.select()">
            <button type="button" class="btn btn-primary" data-copy="${url}">📋 Copy</button>
            <a class="btn btn-amber" href="${url}" target="_blank" rel="noopener" style="text-decoration:none;">↗ Open</a>
          </div>`;
        }).join("")}
      </div></div>
    </div>
    <div id="setTabUsers">
    <div class="toolbar"><input type="search" placeholder="Search users…" id="search-users"><button class="btn btn-primary" id="saveUsersBtn">💾 Save All Changes</button></div>
    <div class="panel"><div class="panel-body table-scroll" id="usersListContainer"><p class="hint">Loading users…</p></div></div>
    <p id="usersSaveStatus" class="hint" style="margin-top:8px;"></p>
    </div>
  `;

  root.querySelectorAll("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
    const text = btn.dataset.copy, old = btn.textContent;
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    btn.textContent = "✅ Copied"; setTimeout(() => { btn.textContent = old; }, 1600);
  }));
  // Settings sub-tabs: User Access / P/Form Links
  root.querySelectorAll("#settingsTabs .subtab-btn").forEach((b) => b.addEventListener("click", () => {
    root.querySelectorAll("#settingsTabs .subtab-btn").forEach((x) => x.classList.toggle("active", x === b));
    document.getElementById("setTabUsers").style.display = b.dataset.stab === "users" ? "" : "none";
    document.getElementById("setTabForms").style.display = b.dataset.stab === "forms" ? "" : "none";
  }));
  document.getElementById("search-users")?.addEventListener("input", (e) => { paintUsersList_(e.target.value); });
  document.getElementById("saveUsersBtn")?.addEventListener("click", saveUserChanges_);

  usersCache_ = null; Object.keys(pendingChanges_).forEach((k) => delete pendingChanges_[k]);

  try { usersCache_ = await Api.list("Users"); paintUsersList_(""); }
  catch (err) { document.getElementById("usersListContainer").innerHTML = `<p class="hint">❌ Couldn't load users — ${err.message}</p>`; }
}

const SETTINGS_TABS_ = [
  { key: "dashboard", label: "Dashboard (Full)", icon: "📊" }, { key: "dashboard_kpi", label: "Dashboard > KPI", icon: "📈" },
  { key: "vehicles", label: "Vehicle Master", icon: "🚗" }, { key: "employees", label: "Employees (Full)", icon: "👨‍✈️" },
  { key: "drivers", label: "Employees > Drivers", icon: "🚙" }, { key: "mechanics", label: "Employees > Mechanics", icon: "🔧" },
  { key: "fuel", label: "Fuel", icon: "⛽" }, { key: "Lubricant", label: "Lubricant", icon: "🛢️" },
  { key: "Tyre", label: "Tyre", icon: "🛞" }, { key: "Battery", label: "Battery", icon: "🔋" },
  { key: "maintenance", label: "Maintenance (Full)", icon: "🛠️" }, { key: "serviceRecords", label: "Maintenance > Service", icon: "⚙️" },
  { key: "repairParts", label: "Maintenance > Repair", icon: "🔨" }, { key: "licenseInsurance", label: "License & Ins. (Full)", icon: "🛡️" },
  { key: "License", label: "License & Ins. > License", icon: "📄" }, { key: "Insurance", label: "License & Ins. > Insurance", icon: "🛡️" },
  { key: "Accident", label: "Accident", icon: "⚠️" }, { key: "tracking", label: "Tracking", icon: "📍" },
  { key: "bookings", label: "Vehicle Booking", icon: "📅" }, { key: "jobcards", label: "Workshop Jobs", icon: "🛠️" },
  { key: "jobrequests", label: "Job Requests", icon: "📝" }, { key: "attendance", label: "Attendance", icon: "⏱️" },
  { key: "attendance_transport", label: "Attendance > Transport", icon: "🚌" }, { key: "attendance_automobile", label: "Attendance > Automobile", icon: "🔧" },
  { key: "tripInfo", label: "Trip Info", icon: "🛣️" }, { key: "iou", label: "IOU Recorder", icon: "🧾" }
];

function userIdOf_(u) { return u.ID ?? u.Id ?? u.id; }

// Compact card per user; click opens the full access window
function paintUsersList_(filterText) {
  const container = document.getElementById("usersListContainer"); if (!container) return;
  if (!usersCache_ || !usersCache_.length) { container.innerHTML = `<p class="hint">No users found.</p>`; return; }
  const rows = usersCache_.filter((u) => JSON.stringify(u).toLowerCase().includes((filterText || "").toLowerCase()));
  if (!rows.length) { container.innerHTML = `<p class="hint">No matching users.</p>`; return; }

  const countOf = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean).length;
  const palette = ["#3B82F6", "#8B5CF6", "#F59E0B", "#EF4444", "#10B981", "#06B6D4"];
  const total = SETTINGS_TABS_.length;
  container.innerHTML = `<div class="user-tiles">` + rows.map((u, i) => {
    const id = userIdOf_(u), isAdmin = String(u.Role || "").toLowerCase() === "admin";
    const allowed = countOf(u.AllowedTabs), noEdit = countOf(u.NoEditTabs), noDel = countOf(u.NoDeleteTabs);
    const changed = pendingChanges_[id] && Object.keys(pendingChanges_[id]).length;
    const shown = allowed === 0 ? total : allowed, pct = Math.min(100, (shown / total) * 100);
    const color = isAdmin ? "#2563EB" : palette[(i + 1) % palette.length];
    return `<button type="button" class="user-tile ${changed ? "user-changed" : ""}" data-id="${id}" style="--cc:${color}">
      <span class="user-tile-top"><span class="user-tile-no">${String(i + 1).padStart(2, "0")}</span><span class="user-tile-ic">${(u.Username || "?")[0].toUpperCase()}</span></span>
      <span class="user-tile-label">${u.Username || ""} ${changed ? `<span class="user-tile-dot" title="Unsaved changes">●</span>` : ""}</span>
      <span class="user-tile-value">${allowed === 0 ? "All" : allowed}<small>${allowed === 0 ? "tabs" : "tabs allowed"}</small></span>
      <span class="user-tile-meta">${u.Role || "Staff"} · ${u.Email ? String(u.Email).replace(/</g, "&lt;") : "No email"}</span>
      <span class="user-tile-meta">${noEdit} no-edit · ${noDel} no-delete</span>
      <span class="user-tile-share"><span class="user-tile-bar"><span style="width:${pct.toFixed(0)}%"></span></span><b>${shown}/${total}</b></span>
    </button>`;
  }).join("") + `</div>`;
  container.querySelectorAll(".user-tile").forEach((t) => t.addEventListener("click", () => openUserAccessModal_(t.dataset.id)));
}

// Big window (same size as the IOU "Add Bill" window) with the permission tabs of one user
function openUserAccessModal_(id) {
  const u = usersCache_.find((x) => String(userIdOf_(x)) === String(id)); if (!u) return;
  let host = document.getElementById("userAccessBackdrop");
  if (!host) {
    host = document.createElement("div"); host.className = "modal-backdrop"; host.id = "userAccessBackdrop";
    host.addEventListener("click", (e) => { if (e.target === host) closeUserAccessModal_(); });
    document.body.appendChild(host);
  }
  host.innerHTML = `<div class="modal" style="width:min(1200px, 96vw); max-width:min(1200px, 96vw); height:92vh; max-height:92vh; display:flex; flex-direction:column; overflow:hidden;">
    <div class="modal-head"><h3>🔐 Access — ${u.Username || ""}</h3>
      <div style="display:flex; gap:10px; align-items:center;"><button type="button" class="btn btn-primary" id="userAccessSave">💾 Save Changes</button><button class="modal-close" id="userAccessClose">✕</button></div></div>
    <div class="modal-body" style="display:block; flex:1; min-height:0; overflow:auto;">${renderUserCard_(u)}</div></div>`;
  host.classList.add("open");
  document.getElementById("userAccessClose").onclick = closeUserAccessModal_;
  const card = host.querySelector(".user-card");
  wireUserCard_(card, id, u);
  document.getElementById("userAccessSave").onclick = async () => { await saveUserChanges_(); closeUserAccessModal_(); };
}
function closeUserAccessModal_() {
  document.getElementById("userAccessBackdrop")?.classList.remove("open");
  paintUsersList_(document.getElementById("search-users")?.value || "");
}

function wireUserCard_(card, id, origUser) {
  const pwdInput = card.querySelector(".pwd-input");
  const emailInput = card.querySelector(".email-input");
  emailInput.addEventListener("input", () => {
    const orig = String(origUser?.Email ?? "").trim();
    if (emailInput.value.trim() !== orig) { setPending_(id, "Email", emailInput.value.trim()); card.classList.add("user-changed"); }
    else { clearPending_(id, "Email"); checkCardChanged_(card, id); }
  });
  pwdInput.addEventListener("input", () => {
    if (pwdInput.value.trim() !== "") { setPending_(id, "Password", pwdInput.value); card.classList.add("user-changed"); }
    else { clearPending_(id, "Password"); checkCardChanged_(card, id); }
  });
  card.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener("change", () => {
      const group = cb.dataset.group; const colName = groupToColumn_(group);
      const origValue = origUser ? String(origUser[colName] || "") : "";
      const origArr = origValue.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      const currentArr = getCurrentCheckboxValue_(card, group);
      const changed = !arraysEqual_(currentArr.map((s) => s.toLowerCase()), origArr);
      if (changed) { setPending_(id, colName, currentArr.join(",")); card.classList.add("user-changed"); }
      else { clearPending_(id, colName); checkCardChanged_(card, id); }
    });
  });
}

function renderUserCard_(u) {
  const id = u.ID ?? u.Id ?? u.id;
  const pwd = pendingChanges_[id]?.Password ?? "";
  const email = String(pendingChanges_[id]?.Email ?? u.Email ?? "").replace(/"/g, "&quot;");
  const isAdmin = String(u.Role || "").toLowerCase() === "admin";
  const allowedArr = String(u.AllowedTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const noEditArr = String(u.NoEditTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const noDeleteArr = String(u.NoDeleteTabs || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const isAllAllowed = allowedArr.length === 0;

  const checkboxesFor_ = (group, arr, isAllAllowed) => SETTINGS_TABS_.map((t) => {
      const checked = group === "allowed" ? isAllAllowed || arr.includes(t.key.toLowerCase()) : arr.includes(t.key.toLowerCase());
      return `<label class="perm-chip ${group}" title="${t.label}"><input type="checkbox" data-group="${group}" data-tab="${t.key}" ${checked ? "checked" : ""}><span class="perm-icon">${t.icon}</span><span class="perm-label">${t.label}</span></label>`;
    }).join("");

  return `
    <div class="user-card" data-id="${id}">
      <div class="user-card-head">
        <div class="user-card-title"><span class="user-avatar">${(u.Username || "?")[0].toUpperCase()}</span><span class="user-uname">${u.Username || ""}</span><span class="user-role ${isAdmin ? "admin" : "staff"}">${u.Role || "Staff"}</span></div>
        <label class="user-pwd-field"><span>✉️ Email (for password reset)</span><input type="email" class="email-input" value="${email}" placeholder="name@example.com"></label>
        <label class="user-pwd-field"><span>🔑 Password</span><input type="text" class="pwd-input" value="${pwd}" placeholder="••••••• (unchanged)"></label>
      </div>
      <div class="perm-section"><div class="perm-section-title allowed-title">✅ Allowed Tabs</div><div class="perm-chip-row">${checkboxesFor_("allowed", allowedArr, isAllAllowed)}</div></div>
      <div class="perm-section"><div class="perm-section-title noedit-title">✏️ No Edit Tabs</div><div class="perm-chip-row">${checkboxesFor_("noedit", noEditArr, false)}</div></div>
      <div class="perm-section"><div class="perm-section-title nodelete-title">🗑️ No Delete Tabs</div><div class="perm-chip-row">${checkboxesFor_("nodelete", noDeleteArr, false)}</div></div>
    </div>`;
}

function groupToColumn_(group) { if (group === "allowed") return "AllowedTabs"; if (group === "noedit") return "NoEditTabs"; if (group === "nodelete") return "NoDeleteTabs"; return ""; }
function getCurrentCheckboxValue_(card, group) { const boxes = card.querySelectorAll(`input[data-group="${group}"]:checked`); return Array.from(boxes).map((b) => b.dataset.tab); }
function arraysEqual_(a, b) { if (a.length !== b.length) return false; const sa = [...a].sort(); const sb = [...b].sort(); return sa.every((v, i) => v === sb[i]); }
function setPending_(id, col, value) { if (!pendingChanges_[id]) pendingChanges_[id] = {}; pendingChanges_[id][col] = value; }
function clearPending_(id, col) { if (pendingChanges_[id]) { delete pendingChanges_[id][col]; if (Object.keys(pendingChanges_[id]).length === 0) delete pendingChanges_[id]; } }
function checkCardChanged_(card, id) { if (!pendingChanges_[id] || Object.keys(pendingChanges_[id]).length === 0) card.classList.remove("user-changed"); }

async function saveUserChanges_() {
  const status = document.getElementById("usersSaveStatus"); const btn = document.getElementById("saveUsersBtn");
  const ids = Object.keys(pendingChanges_);
  if (!ids.length) { status.textContent = "වෙනස්කම් නැහැ."; status.style.color = "#888"; return; }

  btn.disabled = true; btn.textContent = "Saving…"; status.textContent = "";
  let ok = 0, fail = 0;

  for (const id of ids) {
    const original = usersCache_.find((u) => String(u.ID ?? u.Id ?? u.id) === String(id));
    if (!original) { fail++; continue; }
    const changes = pendingChanges_[id];
    const payload = { ID: original.ID ?? original.Id ?? original.id, Username: original.Username, Role: original.Role || "Staff", AllowedTabs: changes.AllowedTabs !== undefined ? changes.AllowedTabs : original.AllowedTabs || "", NoEditTabs: changes.NoEditTabs !== undefined ? changes.NoEditTabs : original.NoEditTabs || "", NoDeleteTabs: changes.NoDeleteTabs !== undefined ? changes.NoDeleteTabs : original.NoDeleteTabs || "" };
    if (changes.Password !== undefined && changes.Password !== "") payload.Password = changes.Password;
    if (changes.Email !== undefined) payload.Email = changes.Email; else if (original.Email !== undefined) payload.Email = original.Email;

    try { await Api.update("Users", payload, currentUser.username); ok++; }
    catch (err) { fail++; console.error("Failed to update user", id, err); }
  }

  btn.disabled = false; btn.textContent = "💾 Save All Changes";
  if (fail === 0) { status.textContent = `✅ ${ok} user updated successfully.`; status.style.color = "#16a34a"; }
  else { status.textContent = `⚠️ ${ok} succeeded, ${fail} failed.`; status.style.color = "#d97706"; }

  try { usersCache_ = await Api.list("Users"); Object.keys(pendingChanges_).forEach((k) => delete pendingChanges_[k]); paintUsersList_(document.getElementById("search-users").value); } catch (_) {}
}


