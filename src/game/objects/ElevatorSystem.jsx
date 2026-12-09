import { Suspense } from 'react'
import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'
import { FLOORS, ELEVATOR_POS } from '../world/BuildingLayout.js'
import { InteractableObject } from '../interactions/InteractableObject.jsx'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function ElevatorSystem() {
  const openElevatorModal = useWorld3dStore((s) => s.openElevatorModal)

  return (
    <group>
      {/* Elevator Shaft Frame */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[ELEVATOR_POS[0], 11.2, ELEVATOR_POS[2] + 1.8]} castShadow>
          <boxGeometry args={[3.4, 22.5, 0.25]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.35} />
        </mesh>
      </RigidBody>

      {/* Interactive Elevator Call Panel on Every Floor (0-4) */}
      {FLOORS.map((floor) => {
        const panelPos = [ELEVATOR_POS[0], floor.y, ELEVATOR_POS[2]]
        return (
          <InteractableObject
            key={floor.index}
            device={{
              id: `elevator-f${floor.index}`,
              type: 'elevator',
              title: `Elevator (${floor.code})`,
              subtitle: 'Select Floor G – 4F',
              position: panelPos,
            }}
            interactionName="Use Building Elevator"
            interactionRange={2.8}
            interactionType="elevator"
            onInteract={openElevatorModal}
          >
            {/* Glowing Elevator Pad */}
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.6, 2.6]} />
              <meshStandardMaterial color="#0c4a6e" emissive="#0ea5e9" emissiveIntensity={0.35} />
            </mesh>
            <Suspense fallback={null}>
              <Text position={[0, 2.2, 1.5]} rotation={[0, Math.PI, 0]} fontSize={0.35} color="#38bdf8" anchorX="center">
                {`ELEVATOR • ${floor.code}`}
              </Text>
            </Suspense>
          </InteractableObject>
        )
      })}
    </group>
  )
}
