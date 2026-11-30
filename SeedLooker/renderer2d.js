import {
  CHUNK_SIZE,
  getSeed,
  initWorld,
  getColumnData,
  getSliceBlock,
  scanRadius,
} from './worldGen.js';
import { state, syncURL, loadCommunityData } from './mapState.js';
import { clearChunkCache, drawMap, resizeCanvas } from './mapCanvas.js';

const canvas = document.getElementById('world-canvas');
const wrapper = document.getElementById('map-wrapper');

function bindResultClicks(listEl) {
  listEl.querySelectorAll('.scan-item').forEach((item) => {
    item.addEventListener('click', () => {
      const x = parseInt(item.dataset.x, 10);
      const y = parseInt(item.dataset.y, 10);
      const z = parseInt(item.dataset.z, 10);
      if (Number.isNaN(x)) return;
      state.camX = x;
      state.camZ = z;
      state.lockedCoord = { x, y, z };
      document.getElementById('jump-x').value = x;
      document.getElementById('jump-z').value = z;
      syncURL();
      drawMap();
    });
  });
}

function loadSeed(seedStr) {
  initWorld(seedStr);
  clearChunkCache();
  const listEl = document.getElementById('scan-results');
  listEl.innerHTML = '';

  const worldPins = state.verifiedMapData[seedStr]?.pins || [];
  if (worldPins.length > 0) {
    listEl.innerHTML = worldPins
      .map(
        (p) =>
          '<div class="scan-item" data-x="' + p.x + '" data-y="' + p.y + '" data-z="' + p.z + '">' +
            '<span>📍 <strong>' + p.name + '</strong></span>' +
            '<span class="val-green">' + p.x + ', ' + p.y + ', ' + p.z + '</span>' +
          '</div>'
      )
      .join('');
    bindResultClicks(listEl);
  }

  syncURL();
  drawMap();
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
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragged = true;
    state.camX -= dx / state.zoom;
    state.camZ -= dy / state.zoom;
    dragX = e.clientX;
    dragY = e.clientY;
    drawMap();
  }

  if (mx >= 0 && mz >= 0 && mx <= canvas.width && mz <= canvas.height) {
    const wx = Math.floor((mx - canvas.width / 2) / state.zoom + state.camX);
    const wz = Math.floor((mz - canvas.height / 2) / state.zoom + state.camZ);
    const col = getColumnData(wx, wz);
    const mode = document.getElementById('view-mode').value;
    const sliceY = parseInt(document.getElementById('y-level').value, 10);

    document.getElementById('hud-coords').textContent =
      wx + ', ' + (mode === 'slice' ? sliceY : col.height) + ', ' + wz;
    document.getElementById('hud-chunk').textContent =
      Math.floor(wx / CHUNK_SIZE) + ', ' + Math.floor(wz / CHUNK_SIZE);
    document.getElementById('hud-biome').textContent =
      mode === 'slice' ? getSliceBlock(wx, sliceY, wz, col.height).name + ' (' + col.biome + ')' : col.biome;
  }
});

window.addEventListener('pointerup', (e) => {
  if (isDragging && !dragged && wrapper.contains(e.target)) {
    const rect = canvas.getBoundingClientRect();
    const wx = Math.floor((e.clientX - rect.left - canvas.width / 2) / state.zoom + state.camX);
    const wz = Math.floor((e.clientY - rect.top - canvas.height / 2) / state.zoom + state.camZ);
    const col = getColumnData(wx, wz);
    const mode = document.getElementById('view-mode').value;
    const wy = mode === 'slice' ? parseInt(document.getElementById('y-level').value, 10) : col.height + 1;

    state.lockedCoord = { x: wx, y: wy, z: wz };
    document.getElementById('jump-x').value = wx;
    document.getElementById('jump-z').value = wz;
    syncURL();
    drawMap();
  }
  isDragging = false;
  wrapper.style.cursor = 'grab';
});

wrapper.addEventListener('dblclick', async () => {
  try {
    const mod = await import('./renderer3d.js');
    mod.open3DInspector(state.lockedCoord.x, state.lockedCoord.z);
  } catch (err) {
    alert('3D Inspector error: ' + err.message);
  }
});

wrapper.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.5, Math.min(24, state.zoom * (e.deltaY < 0 ? 1.25 : 0.8)));
    drawMap();
  },
  { passive: false }
);

window.addEventListener('resize', resizeCanvas);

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
  drawMap();
});

document.getElementById('y-level').addEventListener('input', (e) => {
  document.getElementById('y-val').textContent = 'Y = ' + e.target.value;
  drawMap();
});

document.getElementById('btn-scan').addEventListener('click', () => {
  const target = document.getElementById('scan-target').value;
  const listEl = document.getElementById('scan-results');
  const hits = scanRadius(state.camX, state.camZ, target, 2500);

  if (hits.length === 0) {
    listEl.innerHTML = '<div class="scan-item"><span>No ' + target + ' within 2,500m</span></div>';
    return;
  }

  listEl.innerHTML = hits
    .map(
      (h) =>
        '<div class="scan-item" data-x="' + h.x + '" data-y="' + h.y + '" data-z="' + h.z + '">' +
          '<span><strong>' + h.x + ', ' + h.y + ', ' + h.z + '</strong></span>' +
          '<span class="val-blue">' + h.dist + 'm away</span>' +
        '</div>'
    )
    .join('');

  bindResultClicks(listEl);
});

document.getElementById('btn-jump').addEventListener('click', () => {
  const jx = parseInt(document.getElementById('jump-x').value, 10) || 0;
  const jz = parseInt(document.getElementById('jump-z').value, 10) || 0;
  state.camX = jx;
  state.camZ = jz;
  state.lockedCoord = { x: jx, y: getColumnData(jx, jz).height + 1, z: jz };
  syncURL();
  drawMap();
});

document.getElementById('btn-copy-tp').addEventListener('click', () => {
  const c = state.lockedCoord;
  const code = '// BloxdWorldCode SeedLooker (' + getSeed() + ')\napi.setPosition(myId, [' + c.x + ', ' + c.y + ', ' + c.z + ']);';
  navigator.clipboard.writeText(code);
  const btn = document.getElementById('btn-copy-tp');
  btn.textContent = '✅ Copied!';
  setTimeout(() => (btn.textContent = '📋 Copy TP Code'), 2000);
});

document.getElementById('btn-open-3d')?.addEventListener('click', async () => {
  try {
    const mod = await import('./renderer3d.js');
    mod.open3DInspector(state.lockedCoord.x, state.lockedCoord.z);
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
state.camX = parseInt(params.get('x'), 10) || 0;
state.camZ = parseInt(params.get('z'), 10) || 0;
document.getElementById('seed-input').value = startSeed;

loadSeed(startSeed);
resizeCanvas();
loadCommunityData(() => loadSeed(getSeed()));
