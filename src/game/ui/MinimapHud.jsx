import { Compass } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { getStoryMissionById } from '../missions/StoryMissions.js'

export function MinimapHud() {
  const showMinimap = useWorld3dStore((s) => s.settings.showMinimap)
  const playerPos = useWorld3dStore((s) => s.player.position)
  const rotationY = useWorld3dStore((s) => s.player.rotationY)
  const location = useWorld3dStore((s) => s.location)
  const activeMissionId = useWorld3dStore((s) => s.mission.activeStoryMissionId)

  if (!showMinimap) return null

  const mission = activeMissionId ? getStoryMissionById(activeMissionId) : null
  // Map world [-16..16] X, [-14..14] Z into 0..100% radar box
  const px = Math.max(6, Math.min(94, ((playerPos[0] + 16) / 32) * 100))
  const pz = Math.max(6, Math.min(94, ((playerPos[2] + 14) / 28) * 100))
  const deg = ((-rotationY * 180) / Math.PI + 180) % 360

  let mx = null
  let mz = null
  if (mission?.targetLocation) {
    mx = Math.max(6, Math.min(94, ((mission.targetLocation.x + 16) / 32) * 100))
    mz = Math.max(6, Math.min(94, ((mission.targetLocation.z + 14) / 28) * 100))
  }

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-20 hidden sm:block">
      <div className="w-36 rounded-xl border border-slate-700/80 bg-slate-950/80 p-2.5 backdrop-blur-md shadow-xl">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1.5">
          <span className="flex items-center gap-1 text-cyan-400">
            <Compass className="h-3 w-3" />
            RADAR
          </span>
          <span className="text-slate-300">{location.floorCode}</span>
        </div>

        <div className="relative h-24 w-full rounded-lg border border-slate-800 bg-slate-900/90 overflow-hidden">
          {/* Hallway Crosshair */}
          <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-slate-800" />

          {/* Mission Marker */}
          {mx !== null && mz !== null && (
            <div
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 animate-ping"
              style={{ left: `${mx}%`, top: `${mz}%` }}
            />
          )}

          {/* Player Arrow */}
          <div
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${px}%`, top: `${pz}%`, transform: `translate(-50%, -50%) rotate(${deg}deg)` }}
          >
            <div className="h-0 w-0 border-x-[5px] border-b-[10px] border-x-transparent border-b-cyan-400" />
          </div>
        </div>
      </div>
    </div>
  )
}
