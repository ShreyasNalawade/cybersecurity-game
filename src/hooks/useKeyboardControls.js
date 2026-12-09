import { useEffect, useRef } from 'react'

/**
 * Tracks real-time WASD / Arrow / Shift / Space keys + Gamepad polling in mutable refs
 * (zero React re-renders per frame) and dispatches discrete callbacks for
 * E (interact), F (flashlight), I (inventory), M (mission/map), Tab (objectives),
 * C (camera view), Enter (confirm), Escape (pause).
 */
export function useKeyboardControls({
  enabled = true,
  onInteract,
  onToggleFlashlight,
  onToggleInventory,
  onToggleMissionPanel,
  onToggleObjectives,
  onCycleCamera,
  onConfirm,
  onEscape,
} = {}) {
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  })

  // Keep latest callbacks & enabled flag in refs so event listeners never tear down mid-keypress
  const stateRef = useRef({
    enabled,
    onInteract,
    onToggleFlashlight,
    onToggleInventory,
    onToggleMissionPanel,
    onToggleObjectives,
    onCycleCamera,
    onConfirm,
    onEscape,
  })
  stateRef.current = {
    enabled,
    onInteract,
    onToggleFlashlight,
    onToggleInventory,
    onToggleMissionPanel,
    onToggleObjectives,
    onCycleCamera,
    onConfirm,
    onEscape,
  }

  const prevGamepadInteractRef = useRef(false)
  const prevGamepadPauseRef = useRef(false)

  useEffect(() => {
    const handleKeyDown = (e) => {
      const s = stateRef.current
      if (e.key === 'Escape') {
        s.onEscape?.()
        return
      }
      if (e.key === 'Enter' && !e.repeat) {
        s.onConfirm?.()
      }
      if (!s.enabled) return

      const tag = document.activeElement?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return

      const code = e.code
      const key = (e.key || '').toLowerCase()
      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w') keysRef.current.forward = true
      if (code === 'KeyS' || code === 'ArrowDown' || key === 's') keysRef.current.backward = true
      if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a') keysRef.current.left = true
      if (code === 'KeyD' || code === 'ArrowRight' || key === 'd') keysRef.current.right = true
      if (code === 'ShiftLeft' || code === 'ShiftRight' || e.shiftKey) keysRef.current.sprint = true
      if (code === 'Space' || key === ' ') {
        e.preventDefault()
        keysRef.current.jump = true
      }

      if ((code === 'KeyE' || key === 'e') && !e.repeat) s.onInteract?.()
      if ((code === 'KeyF' || key === 'f') && !e.repeat) s.onToggleFlashlight?.()
      if ((code === 'KeyI' || key === 'i') && !e.repeat) s.onToggleInventory?.()
      if ((code === 'KeyM' || key === 'm') && !e.repeat) s.onToggleMissionPanel?.()
      if ((code === 'KeyC' || key === 'c') && !e.repeat) s.onCycleCamera?.()
      if (code === 'Tab') {
        e.preventDefault()
        if (!e.repeat) s.onToggleObjectives?.()
      }
    }

    const handleKeyUp = (e) => {
      const code = e.code
      const key = (e.key || '').toLowerCase()
      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w') keysRef.current.forward = false
      if (code === 'KeyS' || code === 'ArrowDown' || key === 's') keysRef.current.backward = false
      if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a') keysRef.current.left = false
      if (code === 'KeyD' || code === 'ArrowRight' || key === 'd') keysRef.current.right = false
      if (code === 'ShiftLeft' || code === 'ShiftRight' || !e.shiftKey) keysRef.current.sprint = false
      if (code === 'Space' || key === ' ') keysRef.current.jump = false
    }

    const handleBlur = () => {
      keysRef.current = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  const pollGamepad = () => {
    const s = stateRef.current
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

    if (interactPressed && !prevGamepadInteractRef.current && s.enabled) s.onInteract?.()
    if (pausePressed && !prevGamepadPauseRef.current) s.onEscape?.()

    prevGamepadInteractRef.current = interactPressed
    prevGamepadPauseRef.current = pausePressed

    return { moveX, moveZ, camX, camY, sprint, jump: jumpPressed }
  }

  return { keysRef, pollGamepad }
}
