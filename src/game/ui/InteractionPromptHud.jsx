import { Terminal } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function InteractionPromptHud() {
  const nearbyTarget = useWorld3dStore((s) => s.interaction.nearbyTarget)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)

  if (!nearbyTarget || isTerminalOpen) return null

  return (
    <div className="fixed bottom-16 left-1/2 z-30 -translate-x-1/2">
      <button
        type="button"
        onClick={() => openTerminalInteraction(nearbyTarget)}
        className="flex items-center gap-3 rounded-xl border border-emerald-500/50 bg-slate-950/90 px-4 py-2.5 shadow-2xl shadow-emerald-500/20 backdrop-blur-md transition hover:bg-slate-900 cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500 font-mono text-xs font-bold text-slate-950">
          E
        </span>
        <div className="text-left">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            Connect to {nearbyTarget.title}
          </div>
          <div className="text-[11px] text-slate-400">{nearbyTarget.subtitle}</div>
        </div>
      </button>
    </div>
  )
}
