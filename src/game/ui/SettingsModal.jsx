import { Sliders, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { saveWorldSettings } from '../save/WorldSaveManager.js'
import { Button } from '../../components/ui/Primitives.jsx'

export function SettingsModal() {
  const settings = useWorld3dStore((s) => s.settings)
  const updateSettings = useWorld3dStore((s) => s.updateSettings)
  const toggleSettings = useWorld3dStore((s) => s.toggleSettings)

  if (!settings.isOpen) return null

  const update = (partial) => {
    updateSettings(partial)
    saveWorldSettings({ ...settings, ...partial })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-white">Game Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleSettings(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Graphics Quality</span>
            <select
              value={settings.graphicsQuality}
              onChange={(e) => update({ graphicsQuality: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
            >
              <option value="low">Low (Fastest)</option>
              <option value="medium">Medium (Balanced)</option>
              <option value="high">High (Ultra Shadows)</option>
            </select>
          </div>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-slate-300">Dynamic Shadows</span>
            <input
              type="checkbox"
              checked={settings.shadows}
              onChange={(e) => update({ shadows: e.target.checked })}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Camera FOV</span>
              <span className="font-mono text-emerald-400">{settings.fov}°</span>
            </div>
            <input
              type="range"
              min="45"
              max="80"
              value={settings.fov}
              onChange={(e) => update({ fov: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Master Audio Volume</span>
              <span className="font-mono text-emerald-400">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.masterVolume}
              onChange={(e) => update({ masterVolume: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-slate-300">Mute Audio</span>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => update({ muted: e.target.checked })}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={() => toggleSettings(false)}>Done</Button>
        </div>
      </div>
    </div>
  )
}
