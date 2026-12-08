import { useState } from 'react'
import { Cable, CheckCircle2, Circle, GitBranch, Play, Search, Shield } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import {
  TOPOLOGY_PORTS,
  applyPortStateToCluster,
  tracePortPath,
} from '../../engine/network/PhysicalNetworkTopology.js'
import { NETWORK_MISSIONS } from '../../data/networkMissions.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function NetworkTopologyView() {
  const portConnections = useWorld3dStore((s) => s.interaction.portConnections)
  const heldCable = useWorld3dStore((s) => s.interaction.heldCable)
  const setPortConnection = useWorld3dStore((s) => s.setPortConnection)
  const pickupNetworkCable = useWorld3dStore((s) => s.pickupNetworkCable)

  const cluster = useGameStore((s) => s.cluster)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const [selectedPortId, setSelectedPortId] = useState('SW-P1')
  const [traceSteps, setTraceSteps] = useState([])

  const selectedPort = TOPOLOGY_PORTS.find((p) => p.portId === selectedPortId) || TOPOLOGY_PORTS[0]
  const isPortConnected = portConnections[selectedPort.portId] ?? true
  const gwConnected = portConnections['GW-WAN'] ?? true

  const handleTogglePort = (portId) => {
    const next = !(portConnections[portId] ?? true)
    setPortConnection(portId, next)
    applyPortStateToCluster(cluster, portId, next)
    cluster.syncTelemetry()
    useGameStore.setState((s) => ({ simVersion: s.simVersion + 1 }))
    setTraceSteps(tracePortPath(cluster, portId, { ...portConnections, [portId]: next }))
  }

  const handleTrace = () => {
    setTraceSteps(tracePortPath(cluster, selectedPort.portId, portConnections))
  }

  const handleActivateMission = (mission) => {
    mission.setup(cluster, setPortConnection)
    cluster.syncTelemetry()
    useGameStore.setState((s) => ({ simVersion: s.simVersion + 1 }))
  }

  return (
    <div className="space-y-4 font-mono text-xs max-h-[58vh] overflow-y-auto pr-1">
      {/* Visual Topology Diagram */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="flex items-center gap-2 font-semibold text-cyan-400">
            <GitBranch className="h-4 w-4" />
            Live Network Topology (INTERNET -&gt; FIREWALL -&gt; CORE SWITCH)
          </span>
          {!heldCable ? (
            <Button size="sm" variant="secondary" onClick={pickupNetworkCable}>
              <Cable className="h-3.5 w-3.5 text-cyan-400" />
              Pick Up Spare Cat6A Cable
            </Button>
          ) : (
            <Badge variant="cyan">Held: {heldCable.type} ({heldCable.pinout})</Badge>
          )}
        </div>

        {/* Core Spine */}
        <div className="flex flex-col items-center gap-1.5 text-[11px] mb-3">
          <Badge variant={gwConnected ? 'emerald' : 'rose'}>INTERNET (8.8.8.8)</Badge>
          <div className={`h-3 w-0.5 ${gwConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          <Badge variant={gwConnected ? 'violet' : 'rose'}>
            <Shield className="h-3 w-3" /> FIREWALL &amp; GATEWAY (10.10.20.1)
          </Badge>
          <div className={`h-3 w-0.5 ${gwConnected ? 'bg-cyan-500' : 'bg-rose-500'}`} />
          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-1 text-cyan-300 font-bold">
            CORE SWITCH (SW-CORE-01)
          </div>
        </div>

        {/* Ports Grid */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TOPOLOGY_PORTS.map((port) => {
            const up = portConnections[port.portId] ?? true
            const selected = port.portId === selectedPortId
            return (
              <div
                key={port.portId}
                onClick={() => setSelectedPortId(port.portId)}
                className={`flex items-center justify-between rounded-lg border p-2.5 cursor-pointer transition ${
                  selected
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="font-bold text-slate-200">{port.portId}</div>
                  <div className="text-[10px] text-slate-400">{port.label}</div>
                </div>
                <Badge variant={up ? 'emerald' : 'rose'}>{up ? 'CONNECTED' : 'UNPLUGGED'}</Badge>
              </div>
            )
          })}
        </div>

        {/* Selected Port Controls & Trace */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
          <div>
            <div className="text-slate-200 font-semibold">{selectedPort.portId}: {selectedPort.cableType}</div>
            <div className="text-[10px] text-slate-400">Speed: {selectedPort.speed}</div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={isPortConnected ? 'danger' : 'primary'} onClick={() => handleTogglePort(selectedPort.portId)}>
              <Cable className="h-3.5 w-3.5" />
              {isPortConnected ? 'Disconnect Cable' : 'Connect Cable'}
            </Button>
            <Button size="sm" variant="secondary" onClick={handleTrace}>
              <Search className="h-3.5 w-3.5" />
              Trace Path
            </Button>
          </div>
        </div>

        {traceSteps.length > 0 && (
          <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/50 p-2.5 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Connection Trace ({selectedPort.portId}):</div>
            {traceSteps.map((st, idx) => (
              <div key={idx} className="flex justify-between text-[11px]">
                <span className="text-slate-300">{idx + 1}. {st.node}</span>
                <span className={st.status.includes('DOWN') || st.status.includes('UN') || st.status.includes('NO_') ? 'text-rose-400' : 'text-emerald-400'}>
                  {st.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5 Practical Networking Missions (A-E) */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2.5">
        <div className="font-semibold text-emerald-400">Networking Troubleshooting Scenarios (Missions A–E)</div>
        {NETWORK_MISSIONS.map((m) => {
          const solved = m.validate(cluster, portConnections)
          return (
            <div key={m.id} className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  {solved ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Circle className="h-3.5 w-3.5 text-slate-500" />}
                  <span className="font-bold text-white">{m.code}: {m.title}</span>
                </div>
                <p className="text-[11px] text-slate-400">{m.description}</p>
              </div>
              <Button size="sm" variant="secondary" className="shrink-0" onClick={() => handleActivateMission(m)}>
                <Play className="h-3 w-3" />
                Trigger Fault
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
