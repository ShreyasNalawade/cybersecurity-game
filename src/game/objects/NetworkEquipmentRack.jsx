import { Suspense } from 'react'
import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'

/**
 * NetworkEquipmentRack — Detailed 3D Switch, Router, Firewall, Patch Panel,
 * Fiber Uplink, NIC Port LEDs, and visually distinct Connected vs Disconnected Cables.
 */
export function NetworkEquipmentRack({
  label = 'NET-CORE-01',
  powered = true,
  portConnections = {},
}) {
  const ports = ['SW-P1', 'SW-P2', 'SW-P3', 'SW-P4', 'SW-P5', 'SW-P6']
  const gwConnected = portConnections['GW-WAN'] ?? true

  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={[0, 1.1, 0]}>
        {/* Rack Frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.25, 2.25, 0.88]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.35} />
        </mesh>

        <Suspense fallback={null}>
          <Text position={[0, 1.0, 0.46]} fontSize={0.11} color="#38bdf8" anchorX="center">
            {label}
          </Text>
        </Suspense>

        {/* Core Router */}
        <mesh position={[0, 0.65, 0.44]}>
          <boxGeometry args={[1.05, 0.24, 0.06]} />
          <meshStandardMaterial color="#172554" metalness={0.6} />
        </mesh>

        {/* Hardware Firewall Appliance */}
        <mesh position={[0, 0.32, 0.44]}>
          <boxGeometry args={[1.05, 0.24, 0.06]} />
          <meshStandardMaterial color="#450a0a" emissive="#f43f5e" emissiveIntensity={powered ? 0.35 : 0} />
        </mesh>

        {/* Patch Panel */}
        <mesh position={[0, 0.02, 0.44]}>
          <boxGeometry args={[1.05, 0.18, 0.05]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>

        {/* Managed 6-Port Core Switch */}
        <mesh position={[0, -0.28, 0.44]}>
          <boxGeometry args={[1.05, 0.24, 0.06]} />
          <meshStandardMaterial color="#020617" />
        </mesh>

        {/* Fiber WAN Uplink Cable (Router <-> Firewall) */}
        <mesh
          position={[-0.42, 0.48, 0.5]}
          rotation={[0, 0, gwConnected ? 0 : 0.45]}
        >
          <cylinderGeometry args={[0.018, 0.018, 0.36, 8]} />
          <meshStandardMaterial
            color={gwConnected ? '#a855f7' : '#f43f5e'}
            emissive={gwConnected ? '#a855f7' : '#f43f5e'}
            emissiveIntensity={gwConnected ? 0.9 : 0.4}
          />
        </mesh>

        {/* Per-Port Switch LEDs & Patch Cables (Connected = taut cyan, Disconnected = dangling red/amber) */}
        {ports.map((pId, idx) => {
          const x = -0.35 + idx * 0.14
          const isUp = (portConnections[pId] ?? true) && powered
          return (
            <group key={pId}>
              <mesh position={[x, -0.26, 0.48]}>
                <boxGeometry args={[0.055, 0.055, 0.02]} />
                <meshStandardMaterial
                  color={isUp ? '#10b981' : '#f43f5e'}
                  emissive={isUp ? '#10b981' : '#f43f5e'}
                  emissiveIntensity={1.1}
                />
              </mesh>
              <mesh
                position={[x, isUp ? -0.12 : -0.45, 0.51]}
                rotation={[isUp ? 0 : 0.4, 0, isUp ? 0 : 0.25]}
              >
                <cylinderGeometry args={[0.014, 0.014, 0.28, 8]} />
                <meshStandardMaterial
                  color={isUp ? '#06b6d4' : '#f59e0b'}
                  emissive={isUp ? '#06b6d4' : '#f59e0b'}
                  emissiveIntensity={isUp ? 0.6 : 0.2}
                />
              </mesh>
            </group>
          )
        })}
      </group>
    </RigidBody>
  )
}
