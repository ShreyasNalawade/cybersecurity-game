import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { detectRoomAtPosition, INTERACTABLE_DEVICES } from '../world/BuildingLayout.js'
import { getQualityConfig } from '../systems/QualitySystem.js'
import { MainMenu } from '../ui/MainMenu.jsx'
import { PauseMenu } from '../ui/PauseMenu.jsx'

describe('Phase 1 3D Open-World Architecture', () => {
  beforeEach(() => {
    useWorld3dStore.setState({
      world: {
        phase: 'menu',
        loadingProgress: 0,
        loadingMessage: 'Initializing...',
        serverPowerOnline: true,
        alertState: 'NOMINAL',
      },
      interaction: {
        nearbyTarget: null,
        activeTerminalDevice: null,
        isTerminalOpen: false,
      },
      inventory: {
        items: useWorld3dStore.getState().inventory.items,
        selectedItemId: 'keycard-ops',
        isOpen: false,
      },
    })
  })

  it('detects rooms accurately as the player explores CyberOps HQ', () => {
    expect(detectRoomAtPosition(0, 10, 0).id).toBe('gf-lobby')
    expect(detectRoomAtPosition(-7, -8, 4.5).id).toBe('f1-workstations')
    expect(detectRoomAtPosition(7, -8, 9.0).id).toBe('f2-server-room')
    expect(detectRoomAtPosition(-7, -8, 13.5).id).toBe('f3-soc-ops')
  })

  it('transitions cleanly through menu -> loading -> playing -> paused and terminal interaction', () => {
    const store = useWorld3dStore.getState()
    expect(store.world.phase).toBe('menu')

    store.startNewSession()
    expect(useWorld3dStore.getState().world.phase).toBe('loading')

    store.setLoadingProgress(100, 'Ready')
    expect(useWorld3dStore.getState().world.phase).toBe('playing')

    store.updatePlayerTransform([-7, 5.5, -8], 0, true, false)
    expect(useWorld3dStore.getState().location.roomId).toBe('f1-workstations')

    const dev = INTERACTABLE_DEVICES[0]
    store.setNearbyTarget(dev)
    expect(useWorld3dStore.getState().interaction.nearbyTarget?.id).toBe(dev.id)

    store.openTerminalInteraction()
    expect(useWorld3dStore.getState().interaction.isTerminalOpen).toBe(true)

    store.togglePause() // ESC closes terminal first
    expect(useWorld3dStore.getState().interaction.isTerminalOpen).toBe(false)

    store.togglePause() // ESC then pauses game
    expect(useWorld3dStore.getState().world.phase).toBe('paused')
  })

  it('provides graphics quality presets for performance scaling', () => {
    const low = getQualityConfig('low', true)
    const high = getQualityConfig('high', true)
    expect(low.shadows).toBe(false)
    expect(high.shadows).toBe(true)
    expect(high.shadowMapSize).toBeGreaterThan(low.shadowMapSize)
  })

  it('renders MainMenu and triggers loading phase on click', () => {
    render(
      <MemoryRouter>
        <MainMenu />
      </MemoryRouter>
    )
    const btn = screen.getByRole('button', { name: /Enter 3D CyberOps HQ/i })
    fireEvent.click(btn)
    expect(useWorld3dStore.getState().world.phase).toBe('loading')
  })

  it('renders PauseMenu when paused and resumes on click', () => {
    useWorld3dStore.getState().setGamePhase('paused')
    render(
      <MemoryRouter>
        <PauseMenu />
      </MemoryRouter>
    )
    const resumeBtn = screen.getByRole('button', { name: /Resume Exploration/i })
    fireEvent.click(resumeBtn)
    expect(useWorld3dStore.getState().world.phase).toBe('playing')
  })
})
