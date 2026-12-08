import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { PhysicsWorld } from '../physics/PhysicsWorld.jsx'
import { LightingRig } from '../environment/LightingRig.jsx'
import { InstancedFloorTiles } from '../environment/InstancedFloorTiles.jsx'
import { GroundAndWalls } from '../environment/GroundAndWalls.jsx'
import { PlayerAvatar } from '../character/PlayerAvatar.jsx'
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.jsx'
import { InteractableObject } from '../interactions/InteractableObject.jsx'
import { ServerRack } from '../objects/ServerRack.jsx'
import { WorkstationDesk } from '../objects/WorkstationDesk.jsx'
import { SecurityDoor } from '../objects/SecurityDoor.jsx'
import { HQ_ROOMS, INTERACTABLE_DEVICES } from '../world/BuildingLayout.js'
import { AssetRegistry } from '../core/AssetRegistry.js'
import { disposeObject3D } from '../../utils/disposal.js'

export function CompanyHQScene({ keysRef, pollGamepad }) {
  const { scene } = useThree()

  useEffect(() => {
    return () => {
      disposeObject3D(scene)
      AssetRegistry.disposeAll()
    }
  }, [scene])

  return (
    <>
      <LightingRig />
      <InstancedFloorTiles />

      {/* Room Floor Labels */}
      {HQ_ROOMS.map((room) => (
        <Text
          key={room.id}
          position={[
            (room.bounds.minX + room.bounds.maxX) / 2,
            0.04,
            (room.bounds.minZ + room.bounds.maxZ) / 2,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.55}
          color={room.accent}
          fillOpacity={0.35}
          anchorX="center"
          anchorY="middle"
        >
          {room.name.toUpperCase()}
        </Text>
      ))}

      <PhysicsWorld>
        <ThirdPersonCamera pollGamepad={pollGamepad} />
        <GroundAndWalls />
        <SecurityDoor id="door-soc-warroom" position={[0, 0, -12]} />
        <PlayerAvatar keysRef={keysRef} pollGamepad={pollGamepad} />

        {INTERACTABLE_DEVICES.map((device) => (
          <InteractableObject key={device.id} device={device}>
            {device.type === 'server-rack' ? (
              <ServerRack statusColor={device.levelId >= 18 ? '#3b82f6' : '#10b981'} />
            ) : (
              <WorkstationDesk screenColor={device.type === 'security-terminal' ? '#f43f5e' : '#10b981'} />
            )}
          </InteractableObject>
        ))}
      </PhysicsWorld>
    </>
  )
}
