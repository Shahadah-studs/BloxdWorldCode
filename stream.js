// === 1. CLOUDINARY CONFIGURATION ===
const CLOUD_NAME = "lvqsdltj"; 
const UPLOAD_PRESET = "bloxd_streams"; 
const CLOUDINARY_URL = `https://cloudinary.com/v1_1/{CLOUD_NAME}/image/upload`;
const STREAM_TAG = "bloxd_stream";
const UPLOAD_URL = `https://cloudinary.com/v1_1/{CLOUD_NAME}/image/upload`;
const LIST_URL = `https://cloudinary.com/v1_1/{CLOUD_NAME}/image/list/${STREAM_TAG}.json`;

// === 2. DOM ELEMENTS ===
const streamForm = document.getElementById("streamForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");
const streamsGrid = document.getElementById("streamsGrid");

// === 3. FETCH & RENDER EVERYONE'S STREAMS FROM CLOUDINARY ===
async function loadPublicStreams() {
  try {
    // Cache-busting timestamp ensures visitors see new posts quickly
    const response = await fetch(`${LIST_URL}?t=${Date.now()}`);

    if (response.status === 404) {
      streamsGrid.innerHTML = `<p style="color: #94a3b8;">No streams posted yet. Upload the first one!</p>`;
      return;
    }

    if (!response.ok) {
      throw new Error("Could not fetch list. Make sure 'Resource list' is unchecked in Cloudinary Security settings.");
    }

    const data = await response.json();
    const resources = data.resources || [];

    if (resources.length === 0) {
      streamsGrid.innerHTML = `<p style="color: #94a3b8;">No streams posted yet. Upload the first one!</p>`;
      return;
    }

    // Sort newest first
    resources.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    streamsGrid.innerHTML = "";

    resources.forEach((item) => {
      // Read custom metadata saved on the image
      const custom = item.context?.custom || {};
      const title = escapeHTML(custom.title || "Bloxd.io Stream");
      const streamer = escapeHTML(custom.streamer || "Bloxd Player");
      const url = encodeURI(custom.url || "https://bloxd.io");
      const dateStr = new Date(item.created_at).toLocaleDateString();

      // Build optimized Cloudinary image URL from public_id
      const imageUrl = `https://cloudinary.com{CLOUD_NAME}/image/upload/f_auto,q_auto/v${item.version}/${item.public_id}.${item.format}`;

      const card = document.createElement("article");
      card.className = "stream-card";
      card.innerHTML = `
        <div class="thumb-wrapper">
          <span class="badge">STREAM</span>
          <img src="${imageUrl}" alt="${title}" loading="lazy" />
        </div>
        <div class="stream-info">
          <div>
            <h3>${title}</h3>
            <p class="stream-meta">By <strong>${streamer}</strong> • ${dateStr}</p>
          </div>
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="watch-btn">
            Watch Stream ↗
          </a>
        </div>
      `;

      streamsGrid.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    streamsGrid.innerHTML = `<p style="color: tomato;">${error.message}</p>`;
  }
}

// === 4. UPLOAD IMAGE + STREAM METADATA TO CLOUDINARY ===
streamForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Strip '|' and '=' because Cloudinary uses them as separators in context strings
  const clean = (str) => str.replace(/[|=]/g, " ").trim();

  const streamer = clean(document.getElementById("streamerName").value);
  const title = clean(document.getElementById("streamTitle").value);
  const url = document.getElementById("streamUrl").value.trim();
  const file = document.getElementById("thumbnailFile").files[0];

  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    setStatus("Image must be under 5 MB.", "tomato");
    return;
  }

  submitBtn.disabled = true;
  setStatus("Uploading stream to Cloudinary...", "#38bdf8");

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);
    formData.append("tags", STREAM_TAG);
    // Store title, streamer, and stream URL directly inside Cloudinary metadata!
    formData.append("context", `title=${title}|streamer=${streamer}|url=${url}`);

    const response = await fetch(UPLOAD_URL, {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || "Cloudinary upload failed.");
    }

    streamForm.reset();
    setStatus("Published! Note: Cloudinary's public list can take up to 1 minute to refresh for everyone.", "#4ade80");

    // Reload feed immediately (and again after a few seconds as CDN updates)
    loadPublicStreams();
    setTimeout(loadPublicStreams, 15000);
  } catch (error) {
    console.error(error);
    setStatus(`Error: ${error.message}`, "tomato");
  } finally {
    submitBtn.disabled = false;
  }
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

// Load all community streams on page open
loadPublicStreams();
