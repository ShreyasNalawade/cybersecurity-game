import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useGameStore } from './store/gameStore.js'
import { GameShell } from './components/layout/GameShell.jsx'
import { GameApplicationShell } from './game/ui/GameApplicationShell.jsx'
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
      <Routes>
        <Route path="/" element={<GameApplicationShell />} />
        <Route
          path="/dashboard"
          element={
            <GameShell>
              <DashboardPage />
            </GameShell>
          }
        />
        <Route
          path="/worlds"
          element={
            <GameShell>
              <WorldMapPage />
            </GameShell>
          }
        />
        <Route
          path="/play"
          element={
            <GameShell>
              <PlayArenaPage />
            </GameShell>
          }
        />
        <Route
          path="/play/:levelId"
          element={
            <GameShell>
              <PlayArenaPage />
            </GameShell>
          }
        />
        <Route
          path="/soc"
          element={
            <GameShell>
              <SocConsolePage />
            </GameShell>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
