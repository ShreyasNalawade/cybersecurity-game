import { Detailed } from '@react-three/drei'
import { RigidBody } from '@react-three/rapier'
import { getSharedRackGeometry, getSharedRackMaterial } from '../core/AssetRegistry.js'
import { getQualityConfig } from '../systems/QualitySystem.js'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function ServerRack({ statusColor = '#10b981' }) {
  const quality = useWorld3dStore((s) => s.settings.graphicsQuality)
  const lodDist = getQualityConfig(quality).lodDistance
  const rackGeo = getSharedRackGeometry()
  const rackMat = getSharedRackMaterial()

  return (
    <RigidBody type="fixed" colliders="cuboid">
      <Detailed distances={[0, lodDist]}>
        {/* High Detail LOD */}
        <group position={[0, 1.15, 0]}>
          <mesh geometry={rackGeo} material={rackMat} castShadow receiveShadow />
          {/* Front LED Server Blades */}
          {[-0.6, -0.2, 0.2, 0.6].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0.51]}>
              <boxGeometry args={[0.85, 0.14, 0.02]} />
              <meshStandardMaterial
                color="#020617"
                emissive={idx === 1 ? '#38bdf8' : statusColor}
                emissiveIntensity={0.9}
              />
            </mesh>
          ))}
        </group>

        {/* Low Detail LOD */}
        <mesh position={[0, 1.15, 0]} geometry={rackGeo} material={rackMat} />
      </Detailed>
    </RigidBody>
  )
}
