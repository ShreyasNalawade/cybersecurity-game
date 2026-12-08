import { Building2, X } from 'lucide-react'
import { FLOORS } from '../world/BuildingLayout.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { AudioController } from '../audio/AudioController.js'

export function ElevatorModal() {
  const isOpen = useWorld3dStore((s) => s.interaction.isElevatorOpen)
  const currentFloor = useWorld3dStore((s) => s.location.floorIndex)
  const settings = useWorld3dStore((s) => s.settings)
  const closeElevatorModal = useWorld3dStore((s) => s.closeElevatorModal)
  const teleportToFloor = useWorld3dStore((s) => s.teleportToFloor)

  if (!isOpen) return null

  const handleSelect = (idx) => {
    AudioController.playCue(580 + idx * 60, 0.12, settings.masterVolume, settings.muted)
    teleportToFloor(idx)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">CyberTech HQ Elevator</h2>
          </div>
          <button
            type="button"
            onClick={closeElevatorModal}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          {[...FLOORS].reverse().map((floor) => {
            const isCurrent = floor.index === currentFloor
            return (
              <button
                key={floor.index}
                type="button"
                onClick={() => handleSelect(floor.index)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition cursor-pointer ${
                  isCurrent
                    ? 'border-sky-500/50 bg-sky-500/15 text-white'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 font-mono text-xs font-bold text-sky-400">
                    {floor.code}
                  </span>
                  <span className="text-xs font-semibold">{floor.name}</span>
                </div>
                {isCurrent && <span className="font-mono text-[10px] text-sky-300">CURRENT</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
