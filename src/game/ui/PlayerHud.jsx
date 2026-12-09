import { Activity, Briefcase, Flashlight, MapPin, Maximize2, Pause } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getRankForXp } from '../../engine/progression/ProgressionEngine.js'
import { ProgressBar } from '../../components/ui/Primitives.jsx'

export function PlayerHud() {
  const location = useWorld3dStore((s) => s.location)
  const player = useWorld3dStore((s) => s.player)
  const togglePause = useWorld3dStore((s) => s.togglePause)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const toggleFlashlight = useWorld3dStore((s) => s.toggleFlashlight)
  const profile = useGameStore((s) => s.profile)
  const rank = getRankForXp(profile.xp || 0)

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  return (
    <>
      {/* Top-Left: Location, Floor, Rank, XP & Stamina */}
      <div className="pointer-events-none fixed left-4 top-4 z-20">
        <div className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-700/75 bg-slate-950/80 px-4 py-3 backdrop-blur-md shadow-xl min-w-[280px]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-xs font-bold tracking-wide text-white">
                {location.floorCode} • {location.roomName}
              </span>
              <span className="font-mono text-[10px] font-semibold text-cyan-300">{player.statusLabel}</span>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>{rank.current.title}</span>
              <span className="text-emerald-400">{profile.xp} XP</span>
            </div>

            <ProgressBar value={rank.progress} className="h-1" barClassName="from-cyan-400 to-emerald-400" />

            <div className="flex items-center gap-2 pt-0.5">
              <Activity className="h-3 w-3 text-cyan-400 shrink-0" />
              <ProgressBar value={player.stamina ?? 100} className="h-1.5" barClassName="from-sky-400 to-cyan-300" />
              <span className="font-mono text-[10px] text-slate-400 w-7 text-right">{player.stamina ?? 100}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Left: Compact Control Hints & Quick Actions */}
      <div className="pointer-events-none fixed bottom-4 left-4 z-20 flex items-center gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/75 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md shadow-lg">
          <span><strong className="text-cyan-400">WASD</strong> Move</span>
          <span className="text-slate-600">•</span>
          <span><strong className="text-cyan-400">Shift</strong> Run</span>
          <span className="text-slate-600">•</span>
          <span><strong className="text-cyan-400">C</strong> Camera</span>
          <span className="text-slate-600">•</span>
          <button type="button" onClick={toggleFlashlight} className="inline-flex items-center gap-1 hover:text-cyan-300 cursor-pointer">
            <Flashlight className={`h-3 w-3 ${player.flashlightOn ? 'text-amber-300' : 'text-slate-400'}`} />
            <span>[F]</span>
          </button>
          <span className="text-slate-600">•</span>
          <button type="button" onClick={() => toggleInventory(true)} className="inline-flex items-center gap-1 hover:text-cyan-300 cursor-pointer">
            <Briefcase className="h-3 w-3 text-cyan-400" />
            <span>[I]</span>
          </button>
          <span className="text-slate-600">•</span>
          <button type="button" onClick={handleFullscreen} title="Toggle Fullscreen" className="inline-flex items-center gap-1 hover:text-cyan-300 cursor-pointer">
            <Maximize2 className="h-3 w-3 text-slate-300" />
          </button>
          <span className="text-slate-600">•</span>
          <button type="button" onClick={togglePause} className="inline-flex items-center gap-1 hover:text-cyan-300 cursor-pointer">
            <Pause className="h-3 w-3 text-amber-400" />
            <span>[ESC]</span>
          </button>
        </div>
      </div>
    </>
  )
}
