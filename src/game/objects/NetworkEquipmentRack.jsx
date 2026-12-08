import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'

/**
 * NetworkEquipmentRack — 3D Switch, Router, Firewall, Patch Panel, Ethernet Cables & Ports.
 */
export function NetworkEquipmentRack({ label = 'NET-CORE-01', powered = true, cableConnected = true }) {
  const linkColor = !powered ? '#475569' : cableConnected ? '#10b981' : '#f43f5e'

  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={[0, 1.1, 0]}>
        {/* Open-Frame Network Rack */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.15, 2.2, 0.85]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.35} />
        </mesh>

        <Text position={[0, 0.96, 0.45]} fontSize={0.11} color="#38bdf8" anchorX="center">
          {label}
        </Text>

        {/* Core Router */}
        <mesh position={[0, 0.55, 0.43]}>
          <boxGeometry args={[0.95, 0.24, 0.05]} />
          <meshStandardMaterial color="#172554" metalness={0.6} />
        </mesh>
        {/* Hardware Firewall Appliance */}
        <mesh position={[0, 0.2, 0.43]}>
          <boxGeometry args={[0.95, 0.24, 0.05]} />
          <meshStandardMaterial color="#450a0a" emissive="#f43f5e" emissiveIntensity={powered ? 0.35 : 0} />
        </mesh>
        {/* Managed L2/L3 Switch + Patch Panel */}
        <mesh position={[0, -0.15, 0.43]}>
          <boxGeometry args={[0.95, 0.24, 0.05]} />
          <meshStandardMaterial color="#020617" />
        </mesh>

        {/* Network Ports & Status LEDs */}
        {[-0.32, -0.16, 0, 0.16, 0.32].map((x, idx) => (
          <mesh key={idx} position={[x, -0.15, 0.46]}>
            <boxGeometry args={[0.07, 0.07, 0.02]} />
            <meshStandardMaterial color={linkColor} emissive={linkColor} emissiveIntensity={powered ? 1.1 : 0} />
          </mesh>
        ))}

        {/* Ethernet Uplink Cable */}
        {cableConnected && (
          <mesh position={[0.32, 0.02, 0.52]}>
            <cylinderGeometry args={[0.02, 0.02, 0.42, 8]} />
            <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.4} />
          </mesh>
        )}
      </group>
    </RigidBody>
  )
}
