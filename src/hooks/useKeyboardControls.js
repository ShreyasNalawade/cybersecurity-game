import { useEffect, useRef } from 'react'

/**
 * Tracks real-time WASD / Arrow / Shift keys in a mutable ref (zero React re-renders per frame)
 * and dispatches discrete action callbacks for E (interact), I (inventory), Escape (pause).
 */
export function useKeyboardControls({ enabled = true, onInteract, onToggleInventory, onEscape } = {}) {
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  })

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
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [enabled, onInteract, onToggleInventory, onEscape])

  return keysRef
}
