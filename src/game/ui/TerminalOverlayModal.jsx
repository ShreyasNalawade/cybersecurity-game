import { useEffect } from 'react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getLevelById } from '../../data/levels/index.js'
import { DesktopOSModal } from './desktop/DesktopOSModal.jsx'

export function TerminalOverlayModal() {
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const device = useWorld3dStore((s) => s.interaction.activeTerminalDevice)
  const closeTerminalInteraction = useWorld3dStore((s) => s.closeTerminalInteraction)

  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const activeMachineId = useGameStore((s) => s.activeMachineId)
  const selectMachine = useGameStore((s) => s.selectMachine)
  const loadLevel = useGameStore((s) => s.loadLevel)

  useEffect(() => {
    if (isTerminalOpen && device?.machineId && device.machineId !== activeMachineId) {
      selectMachine(device.machineId)
    }
    if (isTerminalOpen && device?.levelId !== undefined && device.levelId !== activeLevelId) {
      loadLevel(device.levelId)
    }
  }, [isTerminalOpen, device, activeLevelId, activeMachineId, selectMachine, loadLevel])

  if (!isTerminalOpen || !device) return null

  const level = getLevelById(device.levelId ?? activeLevelId)

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6">
      <DesktopOSModal
        device={device}
        level={level}
        onResetLevel={() => loadLevel(level.id, true)}
        onClose={closeTerminalInteraction}
      />
    </div>
  )
}
