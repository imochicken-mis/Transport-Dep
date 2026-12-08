// ===================================================================
// 14. VEHICLE IMAGES
// ===================================================================
// Storage: Google Drive (via Apps Script). Vehicles sheet columns:
//   "Image" (photo 1), "Image 2", "Image 3"  → Drive thumbnail URLs.
// Upload/remove happens in Vehicle Master (Images button).
// Individual Analysis only shows the photos (click = lightbox).
const VEHICLE_IMAGE_COLS_ = ["Image", "Image 2", "Image 3"];

function vehicleImageUrls_(row) {
  return VEHICLE_IMAGE_COLS_.map((c) => (row && row[c]) ? String(row[c]) : "");
}
// Drive thumbnail size swap (small for thumbs, big for lightbox)
function imgSized_(url, size) { return url ? url.replace(/sz=w\d+/, "sz=w" + size) : url; }

let currentVehicleImageNo_ = null;
let photoViewerUrls_ = [];
let photoViewerIdx_ = 0;

// ---------- Individual Analysis: photos only ----------
function updateVehicleImage_(vehicleNo, row) {
  const box = document.getElementById("vehiclePhotos"); if (!box) return;
  currentVehicleImageNo_ = vehicleNo;
  const urls = vehicleImageUrls_(row).filter(Boolean);

  const render = (list) => {
    if (currentVehicleImageNo_ !== vehicleNo) return; // user switched vehicle meanwhile
    photoViewerUrls_ = list;
    if (!list.length) { box.innerHTML = `<span class="vehicle-image-placeholder" style="display:block; text-align:center; padding:20px;">🚗 No Image</span>`; return; }
    box.innerHTML = list.map((u, i) => `<img class="vehicle-photo-thumb" data-idx="${i}" src="${imgSized_(u, 400)}" alt="Vehicle photo ${i + 1}" title="Click to enlarge">`).join("");
    box.querySelectorAll(".vehicle-photo-thumb").forEach((im) => {
      im.addEventListener("click", () => openPhotoViewer_(Number(im.dataset.idx)));
      im.addEventListener("error", () => { im.remove(); });
    });
  };

  if (urls.length) { render(urls); return; }

  // Legacy fallback: local images/vehicles/<VehicleNo>.jpg|png
  box.innerHTML = "";
  const safe = vehicleNo.replace(/[^a-zA-Z0-9]/g, "");
  const probe = (exts) => {
    if (!exts.length) { render([]); return; }
    const src = `images/vehicles/${safe}.${exts[0]}`;
    const im = new Image();
    im.onload = () => render([src]);
    im.onerror = () => probe(exts.slice(1));
    im.src = src;
  };
  probe(["jpg", "png"]);
}

// ---------- Lightbox ----------
function openPhotoViewer_(idx) {
  if (!photoViewerUrls_.length) return;
  photoViewerIdx_ = idx;
  showPhotoViewer_();
  document.getElementById("photoLightbox").classList.add("open");
}
function showPhotoViewer_() {
  const n = photoViewerUrls_.length;
  photoViewerIdx_ = (photoViewerIdx_ + n) % n;
  const u = photoViewerUrls_[photoViewerIdx_];
  document.getElementById("lightboxImg").src = u.startsWith("http") ? imgSized_(u, 1600) : u;
  document.getElementById("lightboxCount").textContent = n > 1 ? `${photoViewerIdx_ + 1} / ${n}` : "";
  document.getElementById("lightboxPrev").style.display = n > 1 ? "" : "none";
  document.getElementById("lightboxNext").style.display = n > 1 ? "" : "none";
}
function closePhotoViewer_() { document.getElementById("photoLightbox")?.classList.remove("open"); }

(function setupPhotoLightbox_() {
  const lb = document.getElementById("photoLightbox"); if (!lb) return;
  document.getElementById("lightboxClose").addEventListener("click", closePhotoViewer_);
  document.getElementById("lightboxPrev").addEventListener("click", (e) => { e.stopPropagation(); photoViewerIdx_--; showPhotoViewer_(); });
  document.getElementById("lightboxNext").addEventListener("click", (e) => { e.stopPropagation(); photoViewerIdx_++; showPhotoViewer_(); });
  lb.addEventListener("click", (e) => { if (e.target === lb) closePhotoViewer_(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closePhotoViewer_();
    else if (e.key === "ArrowLeft") { photoViewerIdx_--; showPhotoViewer_(); }
    else if (e.key === "ArrowRight") { photoViewerIdx_++; showPhotoViewer_(); }
  });
})();

// ---------- Vehicle Master: Images column + upload modal ----------
function resizeImageToJpegBase64_(file, maxSize = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("This file is not a valid image"));
      im.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(im.width, im.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(im.width * scale); canvas.height = Math.round(im.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality).split(",")[1]);
      };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

