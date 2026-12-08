import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Map, Play, Settings, Shield, Terminal } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { AudioController } from '../audio/AudioController.js'
import { Button } from '../../components/ui/Primitives.jsx'

export function MainMenu() {
  const navigate = useNavigate()
  const startNewSession = useWorld3dStore((s) => s.startNewSession)
  const toggleSettings = useWorld3dStore((s) => s.toggleSettings)
  const settings = useWorld3dStore((s) => s.settings)

  const handleEnterWorld = () => {
    AudioController.playCue(640, 0.1, settings.masterVolume, settings.muted)
    startNewSession()
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#050811] cyber-grid-bg p-6">
      {/* Ambient radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(16,185,129,0.14),transparent_60%)]" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-xl rounded-2xl border border-slate-800/90 bg-slate-900/80 p-8 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
            <Terminal className="h-6 w-6" />
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              3D Open-World Cybersecurity Adventure
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              LINUX <span className="text-emerald-400">QUEST</span>
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Explore CyberOps HQ in third-person 3D, walk between the Operations Bullpen, Server Vault, and SOC War Room,
          jack into live Linux terminals, and investigate real cyber incidents.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Button size="lg" className="w-full justify-center py-3 text-base" onClick={handleEnterWorld}>
            <Play className="h-5 w-5" />
            Enter 3D CyberOps HQ
          </Button>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="secondary" size="md" onClick={() => navigate('/worlds')}>
              <Map className="h-4 w-4" />
              Campaign Map (30 Levels)
            </Button>
            <Button variant="secondary" size="md" onClick={() => toggleSettings(true)}>
              <Settings className="h-4 w-4" />
              Game Settings
            </Button>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Shield className="h-3.5 w-3.5 text-cyan-400" />
            Field Controls
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-y-1.5 text-xs text-slate-300 font-mono">
            <div><span className="text-emerald-400">WASD / Arrows</span> — Move</div>
            <div><span className="text-emerald-400">Shift</span> — Sprint</div>
            <div><span className="text-emerald-400">E</span> — Jack Into Terminal</div>
            <div><span className="text-emerald-400">I</span> — Inventory</div>
            <div><span className="text-emerald-400">ESC</span> — Pause Menu</div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
