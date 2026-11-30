import {
  CHUNK_SIZE,
  getSeed,
  initWorld,
  getColumnData,
  getSliceBlock,
  scanRadius,
} from './worldGen.js';

const canvas = document.getElementById('world-canvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('map-wrapper');
const chunkCache = new Map();

let camX = 0;
let camZ = 0;
let zoom = 4;
let lockedCoord = { x: 0, y: 64, z: 0 };

let verifiedSeeds = [];
let verifiedMapData = {};

async function loadCommunityData() {
  try {
    const [seedsRes, mapRes] = await Promise.all([
      fetch('./seeds.json'),
      fetch('./map.json'),
    ]);
    if (seedsRes.ok) {
      const sJson = await seedsRes.json();
      verifiedSeeds = sJson.seeds || [];
    }
    if (mapRes.ok) {
      const mJson = await mapRes.json();
      verifiedMapData = mJson.worlds || {};
    }
    draw();
  } catch (err) {
    console.warn('Community JSON files not loaded yet:', err);
  }
}

function getChunkCanvas(cx, cz, mode, sliceY) {
  const key = `${cx},${cz},${mode},${sliceY}`;
  if (chunkCache.has(key)) return chunkCache.get(key);

  const off = document.createElement('canvas');
  off.width = CHUNK_SIZE;
  off.height = CHUNK_SIZE;
  const octx = off.getContext('2d');
  const img = octx.createImageData(CHUNK_SIZE, CHUNK_SIZE);
  const data = img.data;

  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wz = cz * CHUNK_SIZE + lz;
      const col = getColumnData(wx, wz);
      const pixel = mode === 'slice' ? getSliceBlock(wx, sliceY, wz, col.height) : col;

      const idx = (lz * CHUNK_SIZE + lx) * 4;
      data[idx] = pixel.r;
      data[idx + 1] = pixel.g;
      data[idx + 2] = pixel.b;
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);
  chunkCache.set(key, off);
  return off;
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#090c10';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;

  const mode = document.getElementById('view-mode').value;
  const sliceY = parseInt(document.getElementById('y-level').value, 10);

  const halfW = w / 2 / zoom;
  const halfH = h / 2 / zoom;
  const minCX = Math.floor((camX - halfW) / CHUNK_SIZE) - 1;
  const maxCX = Math.floor((camX + halfW) / CHUNK_SIZE) + 1;
  const minCZ = Math.floor((camZ - halfH) / CHUNK_SIZE) - 1;
  const maxCZ = Math.floor((camZ + halfH) / CHUNK_SIZE) + 1;
  const chunkPx = CHUNK_SIZE * zoom;

  for (let cx = minCX; cx <= maxCX; cx++) {
    for (let cz = minCZ; cz <= maxCZ; cz++) {
      const img = getChunkCanvas(cx, cz, mode, sliceY);
      const sx = Math.floor((cx * CHUNK_SIZE - camX) * zoom + w / 2);
      const sy = Math.floor((cz * CHUNK_SIZE - camZ) * zoom + h / 2);
      ctx.drawImage(img, sx, sy, Math.ceil(chunkPx), Math.ceil(chunkPx));

      if (zoom >= 2.5) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.strokeRect(sx, sy, chunkPx, chunkPx);
      }
    }
  }

  // Spawn (0, 0) Crosshair
  const ox = (0 - camX) * zoom + w / 2;
  const oy = (0 - camZ) * zoom + h / 2;
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox - 8, oy);
  ctx.lineTo(ox + 8, oy);
  ctx.moveTo(ox, oy - 8);
  ctx.lineTo(ox, oy + 8);
  ctx.stroke();

  // Community Verified Pins from map.json
  const activeSeed = getSeed();
  const worldPins = verifiedMapData[activeSeed]?.pins || [];
  worldPins.forEach((pin) => {
    const sx = (pin.x - camX) * zoom + w / 2;
    const sy = (pin.z - camZ) * zoom + h / 2;

    ctx.fillStyle =
      pin.type === 'ore'
        ? '#22d3ee'
        : pin.type === 'structure'
          ? '#f59e0b'
          : '#a855f7';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (zoom >= 1.5) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText(`${pin.name} (${pin.x}, ${pin.y}, ${pin.z})`, sx + 9, sy + 4);
    }
  });

  // User Locked Pin
  const px = (lockedCoord.x - camX) * zoom + w / 2;
  const py = (lockedCoord.z - camZ) * zoom + h / 2;
  ctx.fillStyle = '#3fb950';
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const isVerified = verifiedSeeds.some((s) => s.seed === activeSeed);
  document.getElementById('top-seed').textContent = isVerified
    ? `${activeSeed} ✓ Verified`
    : activeSeed;
  document.getElementById('top-center').textContent = `${Math.round(camX)}, ${Math.round(camZ)}`;
  document.getElementById('top-zoom').textContent = `${zoom.toFixed(1)}x`;
}