let imagesModalVehicleNo_ = null;
let imagesModalSlot_ = 1;

function vehicleRowByNo_(vehicleNo) {
  return (cache.Vehicles || []).find((v) => String(v["Vehicle No"]) === String(vehicleNo));
}

function openVehicleImagesModal_(vehicleNo) {
  imagesModalVehicleNo_ = vehicleNo;
  document.getElementById("vehicleImagesTitle").textContent = `🖼 Images — ${vehicleNo}`;
  renderVehicleImageSlots_();
  document.getElementById("vehicleImagesBackdrop").classList.add("open");
}
function closeVehicleImagesModal_() {
  document.getElementById("vehicleImagesBackdrop")?.classList.remove("open");
  // refresh the button counts in the table
  if (MODULES.vehicles && document.getElementById("tbody-vehicles")) {
    const s = document.getElementById("search-vehicles");
    paintRows("vehicles", s ? s.value : "");
  }
}

function renderVehicleImageSlots_(busySlot) {
  const row = vehicleRowByNo_(imagesModalVehicleNo_) || {};
  const urls = vehicleImageUrls_(row);
  document.getElementById("vehicleImageSlots").innerHTML = urls.map((u, i) => {
    const slot = i + 1; const busy = busySlot === slot;
    return `<div class="vimg-slot">
      <div class="vimg-preview">${u ? `<img src="${imgSized_(u, 400)}" alt="Photo ${slot}">` : `<span>No photo</span>`}</div>
      <div class="vimg-label">Photo ${slot}</div>
      <div class="vimg-actions">
        <button type="button" class="btn btn-amber" data-act="upload" data-slot="${slot}" ${busySlot ? "disabled" : ""}>${busy ? "Uploading…" : (u ? "Replace" : "Upload")}</button>
        ${u ? `<button type="button" class="btn" data-act="remove" data-slot="${slot}" ${busySlot ? "disabled" : ""}>Remove</button>` : ""}
      </div>
    </div>`;
  }).join("");
}

(function setupVehicleImagesModal_() {
  const backdrop = document.getElementById("vehicleImagesBackdrop");
  const fileInput = document.getElementById("vehicleImageFile");
  if (!backdrop || !fileInput) return;
  document.getElementById("vehicleImagesCloseBtn").addEventListener("click", closeVehicleImagesModal_);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeVehicleImagesModal_(); });

  document.getElementById("vehicleImageSlots").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-act]"); if (!btn) return;
    const slot = Number(btn.dataset.slot);
    if (btn.dataset.act === "upload") { imagesModalSlot_ = slot; fileInput.click(); return; }
    if (btn.dataset.act === "remove") {
      if (!confirm(`Remove photo ${slot} of ${imagesModalVehicleNo_}?`)) return;
      renderVehicleImageSlots_(slot);
      try {
        await Api._post({ sheet: "Vehicles", action: "deleteImage", data: { vehicleNo: imagesModalVehicleNo_, slot } });
        const row = vehicleRowByNo_(imagesModalVehicleNo_); if (row) row[VEHICLE_IMAGE_COLS_[slot - 1]] = "";
      } catch (err) { alert("⚠️ Could not remove the image.\n\n" + err.message); }
      renderVehicleImageSlots_();
    }
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0]; fileInput.value = "";
    const vehicleNo = imagesModalVehicleNo_; const slot = imagesModalSlot_;
    if (!file || !vehicleNo) return;
    if (!file.type.startsWith("image/")) { alert("Please choose an image file (JPG / PNG)."); return; }
    renderVehicleImageSlots_(slot);
    try {
      const base64 = await resizeImageToJpegBase64_(file);
      const res = await Api._post({ sheet: "Vehicles", action: "uploadImage", data: { vehicleNo, slot, mimeType: "image/jpeg", base64 } });
      const row = vehicleRowByNo_(vehicleNo); if (row) row[VEHICLE_IMAGE_COLS_[slot - 1]] = res.url + "&t=" + Date.now();
    } catch (err) {
      alert("⚠️ Image upload failed.\n\n" + err.message);
    }
    renderVehicleImageSlots_();
  });
})();


