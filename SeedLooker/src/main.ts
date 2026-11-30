import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

type BiomeType = 'Plains' | 'Desert' | 'Snow' | 'Forest';
type BlockType =
  | 'water'
  | 'sand'
  | 'grass'
  | 'forestGrass'
  | 'dirt'
  | 'stone'
  | 'snow'
  | 'wood'
  | 'leaves'
  | 'spawnMarker';

interface BlockCoord {
  x: number;
  y: number;
  z: number;
}

interface SeedAnalysis {
  seedInt: number;
  heightNoise: (x: number, y: number) => number;
  tempNoise: (x: number, y: number) => number;
  rand: () => number;
  spawnBiome: BiomeType;
  nearestStruct: string;
  structDist: number;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoise2D(seedInt: number): (x: number, y: number) => number {
  const rand = mulberry32(seedInt);
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number) =>
    (hash & 1 ? -x : x) + (hash & 2 ? -y : y);

  return function (x: number, y: number): number {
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

const container = document.getElementById('canvas-container') as HTMLElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1117);
scene.fog = new THREE.FogExp2(0x0d1117, 0.015);

const camera = new THREE.PerspectiveCamera(
  50,
  container.clientWidth / container.clientHeight,
  0.1,
  500
);
camera.position.set(38, 34, 38);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 6, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.65));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(30, 50, 20);
scene.add(dirLight);

const BLOCK_COLORS: Record<BlockType, number> = {
  water: 0x2b7fff,
  sand: 0xe3d598,
  grass: 0x4caf50,
  forestGrass: 0x2e7d32,
  dirt: 0x795548,
  stone: 0x808080,
  snow: 0xf0f4f8,
  wood: 0x5d4037,
  leaves: 0x388e3c,
  spawnMarker: 0xff3b30,
};

const terrainGroup = new THREE.Group();
scene.add(terrainGroup);

function analyzeSeed(seedStr: string): SeedAnalysis {
  const seedInt = hashSeed(seedStr);
  const heightNoise = createNoise2D(seedInt);
  const tempNoise = createNoise2D(seedInt + 9999);
  const rand = mulberry32(seedInt);

  const tempVal = tempNoise(0.1, 0.1);
  let spawnBiome: BiomeType = 'Plains';
  if (tempVal < -0.18) spawnBiome = 'Snow';
  else if (tempVal > 0.22) spawnBiome = 'Desert';
  else if (tempVal > 0.02) spawnBiome = 'Forest';

  const structures = [
    'Ruined Portal',
    'Desert Temple',
    'Watchtower',
    'Village Outpost',
    'Crystal Cave',
  ];
  const nearestStruct = structures[Math.floor(rand() * structures.length)];
  const structDist = Math.floor(45 + rand() * 140);

  return {
    seedInt,
    heightNoise,
    tempNoise,
    rand,
    spawnBiome,
    nearestStruct,
    structDist,
  };
}

