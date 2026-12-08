import { CheckCircle2, Circle, Target } from 'lucide-react'
import { useGameStore } from '../../store/gameStore.js'
import { getLevelById } from '../../data/levels/index.js'

export function MissionTrackerHud() {
  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const missionStatus = useGameStore((s) => s.missionStatus)
  const level = getLevelById(activeLevelId)

  const previewTasks = [
    ...(missionStatus?.guided || []),
    ...(missionStatus?.independent || []),
    ...(missionStatus?.assessment || []),
  ].slice(0, 3)

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-20 w-72">
      <div className="rounded-xl border border-slate-800/80 bg-slate-950/75 p-3.5 backdrop-blur-md shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            <Target className="h-3.5 w-3.5" />
            Active Mission
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            {missionStatus?.completedTasks || 0}/{missionStatus?.totalTasks || 0}
          </span>
        </div>

        <div className="mt-1 font-display text-xs font-bold text-white">
          LVL {level.id}: {level.title}
        </div>

        <div className="mt-2.5 space-y-1.5">
          {previewTasks.map((task) => (
            <div key={task.id} className="flex items-start gap-2 text-[11px]">
              {task.completed ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
              )}
              <span className={task.completed ? 'text-emerald-300 line-through opacity-75' : 'text-slate-300'}>
                {task.text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
