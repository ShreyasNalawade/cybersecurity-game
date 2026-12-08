import { Briefcase, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function InventoryModal() {
  const inventory = useWorld3dStore((s) => s.inventory)
  const toggleInventory = useWorld3dStore((s) => s.toggleInventory)
  const selectInventoryItem = useWorld3dStore((s) => s.selectInventoryItem)

  if (!inventory.isOpen) return null

  const selected = inventory.items.find((i) => i.id === inventory.selectedItemId) || inventory.items[0]

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">Operative Inventory</h2>
          </div>
          <button
            type="button"
            onClick={() => toggleInventory(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {inventory.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectInventoryItem(item.id)}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                item.id === selected?.id
                  ? 'border-cyan-500/50 bg-cyan-500/10'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <Badge variant="cyan">{item.category}</Badge>
                <span className="font-mono text-xs text-slate-400">x{item.quantity}</span>
              </div>
              <div className="mt-2 text-xs font-semibold text-white">{item.name}</div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-slate-300">
            <div className="font-semibold text-cyan-300">{selected.name}</div>
            <p className="mt-1 leading-relaxed text-slate-400">{selected.description}</p>
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="secondary" onClick={() => toggleInventory(false)}>
            Close [I]
          </Button>
        </div>
      </div>
    </div>
  )
}
