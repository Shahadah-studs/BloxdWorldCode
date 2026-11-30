import { CHUNK_SIZE, getSeed, getColumnData, getSliceBlock } from './worldGen.js';
import { state } from './mapState.js';

const canvas = document.getElementById('world-canvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('map-wrapper');
const chunkCache = new Map();

export function clearChunkCache() {
  chunkCache.clear();
}

function getChunkCanvas(cx, cz, mode, sliceY) {
  const key = cx + ',' + cz + ',' + mode + ',' + sliceY;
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

export function drawMap() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#090c10';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;

  const mode = document.getElementById('view-mode').value;
  const sliceY = parseInt(document.getElementById('y-level').value, 10);

  const halfW = w / 2 / state.zoom;
  const halfH = h / 2 / state.zoom;
  const minCX = Math.floor((state.camX - halfW) / CHUNK_SIZE) - 1;
  const maxCX = Math.floor((state.camX + halfW) / CHUNK_SIZE) + 1;
  const minCZ = Math.floor((state.camZ - halfH) / CHUNK_SIZE) - 1;
  const maxCZ = Math.floor((state.camZ + halfH) / CHUNK_SIZE) + 1;
  const chunkPx = CHUNK_SIZE * state.zoom;

  for (let cx = minCX; cx <= maxCX; cx++) {
    for (let cz = minCZ; cz <= maxCZ; cz++) {
      const img = getChunkCanvas(cx, cz, mode, sliceY);
      const sx = Math.floor((cx * CHUNK_SIZE - state.camX) * state.zoom + w / 2);
      const sy = Math.floor((cz * CHUNK_SIZE - state.camZ) * state.zoom + h / 2);
      ctx.drawImage(img, sx, sy, Math.ceil(chunkPx), Math.ceil(chunkPx));

      if (state.zoom >= 2.5) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.strokeRect(sx, sy, chunkPx, chunkPx);
      }
    }
  }

  // Spawn (0, 0) Crosshair
  const ox = (0 - state.camX) * state.zoom + w / 2;
  const oy = (0 - state.camZ) * state.zoom + h / 2;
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
  const worldPins = state.verifiedMapData[activeSeed]?.pins || [];
  worldPins.forEach((pin) => {
    const sx = (pin.x - state.camX) * state.zoom + w / 2;
    const sy = (pin.z - state.camZ) * state.zoom + h / 2;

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

    if (state.zoom >= 1.5) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText(pin.name + ' (' + pin.x + ', ' + pin.y + ', ' + pin.z + ')', sx + 9, sy + 4);
    }
  });

  // User Locked Pin
  const px = (state.lockedCoord.x - state.camX) * state.zoom + w / 2;
  const py = (state.lockedCoord.z - state.camZ) * state.zoom + h / 2;
  ctx.fillStyle = '#3fb950';
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const isVerified = state.verifiedSeeds.some((s) => s.seed === activeSeed);
  document.getElementById('top-seed').textContent = isVerified
    ? activeSeed + ' ✓ Verified'
    : activeSeed;
  document.getElementById('top-center').textContent =
    Math.round(state.camX) + ', ' + Math.round(state.camZ);
  document.getElementById('top-zoom').textContent = state.zoom.toFixed(1) + 'x';
}

export function resizeCanvas() {
  canvas.width = wrapper.clientWidth || window.innerWidth - 350;
  canvas.height = wrapper.clientHeight || window.innerHeight;
  drawMap();
}
