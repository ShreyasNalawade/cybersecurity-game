import { Activity, Trash2 } from 'lucide-react'
import { useGameStore } from '../../../store/gameStore.js'

export function DesktopTaskManager() {
  const simulator = useGameStore((s) => s.simulator)
  const executeCommand = useGameStore((s) => s.executeCommand)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const procs = simulator.processes.listProcesses()

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <Activity className="h-4 w-4" />
          Live Process Table ({procs.length})
        </span>
      </div>
      <div className="flex-1 overflow-auto p-2">
        <table className="w-full text-left font-mono text-xs">
          <thead className="text-[11px] text-slate-500 border-b border-slate-800">
            <tr>
              <th className="py-1.5 px-2">PID</th>
              <th className="py-1.5 px-2">USER</th>
              <th className="py-1.5 px-2">CPU%</th>
              <th className="py-1.5 px-2">COMMAND</th>
              <th className="py-1.5 px-2 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {procs.map((p) => (
              <tr key={p.pid} className="hover:bg-slate-900/60">
                <td className="py-1.5 px-2 text-cyan-300">{p.pid}</td>
                <td className="py-1.5 px-2 text-slate-300">{p.user}</td>
                <td className="py-1.5 px-2 text-amber-300">{p.cpu.toFixed(1)}</td>
                <td className={`py-1.5 px-2 ${p.malicious ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                  {p.command}
                </td>
                <td className="py-1.5 px-2 text-right">
                  {!p.protected && (
                    <button
                      type="button"
                      onClick={() => executeCommand(`sudo kill -9 ${p.pid}`)}
                      className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Kill
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
