import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Play, ShieldAlert, Terminal } from 'lucide-react'
import { WORLDS } from '../engine/progression/ProgressionEngine.js'
import { getLevelsByWorld } from '../data/levels/index.js'
import { useGameStore } from '../store/gameStore.js'
import { Badge, Button, Card, ProgressBar } from '../components/ui/Primitives.jsx'

export function WorldMapPage() {
  const navigate = useNavigate()
  const profile = useGameStore((s) => s.profile)
  const completedSet = new Set(profile.completedLevels || [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Campaign World Map</h1>
          <p className="text-sm text-slate-400">
            30 progressive hands-on levels across 6 specialized domains — from Terminal Initiate to Elite SOC Commander.
          </p>
        </div>
        <Badge variant="emerald" className="font-mono self-start sm:self-auto">
          {completedSet.size} / 30 Completed
        </Badge>
      </div>

      <div className="space-y-6">
        {WORLDS.map((world) => {
          const levels = getLevelsByWorld(world.id)
          const doneCount = levels.filter((l) => completedSet.has(l.id)).length
          const pct = Math.round((doneCount / levels.length) * 100)

          return (
            <Card key={world.id} className="p-5">
              <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <Badge variant={world.color}>WORLD {world.id}</Badge>
                    <h2 className="font-display text-lg font-bold text-white">{world.name}</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{world.description}</p>
                </div>
                <div className="w-full sm:w-48">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Mastery</span>
                    <span className="font-mono text-slate-200">{doneCount}/{levels.length}</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
                {levels.map((lvl) => {
                  const isDone = completedSet.has(lvl.id)
                  const isCurrent = profile.currentLevelId === lvl.id
                  const hasSoc = Boolean(lvl.socAlerts?.length)

                  return (
                    <div
                      key={lvl.id}
                      onClick={() => navigate(`/play/${lvl.id}`)}
                      className={`group flex flex-col justify-between rounded-xl border p-4 transition cursor-pointer ${
                        isDone
                          ? 'border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/10'
                          : isCurrent
                            ? 'border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/15'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-slate-400">LVL {lvl.id}</span>
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : hasSoc ? (
                            <ShieldAlert className="h-4 w-4 text-rose-400" />
                          ) : (
                            <Terminal className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition" />
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-sm font-semibold text-white group-hover:text-emerald-300 transition">
                          {lvl.title}
                        </h3>
                        <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{lvl.subtitle}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-800/70">
                        <span className="font-mono text-[11px] text-amber-400">+{lvl.xpReward} XP</span>
                        <Button size="sm" variant={isDone ? 'secondary' : 'primary'} className="px-2.5 py-1 text-[11px]">
                          <Play className="h-3 w-3" />
                          {isDone ? 'Replay' : 'Launch'}
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
