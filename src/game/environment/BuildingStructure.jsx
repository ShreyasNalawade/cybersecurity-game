import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'
import { FLOORS, FLOOR_HEIGHT, HQ_ROOMS } from '../world/BuildingLayout.js'

function SolidBox({ position, size, color = '#1e293b', roughness = 0.75, metalness = 0.2, castShadow = true }) {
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
        color="#38bdf8"
        transparent
        opacity={0.22}
        roughness={0.08}
        metalness={0.85}
      />
    </mesh>
  )
}

function FloorSlab({ floorIndex }) {
  const y = floorIndex * FLOOR_HEIGHT
  if (floorIndex === 0) {
    return <SolidBox position={[0, -0.25, 0]} size={[32, 0.5, 28]} color="#0a101d" roughness={0.85} castShadow={false} />
  }
  // Floors 1-4 leave stairwell opening at x: [10, 16], z: [4, 14]
  return (
    <group>
      {/* Main west + north slab */}
      <SolidBox position={[-3, y - 0.15, 0]} size={[26, 0.3, 28]} color="#0c1322" roughness={0.8} castShadow={false} />
      {/* East-north slab (z: -14 to 4) */}
      <SolidBox position={[13, y - 0.15, -5]} size={[6, 0.3, 18]} color="#0c1322" roughness={0.8} castShadow={false} />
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
      {/* Smooth invisible Rapier ramp collider for reliable walking up/down */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh
          position={[13, baseY + FLOOR_HEIGHT / 2 - 0.12, startZ - runLength / 2]}
          rotation={[rampAngle, 0, 0]}
        >
          <boxGeometry args={[4.4, 0.2, rampLen]} />
          <meshStandardMaterial transparent opacity={0} />
        </mesh>
      </RigidBody>

      {/* Visual Steps */}
      {Array.from({ length: steps }).map((_, i) => (
        <mesh
          key={i}
          position={[13, baseY + (i + 0.5) * stepRise, startZ - (i + 0.5) * stepDepth]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[4.4, stepRise, stepDepth + 0.05]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#1e293b' : '#263349'} roughness={0.65} metalness={0.3} />
        </mesh>
      ))}

      {/* Glowing Safety Handrail */}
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
  const wallColor = floorIndex === 3 ? '#24182c' : floorIndex === 2 ? '#162238' : '#1b263b'

  return (
    <group>
      {/* Exterior Perimeter Walls with Windows */}
      {/* North Wall (with window band) */}
      <SolidBox position={[0, y + 0.6, -14]} size={[32, 1.2, 0.4]} color={wallColor} />
      <SolidBox position={[0, y + 3.6, -14]} size={[32, 1.2, 0.4]} color={wallColor} />
      <GlassWindow position={[0, y + 2.1, -14]} size={[31.4, 1.8, 0.1]} />

      {/* South Wall */}
      <SolidBox position={[0, y + 0.6, 14]} size={[32, 1.2, 0.4]} color={wallColor} />
      <SolidBox position={[0, y + 3.6, 14]} size={[32, 1.2, 0.4]} color={wallColor} />
      <GlassWindow position={[0, y + 2.1, 14]} size={[31.4, 1.8, 0.1]} />

      {/* West Wall */}
      <SolidBox position={[-16, wallY, 0]} size={[0.4, wallH, 28]} color={wallColor} />

      {/* East Wall */}
      <SolidBox position={[16, wallY, 0]} size={[0.4, wallH, 28]} color={wallColor} />

      {/* Interior Hallway Dividers (North Rooms z=-2, South Rooms z=2) */}
      {floorIndex === 0 ? (
        <>
          {/* Ground floor open lobby with Reception & Security divider at z=-4 */}
          <SolidBox position={[-11.5, wallY, -4]} size={[8.6, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -4]} size={[6.0, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[11.5, wallY, -4]} size={[8.6, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -9]} size={[0.3, wallH, 10]} color={wallColor} />
        </>
      ) : (
        <>
          {/* North Hallway Wall (z = -2) with doorways at x=-7 and x=7 */}
          <SolidBox position={[-12.5, wallY, -2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[0, wallY, -2]} size={[10.4, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[12.5, wallY, -2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          {/* North Room Center Divider */}
          <SolidBox position={[0, wallY, -8]} size={[0.3, wallH, 12]} color={wallColor} />

          {/* South Hallway Wall (z = 2) with doorways at x=-7 and x=5 */}
          <SolidBox position={[-12.5, wallY, 2]} size={[6.8, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[-1, wallY, 2]} size={[8.4, wallH, 0.3]} color={wallColor} />
          <SolidBox position={[9, wallY, 2]} size={[3.6, wallH, 0.3]} color={wallColor} />
          {/* South Room Center Divider */}
          <SolidBox position={[0, wallY, 8]} size={[0.3, wallH, 12]} color={wallColor} />
        </>
      )}

      {/* Floor Indicator Sign at Stairwell & Elevator */}
      <Text
        position={[10.2, y + 2.6, 5.2]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.55}
        color="#38bdf8"
        anchorX="center"
      >
        {`${FLOORS[floorIndex].code} — STAIRS`}
      </Text>

      {/* Ceiling Light Strip along Central Hallway */}
      <mesh position={[0, y + FLOOR_HEIGHT - 0.35, 0]}>
        <boxGeometry args={[20, 0.08, 0.45]} />
        <meshStandardMaterial color="#e2e8f0" emissive="#38bdf8" emissiveIntensity={0.65} />
      </mesh>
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

      {/* Top Roof / Ceiling on Floor 4 */}
      <SolidBox position={[0, 5 * FLOOR_HEIGHT - 0.15, 0]} size={[32, 0.3, 28]} color="#090e1a" castShadow={false} />

      {/* Room Number & Floor Name Signs */}
      {HQ_ROOMS.map((room) => (
        <Text
          key={room.id}
          position={[
            (room.bounds.minX + room.bounds.maxX) / 2,
            room.floor * FLOOR_HEIGHT + 0.06,
            (room.bounds.minZ + room.bounds.maxZ) / 2,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.48}
          color={room.accent}
          fillOpacity={0.45}
          anchorX="center"
          anchorY="middle"
        >
          {`${room.roomNumber} • ${room.name.toUpperCase()}`}
        </Text>
      ))}
    </group>
  )
}
