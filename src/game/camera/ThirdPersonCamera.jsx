import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useWorld3dStore } from '../../store/world3dStore.js'

const desiredPos = new THREE.Vector3()
const lookTarget = new THREE.Vector3()

export function ThirdPersonCamera() {
  const { camera } = useThree()
  const fov = useWorld3dStore((s) => s.settings.fov)
  const camCfg = useWorld3dStore((s) => s.camera)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (camera && camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, [camera, fov])

  useFrame((_, delta) => {
    const p = useWorld3dStore.getState().player.position
    desiredPos.set(p[0], p[1] + camCfg.heightOffset, p[2] + camCfg.distance)
    lookTarget.set(p[0], p[1] + 0.8, p[2] - 1.0)

    if (!initializedRef.current) {
      camera.position.copy(desiredPos)
      camera.lookAt(lookTarget)
      initializedRef.current = true
      return
    }

    const alpha = Math.min(1, delta * 7.5)
    camera.position.lerp(desiredPos, alpha)
    camera.lookAt(lookTarget)
  })

  return null
}
