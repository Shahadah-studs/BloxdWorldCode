import { getSeed } from './worldGen.js';

export const state = {
  camX: 0,
  camZ: 0,
  zoom: 4,
  lockedCoord: { x: 0, y: 64, z: 0 },
  verifiedSeeds: [],
  verifiedMapData: {},
};

export function syncURL() {
  const params = new URLSearchParams();
  params.set('seed', getSeed());
  params.set('x', Math.round(state.camX));
  params.set('z', Math.round(state.camZ));
  history.replaceState(null, '', '?' + params.toString());
}

export async function loadCommunityData(onReady) {
  try {
    const [seedsRes, mapRes] = await Promise.all([
      fetch('./seeds.json'),
      fetch('./map.json'),
    ]);
    if (seedsRes.ok) {
      const sJson = await seedsRes.json();
      state.verifiedSeeds = sJson.seeds || [];
    }
    if (mapRes.ok) {
      const mJson = await mapRes.json();
      state.verifiedMapData = mJson.worlds || {};
    }
    if (onReady) onReady();
  } catch (err) {
    console.warn('Community JSON files not loaded yet:', err);
  }
}
