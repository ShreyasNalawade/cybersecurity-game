import { RigidBody } from '@react-three/rapier'
import { getAssetEntry } from '../assets/AssetManifest.js'

export function ReceptionDesk({ position = [-7, 0, -8] }) {
  const entry = getAssetEntry('reception-desk')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.85, 0.62]}>
          <boxGeometry args={[3.6, 0.08, 0.04]} />
          <meshStandardMaterial color={entry.accentColor} emissive={entry.accentColor} emissiveIntensity={0.7} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function WaitingSofa({ position = [5, 0, 8], rotation = [0, 0, 0] }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position} rotation={rotation}>
        <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.36, 0.85]} />
          <meshStandardMaterial color="#475569" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.56, -0.34]} castShadow>
          <boxGeometry args={[2.4, 0.55, 0.18]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function PottedPlant({ position = [-8, 0, 11] }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.25, 0.6, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.88, 0]} castShadow>
          <dodecahedronGeometry args={[0.48, 1]} />
          <meshStandardMaterial color="#15803d" roughness={0.85} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function OfficeWhiteboard({ position = [7, 6.2, -13.7] }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={[3.6, 1.6, 0.08]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.05} />
    </mesh>
  )
}

export function ConferenceTable({ position = [7, 4.5, -8] }) {
  const entry = getAssetEntry('conference-table')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
          <boxGeometry args={[entry.dimensions[0], 0.1, entry.dimensions[2]]} />
          <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[-1.4, 0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.76, 1.0]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
        <mesh position={[1.4, 0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.76, 1.0]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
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
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[1.4, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={entry.dimensions} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
      </group>
    </RigidBody>
  )
}

export function CoolingUnit({ position = [13, 9.0, -11] }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <group position={position}>
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 2.3, 1.0]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.6, 0.52]}>
          <planeGeometry args={[1.0, 0.7]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.45} />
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
              emissiveIntensity={0.75}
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
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[-0.8, 1.15, 0]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.4]} />
          <meshStandardMaterial color="#1e293b" emissive={entry.accentColor} emissiveIntensity={0.45} />
        </mesh>
      </group>
    </RigidBody>
  )
}
