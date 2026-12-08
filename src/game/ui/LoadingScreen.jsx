import { useEffect } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { ProgressBar } from '../../components/ui/Primitives.jsx'

export function LoadingScreen() {
  const progress = useWorld3dStore((s) => s.world.loadingProgress)
  const message = useWorld3dStore((s) => s.world.loadingMessage)
  const setLoadingProgress = useWorld3dStore((s) => s.setLoadingProgress)

  useEffect(() => {
    const steps = [
      { p: 35, msg: 'Initializing Rapier 3D Physics World...', delay: 180 },
      { p: 70, msg: 'Booting Virtual Ubuntu Nodes & Server Racks...', delay: 380 },
      { p: 100, msg: 'Entering CyberOps HQ...', delay: 620 },
    ]
    const timers = steps.map((s) =>
      setTimeout(() => setLoadingProgress(s.p, s.msg), s.delay)
    )
    return () => timers.forEach(clearTimeout)
  }, [setLoadingProgress])

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#050811] p-6">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          {progress < 100 ? <Loader2 className="h-6 w-6 animate-spin" /> : <ShieldCheck className="h-6 w-6" />}
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">Deploying Operative</h2>
          <p className="mt-1 font-mono text-xs text-slate-400">{message}</p>
        </div>
        <ProgressBar value={progress} />
        <div className="font-mono text-xs text-emerald-400">{progress}%</div>
      </div>
    </div>
  )
}
