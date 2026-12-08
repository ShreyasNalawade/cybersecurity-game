/**
 * PhysicalNetworkTopology — Models the physical Layer 1/2/3 wiring inside CyberTech HQ:
 * Internet <-> Firewall <-> Core Router <-> Core Switch (ports SW-P1..SW-P6) <-> Endpoints.
 */

export const TOPOLOGY_PORTS = [
  { portId: 'GW-WAN', label: 'Firewall <-> Router Gateway', machineId: null, cableType: 'Fiber LC-LC (Single-mode)', speed: '10 Gbps', isGateway: true },
  { portId: 'SW-P1', label: 'Core Switch Port 1 -> SERVER-01', machineId: 'server-01', cableType: 'Cat6A RJ45 (T568B)', speed: '10 Gbps' },
  { portId: 'SW-P2', label: 'Core Switch Port 2 -> SERVER-02', machineId: 'server-02', cableType: 'Cat6A RJ45 (T568B)', speed: '10 Gbps' },
  { portId: 'SW-P3', label: 'Core Switch Port 3 -> SERVER-03', machineId: 'server-03', cableType: 'Cat6A RJ45 (T568B)', speed: '10 Gbps' },
  { portId: 'SW-P4', label: 'Core Switch Port 4 -> SERVER-04', machineId: 'server-04', cableType: 'Cat6A RJ45 (T568B)', speed: '1 Gbps' },
  { portId: 'SW-P5', label: 'Core Switch Port 5 -> WORKSTATION-01', machineId: 'workstation-01', cableType: 'Cat6 RJ45 (T568B)', speed: '1 Gbps' },
  { portId: 'SW-P6', label: 'Core Switch Port 6 -> SOC-01', machineId: 'soc-01', cableType: 'Cat6A RJ45 (T568B)', speed: '10 Gbps' },
]

export function applyPortStateToCluster(cluster, portId, connected) {
  const port = TOPOLOGY_PORTS.find((p) => p.portId === portId)
  if (!port) return

  if (port.isGateway) {
    // Toggle gateway reachability across all machines in the cluster
    for (const sim of Object.values(cluster.machines)) {
      if (sim.network.remoteHosts['10.10.20.1']) {
        sim.network.remoteHosts['10.10.20.1'].reachable = connected
      }
    }
    return
  }

  if (port.machineId) {
    const sim = cluster.getMachine(port.machineId)
    sim.network.setInterfaceState('eth0', connected ? 'UP' : 'DOWN')
  }
}

export function tracePortPath(cluster, portId, portConnectedMap) {
  const port = TOPOLOGY_PORTS.find((p) => p.portId === portId)
  if (!port) return []
  const isPortUp = portConnectedMap[portId] ?? true
  const gwUp = portConnectedMap['GW-WAN'] ?? true

  if (port.isGateway) {
    return [
      { node: 'INTERNET', status: gwUp ? 'UP' : 'DOWN' },
      { node: 'FIREWALL (fw-edge-01)', status: gwUp ? 'UP' : 'DOWN' },
      { node: 'CORE ROUTER (10.10.20.1)', status: gwUp ? 'UP' : 'DOWN' },
      { node: 'CORE SWITCH', status: 'UP' },
    ]
  }

  const sim = cluster.getMachine(port.machineId)
  const eth0 = sim.network.getInterfaces().find((i) => i.name === 'eth0')
  const nicUp = eth0?.state === 'UP' && isPortUp

  return [
    { node: `${port.machineId.toUpperCase()} NIC (eth0: ${eth0?.ipv4 || 'N/A'})`, status: nicUp ? 'UP' : 'DOWN' },
    { node: `PATCH PANEL (${port.cableType})`, status: isPortUp ? 'CONNECTED' : 'UNPLUGGED' },
    { node: `CORE SWITCH (${port.portId})`, status: isPortUp ? 'LINK_UP' : 'NO_CARRIER' },
    { node: `GATEWAY (10.10.20.1)`, status: gwUp ? 'UP' : 'DOWN' },
    { node: `INTERNET`, status: nicUp && gwUp ? 'REACHABLE' : 'UNREACHABLE' },
  ]
}
