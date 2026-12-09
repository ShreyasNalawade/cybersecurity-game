import { useEffect } from 'react'
import { CheckCircle2, Circle, Clock, Compass, Target, User } from 'lucide-react'
import { useGameStore } from '../../store/gameStore.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { getLevelById } from '../../data/levels/index.js'
import { getStoryMissionById } from '../missions/StoryMissions.js'
import { Badge } from '../../components/ui/Primitives.jsx'

export function MissionTrackerHud() {
  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const missionStatus = useGameStore((s) => s.missionStatus)
  const cluster = useGameStore((s) => s.cluster)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const playerPos = useWorld3dStore((s) => s.player.position)
  const showTracker = useWorld3dStore((s) => s.mission.showTracker)
  const activeStoryId = useWorld3dStore((s) => s.mission.activeStoryMissionId)
  const timeRemainingSec = useWorld3dStore((s) => s.mission.timeRemainingSec)
  const tickMissionTimer = useWorld3dStore((s) => s.tickMissionTimer)
  const portConnections = useWorld3dStore((s) => s.interaction.portConnections)

  useEffect(() => {
    if (timeRemainingSec === null || timeRemainingSec <= 0) return
    const id = setInterval(() => tickMissionTimer(1), 1000)
    return () => clearInterval(id)
  }, [timeRemainingSec, tickMissionTimer])

  if (!showTracker) return null

  const storyMission = activeStoryId ? getStoryMissionById(activeStoryId) : null

  if (storyMission) {
    const objs = storyMission.objectives.map((o) => ({
      ...o,
      completed: Boolean(o.validate(cluster, { interaction: { portConnections } })),
    }))
    const doneCount = objs.filter((o) => o.completed).length
    const tgt = storyMission.targetLocation
    const distMeters = tgt
      ? Math.round(Math.hypot(playerPos[0] - tgt.x, playerPos[1] - tgt.y, playerPos[2] - tgt.z))
      : null

    return (
      <div className="pointer-events-none fixed right-4 top-4 z-20 w-80">
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/80 p-3.5 backdrop-blur-md shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant={storyMission.type === 'incident' ? 'rose' : storyMission.type === 'timed' ? 'amber' : 'emerald'}>
              {storyMission.type.toUpperCase()}
            </Badge>
            <span className="font-mono text-[10px] text-amber-400">+{storyMission.rewardXp} XP</span>
          </div>

          <div className="font-display text-xs font-bold text-white">{storyMission.title}</div>
          <p className="text-[11px] text-slate-400 leading-snug">{storyMission.story}</p>

          {timeRemainingSec !== null && (
            <div className={`flex items-center gap-1.5 font-mono text-xs font-bold ${timeRemainingSec < 25 ? 'text-rose-400' : 'text-amber-300'}`}>
              <Clock className="h-3.5 w-3.5" />
              SLA Timer: {Math.ceil(timeRemainingSec)}s
            </div>
          )}

          <div className="space-y-1 pt-1">
            {objs.map((task) => (
              <div key={task.id} className="flex items-start gap-2 text-[11px]">
                {task.completed ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
                )}
                <span className={task.completed ? 'text-emerald-300 line-through opacity-75' : 'text-slate-200'}>
                  {task.text}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <User className="h-3 w-3 text-cyan-400" />
              {storyMission.npcName.split('(')[0].trim()}
            </span>
            {distMeters !== null && (
              <span className="flex items-center gap-1 text-emerald-400">
                <Compass className="h-3 w-3" />
                {distMeters}m • {tgt.label}
              </span>
            )}
          </div>
          <div className="font-mono text-[10px] text-slate-500">
            Progress: {doneCount}/{objs.length} {doneCount === objs.length ? '— Return to NPC!' : ''}
          </div>
        </div>
      </div>
    )
  }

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
        <div className="mt-1 text-[11px] text-cyan-300">
          Tip: Talk to NPCs (!) around CyberTech HQ for story assignments!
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
