import { useState } from 'react'
import { Activity, Cpu, Folder, Globe, Network, Terminal, X } from 'lucide-react'
import { LinuxTerminal } from '../../../components/terminal/LinuxTerminal.jsx'
import { DesktopFileManager } from './DesktopFileManager.jsx'
import { DesktopSysInfo } from './DesktopSysInfo.jsx'
import { DesktopNetInfo } from './DesktopNetInfo.jsx'
import { DesktopBrowser } from './DesktopBrowser.jsx'
import { DesktopTaskManager } from './DesktopTaskManager.jsx'

const APPS = [
  { id: 'terminal', label: 'Terminal', icon: Terminal, color: 'text-emerald-400' },
  { id: 'files', label: 'Files', icon: Folder, color: 'text-cyan-400' },
  { id: 'sysinfo', label: 'System Info', icon: Cpu, color: 'text-blue-400' },
  { id: 'netinfo', label: 'Network', icon: Network, color: 'text-sky-400' },
  { id: 'browser', label: 'Browser', icon: Globe, color: 'text-violet-400' },
  { id: 'tasks', label: 'Task Manager', icon: Activity, color: 'text-amber-400' },
]

export function DesktopOSModal({ device, level, onResetLevel, onClose }) {
  const [activeApp, setActiveApp] = useState('terminal')

  return (
    <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#070b14] shadow-2xl">
      {/* OS Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono text-xs font-semibold text-white">
            CyberOS 24.04 — {device.title}
          </span>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
            | LVL {level.id}: {level.title}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          Stand Up [ESC]
        </button>
      </div>

      {/* Desktop Body: Left Dock + Active Window */}
      <div className="flex flex-1 overflow-hidden">
        {/* App Dock */}
        <div className="flex w-16 sm:w-44 flex-col gap-1.5 border-r border-slate-800 bg-slate-900/70 p-2">
          <div className="hidden sm:block px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Applications
          </div>
          {APPS.map((app) => {
            const Icon = app.icon
            const selected = activeApp === app.id
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setActiveApp(app.id)}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition cursor-pointer ${
                  selected
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-white shadow'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${app.color}`} />
                <span className="hidden sm:inline text-xs font-medium">{app.label}</span>
              </button>
            )
          })}
        </div>

        {/* Active App Window */}
        <div className="flex-1 overflow-hidden p-3 bg-[#050811]">
          {activeApp === 'terminal' && <LinuxTerminal level={level} onResetLevel={onResetLevel} />}
          {activeApp === 'files' && <DesktopFileManager />}
          {activeApp === 'sysinfo' && <DesktopSysInfo />}
          {activeApp === 'netinfo' && <DesktopNetInfo />}
          {activeApp === 'browser' && <DesktopBrowser />}
          {activeApp === 'tasks' && <DesktopTaskManager />}
        </div>
      </div>
    </div>
  )
}
