import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react'
import { useGameStore } from '../store/gameStore.js'
import { getLevelById } from '../data/levels/index.js'
import { ACHIEVEMENTS, WORLDS } from '../engine/progression/ProgressionEngine.js'
import { LinuxTerminal } from '../components/terminal/LinuxTerminal.jsx'
import { Badge, Button, Card, ProgressBar } from '../components/ui/Primitives.jsx'

function MissionList({ title, items = [], revealedHints, onRevealHint }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {items.map((item) => {
        const hintOpen = Boolean(revealedHints[item.id])
        return (
          <div
            key={item.id}
            className={`rounded-lg border p-3 transition ${
              item.completed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {item.completed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                )}
                <span className={`text-xs leading-relaxed ${item.completed ? 'text-emerald-200' : 'text-slate-200'}`}>
                  {item.text}
                </span>
              </div>
              {!item.completed && item.hint && (
                <button
                  type="button"
                  onClick={() => onRevealHint(item.id)}
                  className="shrink-0 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  <Lightbulb className="inline h-3 w-3 mr-1" />
                  {hintOpen ? 'Hint' : 'Hint?'}
                </button>
              )}
            </div>
            {hintOpen && !item.completed && (
              <div className="mt-2 rounded border border-amber-500/20 bg-amber-950/30 px-2.5 py-1.5 font-mono text-[11px] text-amber-200">
                {item.hint}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function PlayArenaPage() {
  const { levelId } = useParams()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('missions')

  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const loadLevel = useGameStore((s) => s.loadLevel)
  const simulator = useGameStore((s) => s.simulator)
  const missionStatus = useGameStore((s) => s.missionStatus)
  const socMetrics = useGameStore((s) => s.socMetrics)
  const revealedHints = useGameStore((s) => s.revealedHints)
  const revealHint = useGameStore((s) => s.revealHint)
  const levelJustCompleted = useGameStore((s) => s.levelJustCompleted)
  const dismissVictoryModal = useGameStore((s) => s.dismissVictoryModal)
  const newlyUnlockedAchievements = useGameStore((s) => s.newlyUnlockedAchievements)
  const simVersion = useGameStore((s) => s.simVersion)

  const targetId = levelId !== undefined ? Number(levelId) : activeLevelId
  const level = getLevelById(targetId)
  const world = WORLDS.find((w) => w.id === level.worldId)

  useEffect(() => {
    if (level.id !== activeLevelId) {
      loadLevel(level.id)
    }
  }, [level.id, activeLevelId, loadLevel])

  // Subscribe to simVersion so Live Node inspector stays reactive
  void simVersion
  const procs = simulator.processes.listProcesses()
  const units = simulator.services.listUnits()
  const sockets = simulator.network.getSockets()
  const ufw = simulator.network.ufw

  return (
    <div className="space-y-4">
      {/* Level Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <Badge variant={world?.color || 'emerald'}>
            WORLD {level.worldId}: {world?.name}
          </Badge>
          <div>
            <h1 className="font-display text-base font-bold text-white sm:text-lg">
              Level {level.id}: {level.title}
            </h1>
            <p className="text-xs text-slate-400">{level.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-36 hidden sm:block">
            <div className="flex justify-between text-[11px] text-slate-400 mb-1">
              <span>Objectives</span>
              <span className="font-mono text-emerald-400">
                {missionStatus?.completedTasks || 0}/{missionStatus?.totalTasks || 0}
              </span>
            </div>
            <ProgressBar value={missionStatus?.progressPercent || 0} />
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={level.id <= 0}
              onClick={() => navigate(`/play/${level.id - 1}`)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={level.id >= 29}
              onClick={() => navigate(`/play/${level.id + 1}`)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12" style={{ minHeight: 'calc(100vh - 200px)' }}>
        {/* Left Tactical Briefing & Missions */}
        <Card className="lg:col-span-5 flex flex-col overflow-hidden">
          <div className="flex border-b border-slate-800 bg-slate-950/60 p-1.5 gap-1">
            {[
              { id: 'missions', label: 'Missions', icon: Target },
              { id: 'theory', label: 'Briefing & Theory', icon: BookOpen },
              { id: 'node', label: 'Live Node', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-slate-800 text-emerald-300 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 max-h-[620px]">
            {activeTab === 'missions' && (
              <>
                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                    Scenario Brief
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">{level.practicalScenario}</p>
                </div>

                {socMetrics?.total > 0 && (
                  <div
                    onClick={() => navigate('/soc')}
                    className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 cursor-pointer hover:bg-rose-500/15 transition"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-rose-400" />
                      <span className="text-xs font-medium text-rose-200">
                        {socMetrics.open + socMetrics.investigating} Active SOC Alert(s)
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-rose-300 underline">Open SOC Console</span>
                  </div>
                )}

                <MissionList
                  title="Guided Missions"
                  items={missionStatus?.guided}
                  revealedHints={revealedHints}
                  onRevealHint={revealHint}
                />
                <MissionList
                  title="Independent Missions"
                  items={missionStatus?.independent}
                  revealedHints={revealedHints}
                  onRevealHint={revealHint}
                />
                <div className="space-y-2">
                  <div className="text-xs text-slate-400 italic">{level.finalAssessment?.summary}</div>
                  <MissionList
                    title="Final Assessment"
                    items={missionStatus?.assessment}
                    revealedHints={revealedHints}
                    onRevealHint={revealHint}
                  />
                </div>
              </>
            )}

            {activeTab === 'theory' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Learning Objectives
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {level.learningObjectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                        {obj}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Core Theory
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{level.theory}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Key Commands
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {level.commandChallenges.map((cmd, i) => (
                      <code
                        key={i}
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-[11px] text-emerald-300"
                      >
                        {cmd}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'node' && (
              <div className="space-y-4 font-mono text-xs">
                <div>
                  <h3 className="text-slate-400 uppercase mb-1.5">Systemd Services</h3>
                  <div className="space-y-1">
                    {units.map((u) => (
                      <div key={u.name} className="flex items-center justify-between rounded bg-slate-950/70 px-2.5 py-1.5 border border-slate-800/80">
                        <span className="text-slate-200">{u.name}.service</span>
                        <Badge variant={u.active === 'active' ? 'emerald' : u.active === 'failed' ? 'rose' : 'default'}>
                          {u.active}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-slate-400 uppercase mb-1.5">Listening Sockets ({sockets.length})</h3>
                  <div className="space-y-1">
                    {sockets.map((s, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded bg-slate-950/70 px-2.5 py-1.5 border border-slate-800/80">
                        <span className="text-cyan-300">:{s.port}/{s.proto}</span>
                        <span className="text-slate-400">{s.program} (pid {s.pid})</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-slate-400 uppercase mb-1.5">
                    UFW Firewall: <span className={ufw.enabled ? 'text-emerald-400' : 'text-amber-400'}>{ufw.enabled ? 'ACTIVE' : 'INACTIVE'}</span>
                  </h3>
                  {ufw.rules.length === 0 ? (
                    <div className="text-slate-500">No rules configured.</div>
                  ) : (
                    <div className="space-y-1">
                      {ufw.rules.map((r) => (
                        <div key={r.id} className="flex justify-between rounded bg-slate-950/70 px-2.5 py-1 border border-slate-800/80">
                          <span>{r.port}/{r.proto}</span>
                          <span className={r.action === 'ALLOW' ? 'text-emerald-400' : 'text-rose-400'}>
                            {r.action} from {r.from}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-slate-400 uppercase mb-1.5">Running Processes ({procs.length})</h3>
                  <div className="space-y-1">
                    {procs.map((p) => (
                      <div key={p.pid} className="flex items-center justify-between rounded bg-slate-950/70 px-2.5 py-1 border border-slate-800/80">
                        <span className={p.malicious ? 'text-rose-400' : 'text-slate-300'}>
                          [{p.pid}] {p.command}
                        </span>
                        <span className="text-slate-500">{p.user}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Right Terminal */}
        <div className="lg:col-span-7 flex flex-col min-h-[500px]">
          <LinuxTerminal level={level} onResetLevel={() => loadLevel(level.id, true)} />
        </div>
      </div>

      {/* Victory Modal */}
      <AnimatePresence>
        {levelJustCompleted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 12 }}
              className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 shadow-2xl shadow-emerald-500/20"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">Mission Accomplished</div>
                  <h2 className="font-display text-xl font-bold text-white">Level {level.id} Cleared!</h2>
                </div>
              </div>

              <p className="mt-4 text-sm text-slate-300">
                All guided, independent, and final assessment checks passed against live simulator state.
              </p>

              <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3">
                <span className="text-xs text-slate-400">Reward Earned</span>
                <span className="font-mono text-lg font-bold text-amber-400">+{level.xpReward} XP</span>
              </div>

              {newlyUnlockedAchievements.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-300">New Achievements Unlocked:</div>
                  {newlyUnlockedAchievements.map((id) => {
                    const ach = ACHIEVEMENTS.find((a) => a.id === id)
                    return (
                      <div key={id} className="flex items-center gap-2 rounded bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200 border border-amber-500/30">
                        <Award className="h-4 w-4 text-amber-400" />
                        {ach?.title || id}
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-3">
                <Button variant="secondary" onClick={dismissVictoryModal}>
                  Stay Here
                </Button>
                {level.id < 29 ? (
                  <Button
                    onClick={() => {
                      dismissVictoryModal()
                      navigate(`/play/${level.id + 1}`)
                    }}
                  >
                    Next: Level {level.id + 1}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      dismissVictoryModal()
                      navigate('/')
                    }}
                  >
                    View Graduation Dashboard
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
