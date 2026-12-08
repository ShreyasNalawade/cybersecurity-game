import { useEffect, useState } from 'react'
import { Cable, DoorOpen, HardDrive, Network, Power, Server, Terminal, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'
import { ServerDashboardView } from './ServerDashboardView.jsx'
import { NetworkTopologyView } from './NetworkTopologyView.jsx'

export function EquipmentInspectorModal() {
  const [tab, setTab] = useState('dashboard')
  const isOpen = useWorld3dStore((s) => s.interaction.isEquipmentOpen)
  const device = useWorld3dStore((s) => s.interaction.activeEquipmentDevice)
  const rackDoorsOpen = useWorld3dStore((s) => s.interaction.rackDoorsOpen)
  const equipmentPower = useWorld3dStore((s) => s.interaction.equipmentPower)
  const cableConnected = useWorld3dStore((s) => s.interaction.cableConnected)

  const closeEquipmentInspector = useWorld3dStore((s) => s.closeEquipmentInspector)
  const toggleRackDoor = useWorld3dStore((s) => s.toggleRackDoor)
  const setEquipmentPower = useWorld3dStore((s) => s.setEquipmentPower)
  const setCableConnected = useWorld3dStore((s) => s.setCableConnected)
  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)

  const cluster = useGameStore((s) => s.cluster)
  const selectMachine = useGameStore((s) => s.selectMachine)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  const machineId = device?.machineId || 'server-01'

  useEffect(() => {
    if (isOpen && machineId) {
      selectMachine(machineId)
      if (device?.type === 'network-equipment') setTab('topology')
      else setTab('dashboard')
    }
  }, [isOpen, machineId, device?.type, selectMachine])

  if (!isOpen || !device) return null

  const machineSim = cluster.getMachine(machineId)
  const powered = equipmentPower[device.id] ?? true
  const cabled = cableConnected[device.id] ?? true
  const doorOpen = Boolean(rackDoorsOpen[device.id])
  const eth0 = machineSim.network.getInterfaces().find((i) => i.name === 'eth0')
  const primarySvc = cluster.getDefinition(machineId).primaryService
  const unit = primarySvc ? machineSim.services.getUnit(primarySvc.name) : null

  const handleTogglePower = () => {
    const next = !powered
    setEquipmentPower(device.id, next)
    if (unit) {
      try {
        if (next) machineSim.services.start(unit.name)
        else machineSim.services.stop(unit.name)
      } catch {
        // ignore
      }
    }
    cluster.syncTelemetry()
    useGameStore.setState((s) => ({ simVersion: s.simVersion + 1 }))
  }

  const handleToggleCable = () => {
    const next = !cabled
    setCableConnected(device.id, next)
    try {
      machineSim.network.setInterfaceState('eth0', next ? 'UP' : 'DOWN')
    } catch {
      // ignore
    }
    cluster.syncTelemetry()
    useGameStore.setState((s) => ({ simVersion: s.simVersion + 1 }))
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <Server className="h-5 w-5 text-blue-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">{device.title}</h2>
              <p className="font-mono text-xs text-slate-400">ID: {device.id} • {device.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeEquipmentInspector}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Physical Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {device.type === 'server-rack' && (
            <Button variant="secondary" onClick={() => toggleRackDoor(device.id)}>
              <DoorOpen className="h-4 w-4 text-sky-400" />
              {doorOpen ? 'Close Rack Door' : 'Open Rack Door'}
            </Button>
          )}
          <Button variant={powered ? 'secondary' : 'danger'} onClick={handleTogglePower}>
            <Power className={`h-4 w-4 ${powered ? 'text-emerald-400' : 'text-rose-400'}`} />
            Power: {powered ? 'ON' : 'OFF'}
          </Button>
          <Button variant={cabled ? 'secondary' : 'danger'} onClick={handleToggleCable}>
            <Cable className={`h-4 w-4 ${cabled ? 'text-cyan-400' : 'text-rose-400'}`} />
            eth0 Cable: {cabled ? 'CONNECTED' : 'UNPLUGGED'}
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
          <Button size="sm" variant={tab === 'dashboard' ? 'primary' : 'secondary'} onClick={() => setTab('dashboard')}>
            Server Dashboard ({machineId})
          </Button>
          <Button size="sm" variant={tab === 'topology' ? 'primary' : 'secondary'} onClick={() => setTab('topology')}>
            Network Topology &amp; Cables
          </Button>
          <Button size="sm" variant={tab === 'hardware' ? 'primary' : 'secondary'} onClick={() => setTab('hardware')}>
            Physical Hardware &amp; Drives
          </Button>
        </div>

        {tab === 'dashboard' ? (
          <ServerDashboardView machineId={machineId} />
        ) : tab === 'topology' ? (
          <NetworkTopologyView />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 font-mono text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <HardDrive className="h-4 w-4" />
                Drive Bays &amp; Storage
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Bay 0 (/dev/nvme0n1)</span>
                <Badge variant={powered ? 'emerald' : 'default'}>{powered ? 'ONLINE' : 'OFFLINE'}</Badge>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Bay 1 (RAID-1 Mirror)</span>
                <Badge variant={powered ? 'emerald' : 'default'}>{powered ? 'HEALTHY' : 'OFFLINE'}</Badge>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Primary Service ({primarySvc?.name || 'none'})</span>
                <span>{unit?.active || 'n/a'}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-semibold">
                <Network className="h-4 w-4" />
                Network Interface Telemetry
              </div>
              <div className="flex justify-between text-slate-300">
                <span>eth0 Link State</span>
                <Badge variant={eth0?.state === 'UP' ? 'emerald' : 'rose'}>{eth0?.state || 'DOWN'}</Badge>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>IPv4 Address</span>
                <span>{eth0?.ipv4 || 'N/A'}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Switch Uplink</span>
                <span>{cabled ? '10GbE FULL DUPLEX' : 'NO CARRIER'}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <Button
            variant="primary"
            onClick={() => {
              closeEquipmentInspector()
              openTerminalInteraction(device)
            }}
          >
            <Terminal className="h-4 w-4" />
            Attach Serial Console
          </Button>
          <Button variant="ghost" onClick={closeEquipmentInspector}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
