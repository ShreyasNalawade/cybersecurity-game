import * as THREE from 'three'

/**
 * AssetRegistry — Caches shared geometries and materials across reusable 3D props
 * (server racks, desks, walls, floor tiles) to minimize draw calls and GPU memory.
 */
class AssetRegistryClass {
  constructor() {
    this.geometries = new Map()
    this.materials = new Map()
  }

  getGeometry(key, factory) {
    if (!this.geometries.has(key)) {
      this.geometries.set(key, factory())
    }
    return this.geometries.get(key)
  }

  getMaterial(key, factory) {
    if (!this.materials.has(key)) {
      this.materials.set(key, factory())
    }
    return this.materials.get(key)
  }

  disposeAll() {
    for (const geo of this.geometries.values()) geo.dispose()
    for (const mat of this.materials.values()) mat.dispose()
    this.geometries.clear()
    this.materials.clear()
  }
}

export const AssetRegistry = new AssetRegistryClass()

export function getSharedRackGeometry() {
  return AssetRegistry.getGeometry('server-rack-body', () => new THREE.BoxGeometry(1.1, 2.3, 1.0))
}

export function getSharedRackMaterial() {
  return AssetRegistry.getMaterial(
    'server-rack-mat',
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.7,
        roughness: 0.35,
      })
  )
}
