import { Suspense, useState } from 'react'
import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'
import { InteractableObject } from '../interactions/InteractableObject.jsx'

export function BuildingDoor({ id, label, position, rotation = [0, 0, 0], defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  const device = {
    id,
    type: 'door',
    title: label,
    subtitle: isOpen ? 'Open — Press E to Close' : 'Closed — Press E to Open',
    position,
  }

  return (
    <InteractableObject
      device={device}
      interactionName={isOpen ? `Close ${label}` : `Open ${label}`}
      interactionRange={2.6}
      interactionType="door"
      onInteract={() => setIsOpen((prev) => !prev)}
    >
      <group rotation={rotation}>
        {/* Door Header Sign */}
        <Suspense fallback={null}>
          <Text position={[0, 3.2, 0.2]} fontSize={0.22} color="#cbd5e1" anchorX="center">
            {label.toUpperCase()}
          </Text>
        </Suspense>

        {/* Door Leaf (physically blocks when closed) */}
        {!isOpen && (
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.5, 2.9, 0.14]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.55} />
            </mesh>
            <mesh position={[0.9, 1.4, 0.09]}>
              <boxGeometry args={[0.12, 0.4, 0.04]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.8} />
            </mesh>
          </RigidBody>
        )}
      </group>
    </InteractableObject>
  )
}