function resizeCanvas() {
  canvas.width = wrapper.clientWidth || window.innerWidth - 350;
  canvas.height = wrapper.clientHeight || window.innerHeight;
  draw();
}
window.addEventListener('resize', resizeCanvas);

function syncURL() {
  const params = new URLSearchParams();
  params.set('seed', getSeed());
  params.set('x', Math.round(camX));
  params.set('z', Math.round(camZ));
  history.replaceState(null, '', '?' + params.toString());
}

function loadSeed(seedStr) {
  initWorld(seedStr);
  chunkCache.clear();
  document.getElementById('scan-results').innerHTML = '';

  const worldPins = verifiedMapData[seedStr]?.pins || [];
  if (worldPins.length > 0) {
    const listEl = document.getElementById('scan-results');
    listEl.innerHTML = worldPins
      .map(
        (p) =>
          `<div class="scan-item" data-x="${p.x}" data-y="${p.y}" data-z="${p.z}">
            <span>📍 <strong>${p.name}</strong></span>
            <span class="val-green">${p.x}, ${p.y}, ${p.z}</span>
          </div>`
      )
      .join('');
    bindResultClicks(listEl);
  }

  syncURL();
  draw();
}

function bindResultClicks(listEl) {
  listEl.querySelectorAll('.scan-item').forEach((item) => {
    item.addEventListener('click', () => {
      const x = parseInt(item.dataset.x, 10);
      const y = parseInt(item.dataset.y, 10);
      const z = parseInt(item.dataset.z, 10);
      if (Number.isNaN(x)) return;
      camX = x;
      camZ = z;
      lockedCoord = { x, y, z };
      document.getElementById('jump-x').value = x;
      document.getElementById('jump-z').value = z;
      syncURL();
      draw();
    });
  });
}

// --- POINTER PANNING, ZOOMING & PIN LOCKING ---
canvas.style.touchAction = 'none';
let isDragging = false;
let dragX = 0;
let dragY = 0;
let dragged = false;

wrapper.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  isDragging = true;
  dragged = false;
  dragX = e.clientX;
  dragY = e.clientY;
  wrapper.style.cursor = 'grabbing';
});

window.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const mz = e.clientY - rect.top;

  if (isDragging) {
    const dx = e.clientX - dragX;
    const dy = e.clientY - dragY;
    if (Math.abs(dx) > 2 || Math.abs(dz) > 2) dragged = true;
    camX -= dx / zoom;
    camZ -= dy / zoom;
    dragX = e.clientX;
    dragY = e.clientY;
    draw();
  }

  if (mx >= 0 && mz >= 0 && mx <= canvas.width && mz <= canvas.height) {
    const wx = Math.floor((mx - canvas.width / 2) / zoom + camX);
    const wz = Math.floor((mz - canvas.height / 2) / zoom + camZ);
    const col = getColumnData(wx, wz);
    const mode = document.getElementById('view-mode').value;
    const sliceY = parseInt(document.getElementById('y-level').value, 10);

    document.getElementById('hud-coords').textContent = `${wx}, ${mode === 'slice' ? sliceY : col.height}, ${wz}`;
    document.getElementById('hud-chunk').textContent = `${Math.floor(wx / CHUNK_SIZE)}, ${Math.floor(wz / CHUNK_SIZE)}`;
    document.getElementById('hud-biome').textContent =
      mode === 'slice' ? `${getSliceBlock(wx, sliceY, wz, col.height).name} (${col.biome})` : col.biome;
  }
});

