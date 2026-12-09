import { Keyboard, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { Button } from '../../components/ui/Primitives.jsx'

const CONTROL_ROWS = [
  ['W / A / S / D', 'Move forward / left / backward / right'],
  ['Shift', 'Run (uses operative stamina)'],
  ['Space', 'Jump'],
  ['Mouse Move / Drag', 'Rotate third-person camera'],
  ['Mouse Wheel', 'Zoom camera in and out'],
  ['C', 'Cycle camera view (Standard / Close / Wide)'],
  ['E', 'Interact with NPC, Workstation, Door, or Rack'],
  ['F', 'Toggle tactical flashlight'],
  ['I', 'Open Inventory / Gear'],
  ['M', 'Open Mission & Floor Map panel'],
  ['Tab', 'Show / Hide Objectives tracker'],
  ['Enter', 'Confirm dialogue / interaction action'],
  ['Esc', 'Pause menu / Exit terminal or modal'],
]

export function ControlsModal() {
  const isOpen = useWorld3dStore((s) => s.settings.isControlsOpen)
  const toggleControlsModal = useWorld3dStore((s) => s.toggleControlsModal)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">Game Controls</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleControlsModal(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-800/70 font-mono text-xs">
          {CONTROL_ROWS.map(([key, action]) => (
            <div key={key} className="flex items-center justify-between py-2 gap-4">
              <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-cyan-300 font-semibold shrink-0">
                {key}
              </span>
              <span className="text-slate-300 text-right">{action}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={() => toggleControlsModal(false)}>Close [ESC]</Button>
        </div>
      </div>
    </div>
  )
}
