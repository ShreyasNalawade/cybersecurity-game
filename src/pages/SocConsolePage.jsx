import { useNavigate } from 'react-router-dom'
import { CheckCircle2, FileText, Network, ShieldAlert, ShieldCheck, Terminal } from 'lucide-react'
import { useGameStore } from '../store/gameStore.js'
import { Badge, Button, Card } from '../components/ui/Primitives.jsx'

export function SocConsolePage() {
  const navigate = useNavigate()
  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const soc = useGameStore((s) => s.soc)
  const socMetrics = useGameStore((s) => s.socMetrics)
  const simulator = useGameStore((s) => s.simulator)
  const acknowledgeSocAlert = useGameStore((s) => s.acknowledgeSocAlert)
  const simVersion = useGameStore((s) => s.simVersion)

  void simVersion
  const alerts = soc.getAlerts()
  const sockets = simulator.network.getSockets()
  const authLog = simulator.vfs.readFile('/var/log/auth.log', { bypassPerms: true }).split('\n').filter(Boolean).slice(-12)
  const sysLog = simulator.vfs.readFile('/var/log/syslog', { bypassPerms: true }).split('\n').filter(Boolean).slice(-10)

  const threat = socMetrics?.threatLevel || 'NOMINAL'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">SOC Operations Console</h1>
          <p className="text-sm text-slate-400">
            Real-time telemetry, security alerts, IOCs, and log streams from node <code className="text-emerald-300">lq-server-01</code>.
          </p>
        </div>
        <Button onClick={() => navigate(`/play/${activeLevelId}`)}>
          <Terminal className="h-4 w-4" />
          Return to Terminal (Level {activeLevelId})
        </Button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-slate-400">THREAT LEVEL</div>
          <div className={`mt-1 font-mono text-xl font-bold ${threat === 'CRITICAL' ? 'text-rose-400' : threat === 'NOMINAL' ? 'text-emerald-400' : 'text-amber-400'}`}>
            {threat}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-400">OPEN ALERTS</div>
          <div className="mt-1 font-mono text-xl font-bold text-white">{(socMetrics?.open || 0) + (socMetrics?.investigating || 0)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-400">CONTAINED / RESOLVED</div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-400">{socMetrics?.resolved || 0}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-400">BLOCKED IPs / DENY RULES</div>
          <div className="mt-1 font-mono text-xl font-bold text-cyan-400">{socMetrics?.blockedIps || 0}</div>
        </Card>
      </div>

      {/* Active Alerts */}
      <Card className="p-5">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-400" />
          Active Security Alerts ({alerts.length})
        </h2>
        {alerts.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            No active SOC incidents on Level {activeLevelId}. Switch to World 5 or World 6 for live cyber defense scenarios.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  alert.status === 'RESOLVED'
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-rose-500/30 bg-rose-500/5'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">{alert.id}</span>
                    <Badge variant={alert.severity === 'CRITICAL' ? 'rose' : 'amber'}>{alert.severity}</Badge>
                    <Badge variant={alert.status === 'RESOLVED' ? 'emerald' : 'cyan'}>{alert.status}</Badge>
                    {alert.mitre && <Badge>{alert.mitre}</Badge>}
                  </div>
                  <div className="font-display text-sm font-semibold text-white">{alert.title}</div>
                  <p className="text-xs text-slate-300">{alert.description}</p>
                  {alert.sourceIp && (
                    <div className="font-mono text-[11px] text-rose-300">IOC Source IP: {alert.sourceIp}</div>
                  )}
                </div>
                <div className="shrink-0">
                  {alert.status === 'RESOLVED' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Verified Contained
                    </span>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => acknowledgeSocAlert(alert.id)}>
                      {alert.status === 'OPEN' ? 'Acknowledge' : 'Investigating...'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Live Telemetry Feeds */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <FileText className="h-4 w-4 text-amber-400" />
            Live /var/log/auth.log
          </h3>
          <pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-[#050811] p-3 font-mono text-[11px] leading-relaxed text-slate-300 border border-slate-800">
            {authLog.join('\n') || '(empty)'}
          </pre>
        </Card>

        <Card className="p-5">
          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Network className="h-4 w-4 text-cyan-400" />
            Live Listening Sockets &amp; Syslog
          </h3>
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-2">
              {sockets.map((s, i) => (
                <Badge key={i} variant="cyan" className="font-mono">
                  :{s.port}/{s.proto} ({s.program})
                </Badge>
              ))}
            </div>
            <pre className="max-h-44 overflow-auto rounded-lg bg-[#050811] p-3 font-mono text-[11px] leading-relaxed text-slate-300 border border-slate-800">
              {sysLog.join('\n') || '(empty)'}
            </pre>
          </div>
        </Card>
      </div>
    </div>
  )
}
