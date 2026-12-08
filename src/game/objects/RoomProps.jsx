import { RigidBody } from '@react-three/rapier'
import { getAssetEntry } from '../assets/AssetManifest.js'

export function ReceptionDesk({ position = [-7, 0, -8] }) {
  const entry = getAssetEntry('reception-desk')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
        <mesh position={[0, 0.85, 0.62]}>
          <boxGeometry args={[3.6, 0.08, 0.04]} />
          <meshStandardMaterial color={entry.accentColor} emissive={entry.accentColor} emissiveIntensity={0.7} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function ConferenceTable({ position = [7, 4.5, -8] }) {
  const entry = getAssetEntry('conference-table')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
          <boxGeometry args={[entry.dimensions[0], 0.1, entry.dimensions[2]]} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
        <mesh position={[-1.4, 0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.76, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
        <mesh position={[1.4, 0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.76, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function StorageCrates({ position = [4, 9.0, 7] }) {
  const entry = getAssetEntry('storage-crate')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
        <mesh position={[1.4, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function SocMonitorWall({ position = [0, 13.5, -12.8] }) {
  const entry = getAssetEntry('soc-wall')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
        {[-1.7, 0, 1.7].map((x, idx) => (
          <mesh key={idx} position={[x, 1.8, 0.14]}>
            <planeGeometry args={[1.5, 1.8]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={idx === 1 ? '#f43f5e' : '#06b6d4'}
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}
      </group>
    </RigidBody>
  )
}

export function LabBench({ position = [7, 18.0, -8] }) {
  const entry = getAssetEntry('lab-bench')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
          <boxGeometry args={[entry.dimensions[0], 0.1, entry.dimensions[2]]} />
          <meshStandardMaterial {...entry.material} />
        </mesh>
        <mesh position={[-0.8, 1.15, 0]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.4]} />
          <meshStandardMaterial color="#0f172a" emissive={entry.accentColor} emissiveIntensity={0.35} />
        </mesh>
      </group>
    </RigidBody>
  )
}
