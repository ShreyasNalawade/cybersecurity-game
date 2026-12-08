import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { getStoryMissionById } from '../missions/StoryMissions.js'

/**
 * WaypointMarker — Glowing in-world 3D beacon hovering above the active mission's target.
 */
export function WaypointMarker() {
  const meshRef = useRef(null)
  const activeMissionId = useWorld3dStore((s) => s.mission.activeStoryMissionId)
  const mission = activeMissionId ? getStoryMissionById(activeMissionId) : null

  useFrame(({ clock }, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 2.2
      meshRef.current.position.y = 2.6 + Math.sin(clock.elapsedTime * 3) * 0.2
    }
  })

  if (!mission?.targetLocation) return null
  const { x, y, z } = mission.targetLocation

  return (
    <group position={[x, y, z]}>
      <mesh ref={meshRef} position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}
