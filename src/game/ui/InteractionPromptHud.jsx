import { Lock, Terminal } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'

export function InteractionPromptHud() {
  const nearbyTarget = useWorld3dStore((s) => s.interaction.nearbyTarget)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)

  if (!nearbyTarget || isTerminalOpen) return null

  const allowed = nearbyTarget.allowed !== false
  const label = nearbyTarget.interactionName || `Connect to ${nearbyTarget.title}`

  const handleClick = () => {
    if (!allowed) return
    if (typeof nearbyTarget.onInteract === 'function') {
      nearbyTarget.onInteract(nearbyTarget)
    } else {
      openTerminalInteraction(nearbyTarget)
    }
  }

  return (
    <div className="fixed bottom-16 left-1/2 z-30 -translate-x-1/2">
      <button
        type="button"
        onClick={handleClick}
        className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 shadow-2xl backdrop-blur-md transition cursor-pointer ${
          allowed
            ? 'border-emerald-500/50 bg-slate-950/90 shadow-emerald-500/20 hover:bg-slate-900'
            : 'border-rose-500/50 bg-slate-950/90 shadow-rose-500/20'
        }`}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-bold ${
            allowed ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500/30 text-rose-300'
          }`}
        >
          {allowed ? 'E' : <Lock className="h-3.5 w-3.5" />}
        </span>
        <div className="text-left">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            {allowed ? label : nearbyTarget.deniedReason || 'Access Denied'}
          </div>
          <div className="text-[11px] text-slate-400">
            {nearbyTarget.subtitle} • {(nearbyTarget.interactionType || nearbyTarget.type).toUpperCase()}
          </div>
        </div>
      </button>
    </div>
  )
}
