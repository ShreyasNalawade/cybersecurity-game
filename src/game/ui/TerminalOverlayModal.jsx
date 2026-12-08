import { useEffect } from 'react'
import { CheckCircle2, Circle, Terminal, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getLevelById } from '../../data/levels/index.js'
import { LinuxTerminal } from '../../components/terminal/LinuxTerminal.jsx'

export function TerminalOverlayModal() {
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const device = useWorld3dStore((s) => s.interaction.activeTerminalDevice)
  const closeTerminalInteraction = useWorld3dStore((s) => s.closeTerminalInteraction)

  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const loadLevel = useGameStore((s) => s.loadLevel)
  const missionStatus = useGameStore((s) => s.missionStatus)

  useEffect(() => {
    if (isTerminalOpen && device?.levelId !== undefined && device.levelId !== activeLevelId) {
      loadLevel(device.levelId)
    }
  }, [isTerminalOpen, device, activeLevelId, loadLevel])

  if (!isTerminalOpen || !device) return null

  const level = getLevelById(device.levelId ?? activeLevelId)
  const tasks = [
    ...(missionStatus?.guided || []),
    ...(missionStatus?.independent || []),
    ...(missionStatus?.assessment || []),
  ]

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-8">
      <div className="flex h-[85vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-emerald-500/30 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-5 py-3">
          <div className="flex items-center gap-3">
            <Terminal className="h-4 w-4 text-emerald-400" />
            <div>
              <div className="font-display text-sm font-bold text-white">{device.title}</div>
              <div className="font-mono text-[11px] text-slate-400">
                Level {level.id}: {level.title}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeTerminalInteraction}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Disconnect [ESC]
          </button>
        </div>

        {/* Body: Compact Objectives + Full LinuxTerminal */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          <div className="lg:col-span-4 overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 p-4 space-y-4">
            <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-xs text-slate-300 leading-relaxed">
              {level.practicalScenario}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Objectives ({missionStatus?.completedTasks || 0}/{missionStatus?.totalTasks || 0})
              </div>
              {tasks.map((t) => (
                <div key={t.id} className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs">
                  {t.completed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
                  )}
                  <span className={t.completed ? 'text-emerald-300 line-through opacity-80' : 'text-slate-200'}>
                    {t.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col overflow-hidden p-3">
            <LinuxTerminal level={level} onResetLevel={() => loadLevel(level.id, true)} />
          </div>
        </div>
      </div>
    </div>
  )
}
