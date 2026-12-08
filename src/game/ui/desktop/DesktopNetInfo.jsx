import { Network, Shield } from 'lucide-react'
import { useGameStore } from '../../../store/gameStore.js'
import { Badge } from '../../../components/ui/Primitives.jsx'

export function DesktopNetInfo() {
  const simulator = useGameStore((s) => s.simulator)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const interfaces = simulator.network.getInterfaces()
  const sockets = simulator.network.getSockets()
  const ufw = simulator.network.ufw

  return (
    <div className="space-y-4 overflow-y-auto h-full pr-1 font-mono text-xs">
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-2.5">
          <Network className="h-4 w-4" />
          Network Interfaces
        </div>
        <div className="space-y-2">
          {interfaces.map((iface) => (
            <div key={iface.name} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
              <div>
                <div className="text-slate-100 font-bold">{iface.name}</div>
                <div className="text-[11px] text-slate-400">{iface.ipv4} • MAC {iface.mac}</div>
              </div>
              <Badge variant={iface.state === 'UP' ? 'emerald' : 'rose'}>{iface.state}</Badge>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <div className="text-slate-300 font-semibold mb-2">Listening Sockets ({sockets.length})</div>
        <div className="space-y-1.5">
          {sockets.map((s, idx) => (
            <div key={idx} className="flex justify-between rounded bg-slate-900/60 px-3 py-1.5 border border-slate-800/70">
              <span className="text-emerald-300">{s.localAddress}:{s.port}/{s.proto}</span>
              <span className="text-slate-400">{s.program} (pid {s.pid})</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="flex items-center gap-2 text-amber-400 font-semibold">
            <Shield className="h-4 w-4" />
            UFW Firewall
          </span>
          <Badge variant={ufw.enabled ? 'emerald' : 'amber'}>{ufw.enabled ? 'ACTIVE' : 'INACTIVE'}</Badge>
        </div>
        {ufw.rules.length === 0 ? (
          <div className="text-slate-500">No firewall rules configured.</div>
        ) : (
          <div className="space-y-1">
            {ufw.rules.map((r) => (
              <div key={r.id} className="flex justify-between rounded bg-slate-900/60 px-3 py-1 border border-slate-800">
                <span>{r.port}/{r.proto}</span>
                <span className={r.action === 'ALLOW' ? 'text-emerald-400' : 'text-rose-400'}>
                  {r.action} from {r.from}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
