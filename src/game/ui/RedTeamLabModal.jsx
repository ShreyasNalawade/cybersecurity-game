import { useState } from 'react'
import { Crosshair, Play, ShieldAlert, Terminal, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { RED_TEAM_EXERCISES, VULNERABLE_LAB_TARGETS } from '../../engine/soc/RedTeamLabEngine.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function RedTeamLabModal() {
  const [selectedTargetId, setSelectedTargetId] = useState(VULNERABLE_LAB_TARGETS[0].id)
  const [outputLines, setOutputLines] = useState([
    '=== AUTHORIZED RED TEAM TRAINING SANDBOX (10.99.0.0/24) ===',
    'Select an isolated vulnerable target and run an exercise to observe attack mechanics & SIEM telemetry.',
  ])

  const isRedLabOpen = useWorld3dStore((s) => s.cyberOps.isRedLabOpen)
  const closeRedTeamLab = useWorld3dStore((s) => s.closeRedTeamLab)
  const openSocOperations = useWorld3dStore((s) => s.openSocOperations)
  const triggerCyberIncident = useWorld3dStore((s) => s.triggerCyberIncident)

  const cluster = useGameStore((s) => s.cluster)

  if (!isRedLabOpen) return null

  const target = VULNERABLE_LAB_TARGETS.find((t) => t.id === selectedTargetId) || VULNERABLE_LAB_TARGETS[0]

  const handleRunExercise = (ex) => {
    const lines = ex.run(target)
    setOutputLines((prev) => [...prev, `\n$ # [${ex.title}] -> ${target.ip}`, ...lines])

    if (ex.linkedIncidentId) {
      triggerCyberIncident(ex.linkedIncidentId, cluster, 'RED_TEAM_LAB')
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-purple-500/30 bg-[#070b14] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3">
          <div className="flex items-center gap-3">
            <Crosshair className="h-5 w-5 text-purple-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">4F Authorized Red Team Training Lab</h2>
              <p className="font-mono text-[11px] text-slate-400">
                Isolated Sandbox Targets • Generates Live Blue Team SIEM Telemetry
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                closeRedTeamLab()
                openSocOperations()
              }}
            >
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
              Switch to 3F SOC SIEM
            </Button>
            <button
              type="button"
              onClick={closeRedTeamLab}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left: Target Selector + 8 Exercises */}
          <div className="lg:col-span-6 overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-800 p-4 space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-purple-400 mb-2">
                1. Select Isolated Vulnerable Target
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {VULNERABLE_LAB_TARGETS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTargetId(t.id)}
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      selectedTargetId === t.id
                        ? 'border-purple-500 bg-purple-500/15 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{t.ip}</div>
                    <div className="text-[11px] truncate">{t.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-2">
                2. Execute Controlled Simulation Exercise
              </div>
              <div className="space-y-2">
                {RED_TEAM_EXERCISES.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">{ex.title}</span>
                        <Badge variant="violet">{ex.mitre.id}</Badge>
                        {ex.linkedIncidentId && <Badge variant="rose">Triggers {ex.linkedIncidentId}</Badge>}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{ex.description}</p>
                    </div>
                    <Button size="sm" onClick={() => handleRunExercise(ex)}>
                      <Play className="h-3 w-3" />
                      Run
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Simulation Output Console */}
          <div className="lg:col-span-6 flex flex-col bg-[#050811] p-4 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2 font-mono text-xs text-purple-300">
              <Terminal className="h-4 w-4" />
              Red Team Simulation Output — Target: {target.ip}
            </div>
            <pre className="flex-1 overflow-auto pt-3 font-mono text-xs leading-relaxed text-emerald-300 whitespace-pre-wrap">
              {outputLines.join('\n')}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
