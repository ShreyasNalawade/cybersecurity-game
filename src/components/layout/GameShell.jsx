import { NavLink } from 'react-router-dom'
import { Award, LayoutDashboard, Map, ShieldAlert, Terminal, Zap } from 'lucide-react'
import { useGameStore } from '../../store/gameStore.js'
import { getRankForXp } from '../../engine/progression/ProgressionEngine.js'
import { Badge, ProgressBar } from '../ui/Primitives.jsx'
import { cn } from '../../lib/utils.js'

export function GameShell({ children }) {
  const profile = useGameStore((s) => s.profile)
  const activeLevelId = useGameStore((s) => s.activeLevelId)
  const socMetrics = useGameStore((s) => s.socMetrics)

  const rank = getRankForXp(profile.xp || 0)
  const threat = socMetrics?.threatLevel || 'NOMINAL'
  const threatVariant =
    threat === 'CRITICAL' ? 'rose' : threat === 'ELEVATED' ? 'amber' : threat === 'GUARDED' ? 'cyan' : 'emerald'

  const navItems = [
    { to: '/', label: '3D HQ', icon: Terminal },
    { to: '/dashboard', label: 'Mission Control', icon: LayoutDashboard },
    { to: '/worlds', label: 'World Map', icon: Map },
    { to: `/play/${activeLevelId}`, label: 'Terminal Arena', icon: Terminal },
    { to: '/soc', label: 'SOC Console', icon: ShieldAlert },
  ]

  return (
    <div className="min-h-screen bg-[#070b14] cyber-grid-bg text-slate-100 flex flex-col">
      {/* Top HUD */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/10 group-hover:bg-emerald-500/25 transition">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white">
                LINUX <span className="text-emerald-400">QUEST</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">SYSADMIN &amp; SOC SIMULATOR</div>
            </div>
          </NavLink>

          {/* Navigation */}
          <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Player HUD Metrics */}
          <div className="flex items-center gap-4">
            <Badge variant={threatVariant} className="hidden md:inline-flex">
              <ShieldAlert className="h-3 w-3" />
              SOC: {threat}
            </Badge>

            <div className="hidden sm:flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5">
              <Award className="h-4 w-4 text-amber-400" />
              <div className="min-w-[120px]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-200">{rank.current.title}</span>
                  <span className="font-mono text-emerald-400">{profile.xp} XP</span>
                </div>
                <ProgressBar value={rank.progress} className="mt-1 h-1.5" />
              </div>
            </div>

            <Badge variant="emerald" className="font-mono">
              <Zap className="h-3 w-3" />
              {profile.completedLevels.length}/30
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
