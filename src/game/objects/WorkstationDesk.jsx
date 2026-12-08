import { RigidBody } from '@react-three/rapier'

export function WorkstationDesk({ screenColor = '#10b981' }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group>
        {/* Desk Top */}
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.08, 0.9]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Desk Legs */}
        <mesh position={[-0.8, 0.39, 0]} castShadow>
          <boxGeometry args={[0.08, 0.78, 0.8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
        <mesh position={[0.8, 0.39, 0]} castShadow>
          <boxGeometry args={[0.08, 0.78, 0.8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
        {/* Monitor */}
        <mesh position={[0, 1.18, -0.15]} castShadow>
          <boxGeometry args={[0.95, 0.55, 0.05]} />
          <meshStandardMaterial color="#020617" roughness={0.4} />
        </mesh>
        {/* Glowing Terminal Screen */}
        <mesh position={[0, 1.18, -0.12]}>
          <planeGeometry args={[0.88, 0.48]} />
          <meshStandardMaterial
            color="#022c22"
            emissive={screenColor}
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>
    </RigidBody>
  )
}
