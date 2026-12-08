import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Award, Play, RotateCcw, ShieldCheck, Terminal, Trophy, Zap } from 'lucide-react'
import { useGameStore } from '../store/gameStore.js'
import { ACHIEVEMENTS, WORLDS, getRankForXp } from '../engine/progression/ProgressionEngine.js'
import { getLevelById, getLevelsByWorld } from '../data/levels/index.js'
import { Badge, Button, Card, ProgressBar } from '../components/ui/Primitives.jsx'

export function DashboardPage() {
  const navigate = useNavigate()
  const profile = useGameStore((s) => s.profile)
  const resetCampaign = useGameStore((s) => s.resetCampaign)

  const rank = getRankForXp(profile.xp || 0)
  const completedSet = new Set(profile.completedLevels || [])
  const currentLevel = getLevelById(profile.currentLevelId ?? 0)

  const worldStats = WORLDS.map((w) => {
    const lvls = getLevelsByWorld(w.id)
    const done = lvls.filter((l) => completedSet.has(l.id)).length
    return {
      name: `W${w.id}`,
      fullName: w.name,
      completed: done,
      total: lvls.length,
    }
  })

  const xpData =
    profile.xpHistory?.length > 1
      ? profile.xpHistory
      : [
          { label: 'Start', xp: 0 },
          { label: 'Now', xp: profile.xp || 0 },
        ]

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="relative overflow-hidden border-emerald-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="emerald">
                <Terminal className="h-3 w-3" />
                INTERACTIVE LINUX &amp; SOC TRAINING
              </Badge>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome back, <span className="text-emerald-400">{rank.current.title}</span>
              </h1>
              <p className="text-sm text-slate-300">
                Current Assignment: <span className="font-semibold text-white">Level {currentLevel.id} — {currentLevel.title}</span>.
                Operate the virtual Ubuntu node, diagnose real system state, and defend production infrastructure.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => navigate(`/play/${currentLevel.id}`)}>
                <Play className="h-4 w-4" />
                Resume Level {currentLevel.id}
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigate('/worlds')}>
                Browse 30 Levels
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>TOTAL XP</span>
            <Zap className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">{profile.xp || 0}</div>
          <div className="mt-2">
            <ProgressBar value={rank.progress} />
            <div className="mt-1 text-[11px] text-slate-400">
              {rank.next ? `${rank.next.minXp - (profile.xp || 0)} XP to ${rank.next.title}` : 'Max Rank Achieved'}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>MISSIONS CLEARED</span>
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">
            {completedSet.size} <span className="text-sm font-normal text-slate-400">/ 30</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={(completedSet.size / 30) * 100} barClassName="from-cyan-500 to-blue-400" />
            <div className="mt-1 text-[11px] text-slate-400">6 Worlds • Zero-to-SOC Curriculum</div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>COMMANDS EXECUTED</span>
            <Terminal className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">{profile.totalCommands || 0}</div>
          <div className="mt-1 text-[11px] text-slate-400">Live virtual shell interactions</div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>ACHIEVEMENTS</span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white">
            {(profile.achievements || []).length} <span className="text-sm font-normal text-slate-400">/ {ACHIEVEMENTS.length}</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Earned through practical mastery</div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
            XP Progression Curve
          </h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={xpData}>
                <defs>
                  <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="xp" stroke="#10b981" strokeWidth={2} fill="url(#xpGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
            World Mastery Breakdown
          </h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={worldStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis domain={[0, 5]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="completed" name="Completed Levels" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Achievements */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
            Unlocked Medals &amp; Achievements
          </h2>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (window.confirm('Reset all campaign XP, achievements, and virtual server snapshots?')) {
                resetCampaign()
              }
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Campaign
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = (profile.achievements || []).includes(ach.id)
            return (
              <div
                key={ach.id}
                className={`rounded-lg border p-3 transition ${
                  unlocked
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/40 opacity-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Award className={`h-4 w-4 ${unlocked ? 'text-amber-400' : 'text-slate-600'}`} />
                  <span className="text-xs font-semibold text-slate-100">{ach.title}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{ach.description}</p>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
