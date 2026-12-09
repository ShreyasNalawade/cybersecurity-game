import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { MachineCluster } from '../../engine/infrastructure/MachineCluster.js'
import { ControlsModal } from '../ui/ControlsModal.jsx'
import { MissionMapModal } from '../ui/MissionMapModal.jsx'
import { MinimapHud } from '../ui/MinimapHud.jsx'
import { PauseMenu } from '../ui/PauseMenu.jsx'

describe('Realistic 3D Office Overhaul Verification', () => {
  beforeEach(() => {
    const cluster = new MachineCluster()
    useGameStore.setState({ cluster })
    useWorld3dStore.setState({
      world: { phase: 'playing', loadingProgress: 100, loadingMessage: '', serverPowerOnline: true, alertState: 'NOMINAL' },
      player: {
        position: [0, 1.1, 10],
        rotationY: Math.PI,
        isMoving: false,
        isSprinting: false,
        isGrounded: true,
        animState: 'idle',
        stamina: 100,
        statusLabel: 'OPERATIONAL',
        flashlightOn: false,
      },
      camera: { mode: 'third-person', viewPreset: 'standard', distance: 5.8, minDistance: 2.2, heightOffset: 1.5, yaw: 0, pitch: 0.24 },
      mission: {
        activeTitle: '',
        showTracker: true,
        isMapPanelOpen: false,
        activeStoryMissionId: null,
        completedStoryMissionIds: [],
        timeRemainingSec: null,
      },
      settings: {
        graphicsQuality: 'medium',
        shadows: true,
        fov: 58,
        cameraSensitivity: 1.0,
        masterVolume: 0.4,
        muted: false,
        showMinimap: true,
        isOpen: false,
        isControlsOpen: false,
      },
    })
  })

  it('cycles camera views (C), toggles flashlight (F), objectives (Tab), and mission panel (M)', () => {
    const store = useWorld3dStore.getState()
    expect(store.camera.viewPreset).toBe('standard')
    store.cycleCameraView()
    expect(useWorld3dStore.getState().camera.viewPreset).toBe('close')
    expect(useWorld3dStore.getState().camera.distance).toBe(3.8)
    store.cycleCameraView()
    expect(useWorld3dStore.getState().camera.viewPreset).toBe('wide')

    store.toggleFlashlight()
    expect(useWorld3dStore.getState().player.flashlightOn).toBe(true)

    store.toggleObjectivesTracker()
    expect(useWorld3dStore.getState().mission.showTracker).toBe(false)

    store.toggleMissionPanel(true)
    expect(useWorld3dStore.getState().mission.isMapPanelOpen).toBe(true)
  })

  it('renders MinimapHud, ControlsModal, MissionMapModal, and PauseMenu cleanly', () => {
    useWorld3dStore.getState().toggleControlsModal(true)
    useWorld3dStore.getState().toggleMissionPanel(true)
    useWorld3dStore.getState().setGamePhase('paused')

    render(
      <MemoryRouter>
        <MinimapHud />
        <ControlsModal />
        <MissionMapModal />
        <PauseMenu />
      </MemoryRouter>
    )

    expect(screen.getByText('RADAR')).toBeInTheDocument()
    expect(screen.getByText('Game Controls')).toBeInTheDocument()
    expect(screen.getByText(/Missions & Building Directory/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Resume Exploration/i })).toBeInTheDocument()

    // Track a mission from MissionMapModal
    const trackBtns = screen.getAllByRole('button', { name: /Track/i })
    fireEvent.click(trackBtns[0])
    expect(useWorld3dStore.getState().mission.activeStoryMissionId).toBeTruthy()
  })
})
