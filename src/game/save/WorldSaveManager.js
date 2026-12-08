const SAVE_KEY = 'linux-quest-3d-world-save-v1'

export function saveWorldSettings(settings) {
  try {
    const { graphicsQuality, shadows, fov, cameraSensitivity, masterVolume, muted, showMinimap } = settings
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ graphicsQuality, shadows, fov, cameraSensitivity, masterVolume, muted, showMinimap })
    )
  } catch {
    // ignore storage errors
  }
}

export function loadWorldSettings() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
