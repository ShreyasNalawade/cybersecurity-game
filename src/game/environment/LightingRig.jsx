import { getQualityConfig } from '../systems/QualitySystem.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { FLOORS } from '../world/BuildingLayout.js'

/**
 * LightingRig — Bright, balanced corporate office lighting with natural window daylight,
 * warm-white ceiling lights on all 5 floors, soft shadows, and subtle depth fog.
 */
export function LightingRig() {
  const quality = useWorld3dStore((s) => s.settings.graphicsQuality)
  const shadows = useWorld3dStore((s) => s.settings.shadows)
  const cfg = getQualityConfig(quality, shadows)

  return (
    <>
      <color attach="background" args={['#0f172a']} />
      <fog attach="fog" args={['#0f172a', 26, Math.max(65, cfg.fogFar + 20)]} />

      {/* Balanced base illumination so dark surfaces retain detail */}
      <ambientLight intensity={0.9} color="#f1f5f9" />
      <hemisphereLight args={['#e0f2fe', '#334155', 0.95]} />

      {/* Natural daylight streaming through exterior office windows */}
      <directionalLight
        position={[18, 30, 20]}
        intensity={1.75}
        color="#fffbeb"
        castShadow={cfg.shadows}
        shadow-mapSize-width={cfg.shadowMapSize}
        shadow-mapSize-height={cfg.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={85}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0004}
        shadow-radius={3}
      />

      {/* Secondary cool sky fill from opposite side */}
      <directionalLight position={[-16, 18, -14]} intensity={0.65} color="#bae6fd" />

      {/* Warm-white ceiling lights on all 5 floors (two per floor for even coverage) */}
      {FLOORS.map((floor) => {
        const lightY = floor.y + 3.85
        const isSocFloor = floor.index === 3
        const isServerFloor = floor.index === 2
        const tint = isSocFloor ? '#e0f2fe' : isServerFloor ? '#dbeafe' : '#fef3c7'
        return (
          <group key={floor.index}>
            <pointLight position={[-6.5, lightY, -3]} intensity={1.85} distance={22} decay={1.4} color={tint} />
            <pointLight position={[6.5, lightY, -3]} intensity={1.85} distance={22} decay={1.4} color={tint} />
            <pointLight position={[0, lightY, 7]} intensity={1.6} distance={20} decay={1.4} color="#fef9c3" />
          </group>
        )
      })}
    </>
  )
}