function buildWorld(seedStr: string): void {
  while (terrainGroup.children.length > 0) {
    const obj = terrainGroup.children[0] as THREE.InstancedMesh;
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) (obj.material as THREE.Material).dispose();
    terrainGroup.remove(obj);
  }

  const data = analyzeSeed(seedStr);
  const SIZE = 44;
  const HALF = SIZE / 2;
  const WATER_LEVEL = 4;

  const blocksByType: Record<BlockType, BlockCoord[]> = {
    water: [],
    sand: [],
    grass: [],
    forestGrass: [],
    dirt: [],
    stone: [],
    snow: [],
    wood: [],
    leaves: [],
    spawnMarker: [],
  };

  let spawnY = 8;

  for (let x = -HALF; x < HALF; x++) {
    for (let z = -HALF; z < HALF; z++) {
      const nx = x * 0.055;
      const nz = z * 0.055;

      const elevation =
        data.heightNoise(nx, nz) * 8 +
        data.heightNoise(nx * 2.2, nz * 2.2) * 3;
      const h = Math.max(1, Math.floor(elevation + 7));
      const temp = data.tempNoise(nx * 0.6, nz * 0.6);

      if (x === 0 && z === 0) spawnY = Math.max(h, WATER_LEVEL) + 1;

      for (let y = 0; y <= Math.max(h, WATER_LEVEL); y++) {
        if (y <= h) {
          let type: BlockType = 'stone';
          if (y === h) {
            if (y <= WATER_LEVEL + 1) type = 'sand';
            else if (y >= 12 || temp < -0.18) type = 'snow';
            else if (temp > 0.22) type = 'sand';
            else if (temp > 0.02) type = 'forestGrass';
            else type = 'grass';
          } else if (y >= h - 2) {
            type = temp > 0.22 ? 'sand' : 'dirt';
          }
          blocksByType[type].push({ x, y, z });
        } else if (y <= WATER_LEVEL) {
          blocksByType.water.push({ x, y, z });
        }
      }

      if (h > WATER_LEVEL + 1 && h < 12 && temp >= -0.18 && temp <= 0.22) {
        const treeChance = temp > 0.02 ? 0.06 : 0.015;
        if (data.rand() < treeChance && (x !== 0 || z !== 0)) {
          for (let ty = 1; ty <= 3; ty++) {
            blocksByType.wood.push({ x, y: h + ty, z });
          }
          for (let lx = -1; lx <= 1; lx++) {
            for (let lz = -1; lz <= 1; lz++) {
              blocksByType.leaves.push({ x: x + lx, y: h + 4, z: z + lz });
            }
          }
          blocksByType.leaves.push({ x, y: h + 5, z });
        }
      }
    }
  }

  blocksByType.spawnMarker.push({ x: 0, y: spawnY, z: 0 });
  blocksByType.spawnMarker.push({ x: 0, y: spawnY + 1, z: 0 });

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();

  (Object.entries(blocksByType) as [BlockType, BlockCoord[]][]).forEach(
    ([type, coords]) => {
      if (coords.length === 0) return;
      const mat = new THREE.MeshLambertMaterial({
        color: BLOCK_COLORS[type],
        transparent: type === 'water',
        opacity: type === 'water' ? 0.78 : 1.0,
      });
      const instMesh = new THREE.InstancedMesh(boxGeo, mat, coords.length);
      coords.forEach((pos, idx) => {
        dummy.position.set(pos.x, pos.y, pos.z);
        dummy.updateMatrix();
        instMesh.setMatrixAt(idx, dummy.matrix);
      });
      instMesh.instanceMatrix.needsUpdate = true;
      terrainGroup.add(instMesh);
    }
  );

  (document.getElementById('stat-seed') as HTMLElement).textContent = seedStr;
  (document.getElementById('stat-biome') as HTMLElement).textContent =
    data.spawnBiome;
  (document.getElementById('stat-coords') as HTMLElement).textContent =
    `0, ${spawnY}, 0`;
  (document.getElementById('stat-struct') as HTMLElement).textContent =
    `${data.nearestStruct} (~${data.structDist}m)`;
}

const seedInput = document.getElementById('seed-input') as HTMLInputElement;

document.getElementById('btn-generate')?.addEventListener('click', () => {
  const val = seedInput.value.trim() || 'BloxdWorldCode';
  buildWorld(val);
});

document.getElementById('btn-random')?.addEventListener('click', () => {
  const randomSeed = 'BWC-' + Math.floor(100000 + Math.random() * 900000);
  seedInput.value = randomSeed;
  buildWorld(randomSeed);
});

document.getElementById('btn-search')?.addEventListener('click', () => {
  const targetBiome = (
    document.getElementById('biome-filter') as HTMLSelectElement
  ).value;

  if (targetBiome === 'ANY') {
    document.getElementById('btn-random')?.click();
    return;
  }

  for (let i = 0; i < 500; i++) {
    const candidate = 'BWC-' + Math.floor(100000 + Math.random() * 900000);
    if (analyzeSeed(candidate).spawnBiome === targetBiome) {
      seedInput.value = candidate;
      buildWorld(candidate);
      return;
    }
  }
  alert('No matching seed found in 500 tries. Try again!');
});

document.getElementById('btn-copy')?.addEventListener('click', () => {
  const seed = document.getElementById('stat-seed')?.textContent || '';
  const coords = document.getElementById('stat-coords')?.textContent || '';
  const snippet = `// BloxdWorldCode Seedlooker: ${seed}\napi.setPosition(myId, [${coords}]);`;
  navigator.clipboard.writeText(snippet);

  const btn = document.getElementById('btn-copy') as HTMLButtonElement;
  btn.textContent = '✅ Copied World Code!';
  setTimeout(() => {
    btn.textContent = '📋 Copy Bloxd World Code';
  }, 2000);
});

window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

buildWorld(seedInput.value);

function animate(): void {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
