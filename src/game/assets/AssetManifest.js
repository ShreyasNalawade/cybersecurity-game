/**
 * AssetManifest — Central registry for 3D props, furniture, and equipment.
 * Allows swapping procedural PBR blockouts for external .glb/.gltf models
 * without changing gameplay or scene logic.
 */

export const ASSET_MANIFEST = {
  'reception-desk': {
    id: 'reception-desk',
    modelUrl: null, // Drop '/models/reception_desk.glb' here when ready
    dimensions: [4.2, 1.05, 1.2],
    material: { color: '#1e293b', roughness: 0.4, metalness: 0.35 },
    accentColor: '#10b981',
  },
  'security-desk': {
    id: 'security-desk',
    modelUrl: null,
    dimensions: [2.8, 1.0, 1.1],
    material: { color: '#0f172a', roughness: 0.45, metalness: 0.5 },
    accentColor: '#f59e0b',
  },
  'workstation-desk': {
    id: 'workstation-desk',
    modelUrl: null,
    dimensions: [1.8, 0.78, 0.9],
    material: { color: '#1e293b', roughness: 0.5, metalness: 0.3 },
    accentColor: '#06b6d4',
  },
  'conference-table': {
    id: 'conference-table',
    modelUrl: null,
    dimensions: [4.4, 0.76, 1.8],
    material: { color: '#1e293b', roughness: 0.35, metalness: 0.25 },
    accentColor: '#38bdf8',
  },
  'server-rack': {
    id: 'server-rack',
    modelUrl: null,
    dimensions: [1.1, 2.3, 1.0],
    material: { color: '#0f172a', roughness: 0.35, metalness: 0.7 },
    accentColor: '#10b981',
  },
  'network-rack': {
    id: 'network-rack',
    modelUrl: null,
    dimensions: [1.1, 2.2, 0.9],
    material: { color: '#172554', roughness: 0.4, metalness: 0.65 },
    accentColor: '#3b82f6',
  },
  'storage-crate': {
    id: 'storage-crate',
    modelUrl: null,
    dimensions: [1.2, 1.0, 1.2],
    material: { color: '#334155', roughness: 0.75, metalness: 0.2 },
    accentColor: '#94a3b8',
  },
  'soc-wall': {
    id: 'soc-wall',
    modelUrl: null,
    dimensions: [5.5, 2.4, 0.25],
    material: { color: '#020617', roughness: 0.3, metalness: 0.6 },
    accentColor: '#f43f5e',
  },
  'lab-bench': {
    id: 'lab-bench',
    modelUrl: null,
    dimensions: [3.2, 0.85, 1.1],
    material: { color: '#1e293b', roughness: 0.45, metalness: 0.4 },
    accentColor: '#a855f7',
  },
}

export function getAssetEntry(key) {
  return ASSET_MANIFEST[key] || null
}
