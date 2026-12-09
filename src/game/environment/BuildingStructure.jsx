import { Suspense } from 'react'
import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'
import { FLOORS, FLOOR_HEIGHT } from '../world/BuildingLayout.js'

function SolidBox({ position, size, color = '#334155', roughness = 0.7, metalness = 0.15, castShadow = true }) {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <mesh position={position} castShadow={castShadow} receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
      </mesh>
    </RigidBody>
  )
}

function GlassWindow({ position, size }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color="#bae6fd"
        transparent
        opacity={0.26}
        roughness={0.08}
        metalness={0.6}
      />
    </mesh>
  )
}

function FloorSlab({ floorIndex }) {
  const y = floorIndex * FLOOR_HEIGHT
  const floorColor =
    floorIndex === 2
      ? '#1e293b' // Server room raised tile slate
      : floorIndex === 3
        ? '#1e2436' // SOC operations dark-blue carpet
        : '#273244' // Modern corporate stone/carpet

  if (floorIndex === 0) {
    return <SolidBox position={[0, -0.25, 0]} size={[32, 0.5, 28]} color="#2b3648" roughness={0.6} castShadow={false} />
  }
  return (
    <group>
      <SolidBox position={[-3, y - 0.15, 0]} size={[26, 0.3, 28]} color={floorColor} roughness={0.65} castShadow={false} />
      <SolidBox position={[13, y - 0.15, -5]} size={[6, 0.3, 18]} color={floorColor} roughness={0.65} castShadow={false} />
    </group>
  )
}

function StairFlight({ floorIndex }) {
  const baseY = floorIndex * FLOOR_HEIGHT
  const steps = 12
  const runLength = 8.4
  const startZ = 12.6
  const stepDepth = runLength / steps
  const stepRise = FLOOR_HEIGHT / steps
  const rampAngle = Math.atan2(FLOOR_HEIGHT, runLength)
  const rampLen = Math.hypot(runLength, FLOOR_HEIGHT)

  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh
          position={[13, baseY + FLOOR_HEIGHT / 2 - 0.12, startZ - runLength / 2]}
          rotation={[rampAngle, 0, 0]}
        >
          <boxGeometry args={[4.4, 0.2, rampLen]} />
          <meshStandardMaterial transparent opacity={0} />
        </mesh>
      </RigidBody>

      {Array.from({ length: steps }).map((_, i) => (
        <mesh
          key={i}
          position={[13, baseY + (i + 0.5) * stepRise, startZ - (i + 0.5) * stepDepth]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[4.4, stepRise, stepDepth + 0.05]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#334155' : '#475569'} roughness={0.6} metalness={0.2} />
        </mesh>
      ))}

      <mesh position={[10.8, baseY + FLOOR_HEIGHT / 2 + 0.9, startZ - runLength / 2]} rotation={[rampAngle, 0, 0]}>
        <boxGeometry args={[0.08, 0.08, rampLen]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.45} />
      </mesh>
    </group>
  )
}

function FloorPartitions({ floorIndex }) {
  const y = floorIndex * FLOOR_HEIGHT
  const wallH = FLOOR_HEIGHT - 0.3
  const wallY = y + wallH / 2
  const wallColor = floorIndex === 3 ? '#2c3347' : floorIndex === 2 ? '#293548' : '#38465c'

  return (
    <group>
      {/* Exterior Facade with Large Daylight Windows */}
      <SolidBox position={[0, y + 0.55, -14]} size={[32, 1.1, 0.4]} color={wallColor} />
      <SolidBox position={[0, y + 3.65, -14]} size={[32, 1.1, 0.4]} color={wallColor} />
      <GlassWindow position={[0, y + 2.1, -14]} size={[31.4, 2.0, 0.1]} />

      <SolidBox position={[0, y + 0.55, 14]} size={[32, 1.1, 0.4]} color={wallColor} />
      <SolidBox position={[0, y + 3.65, 14]} size={[32, 1.1, 0.4]} color={wallColor} />
      <GlassWindow position={[0, y + 2.1, 14]} size={[31.4, 2.0, 0.1]} />

      <SolidBox position={[-16, wallY, 0]} size={[0.4, wallH, 28]} color={wallColor} />
      <SolidBox position={[16, wallY, 0]} size={[0.4, wallH, 28]} color={wallColor} />

      {/* Interior Partitions */}
      {floorIndex === 0 ? (
        <>
          <SolidBox position={[-11.5, wallY, -4]} size={[8.6, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -4]} size={[6.0, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[11.5, wallY, -4]} size={[8.6, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -9]} size={[0.3, wallH, 10]} color={wallColor} />
          {/* CyberTech HQ Lobby Branding Wall Sign */}
          <Suspense fallback={null}>
            <Text position={[0, y + 2.75, -3.8]} fontSize={0.55} color="#38bdf8" anchorX="center">
              CYBERTECH HEADQUARTERS
            </Text>
          </Suspense>
        </>
      ) : (
        <>
          <SolidBox position={[-12.5, wallY, -2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -2]} size={[10.4, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[12.5, wallY, -2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -8]} size={[0.3, wallH, 12]} color={wallColor} />

          <SolidBox position={[-12.5, wallY, 2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[-1, wallY, 2]} size={[8.4, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[9, wallY, 2]} size={[3.6, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, 8]} size={[0.3, wallH, 12]} color={wallColor} />
        </>
      )}

      {/* Clean Wall-Mounted Floor Indicator */}
      <Suspense fallback={null}>
        <Text
          position={[10.2, y + 2.6, 5.2]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.48}
          color="#e0f2fe"
          anchorX="center"
        >
          {`FLOOR ${FLOORS[floorIndex].code}`}
        </Text>
      </Suspense>

      {/* Warm-White Ceiling Light Panels */}
      {[-7, 0, 7].map((lx) => (
        <mesh key={lx} position={[lx, y + FLOOR_HEIGHT - 0.32, 0]}>
          <boxGeometry args={[4.5, 0.06, 0.8]} />
          <meshStandardMaterial color="#f8fafc" emissive="#fef3c7" emissiveIntensity={1.1} />
        </mesh>
      ))}
    </group>
  )
}

export function BuildingStructure() {
  return (
    <group>
      {FLOORS.map((floor) => (
        <group key={floor.index}>
          <FloorSlab floorIndex={floor.index} />
          <FloorPartitions floorIndex={floor.index} />
          {floor.index < FLOORS.length - 1 && <StairFlight floorIndex={floor.index} />}
        </group>
      ))}

      {/* Top Roof / Ceiling */}
      <SolidBox position={[0, 5 * FLOOR_HEIGHT - 0.15, 0]} size={[32, 0.3, 28]} color="#1e293b" castShadow={false} />
    </group>
  )
}
