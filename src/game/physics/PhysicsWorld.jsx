import { Physics } from '@react-three/rapier'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function PhysicsWorld({ children }) {
  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const isElevatorOpen = useWorld3dStore((s) => s.interaction.isElevatorOpen)
  const isEquipmentOpen = useWorld3dStore((s) => s.interaction.isEquipmentOpen)
  const isSocOpen = useWorld3dStore((s) => s.cyberOps.isSocOpen)
  const isRedLabOpen = useWorld3dStore((s) => s.cyberOps.isRedLabOpen)

  return (
    <Physics gravity={[0, -18, 0]} paused={phase !== 'playing' || isTerminalOpen || isElevatorOpen || isEquipmentOpen || isSocOpen || isRedLabOpen}>
      {children}
    </Physics>
  )
}
