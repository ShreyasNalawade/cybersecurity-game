import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useGameStore } from './store/gameStore.js'
import { GameShell } from './components/layout/GameShell.jsx'
import { DashboardPage } from './pages/DashboardPage.jsx'
import { WorldMapPage } from './pages/WorldMapPage.jsx'
import { PlayArenaPage } from './pages/PlayArenaPage.jsx'
import { SocConsolePage } from './pages/SocConsolePage.jsx'

export function App() {
  const initGame = useGameStore((s) => s.initGame)
  const isLoaded = useGameStore((s) => s.isLoaded)

  useEffect(() => {
    initGame()
  }, [initGame])

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] text-emerald-400 font-mono text-sm">
        Booting Linux Quest Virtual Kernel...
      </div>
    )
  }

  return (
    <BrowserRouter>
      <GameShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/worlds" element={<WorldMapPage />} />
          <Route path="/play" element={<PlayArenaPage />} />
          <Route path="/play/:levelId" element={<PlayArenaPage />} />
          <Route path="/soc" element={<SocConsolePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </GameShell>
    </BrowserRouter>
  )
}

export default App
