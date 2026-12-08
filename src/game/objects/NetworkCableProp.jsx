import { InteractableObject } from '../interactions/InteractableObject.jsx'
import { useWorld3dStore } from '../../store/world3dStore.js'

/**
 * NetworkCableProp — Physical Cat6A patch cable resting in the Network Equipment Room
 * that the player can pick up and inspect.
 */
export function NetworkCableProp({ position = [-4.5, 9.0, 6] }) {
  const pickedUp = useWorld3dStore((s) => s.interaction.pickedUpCableProp)
  const pickupNetworkCable = useWorld3dStore((s) => s.pickupNetworkCable)

  if (pickedUp) return null

  return (
    <InteractableObject
      device={{
        id: 'pickup-cat6-cable',
        type: 'cable',
        title: 'Cat6A Ethernet Patch Cable',
        subtitle: 'RJ45 T568B • Click or Press E to Pick Up',
        position,
      }}
      interactionName="Pick up Cat6A Ethernet Cable"
      interactionRange={2.4}
      interactionType="cable"
      onInteract={pickupNetworkCable}
    >
      {/* Cable Coil + RJ45 Boot */}
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.22, 0.035, 8, 20]} />
        <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.45} />
      </mesh>
    </InteractableObject>
  )
}
