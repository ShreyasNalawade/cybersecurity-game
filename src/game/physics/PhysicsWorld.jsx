import { Physics } from '@react-three/rapier'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function PhysicsWorld({ children }) {
  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)

  return (
    <Physics gravity={[0, -18, 0]} paused={phase !== 'playing' || isTerminalOpen}>
      {children}
    </Physics>
  )
}
