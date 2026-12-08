import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { evaluateInteraction } from './interactionEvaluator.js'

/**
 * Reusable 3D Interaction Component.
 * Supports interactionName, interactionRange, interactionType, requiredPlayerState, and onInteract.
 */
export function InteractableObject({
  device,
  interactionName,
  interactionRange = 2.8,
  interactionType,
  requiredPlayerState,
  onInteract,
  children,
}) {
  const ringRef = useRef(null)

  const nearbyId = useWorld3dStore((s) => s.interaction.nearbyTarget?.id)
  const setNearbyTarget = useWorld3dStore((s) => s.setNearbyTarget)
  const isNear = nearbyId === device.id

  useFrame(({ clock }) => {
    const state = useWorld3dStore.getState()
    const check = evaluateInteraction(
      state.player.position,
      device.position,
      interactionRange,
      requiredPlayerState,
      state.player,
      state.inventory
    )

    if (check.inRange) {
      setNearbyTarget({
        ...device,
        interactionName: interactionName || device.title,
        interactionType: interactionType || device.type,
        interactionRange,
        allowed: check.allowed,
        deniedReason: check.reason,
        onInteract,
      })
    } else if (state.interaction.nearbyTarget?.id === device.id) {
      setNearbyTarget(null)
    }

    if (ringRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.06
      ringRef.current.scale.set(pulse, pulse, 1)
    }
  })

  return (
    <group position={device.position} rotation={device.rotation || [0, 0, 0]}>
      {children}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.05, 1.2, 32]} />
        <meshBasicMaterial
          color={isNear ? '#10b981' : '#334155'}
          transparent
          opacity={isNear ? 0.85 : 0.3}
        />
      </mesh>
    </group>
  )
}
