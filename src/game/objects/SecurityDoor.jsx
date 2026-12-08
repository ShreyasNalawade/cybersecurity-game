import { useState } from 'react'
import { RigidBody } from '@react-three/rapier'
import { InteractableObject } from '../interactions/InteractableObject.jsx'

export function SecurityDoor({ id = 'door-soc-warroom', position = [0, 0, -12], requiredKeycardId = 'keycard-ops' }) {
  const [isOpen, setIsOpen] = useState(false)

  const doorDevice = {
    id,
    type: 'door',
    title: 'SOC War Room Security Door',
    subtitle: isOpen ? 'Unlocked — Press E to Close' : 'Locked — Requires Operations Keycard',
    position,
  }

  return (
    <InteractableObject
      device={doorDevice}
      interactionName={isOpen ? 'Close Security Door' : 'Unlock & Open SOC Door'}
      interactionRange={3.0}
      interactionType="door"
      requiredPlayerState={(_, inventory) => {
        const hasCard = inventory.items.some((i) => i.id === requiredKeycardId)
        return hasCard ? { allowed: true } : { allowed: false, reason: 'Requires Operations Keycard' }
      }}
      onInteract={() => setIsOpen((prev) => !prev)}
    >
      {/* Doorway Frame */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-2.9, 1.8, 0]} castShadow>
          <boxGeometry args={[0.25, 3.6, 0.45]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
        <mesh position={[2.9, 1.8, 0]} castShadow>
          <boxGeometry args={[0.25, 3.6, 0.45]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Sliding Door Leaf (physically blocks passage when closed) */}
      {!isOpen && (
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[0, 1.7, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.4, 3.4, 0.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 1.8, 0.11]}>
            <boxGeometry args={[2.2, 0.12, 0.02]} />
            <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={0.85} />
          </mesh>
        </RigidBody>
      )}
    </InteractableObject>
  )
}
