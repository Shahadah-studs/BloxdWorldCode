import * as THREE from 'https://jsdelivr.net';
import { SEA_LEVEL, getColumnData } from './worldGen.js';

let scene, camera, renderer, terrainGroup;
let initialized = false;

// Built-in lightweight orbit camera state (no external OrbitControls needed)
let yaw = 0.78;
let pitch = 0.65;
let distance = 52;
let isOrbiting = false;
let lastX = 0;
let lastY = 0;

const BLOCK_COLORS = {
  water: 0x2b7fff,
  sand: 0xe8da9b,
  grass: 0x4caf50,
  forest: 0x2e7d32,
  desert: 0xe3d598,
  mesa: 0xd97706,
  snow: 0xf1f5f9,
  dirt: 0x795548,
  stone: 0x71717a,
  pin: 0xff3b30,
};

function updateCameraPosition() {
  if (!camera) return;
  const targetY = 12;
  camera.position.x = distance * Math.cos(pitch) * Math.sin(yaw);
  camera.position.y = targetY + distance * Math.sin(pitch);
  camera.position.z = distance * Math.cos(pitch) * Math.cos(yaw);
  camera.lookAt(0, targetY, 0);
}

function initThree() {
  const container = document.getElementById('three-container');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1117);
  scene.fog = new THREE.FogExp2(0x0d1117, 0.012);

  const w = container.clientWidth || window.innerWidth - 60;
  const h = container.clientHeight || window.innerHeight - 120;

  camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 400);
  updateCameraPosition();

  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
  dirLight.position.set(35, 60, 25);
  scene.add(dirLight);

  terrainGroup = new THREE.Group();
  scene.add(terrainGroup);

  // Built-in mouse drag rotate & wheel zoom
  container.addEventListener('pointerdown', (e) => {
    isOrbiting = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (!isOrbiting) return;
    yaw -= (e.clientX - lastX) * 0.008;
    pitch = Math.max(0.15, Math.min(1.45, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
    updateCameraPosition();
  });

  window.addEventListener('pointerup', () => {
    isOrbiting = false;
  });

  container.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      distance = Math.max(18, Math.min(110, distance + e.deltaY * 0.05));
      updateCameraPosition();
    },
    { passive: false }
  );

  window.addEventListener('resize', () => {
    if (document.getElementById('modal-3d').classList.contains('hidden')) return;
    const nw = container.clientWidth || window.innerWidth - 60;
    const nh = container.clientHeight || window.innerHeight - 120;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  function animate() {
    requestAnimationFrame(animate);
    if (!document.getElementById('modal-3d').classList.contains('hidden')) {
      renderer.render(scene, camera);
    }
  }
  animate();
  initialized = true;
}

export function open3DInspector(centerX, centerZ) {
  const modal = document.getElementById('modal-3d');
  modal.classList.remove('hidden');
  document.getElementById('modal-3d-title').textContent =
    '3D Chunk Inspector — Centered at (' + centerX + ', ' + centerZ + ')';

  if (!initialized) initThree();

  const container = document.getElementById('three-container');
  const w = container.clientWidth || window.innerWidth - 60;
  const h = container.clientHeight || window.innerHeight - 120;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  while (terrainGroup.children.length > 0) {
    const obj = terrainGroup.children;
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
    terrainGroup.remove(obj);
  }

  const RADIUS = 20;
  const buckets = {
    water: [], sand: [], grass: [], forest: [],
    desert: [], mesa: [], snow: [], dirt: [], stone: [], pin: [],
  };

  let centerTopY = 15;
  const waterY = 14;

  for (let dx = -RADIUS; dx < RADIUS; dx++) {
    for (let dz = -RADIUS; dz < RADIUS; dz++) {
      const wx = centerX + dx;
      const wz = centerZ + dz;
      const col = getColumnData(wx, wz);

      const height = Math.max(2, Math.floor((col.height - SEA_LEVEL) * 0.65 + 14));
      if (dx === 0 && dz === 0) centerTopY = Math.max(height, waterY) + 1;

      const minY = Math.max(0, height - 3);
      for (let y = minY; y <= height; y++) {
        let type = 'stone';
        if (y === height) {
          if (col.biome === 'Beach') type = 'sand';
          else if (col.biome === 'Snow Peaks') type = 'snow';
          else if (col.biome === 'Mesa / Badlands') type = 'mesa';
          else if (col.biome === 'Desert') type = 'desert';
          else if (col.biome === 'Dense Forest') type = 'forest';
          else type = 'grass';
        } else {
          type = 'dirt';
        }
        buckets[type].push({ x: dx, y, z: dz });
      }

      if (height < waterY) {
        buckets.water.push({ x: dx, y: waterY, z: dz });
      }
    }
  }

  buckets.pin.push({ x: 0, y: centerTopY, z: 0 });
  buckets.pin.push({ x: 0, y: centerTopY + 1, z: 0 });

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();

  Object.entries(buckets).forEach(([type, coords]) => {
    if (coords.length === 0) return;
    const mat = new THREE.MeshLambertMaterial({
      color: BLOCK_COLORS[type],
      transparent: type === 'water',
      opacity: type === 'water' ? 0.78 : 1.0,
    });
    const mesh = new THREE.InstancedMesh(boxGeo, mat, coords.length);
    coords.forEach((pos, idx) => {
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    terrainGroup.add(mesh);
  });
}

document.getElementById('btn-close-3d')?.addEventListener('click', () => {
  document.getElementById('modal-3d').classList.add('hidden');
});
