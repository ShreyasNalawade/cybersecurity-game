import { RigidBody } from '@react-three/rapier'

function Wall({ position, size, color = '#1e293b' }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <mesh position={position} castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.75} metalness={0.2} />
      </mesh>
    </RigidBody>
  )
}

export function GroundAndWalls() {
  return (
    <group>
      {/* Physics Ground Slab */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.25, -4]} receiveShadow>
          <boxGeometry args={[30, 0.5, 38]} />
          <meshStandardMaterial color="#070b14" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Outer HQ Perimeter Walls */}
      <Wall position={[0, 2, 14.5]} size={[29, 4, 0.6]} color="#162033" />
      <Wall position={[0, 2, -22.5]} size={[29, 4, 0.6]} color="#162033" />
      <Wall position={[-14.5, 2, -4]} size={[0.6, 4, 37]} color="#162033" />
      <Wall position={[14.5, 2, -4]} size={[0.6, 4, 37]} color="#162033" />

      {/* Lobby <-> Ops/Server Divider (with central wide doorway) */}
      <Wall position={[-8.5, 2, 4]} size={[11, 4, 0.4]} color="#1e293b" />
      <Wall position={[8.5, 2, 4]} size={[11, 4, 0.4]} color="#1e293b" />

      {/* Ops Bullpen <-> Server Vault Divider (with doorway at z=-4) */}
      <Wall position={[0, 2, 0.5]} size={[0.4, 4, 7]} color="#1e293b" />
      <Wall position={[0, 2, -9]} size={[0.4, 4, 6]} color="#1e293b" />

      {/* Server/Ops <-> SOC War Room Divider (with central doorway) */}
      <Wall position={[-8.5, 2, -12]} size={[11, 4, 0.4]} color="#271a2f" />
      <Wall position={[8.5, 2, -12]} size={[11, 4, 0.4]} color="#271a2f" />
    </group>
  )
}
