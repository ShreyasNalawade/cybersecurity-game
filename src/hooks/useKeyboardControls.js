import { useEffect, useRef } from 'react'

/**
 * Tracks real-time WASD / Arrow / Shift / Space keys + Gamepad polling in mutable refs
 * (zero React re-renders per frame) and dispatches discrete callbacks for E, I, Escape.
 */
export function useKeyboardControls({ enabled = true, onInteract, onToggleInventory, onEscape } = {}) {
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  })
  const prevGamepadInteractRef = useRef(false)
  const prevGamepadPauseRef = useRef(false)

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onEscape?.()
        return
      }
      if (!enabled) return

      const code = e.code
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = true
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = true
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.sprint = true
      if (code === 'Space') {
        e.preventDefault()
        keysRef.current.jump = true
      }

      if (code === 'KeyE' && !e.repeat) {
        onInteract?.()
      }
      if (code === 'KeyI' && !e.repeat) {
        onToggleInventory?.()
      }
    }

    const handleKeyUp = (e) => {
      const code = e.code
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.sprint = false
      if (code === 'Space') keysRef.current.jump = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [enabled, onInteract, onToggleInventory, onEscape])

  const pollGamepad = () => {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return { moveX: 0, moveZ: 0, camX: 0, camY: 0, sprint: false, jump: false }
    }
    const pads = navigator.getGamepads()
    const pad = pads?.[0]
    if (!pad) return { moveX: 0, moveZ: 0, camX: 0, camY: 0, sprint: false, jump: false }

    const deadzone = (v) => (Math.abs(v) < 0.15 ? 0 : v)
    const moveX = deadzone(pad.axes[0] || 0)
    const moveZ = deadzone(pad.axes[1] || 0)
    const camX = deadzone(pad.axes[2] || 0)
    const camY = deadzone(pad.axes[3] || 0)
    const sprint = Boolean(pad.buttons[10]?.pressed || pad.buttons[4]?.pressed)
    const jumpPressed = Boolean(pad.buttons[0]?.pressed)
    const interactPressed = Boolean(pad.buttons[2]?.pressed)
    const pausePressed = Boolean(pad.buttons[9]?.pressed)

    if (interactPressed && !prevGamepadInteractRef.current && enabled) onInteract?.()
    if (pausePressed && !prevGamepadPauseRef.current) onEscape?.()

    prevGamepadInteractRef.current = interactPressed
    prevGamepadPauseRef.current = pausePressed

    return { moveX, moveZ, camX, camY, sprint, jump: jumpPressed }
  }

  return { keysRef, pollGamepad }
}
