import { getQualityConfig } from '../systems/QualitySystem.js'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function LightingRig() {
  const quality = useWorld3dStore((s) => s.settings.graphicsQuality)
  const shadows = useWorld3dStore((s) => s.settings.shadows)
  const cfg = getQualityConfig(quality, shadows)

  return (
    <>
      <color attach="background" args={['#050811']} />
      <fog attach="fog" args={['#050811', 16, cfg.fogFar]} />

      <ambientLight intensity={0.45} color="#cbd5e1" />
      <hemisphereLight args={['#38bdf8', '#0f172a', 0.5]} />

      <directionalLight
        position={[14, 24, 16]}
        intensity={1.35}
        color="#f8fafc"
        castShadow={cfg.shadows}
        shadow-mapSize-width={cfg.shadowMapSize}
        shadow-mapSize-height={cfg.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-bias={-0.0005}
      />

      {/* Room accent lights */}
      <pointLight position={[0, 3.8, 9]} intensity={1.8} distance={16} color="#10b981" />
      <pointLight position={[-7, 3.8, -4]} intensity={2.0} distance={16} color="#06b6d4" />
      <pointLight position={[7, 3.8, -4]} intensity={2.2} distance={16} color="#3b82f6" />
      <pointLight position={[0, 3.8, -17]} intensity={2.4} distance={16} color="#f43f5e" />
    </>
  )
}
