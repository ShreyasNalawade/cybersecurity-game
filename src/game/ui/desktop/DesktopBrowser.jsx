import { useState } from 'react'
import { Globe, RefreshCw } from 'lucide-react'
import { useGameStore } from '../../../store/gameStore.js'
import { Button } from '../../../components/ui/Primitives.jsx'

export function DesktopBrowser() {
  const simulator = useGameStore((s) => s.simulator)
  const [url, setUrl] = useState('http://localhost')
  const [response, setResponse] = useState({ status: null, body: 'Click Go to request the URL via virtual network simulator.', error: null })

  const navigate = (targetUrl = url) => {
    try {
      const res = simulator.network.curl(targetUrl)
      setResponse({ status: res.status, body: res.body, error: null })
    } catch (err) {
      setResponse({ status: 'ERR', body: '', error: err.message })
    }
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 p-2.5">
        <Globe className="h-4 w-4 text-cyan-400 shrink-0" />
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && navigate()}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        />
        <Button size="sm" onClick={() => navigate()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Go
        </Button>
      </div>

      <div className="flex gap-2 border-b border-slate-800/70 bg-slate-900/50 px-3 py-1.5 text-[11px] font-mono">
        {['http://localhost', 'http://10.10.20.10', 'http://security.linuxquest.io'].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              setUrl(preset)
              navigate(preset)
            }}
            className="rounded bg-slate-800 px-2 py-0.5 text-cyan-300 hover:bg-slate-700 cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-4 font-mono text-xs">
        {response.error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300">
            <div className="font-bold">Connection Failed</div>
            <div className="mt-1">{response.error}</div>
          </div>
        ) : (
          <div className="space-y-2">
            {response.status && (
              <div className="text-[11px] text-emerald-400">HTTP {response.status} OK</div>
            )}
            <pre className="whitespace-pre-wrap text-slate-200 leading-relaxed">{response.body}</pre>
          </div>
        )}
      </div>
    </div>
  )
}
