// === 1. CLOUDINARY CONFIGURATION ===
const CLOUD_NAME = "lvqsdltj"; // Replace with your Cloudinary Cloud Name
const UPLOAD_PRESET = "bloxd_streams"; 
const CLOUDINARY_URL = `https://cloudinary.com/v1_1/{CLOUD_NAME}/image/upload`;

// === 2. DOM ELEMENTS ===
const streamForm = document.getElementById("streamForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");
const streamsGrid = document.getElementById("streamsGrid");
const clearLocalBtn = document.getElementById("clearLocalBtn");

// === 3. DEFAULT / HARDCODED STREAMS (Visible to everyone) ===
const defaultStreams = [
  {
    streamer: "Shahadah_Studios",
    title: "Testing New BloxdWorldCode API & Custom Lobby!",
    url: "https://bloxd.io",
    thumbnail: "favicon1.png",
    date: "Featured"
  }
];

// Load saved posts from browser localStorage + default streams
function getStreams() {
  const saved = JSON.parse(localStorage.getItem("bwc_streams") || "[]");
  return [...saved, ...defaultStreams];
}

// === 4. RENDER STREAM CARDS ===
function renderStreams() {
  const streams = getStreams();
  streamsGrid.innerHTML = "";

  streams.forEach((item) => {
    const card = document.createElement("article");
    card.className = "stream-card";

    // Sanitize text to prevent HTML injection
    const safeTitle = escapeHTML(item.title);
    const safeStreamer = escapeHTML(item.streamer);
    const safeUrl = encodeURI(item.url);

    card.innerHTML = `
      <div class="thumb-wrapper">
        <span class="badge">STREAM</span>
        <img src="${item.thumbnail}" alt="${safeTitle}" loading="lazy" />
      </div>
      <div class="stream-info">
        <div>
          <h3>${safeTitle}</h3>
          <p class="stream-meta">By <strong>${safeStreamer}</strong> • ${item.date}</p>
        </div>
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="watch-btn">
          Watch Stream ↗
        </a>
      </div>
    `;

    streamsGrid.appendChild(card);
  });
}

// === 5. CLOUDINARY REST API UPLOAD ===
async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  // Optional: tag uploads for easy filtering in Cloudinary
  formData.append("tags", "bloxdworldcode,stream");

  const response = await fetch(CLOUDINARY_URL, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const errData = await response.json();
    throw new Error(errData.error?.message || "Cloudinary upload failed.");
  }

  const data = await response.json();
  // Returns the HTTPS hosted image URL (with auto format/quality optimization)
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
}

// === 6. HANDLE FORM SUBMISSION ===
streamForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const streamer = document.getElementById("streamerName").value.trim();
  const title = document.getElementById("streamTitle").value.trim();
  const url = document.getElementById("streamUrl").value.trim();
  const fileInput = document.getElementById("thumbnailFile");
  const file = fileInput.files[0];

  if (!file) return;

  // Basic file size check (max 5 MB)
  if (file.size > 5 * 1024 * 1024) {
    setStatus("Image must be under 5 MB.", "tomato");
    return;
  }

  submitBtn.disabled = true;
  setStatus("Uploading thumbnail to Cloudinary...", "#38bdf8");

  try {
    // 1. Upload image to Cloudinary REST API
    const imageUrl = await uploadToCloudinary(file);

    // 2. Save stream entry
    const newStream = {
      streamer,
      title,
      url,
      thumbnail: imageUrl,
      date: new Date().toLocaleDateString()
    };

    const existing = JSON.parse(localStorage.getItem("bwc_streams") || "[]");
    existing.unshift(newStream);
    localStorage.setItem("bwc_streams", JSON.stringify(existing));

    // 3. Reset UI & refresh grid
    streamForm.reset();
    renderStreams();
    setStatus("Stream published! Image hosted on Cloudinary.", "#4ade80");
  } catch (error) {
    console.error(error);
    setStatus(`Error: ${error.message}`, "tomato");
  } finally {
    submitBtn.disabled = false;
  }
});

// Clear locally cached posts
clearLocalBtn.addEventListener("click", () => {
  localStorage.removeItem("bwc_streams");
  renderStreams();
  setStatus("Local test posts cleared.", "#94a3b8");
});

function setStatus(msg, color) {
  statusMessage.textContent = msg;
  statusMessage.style.color = color;
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

// Initial load
renderStreams();
