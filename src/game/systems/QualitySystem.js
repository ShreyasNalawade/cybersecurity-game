/**
 * QualitySystem — Maps user graphics presets to Three.js / R3F performance parameters.
 */
export const QUALITY_PRESETS = {
  low: {
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    fogFar: 42,
    lodDistance: 14,
  },
  medium: {
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    fogFar: 58,
    lodDistance: 22,
  },
  high: {
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    fogFar: 75,
    lodDistance: 32,
  },
}

export function getQualityConfig(quality = 'medium', shadowsOverride = true) {
  const preset = QUALITY_PRESETS[quality] || QUALITY_PRESETS.medium
  return {
    ...preset,
    shadows: shadowsOverride && preset.shadows,
  }
}
