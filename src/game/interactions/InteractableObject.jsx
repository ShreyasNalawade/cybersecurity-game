import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function InteractableObject({ device, radius = 2.8, children }) {
  const groupRef = useRef(null)
  const ringRef = useRef(null)

  const nearbyId = useWorld3dStore((s) => s.interaction.nearbyTarget?.id)
  const setNearbyTarget = useWorld3dStore((s) => s.setNearbyTarget)
  const isNear = nearbyId === device.id

  useFrame(({ clock }) => {
    const playerPos = useWorld3dStore.getState().player.position
    const dx = playerPos[0] - device.position[0]
    const dz = playerPos[2] - device.position[2]
    const distSq = dx * dx + dz * dz

    if (distSq <= radius * radius) {
      setNearbyTarget(device)
    } else if (useWorld3dStore.getState().interaction.nearbyTarget?.id === device.id) {
      setNearbyTarget(null)
    }

    if (ringRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.06
      ringRef.current.scale.set(pulse, pulse, 1)
    }
  })

  return (
    <group ref={groupRef} position={device.position} rotation={device.rotation || [0, 0, 0]}>
      {children}
      {/* Subtle floor interaction ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.05, 1.2, 32]} />
        <meshBasicMaterial
          color={isNear ? '#10b981' : '#334155'}
          transparent
          opacity={isNear ? 0.85 : 0.3}
        />
      </mesh>
    </group>
  )
}
