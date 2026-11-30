export const CHUNK_SIZE = 16;
export const SEA_LEVEL = 42;

let currentSeed = 'BloxdElite2026';
let noiseElev, noiseTemp, noiseMoisture, noiseCaveA, noiseCaveB, noiseOre;

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoise2D(seedInt) {
  const rand = mulberry32(seedInt);
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + t * (b - a);
  const grad = (hash, x, y) => (hash & 1 ? -x : x) + (hash & 2 ? -y : y);

  return function (x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];

    return lerp(
      lerp(grad(aa, x, y), grad(ba, x - 1, y), u),
      lerp(grad(ab, x, y - 1), grad(bb, x - 1, y - 1), u),
      v
    );
  };
}

export function getSeed() {
  return currentSeed;
}

export function initWorld(seedStr) {
  currentSeed = seedStr;
  const base = hashSeed(seedStr);
  noiseElev = createNoise2D(base);
  noiseTemp = createNoise2D(base + 1013);
  noiseMoisture = createNoise2D(base + 2027);
  noiseCaveA = createNoise2D(base + 3037);
  noiseCaveB = createNoise2D(base + 4049);
  noiseOre = createNoise2D(base + 5051);
}

export function getColumnData(wx, wz) {
  const continent = noiseElev(wx * 0.0035, wz * 0.0035);
  const hills = noiseElev(wx * 0.018, wz * 0.018) * 0.45;
  const detail = noiseElev(wx * 0.06, wz * 0.06) * 0.15;
  const rawH = continent * 28 + hills * 14 + detail * 5 + 48;
  const height = Math.max(8, Math.min(95, Math.floor(rawH)));

  const temp = noiseTemp(wx * 0.004, wz * 0.004);
  const moist = noiseMoisture(wx * 0.004, wz * 0.004);

  let biome = 'Plains';
  let color =;

  if (height < SEA_LEVEL) {
    biome = 'Ocean';
    const depth = Math.min(25, SEA_LEVEL - height);
    color = [30 - depth * 0.4, 110 - depth * 1.6, 225 - depth * 2.2];
  } else if (height <= SEA_LEVEL + 2) {
    biome = 'Beach';
    color =;
  } else if (height >= 72 || temp < -0.25) {
    biome = 'Snow Peaks';
    color =;
  } else if (temp > 0.25) {
    if (moist < -0.1) {
      biome = 'Mesa / Badlands';
      color =;
    } else {
      biome = 'Desert';
      color =;
    }
  } else if (moist > 0.12) {
    biome = 'Dense Forest';
    color =;
  }

  const shade = height >= SEA_LEVEL ? (height - SEA_LEVEL) * 0.9 : 0;
  const rgb = [
    Math.max(0, Math.min(255, Math.floor(color[0] + shade))),
    Math.max(0, Math.min(255, Math.floor(color[1] + shade))),
    Math.max(0, Math.min(255, Math.floor(color[2] + shade))),
  ];

  return { height, biome, rgb };
}

export function getSliceBlock(wx, wy, wz, surfaceHeight) {
  if (wy > surfaceHeight) {
    return wy <= SEA_LEVEL
      ? { name: 'Water', rgb: [43, 127, 255] }
      : { name: 'Sky Air', rgb: [13, 17, 23] };
  }

  const c1 = Math.abs(noiseCaveA(wx * 0.045 + wy * 0.03, wz * 0.045 - wy * 0.03));
  const c2 = Math.abs(noiseCaveB(wx * 0.045 - wy * 0.02, wz * 0.045 + wy * 0.02));
  if (c1 < 0.055 && c2 < 0.065 && wy < surfaceHeight - 2) {
    if (wy <= 10) return { name: 'Lava Pool', rgb: [249, 115, 22] };
    return { name: 'Cave Air', rgb: [17, 24, 39] };
  }

  const oreVal = noiseOre(wx * 0.22 + wy * 0.31, wz * 0.22 - wy * 0.19);
  if (wy <= 16 && oreVal > 0.56) return { name: 'Diamond / Rare Ore', rgb: [34, 211, 238] };
  if (wy <= 32 && oreVal < -0.55) return { name: 'Gold Ore', rgb: [250, 204, 21] };
  if (wy <= 54 && oreVal > 0.48) return { name: 'Iron Ore', rgb: [214, 211, 209] };

  if (wy === surfaceHeight) return { name: 'Top Soil', rgb: [76, 175, 80] };
  if (wy >= surfaceHeight - 3) return { name: 'Dirt', rgb: [121, 85, 72] };
  return { name: 'Stone', rgb: [82, 82, 91] };
}

export function scanRadius(centerX, centerZ, target, radius = 2500) {
  const results = [];
  const isOreOrLava = target === 'Diamond / Rare Ore' || target === 'Lava Pool';
  const step = isOreOrLava ? 16 : 48;
  const checkY = target === 'Lava Pool' ? 8 : 12;

  for (let r = step; r <= radius && results.length < 8; r += step) {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.45) {
      const wx = Math.round(centerX + Math.cos(angle) * r);
      const wz = Math.round(centerZ + Math.sin(angle) * r);
      const col = getColumnData(wx, wz);

      if (isOreOrLava) {
        const block = getSliceBlock(wx, checkY, wz, col.height);
        if (block.name === target) {
          results.push({ x: wx, y: checkY, z: wz, dist: r, label: target });
          break;
        }
      } else if (col.biome === target) {
        results.push({ x: wx, y: col.height + 1, z: wz, dist: r, label: target });
        break;
      }
    }
  }
  return results;
}
