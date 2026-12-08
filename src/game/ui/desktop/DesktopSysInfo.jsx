import { Cpu, HardDrive, Server, User } from 'lucide-react'
import { useGameStore } from '../../../store/gameStore.js'
import { Badge } from '../../../components/ui/Primitives.jsx'

export function DesktopSysInfo() {
  const simulator = useGameStore((s) => s.simulator)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const user = simulator.users.getCurrentUser()
  const units = simulator.services.listUnits()
  const hostname = simulator.vfs.readFile('/etc/hostname', { bypassPerms: true }).trim()

  return (
    <div className="space-y-4 overflow-y-auto h-full pr-1">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Cpu className="h-4 w-4" />
            Host &amp; Kernel
          </div>
          <div className="font-mono text-xs text-slate-300">Hostname: {hostname}</div>
          <div className="font-mono text-xs text-slate-400">OS: Ubuntu 24.04.1 LTS (Linux Quest)</div>
          <div className="font-mono text-xs text-slate-400">Kernel: 6.8.0-45-generic x86_64</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
            <User className="h-4 w-4" />
            Active Identity
          </div>
          <div className="font-mono text-xs text-slate-300">User: {user.username} (uid={user.uid})</div>
          <div className="font-mono text-xs text-slate-400">Groups: {user.groups.join(', ')}</div>
          <div className="font-mono text-xs text-slate-400">Home: {user.home}</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-3">
          <Server className="h-4 w-4 text-blue-400" />
          Systemd Service Units ({units.length})
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {units.map((u) => (
            <div key={u.name} className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2 font-mono text-xs">
              <span className="text-slate-200">{u.name}.service</span>
              <Badge variant={u.active === 'active' ? 'emerald' : 'default'}>{u.active}</Badge>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between font-mono text-xs text-slate-400">
        <span className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-violet-400" />
          /dev/vda1 (Root FS)
        </span>
        <span className="text-slate-200">6.4G / 40G (17% used)</span>
      </div>
    </div>
  )
}
