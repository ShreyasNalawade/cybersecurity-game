import { Activity, AlertTriangle, Clock, Cpu, HardDrive, Network, Server } from 'lucide-react'
import { useGameStore } from '../../store/gameStore.js'
import { Badge, ProgressBar } from '../../components/ui/Primitives.jsx'

export function ServerDashboardView({ machineId }) {
  const cluster = useGameStore((s) => s.cluster)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const metrics = cluster.getMachineMetrics(machineId)

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span>CPU</span>
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 text-base font-bold text-white">{metrics.cpuPct}%</div>
          <ProgressBar value={metrics.cpuPct} className="mt-1.5 h-1.5" />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span>RAM</span>
            <Activity className="h-3.5 w-3.5 text-cyan-400" />
          </div>
          <div className="mt-1 text-base font-bold text-white">{metrics.memPct}%</div>
          <ProgressBar value={metrics.memPct} className="mt-1.5 h-1.5" barClassName="from-cyan-500 to-blue-400" />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span>DISK</span>
            <HardDrive className={`h-3.5 w-3.5 ${metrics.disk.usedPct >= 90 ? 'text-rose-400' : 'text-violet-400'}`} />
          </div>
          <div className="mt-1 text-base font-bold text-white">{metrics.disk.usedPct}%</div>
          <ProgressBar
            value={metrics.disk.usedPct}
            className="mt-1.5 h-1.5"
            barClassName={metrics.disk.usedPct >= 90 ? 'from-rose-500 to-amber-500' : 'from-violet-500 to-purple-400'}
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span>UPTIME</span>
            <Clock className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-sm font-bold text-white">{metrics.uptime}</div>
          <div className="mt-1 text-[10px] text-slate-500">{metrics.ip}</div>
        </div>
      </div>

      {/* Monitoring Alerts */}
      {metrics.alerts.length > 0 && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            Cluster Monitoring Alerts ({metrics.alerts.length})
          </div>
          {metrics.alerts.map((a) => (
            <div key={a.id} className="text-[11px] text-rose-200">
              [{a.severity}] {a.message}
            </div>
          ))}
        </div>
      )}

      {/* Services & Network */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <Server className="h-3.5 w-3.5" />
            Services ({metrics.services.length})
          </div>
          {metrics.services.map((s) => (
            <div key={s.name} className="flex items-center justify-between rounded bg-slate-900/60 px-2.5 py-1">
              <span className="text-slate-200">{s.name}</span>
              <Badge variant={s.active === 'active' ? 'emerald' : 'rose'}>{s.active}</Badge>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold">
            <Network className="h-3.5 w-3.5" />
            Network &amp; Processes ({metrics.processes.length})
          </div>
          {metrics.interfaces.map((i) => (
            <div key={i.name} className="flex items-center justify-between rounded bg-slate-900/60 px-2.5 py-1">
              <span className="text-slate-300">{i.name} ({i.ipv4})</span>
              <Badge variant={i.state === 'UP' ? 'emerald' : 'rose'}>{i.state}</Badge>
            </div>
          ))}
          <div className="text-[11px] text-slate-400 pt-1">
            Active PIDs: {metrics.processes.slice(0, 4).map((p) => p.command.split('/').pop()).join(', ')}
          </div>
        </div>
      </div>
    </div>
  )
}
