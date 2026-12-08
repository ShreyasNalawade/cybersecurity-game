import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

/**
 * InstancedFloorTiles — Renders the CyberOps HQ floor grid using a single InstancedMesh
 * draw call for high frame rates.
 */
export function InstancedFloorTiles() {
  const meshRef = useRef(null)
  const cols = 14
  const rows = 18
  const tileSize = 2
  const count = cols * rows

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    let idx = 0
    for (let x = 0; x < cols; x++) {
      for (let z = 0; z < rows; z++) {
        const wx = (x - cols / 2 + 0.5) * tileSize
        const wz = (z - rows / 2 + 0.5) * tileSize - 4
        dummy.position.set(wx, 0.005, wz)
        dummy.updateMatrix()
        mesh.setMatrixAt(idx, dummy.matrix)

        // Subtle color variation per zone
        const color = new THREE.Color('#0b1222')
        if (wz < -12) color.set('#140d1b') // SOC War Room tint
        else if (wx > 0 && wz < 4) color.set('#0b1629') // Server Vault tint
        else if ((x + z) % 2 === 0) color.set('#0e172a')
        mesh.setColorAt(idx, color)
        idx++
      }
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [dummy])

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} receiveShadow>
      <boxGeometry args={[tileSize - 0.06, 0.02, tileSize - 0.06]} />
      <meshStandardMaterial roughness={0.65} metalness={0.25} />
    </instancedMesh>
  )
}
