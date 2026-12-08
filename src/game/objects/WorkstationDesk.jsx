import { RigidBody } from '@react-three/rapier'

/**
 * WorkstationDesk — Realistic 3D workstation with Desk, Monitor, Keyboard, Mouse,
 * CPU/Workstation Tower, and Office Chair.
 */
export function WorkstationDesk({ screenColor = '#10b981', isActive = false }) {
  return (
    <group>
      {/* Desk + Peripherals Collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <group>
          {/* Desk Top */}
          <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.07, 0.95]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.3} />
          </mesh>
          {/* Desk Legs */}
          <mesh position={[-0.85, 0.39, 0]} castShadow>
            <boxGeometry args={[0.07, 0.78, 0.85]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} />
          </mesh>
          <mesh position={[0.85, 0.39, 0]} castShadow>
            <boxGeometry args={[0.07, 0.78, 0.85]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} />
          </mesh>

          {/* Monitor Stand & Bezel */}
          <mesh position={[0, 0.88, -0.22]} castShadow>
            <boxGeometry args={[0.14, 0.16, 0.1]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} />
          </mesh>
          <mesh position={[0, 1.18, -0.22]} castShadow>
            <boxGeometry args={[0.98, 0.56, 0.05]} />
            <meshStandardMaterial color="#020617" roughness={0.35} />
          </mesh>
          {/* Active/Standby Monitor Screen */}
          <mesh position={[0, 1.18, -0.19]}>
            <planeGeometry args={[0.9, 0.48]} />
            <meshStandardMaterial
              color="#022c22"
              emissive={screenColor}
              emissiveIntensity={isActive ? 1.3 : 0.65}
            />
          </mesh>

          {/* Keyboard */}
          <mesh position={[-0.08, 0.83, 0.14]} castShadow>
            <boxGeometry args={[0.46, 0.025, 0.16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>

          {/* Mouse */}
          <mesh position={[0.3, 0.83, 0.15]} castShadow>
            <boxGeometry args={[0.07, 0.03, 0.11]} />
            <meshStandardMaterial color="#334155" roughness={0.35} />
          </mesh>

          {/* CPU / Workstation Tower */}
          <mesh position={[0.68, 0.32, -0.05]} castShadow>
            <boxGeometry args={[0.24, 0.56, 0.52]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0.68, 0.46, 0.22]}>
            <boxGeometry args={[0.14, 0.03, 0.01]} />
            <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={1.0} />
          </mesh>
        </group>
      </RigidBody>

      {/* Office Chair (non-colliding visual prop at seat position z=+0.85) */}
      <group position={[0, 0, 0.85]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.5, 0.08, 0.48]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.82, 0.22]} castShadow>
          <boxGeometry args={[0.48, 0.65, 0.07]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.42, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
      </group>
    </group>
  )
}
