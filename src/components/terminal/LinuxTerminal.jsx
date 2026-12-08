import { useEffect, useRef, useCallback } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { RotateCcw, Terminal as TerminalIcon } from 'lucide-react'
import { useGameStore } from '../../store/gameStore.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { Button } from '../ui/Primitives.jsx'

function toCrLf(str) {
  return str.replace(/\r?\n/g, '\r\n')
}

export function LinuxTerminal({ level, onResetLevel }) {
  const containerRef = useRef(null)
  const termRef = useRef(null)
  const fitRef = useRef(null)
  const bufferRef = useRef('')
  const historyIdxRef = useRef(-1)

  const simulator = useGameStore((s) => s.simulator)
  const activeMachineId = useGameStore((s) => s.activeMachineId)
  const executeCommand = useGameStore((s) => s.executeCommand)
  const activeLevelId = useGameStore((s) => s.activeLevelId)

  const writePrompt = useCallback(() => {
    const term = termRef.current
    if (!term) return
    const prompt = useGameStore.getState().simulator.getPrompt()
    term.write(`\x1b[1;32m${prompt}\x1b[0m`)
  }, [])

  useEffect(() => {
    if (!containerRef.current) return

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      fontSize: 13.5,
      lineHeight: 1.35,
      theme: {
        background: '#050811',
        foreground: '#e2e8f0',
        cursor: '#10b981',
        selectionBackground: 'rgba(16, 185, 129, 0.25)',
        black: '#0f172a',
        red: '#f43f5e',
        green: '#10b981',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        magenta: '#a855f7',
        cyan: '#06b6d4',
        white: '#f8fafc',
      },
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.open(containerRef.current)
    fitAddon.fit()

    termRef.current = term
    fitRef.current = fitAddon

    const handleResize = () => {
      try {
        fitAddon.fit()
      } catch {
        // ignore resize errors when hidden
      }
    }
    window.addEventListener('resize', handleResize)

    const disposable = term.onData(async (data) => {
      const sim = useGameStore.getState().simulator
      const history = sim.shell.history

      if (data === '\r') {
        const cmd = bufferRef.current
        bufferRef.current = ''
        historyIdxRef.current = -1
        term.write('\r\n')

        if (cmd.trim()) {
          const playerPos = useWorld3dStore.getState().player.position
          const res = await executeCommand(cmd, playerPos)
          if (res.clear) {
            term.clear()
          }
          if (res.stdout) term.write(toCrLf(res.stdout))
          if (res.stderr) term.write(`\x1b[31m${toCrLf(res.stderr)}\x1b[0m`)
        }
        writePrompt()
      } else if (data === '\x7f') {
        // Backspace
        if (bufferRef.current.length > 0) {
          bufferRef.current = bufferRef.current.slice(0, -1)
          term.write('\b \b')
        }
      } else if (data === '\x03') {
        // Ctrl+C
        bufferRef.current = ''
        term.write('^C\r\n')
        writePrompt()
      } else if (data === '\x0c') {
        // Ctrl+L
        term.clear()
        writePrompt()
        term.write(bufferRef.current)
      } else if (data === '\x1b[A') {
        // Arrow Up
        if (history.length > 0) {
          const nextIdx =
            historyIdxRef.current === -1 ? history.length - 1 : Math.max(0, historyIdxRef.current - 1)
          historyIdxRef.current = nextIdx
          const prev = history[nextIdx]
          term.write('\r\x1b[K')
          writePrompt()
          bufferRef.current = prev
          term.write(prev)
        }
      } else if (data === '\x1b[B') {
        // Arrow Down
        if (historyIdxRef.current !== -1) {
          const nextIdx = historyIdxRef.current + 1
          term.write('\r\x1b[K')
          writePrompt()
          if (nextIdx >= history.length) {
            historyIdxRef.current = -1
            bufferRef.current = ''
          } else {
            historyIdxRef.current = nextIdx
            bufferRef.current = history[nextIdx]
            term.write(bufferRef.current)
          }
        }
      } else if (data === '\t') {
        // Basic Tab autocomplete for commands or files in cwd
        const parts = bufferRef.current.split(' ')
        const partial = parts[parts.length - 1]
        if (parts.length === 1 && partial) {
          const matches = Object.keys(sim.shell.commands).filter((c) => c.startsWith(partial))
          if (matches.length === 1) {
            const rest = matches[0].slice(partial.length) + ' '
            bufferRef.current += rest
            term.write(rest)
          }
        } else if (partial) {
          try {
            const entries = sim.vfs.readdir(sim.shell.cwd, { bypassPerms: true })
            const matches = entries.map((e) => e.name).filter((n) => n.startsWith(partial))
            if (matches.length === 1) {
              const rest = matches[0].slice(partial.length)
              bufferRef.current += rest
              term.write(rest)
            }
          } catch {
            // ignore
          }
        }
      } else if (data >= ' ') {
        bufferRef.current += data
        term.write(data)
      }
    })

    return () => {
      window.removeEventListener('resize', handleResize)
      disposable.dispose()
      term.dispose()
    }
  }, [executeCommand, writePrompt])

  // Print level welcome banner whenever activeLevelId or activeMachineId changes
  useEffect(() => {
    const term = termRef.current
    if (!term || !level) return
    bufferRef.current = ''
    historyIdxRef.current = -1
    term.reset()
    term.writeln(`\x1b[1;36m=== LINUX QUEST // ${activeMachineId.toUpperCase()} (LEVEL ${level.id}) ===\x1b[0m`)
    term.writeln(`\x1b[90mNode: ${activeMachineId} (Ubuntu 24.04 LTS) | Type 'help' for commands\x1b[0m\r\n`)
    writePrompt()
    setTimeout(() => {
      try {
        fitRef.current?.fit()
        term.focus()
      } catch {
        // ignore
      }
    }, 50)
  }, [activeLevelId, activeMachineId, level, writePrompt, simulator])

  const injectCommand = (cmd) => {
    const term = termRef.current
    if (!term) return
    term.write('\r\x1b[K')
    writePrompt()
    bufferRef.current = cmd
    term.write(cmd)
    term.focus()
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#050811] shadow-2xl">
      {/* Terminal Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/90 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <TerminalIcon className="ml-2 h-4 w-4 text-emerald-400" />
          <span className="font-mono text-xs font-medium text-slate-300">
            ssh analyst@{activeMachineId} — bash
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onResetLevel} title="Reset virtual server for this level">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Node
          </Button>
        </div>
      </div>

      {/* xterm.js Canvas */}
      <div
        ref={containerRef}
        className="min-h-[360px] flex-1 cursor-text overflow-hidden"
        onClick={() => termRef.current?.focus()}
      />

      {/* Quick Command Chips */}
      {level?.commandChallenges?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 bg-slate-950/80 px-3 py-2">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Drills:
          </span>
          {level.commandChallenges.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => injectCommand(cmd)}
              className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-emerald-300 transition hover:border-emerald-500/40 hover:bg-slate-800 cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
