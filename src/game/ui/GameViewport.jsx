import { Suspense, lazy, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { getQualityConfig } from '../systems/QualitySystem.js'
import { useKeyboardControls } from '../../hooks/useKeyboardControls.js'
import { AudioController } from '../audio/AudioController.js'
import { PlayerHud } from './PlayerHud.jsx'
import { MissionTrackerHud } from './MissionTrackerHud.jsx'
import { InteractionPromptHud } from './InteractionPromptHud.jsx'
import { PauseMenu } from './PauseMenu.jsx'
import { InventoryModal } from './InventoryModal.jsx'
import { TerminalOverlayModal } from './TerminalOverlayModal.jsx'
import { ElevatorModal } from './ElevatorModal.jsx'
import { EquipmentInspectorModal } from './EquipmentInspectorModal.jsx'
import { NpcDialogueModal } from './NpcDialogueModal.jsx'
import { SocOperationsModal } from './SocOperationsModal.jsx'
import { RedTeamLabModal } from './RedTeamLabModal.jsx'

const CompanyHQScene = lazy(() =>
  import('../scenes/CompanyHQScene.jsx').then((m) => ({ default: m.CompanyHQScene }))
)

export function GameViewport() {
  const phase = useWorld3dStore((s) => s.world.phase)
  const settings = useWorld3dStore((s) => s.settings)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const isEquipmentOpen = useWorld3dStore((s) => s.interaction.isEquipmentOpen)
  const isDialogueOpen = useWorld3dStore((s) => s.npcDialogue.isOpen)
  const isSocOpen = useWorld3dStore((s) => s.cyberOps.isSocOpen)
  const isRedLabOpen = useWorld3dStore((s) => s.cyberOps.isRedLabOpen)
  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const togglePause = useWorld3dStore((s) => s.togglePause)

  const qualityCfg = getQualityConfig(settings.graphicsQuality, settings.shadows)

  const handleInteract = useCallback(() => {
    const nearby = useWorld3dStore.getState().interaction.nearbyTarget
    if (nearby && nearby.allowed !== false) {
      AudioController.playCue(780, 0.08, settings.masterVolume, settings.muted)
      if (typeof nearby.onInteract === 'function') {
        nearby.onInteract(nearby)
      } else {
        openTerminalInteraction(nearby)
      }
    }
  }, [openTerminalInteraction, settings.masterVolume, settings.muted])

  const { keysRef, pollGamepad } = useKeyboardControls({
    enabled: phase === 'playing' && !isTerminalOpen && !isEquipmentOpen && !isDialogueOpen && !isSocOpen && !isRedLabOpen && !settings.isOpen,
    onInteract: handleInteract,
    onToggleInventory: () => toggleInventory(),
    onEscape: togglePause,
  })

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050811] select-none">
      {/* Fullscreen 3D Canvas */}
      <Canvas
        shadows={qualityCfg.shadows}
        dpr={qualityCfg.dpr}
        camera={{ fov: settings.fov, near: 0.1, far: 140, position: [0, 5, 16] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <CompanyHQScene keysRef={keysRef} pollGamepad={pollGamepad} />
        </Suspense>
      </Canvas>

      {/* Subtle Game HUD Overlays */}
      <PlayerHud />
      <MissionTrackerHud />
      <InteractionPromptHud />
      <PauseMenu />
      <InventoryModal />
      <TerminalOverlayModal />
      <ElevatorModal />
      <EquipmentInspectorModal />
      <NpcDialogueModal />
      <SocOperationsModal />
      <RedTeamLabModal />
    </div>
  )
}
