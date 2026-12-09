import { CheckCircle2, Circle, Map, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { STORY_MISSIONS } from '../missions/StoryMissions.js'
import { FLOORS } from '../world/BuildingLayout.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function MissionMapModal() {
  const isOpen = useWorld3dStore((s) => s.mission.isMapPanelOpen)
  const activeId = useWorld3dStore((s) => s.mission.activeStoryMissionId)
  const completedIds = useWorld3dStore((s) => s.mission.completedStoryMissionIds)
  const currentFloor = useWorld3dStore((s) => s.location.floorIndex)
  const toggleMissionPanel = useWorld3dStore((s) => s.toggleMissionPanel)
  const acceptStoryMission = useWorld3dStore((s) => s.acceptStoryMission)
  const cluster = useGameStore((s) => s.cluster)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Map className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">Missions &amp; Building Directory</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleMissionPanel(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 overflow-y-auto pr-1">
          <div className="md:col-span-7 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Company Assignments</div>
            {STORY_MISSIONS.map((m) => {
              const done = completedIds.includes(m.id)
              const active = activeId === m.id
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      {done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Circle className="h-3.5 w-3.5 text-slate-500" />}
                      <span className="text-xs font-bold text-white">{m.title}</span>
                      <Badge variant="cyan">{m.type.toUpperCase()}</Badge>
                    </div>
                    <div className="text-[11px] text-slate-400">{m.npcName} • {m.targetLocation.label}</div>
                  </div>
                  {!done && !active && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        acceptStoryMission(m.id, cluster)
                        toggleMissionPanel(false)
                      }}
                    >
                      Track
                    </Button>
                  )}
                  {active && <Badge variant="emerald">ACTIVE</Badge>}
                </div>
              )
            })}
          </div>

          <div className="md:col-span-5 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">CyberTech HQ Floors</div>
            {FLOORS.map((f) => (
              <div
                key={f.index}
                className={`rounded-xl border p-3 text-xs ${
                  f.index === currentFloor ? 'border-cyan-500/50 bg-cyan-500/10 text-white' : 'border-slate-800 bg-slate-950/60 text-slate-400'
                }`}
              >
                <div className="font-mono font-bold text-cyan-300">{f.code}</div>
                <div className="mt-0.5">{f.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
