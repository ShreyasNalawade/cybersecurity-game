import { useNavigate } from 'react-router-dom'
import { Briefcase, Home, Keyboard, Map, Play, RotateCcw, Settings } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { Button } from '../../components/ui/Primitives.jsx'

export function PauseMenu() {
  const navigate = useNavigate()
  const phase = useWorld3dStore((s) => s.world.phase)
  const setGamePhase = useWorld3dStore((s) => s.setGamePhase)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const toggleSettings = useWorld3dStore((s) => s.toggleSettings)
  const toggleControlsModal = useWorld3dStore((s) => s.toggleControlsModal)
  const resetClusterLab = useGameStore((s) => s.resetClusterLab)

  if (phase !== 'paused') return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl space-y-4">
        <div className="text-center">
          <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">Simulation Paused</div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">Pause Menu</h2>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <Button size="lg" onClick={() => setGamePhase('playing')}>
            <Play className="h-4 w-4" />
            Resume Exploration
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setGamePhase('playing')
              toggleInventory(true)
            }}
          >
            <Briefcase className="h-4 w-4" />
            Inventory
          </Button>
          <Button variant="secondary" onClick={() => toggleControlsModal(true)}>
            <Keyboard className="h-4 w-4" />
            Controls
          </Button>
          <Button variant="secondary" onClick={() => toggleSettings(true)}>
            <Settings className="h-4 w-4" />
            Settings
          </Button>
          <Button variant="secondary" onClick={() => navigate('/worlds')}>
            <Map className="h-4 w-4" />
            Campaign World Map
          </Button>
          <Button
            variant="secondary"
            onClick={async () => {
              await resetClusterLab()
              setGamePhase('playing')
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Server Lab
          </Button>
          <Button variant="danger" onClick={() => setGamePhase('menu')}>
            <Home className="h-4 w-4" />
            Main Menu
          </Button>
        </div>
      </div>
    </div>
  )
}
