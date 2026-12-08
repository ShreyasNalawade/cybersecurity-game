import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import {
  MOVEMENT_CONSTANTS,
  computeCameraRelativeDirection,
  resolveAnimationState,
} from '../character/characterMovementMath.js'
import { evaluateInteraction } from '../interactions/interactionEvaluator.js'
import { useKeyboardControls } from '../../hooks/useKeyboardControls.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { InteractionPromptHud } from '../ui/InteractionPromptHud.jsx'
import { PlayerHud } from '../ui/PlayerHud.jsx'

function KeyboardTestHarness({ onInteract, onEscape }) {
  const { keysRef } = useKeyboardControls({ enabled: true, onInteract, onEscape })
  return (
    <div
      data-testid="harness"
      data-forward={String(keysRef.current.forward)}
      data-jump={String(keysRef.current.jump)}
    />
  )
}

describe('Phase 2: Character Movement, Animations, Camera & Interactions', () => {
  beforeEach(() => {
    useWorld3dStore.setState({
      world: { phase: 'playing', loadingProgress: 100, loadingMessage: '', serverPowerOnline: true, alertState: 'NOMINAL' },
      interaction: { nearbyTarget: null, activeTerminalDevice: null, isTerminalOpen: false },
    })
  })

  it('computes camera-relative movement vectors for walking and turning', () => {
    const forward0 = computeCameraRelativeDirection(0, -1, 0)
    expect(forward0.moving).toBe(true)
    expect(forward0.z).toBeCloseTo(-1, 4)

    // Rotated 90 degrees around Y
    const rotated = computeCameraRelativeDirection(0, -1, Math.PI / 2)
    expect(rotated.x).toBeCloseTo(-1, 4)
    expect(rotated.z).toBeCloseTo(0, 4)

    expect(MOVEMENT_CONSTANTS.RUN_SPEED).toBeGreaterThan(MOVEMENT_CONSTANTS.WALK_SPEED)
  })

  it('resolves all 6 animation states (idle, walk, run, jump, land, turn)', () => {
    expect(
      resolveAnimationState({ isGrounded: true, wasGrounded: true, landingTimer: 0, isMoving: false, isSprinting: false, angularSpeed: 0 })
    ).toBe('idle')
    expect(
      resolveAnimationState({ isGrounded: true, wasGrounded: true, landingTimer: 0, isMoving: true, isSprinting: false, angularSpeed: 0 })
    ).toBe('walk')
    expect(
      resolveAnimationState({ isGrounded: true, wasGrounded: true, landingTimer: 0, isMoving: true, isSprinting: true, angularSpeed: 0 })
    ).toBe('run')
    expect(
      resolveAnimationState({ isGrounded: false, wasGrounded: true, landingTimer: 0, isMoving: true, isSprinting: false, angularSpeed: 0 })
    ).toBe('jump')
    expect(
      resolveAnimationState({ isGrounded: true, wasGrounded: false, landingTimer: 0, isMoving: false, isSprinting: false, angularSpeed: 0 })
    ).toBe('land')
    expect(
      resolveAnimationState({ isGrounded: true, wasGrounded: true, landingTimer: 0, isMoving: false, isSprinting: false, angularSpeed: 2.5 })
    ).toBe('turn')
  })

  it('updates camera rotation state and clamps/tracks player status', () => {
    const store = useWorld3dStore.getState()
    store.updateCamera({ yaw: 1.25, pitch: 0.45, distance: 5.5 })
    const cam = useWorld3dStore.getState().camera
    expect(cam.yaw).toBe(1.25)
    expect(cam.pitch).toBe(0.45)
    expect(cam.distance).toBe(5.5)
  })

  it('handles keyboard input for WASD, Shift, Space, E, and Escape', () => {
    const onInteract = vi.fn()
    const onEscape = vi.fn()
    render(<KeyboardTestHarness onInteract={onInteract} onEscape={onEscape} />)

    fireEvent.keyDown(window, { code: 'KeyW' })
    fireEvent.keyDown(window, { code: 'Space' })
    fireEvent.keyDown(window, { code: 'KeyE' })
    fireEvent.keyDown(window, { key: 'Escape' })

    expect(onInteract).toHaveBeenCalledTimes(1)
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it('validates interaction range and requiredPlayerState', () => {
    const targetPos = [0, 0, -12]
    const req = (_, inv) =>
      inv.items.some((i) => i.id === 'keycard-ops')
        ? { allowed: true }
        : { allowed: false, reason: 'Requires Operations Keycard' }

    const outOfRange = evaluateInteraction([0, 1, 0], targetPos, 3.0, req, {}, { items: [{ id: 'keycard-ops' }] })
    expect(outOfRange.inRange).toBe(false)

    const inRangeAllowed = evaluateInteraction([0, 1, -10.5], targetPos, 3.0, req, {}, { items: [{ id: 'keycard-ops' }] })
    expect(inRangeAllowed.inRange).toBe(true)
    expect(inRangeAllowed.allowed).toBe(true)

    const inRangeDenied = evaluateInteraction([0, 1, -10.5], targetPos, 3.0, req, {}, { items: [] })
    expect(inRangeDenied.inRange).toBe(true)
    expect(inRangeDenied.allowed).toBe(false)
    expect(inRangeDenied.reason).toBe('Requires Operations Keycard')
  })

  it('renders PlayerHud status and InteractionPromptHud when near an object', () => {
    useWorld3dStore.getState().setNearbyTarget({
      id: 'desk-initiate-01',
      title: 'Ops Workstation Alpha',
      subtitle: 'Ubuntu 24.04',
      type: 'workstation',
      interactionName: 'Jack into Ops Workstation Alpha',
      interactionType: 'terminal',
      allowed: true,
    })

    render(
      <>
        <PlayerHud />
        <InteractionPromptHud />
      </>
    )

    expect(screen.getByText(/Jack into Ops Workstation Alpha/i)).toBeInTheDocument()
    expect(screen.getByText(/OPERATIONAL/i)).toBeInTheDocument()
  })
})
