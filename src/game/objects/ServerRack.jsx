import { Suspense, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Detailed, Text } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { getSharedRackGeometry, getSharedRackMaterial } from '../core/AssetRegistry.js'
import { getQualityConfig } from '../systems/QualitySystem.js'
import { useWorld3dStore } from '../../store/world3dStore.js'

/**
 * ServerRack — Realistic 3D server rack with hinged front door, chassis units,
 * drive bays, network ports, power/status LEDs, and spinning cooling fans.
 */
export function ServerRack({ rackId = 'RACK-2A', statusColor = '#10b981', powered = true, doorOpen = false }) {
  const doorPivotRef = useRef(null)
  const fanRef = useRef(null)

  const quality = useWorld3dStore((s) => s.settings.graphicsQuality)
  const lodDist = getQualityConfig(quality).lodDistance
  const rackGeo = getSharedRackGeometry()
  const rackMat = getSharedRackMaterial()

  useFrame((_, delta) => {
    if (doorPivotRef.current) {
      const targetAngle = doorOpen ? -1.65 : 0
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 8)
      )
    }
    if (fanRef.current && powered) {
      fanRef.current.rotation.z += delta * 12
    }
  })

  const effectiveColor = powered ? statusColor : '#64748b'

  return (
    <RigidBody type="fixed" colliders="cuboid">
      <Detailed distances={[0, lodDist]}>
        {/* High Detail LOD */}
        <group position={[0, 1.15, 0]}>
          {/* Main Rack Cabinet */}
          <mesh geometry={rackGeo} material={rackMat} castShadow receiveShadow />

          {/* Rack ID Placard */}
          <Suspense fallback={null}>
            <Text position={[0, 1.02, 0.52]} fontSize={0.12} color="#38bdf8" anchorX="center">
              {rackId}
            </Text>
          </Suspense>

          {/* 4U Server Chassis & Drive Bays */}
          {[-0.65, -0.2, 0.25, 0.7].map((y, idx) => (
            <group key={idx} position={[0, y, 0.48]}>
              {/* Chassis Faceplate */}
              <mesh>
                <boxGeometry args={[0.92, 0.28, 0.06]} />
                <meshStandardMaterial color="#020617" metalness={0.7} roughness={0.35} />
              </mesh>
              {/* Drive Bays (3 per chassis) */}
              {[-0.25, 0, 0.25].map((dx, dIdx) => (
                <mesh key={dIdx} position={[dx, 0, 0.035]}>
                  <boxGeometry args={[0.18, 0.14, 0.01]} />
                  <meshStandardMaterial
                    color="#0f172a"
                    emissive={powered ? (dIdx === 1 ? '#38bdf8' : effectiveColor) : '#000000'}
                    emissiveIntensity={powered ? 0.65 : 0}
                  />
                </mesh>
              ))}
              {/* Network Port + Power LED */}
              <mesh position={[0.39, 0.06, 0.035]}>
                <boxGeometry args={[0.04, 0.04, 0.01]} />
                <meshStandardMaterial color={effectiveColor} emissive={effectiveColor} emissiveIntensity={powered ? 1.2 : 0} />
              </mesh>
            </group>
          ))}

          {/* Top Cooling Fan */}
          <group ref={fanRef} position={[0, 1.16, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 0.04, 12]} />
              <meshStandardMaterial color="#334155" metalness={0.8} />
            </mesh>
          </group>

          {/* Hinged Glass/Mesh Front Door */}
          <group ref={doorPivotRef} position={[-0.54, 0, 0.54]}>
            <mesh position={[0.54, 0, 0]}>
              <boxGeometry args={[1.08, 2.22, 0.03]} />
              <meshStandardMaterial color="#0ea5e9" transparent opacity={0.14} roughness={0.1} metalness={0.8} />
            </mesh>
          </group>
        </group>

        {/* Low Detail LOD */}
        <mesh position={[0, 1.15, 0]} geometry={rackGeo} material={rackMat} />
      </Detailed>
    </RigidBody>
  )
}
