import { useState } from 'react'
import { FileText, Folder, ArrowUp } from 'lucide-react'
import { useGameStore } from '../../../store/gameStore.js'
import { dirname, normalizePath } from '../../../engine/vfs/VirtualFileSystem.js'

export function DesktopFileManager() {
  const simulator = useGameStore((s) => s.simulator)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const [cwd, setCwd] = useState('/home/analyst')
  const [selectedFile, setSelectedFile] = useState(null)

  let entries = []
  try {
    entries = simulator.vfs.readdir(cwd, { bypassPerms: true })
  } catch {
    entries = []
  }

  let filePreview = ''
  if (selectedFile) {
    try {
      filePreview = simulator.vfs.readFile(selectedFile, { bypassPerms: true })
    } catch (e) {
      filePreview = e.message
    }
  }

  return (
    <div className="grid h-full grid-cols-1 gap-3 md:grid-cols-12">
      <div className="md:col-span-6 flex flex-col rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              setCwd(dirname(cwd))
              setSelectedFile(null)
            }}
            className="rounded border border-slate-700 bg-slate-800 p-1 hover:bg-slate-700 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <span className="text-emerald-300 truncate">{cwd}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {entries.map((item) => {
            const full = normalizePath(`${cwd}/${item.name}`)
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  if (item.type === 'dir') {
                    setCwd(full)
                    setSelectedFile(null)
                  } else {
                    setSelectedFile(full)
                  }
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-800/80 cursor-pointer"
              >
                <span className="flex items-center gap-2 text-slate-200 font-mono">
                  {item.type === 'dir' ? (
                    <Folder className="h-3.5 w-3.5 text-cyan-400" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  {item.name}
                </span>
                <span className="font-mono text-[10px] text-slate-500">{item.owner}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="md:col-span-6 flex flex-col rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
        <div className="border-b border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-300">
          {selectedFile ? selectedFile : 'Select a file to inspect'}
        </div>
        <pre className="flex-1 overflow-auto p-3 font-mono text-xs text-slate-300 whitespace-pre-wrap">
          {selectedFile ? filePreview || '(empty file)' : 'No file selected.'}
        </pre>
      </div>
    </div>
  )
}
