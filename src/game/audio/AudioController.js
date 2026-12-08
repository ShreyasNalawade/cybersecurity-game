/**
 * AudioController — Subtle procedural Web Audio cues for interactions and terminal jack-in.
 */
class AudioControllerClass {
  constructor() {
    this.ctx = null
  }

  _getCtx() {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) this.ctx = new AudioCtx()
    }
    return this.ctx
  }

  playCue(freq = 520, duration = 0.08, volume = 0.2, muted = false) {
    if (muted || volume <= 0) return
    const ctx = this._getCtx()
    if (!ctx) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(volume * 0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {
      // ignore audio autoplay restrictions
    }
  }
}

export const AudioController = new AudioControllerClass()
