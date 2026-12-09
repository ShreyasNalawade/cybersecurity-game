import { Suspense, lazy, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { getQualityConfig } from '../systems/QualitySystem.js'
import { useKeyboardControls } from '../../hooks/useKeyboardControls.js'
import { AudioController } from '../audio/AudioController.js'
import { PlayerHud } from './PlayerHud.jsx'
import { MissionTrackerHud } from './MissionTrackerHud.jsx'
import { InteractionPromptHud } from './InteractionPromptHud.jsx'
import { MinimapHud } from './MinimapHud.jsx'
import { PauseMenu } from './PauseMenu.jsx'
import { InventoryModal } from './InventoryModal.jsx'
import { TerminalOverlayModal } from './TerminalOverlayModal.jsx'
import { ElevatorModal } from './ElevatorModal.jsx'
import { EquipmentInspectorModal } from './EquipmentInspectorModal.jsx'
import { NpcDialogueModal } from './NpcDialogueModal.jsx'
import { SocOperationsModal } from './SocOperationsModal.jsx'
import { RedTeamLabModal } from './RedTeamLabModal.jsx'
import { ControlsModal } from './ControlsModal.jsx'
import { MissionMapModal } from './MissionMapModal.jsx'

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
  const isMapOpen = useWorld3dStore((s) => s.mission.isMapPanelOpen)

  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const toggleFlashlight = useWorld3dStore((s) => s.toggleFlashlight)
  const toggleMissionPanel = useWorld3dStore((s) => s.toggleMissionPanel)
  const toggleObjectivesTracker = useWorld3dStore((s) => s.toggleObjectivesTracker)
  const cycleCameraView = useWorld3dStore((s) => s.cycleCameraView)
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
    enabled:
      phase === 'playing' &&
      !isTerminalOpen &&
      !isEquipmentOpen &&
      !isDialogueOpen &&
      !isSocOpen &&
      !isRedLabOpen &&
      !isMapOpen &&
      !settings.isOpen &&
      !settings.isControlsOpen,
    onInteract: handleInteract,
    onToggleFlashlight: toggleFlashlight,
    onToggleInventory: () => toggleInventory(),
    onToggleMissionPanel: () => toggleMissionPanel(),
    onToggleObjectives: toggleObjectivesTracker,
    onCycleCamera: cycleCameraView,
    onConfirm: handleInteract,
    onEscape: togglePause,
  })

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0f172a] select-none">
      {/* Fullscreen 3D Canvas */}
      <Canvas
        shadows={qualityCfg.shadows}
        dpr={qualityCfg.dpr}
        camera={{ fov: settings.fov, near: 0.1, far: 160, position: [0, 5, 16] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
        }}
      >
        <Suspense fallback={null}>
          <CompanyHQScene keysRef={keysRef} pollGamepad={pollGamepad} />
        </Suspense>
      </Canvas>

      {/* Subtle PC Adventure Game HUD Overlays */}
      <PlayerHud />
      <MissionTrackerHud />
      <InteractionPromptHud />
      <MinimapHud />
      <PauseMenu />
      <InventoryModal />
      <TerminalOverlayModal />
      <ElevatorModal />
      <EquipmentInspectorModal />
      <NpcDialogueModal />
      <SocOperationsModal />
      <RedTeamLabModal />
      <ControlsModal />
      <MissionMapModal />
    </div>
  )
}
