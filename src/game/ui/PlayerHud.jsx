import { Briefcase, MapPin, Pause } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getRankForXp } from '../../engine/progression/ProgressionEngine.js'

export function PlayerHud() {
  const location = useWorld3dStore((s) => s.location)
  const togglePause = useWorld3dStore((s) => s.togglePause)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const profile = useGameStore((s) => s.profile)
  const rank = getRankForXp(profile.xp || 0)

  return (
    <>
      {/* Top-Left Location & Operative Pill */}
      <div className="pointer-events-none fixed left-4 top-4 z-20 flex flex-col gap-2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3.5 py-2 backdrop-blur-md shadow-lg">
          <MapPin className="h-4 w-4 shrink-0" style={{ color: location.accent }} />
          <div>
            <div className="font-display text-xs font-bold tracking-wide text-white">{location.roomName}</div>
            <div className="font-mono text-[10px] text-slate-400">
              ZONE: {location.zone} • {rank.current.title} ({profile.xp} XP)
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Left Subtle Controls & Quick Buttons */}
      <div className="pointer-events-none fixed bottom-4 left-4 z-20 flex items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md">
          <span><strong className="text-emerald-400">WASD</strong> Move</span>
          <span className="text-slate-600">•</span>
          <span><strong className="text-emerald-400">Shift</strong> Sprint</span>
          <span className="text-slate-600">•</span>
          <button
            type="button"
            onClick={() => toggleInventory(true)}
            className="inline-flex items-center gap-1 hover:text-emerald-300 cursor-pointer"
          >
            <Briefcase className="h-3 w-3 text-cyan-400" />
            <span>[I] Gear</span>
          </button>
          <span className="text-slate-600">•</span>
          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-1 hover:text-emerald-300 cursor-pointer"
          >
            <Pause className="h-3 w-3 text-amber-400" />
            <span>[ESC] Pause</span>
          </button>
        </div>
      </div>
    </>
  )
}