window.addEventListener('pointerup', (e) => {
  if (isDragging && !dragged && wrapper.contains(e.target)) {
    const rect = canvas.getBoundingClientRect();
    const wx = Math.floor((e.clientX - rect.left - canvas.width / 2) / zoom + camX);
    const wz = Math.floor((e.clientY - rect.top - canvas.height / 2) / zoom + camZ);
    const col = getColumnData(wx, wz);
    const mode = document.getElementById('view-mode').value;
    const wy = mode === 'slice' ? parseInt(document.getElementById('y-level').value, 10) : col.height + 1;

    lockedCoord = { x: wx, y: wy, z: wz };
    document.getElementById('jump-x').value = wx;
    document.getElementById('jump-z').value = wz;
    syncURL();
    draw();
  }
  isDragging = false;
  wrapper.style.cursor = 'grab';
});

wrapper.addEventListener('dblclick', async () => {
  try {
    const mod = await import('./renderer3d.js');
    mod.open3DInspector(lockedCoord.x, lockedCoord.z);
  } catch (err) {
    alert('3D Inspector error: ' + err.message);
  }
});

wrapper.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoom = Math.max(0.5, Math.min(24, zoom * (e.deltaY < 0 ? 1.25 : 0.8)));
    draw();
  },
  { passive: false }
);

// --- SIDEBAR CONTROLS ---
document.getElementById('btn-load').addEventListener('click', () => {
  loadSeed(document.getElementById('seed-input').value.trim() || 'BloxdElite2026');
});

document.getElementById('btn-random').addEventListener('click', () => {
  const rnd = String(Math.floor(100000000 + Math.random() * 900000000));
  document.getElementById('seed-input').value = rnd;
  loadSeed(rnd);
});

document.getElementById('view-mode').addEventListener('change', (e) => {
  const isSlice = e.target.value === 'slice';
  document.getElementById('y-slider-group').classList.toggle('disabled-group', !isSlice);
  draw();
});

document.getElementById('y-level').addEventListener('input', (e) => {
  document.getElementById('y-val').textContent = `Y = ${e.target.value}`;
  draw();
});


document.getElementById('btn-scan').addEventListener('click', () => {
const target = document.getElementById('scan-target').value;
const listEl = document.getElementById('scan-results');
const hits = scanRadius(camX, camZ, target, 2500);
if (hits.length === 0) {
listEl.innerHTML = <div class="scan-item"><span>No ${target} within 2,500m</span></div>;
return;
}
listEl.innerHTML = hits
.map(
(h) =>
<div class="scan-item" data-x="${h.x}" data-y="${h.y}" data-z="${h.z}"> <span><strong>${h.x}, ${h.y}, ${h.z}</strong></span> <span class="val-blue">${h.dist}m away</span> </div>
)
.join('');
bindResultClicks(listEl);
});
document.getElementById('btn-jump').addEventListener('click', () => {
const jx = parseInt(document.getElementById('jump-x').value, 10) || 0;
const jz = parseInt(document.getElementById('jump-z').value, 10) || 0;
camX = jx;
camZ = jz;
lockedCoord = { x: jx, y: getColumnData(jx, jz).height + 1, z: jz };
syncURL();
draw();
});
document.getElementById('btn-copy-tp').addEventListener('click', () => {
const code = // BloxdWorldCode SeedLooker (${getSeed()})\napi.setPosition(myId, [${lockedCoord.x}, ${lockedCoord.y}, ${lockedCoord.z}]);;
navigator.clipboard.writeText(code);
const btn = document.getElementById('btn-copy-tp');
btn.textContent = '✅ Copied!';
setTimeout(() => (btn.textContent = '📋 Copy TP Code'), 2000);
});
document.getElementById('btn-open-3d')?.addEventListener('click', async () => {
try {
const mod = await import('./renderer3d.js');
mod.open3DInspector(lockedCoord.x, lockedCoord.z);
} catch (err) {
alert('3D Inspector error: ' + err.message);
}
});
document.getElementById('btn-share').addEventListener('click', () => {
syncURL();
navigator.clipboard.writeText(window.location.href);
const btn = document.getElementById('btn-share');
btn.textContent = '✅ Copied';
setTimeout(() => (btn.textContent = '🔗 Share'), 2000);
});
// Startup
const params = new URLSearchParams(window.location.search);
const startSeed = params.get('seed') || 'BloxdElite2026';
camX = parseInt(params.get('x'), 10) || 0;
camZ = parseInt(params.get('z'), 10) || 0;
document.getElementById('seed-input').value = startSeed;
loadSeed(startSeed);
resizeCanvas();
loadCommunityData();
