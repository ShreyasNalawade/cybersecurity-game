import { useEffect } from 'react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { loadWorldSettings } from '../save/WorldSaveManager.js'
import { MainMenu } from './MainMenu.jsx'
import { LoadingScreen } from './LoadingScreen.jsx'
import { GameViewport } from './GameViewport.jsx'
import { SettingsModal } from './SettingsModal.jsx'

export function GameApplicationShell() {
  const phase = useWorld3dStore((s) => s.world.phase)
  const updateSettings = useWorld3dStore((s) => s.updateSettings)

  useEffect(() => {
    const saved = loadWorldSettings()
    if (saved) updateSettings(saved)
  }, [updateSettings])

  return (
    <>
      {phase === 'menu' && <MainMenu />}
      {phase === 'loading' && <LoadingScreen />}
      {(phase === 'playing' || phase === 'paused') && <GameViewport />}
      <SettingsModal />
    </>
  )
}
