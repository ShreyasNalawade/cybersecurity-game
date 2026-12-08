/**
 * Three.js asset disposal helpers to prevent GPU memory leaks when scenes unmount.
 */
export function disposeObject3D(root) {
  if (!root) return
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose()
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => disposeMaterial(mat))
      } else {
        disposeMaterial(obj.material)
      }
    }
  })
}

export function disposeMaterial(material) {
  if (!material) return
  for (const key of Object.keys(material)) {
    const val = material[key]
    if (val && typeof val === 'object' && typeof val.dispose === 'function' && val.isTexture) {
      val.dispose()
    }
  }
  material.dispose()
}
