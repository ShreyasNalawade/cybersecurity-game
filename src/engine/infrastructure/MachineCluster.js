import { VirtualSimulatorAdapter } from '../SimulatorAdapter.js'

export const MACHINE_DEFINITIONS = [
  {
    id: 'server-01',
    hostname: 'server-01',
    label: 'SERVER-01',
    role: 'Web Server',
    os: 'Ubuntu 24.04.1 LTS (Server)',
    ip: '10.10.20.10',
    rackLocation: 'Rack A / Unit 12 / SERVER-01',
    primaryService: { name: 'apache2', description: 'Apache HTTP Server', port: 80, execStart: '/usr/sbin/apache2', user: 'www-data' },
  },
  {
    id: 'server-02',
    hostname: 'server-02',
    label: 'SERVER-02',
    role: 'Database Server',
    os: 'Ubuntu 24.04.1 LTS (Server)',
    ip: '10.10.20.20',
    rackLocation: 'Rack A / Unit 08 / SERVER-02',
    primaryService: { name: 'postgresql', description: 'PostgreSQL RDBMS', port: 5432, execStart: '/usr/lib/postgresql/postgres', user: 'postgres' },
  },
  {
    id: 'server-03',
    hostname: 'server-03',
    label: 'SERVER-03',
    role: 'Application Server',
    os: 'Ubuntu 24.04.1 LTS (Server)',
    ip: '10.10.20.30',
    rackLocation: 'Rack B / Unit 10 / SERVER-03',
    primaryService: { name: 'app-api', description: 'CyberTech Node API Service', port: 8080, execStart: '/usr/bin/node', user: 'www-data' },
  },
  {
    id: 'server-04',
    hostname: 'server-04',
    label: 'SERVER-04',
    role: 'Monitoring Server',
    os: 'Ubuntu 24.04.1 LTS (Server)',
    ip: '10.10.20.40',
    rackLocation: 'Rack B / Unit 04 / SERVER-04',
    primaryService: { name: 'prometheus', description: 'Prometheus Telemetry Server', port: 9090, execStart: '/usr/bin/prometheus', user: 'root' },
  },
  {
    id: 'workstation-01',
    hostname: 'workstation-01',
    label: 'WORKSTATION-01',
    role: 'IT Workstation',
    os: 'Ubuntu 24.04.1 LTS (Desktop)',
    ip: '10.10.20.101',
    rackLocation: '1F Workstations / Desk 01',
    primaryService: null,
  },
  {
    id: 'soc-01',
    hostname: 'soc-01',
    label: 'SOC-01',
    role: 'Security Monitoring Workstation',
    os: 'Ubuntu 24.04.1 LTS (SOC Edition)',
    ip: '10.10.20.201',
    rackLocation: '3F SOC Operations / Console 01',
    primaryService: null,
  },
]

function configureMachine(def, sim) {
  sim.vfs.writeFile('/etc/hostname', `${def.hostname}\n`, { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true })
  sim.shell.env.HOSTNAME = def.hostname

  // Set eth0 IP to this machine's dedicated IP
  const eth0 = sim.network.interfaces.find((i) => i.name === 'eth0')
  if (eth0) eth0.ipv4 = `${def.ip}/24`

  // Add cluster /etc/hosts entries
  const hostsLines = [
    '127.0.0.1\tlocalhost',
    `127.0.1.1\t${def.hostname}`,
    ...MACHINE_DEFINITIONS.map((m) => `${m.ip}\t${m.hostname}`),
  ].join('\n') + '\n'
  sim.vfs.writeFile('/etc/hosts', hostsLines, { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true })

  // Register DNS records
  for (const m of MACHINE_DEFINITIONS) {
    sim.network.dnsRecords[m.hostname] = { A: [m.ip] }
  }

  // Register & start primary service if server
  if (def.primaryService) {
    sim.services.registerUnit(def.primaryService)
    sim.services.enable(def.primaryService.name)
    sim.services.start(def.primaryService.name)
  }

  // Role-specific files
  if (def.id === 'server-01') {
    sim.vfs.writeFile(
      '/var/www/html/index.html',
      '<h1>CyberTech Corporate Web Portal (SERVER-01)</h1>\n',
      { owner: 'www-data', group: 'www-data', mode: 0o644, bypassPerms: true }
    )
  } else if (def.id === 'server-02') {
    sim.vfs.mkdir('/var/lib/postgresql', { recursive: true, bypassPerms: true })
    sim.vfs.writeFile('/var/lib/postgresql/db.conf', 'max_connections = 200\nport = 5432\n', { bypassPerms: true })
  } else if (def.id === 'server-04') {
    sim.vfs.writeFile('/var/log/monitoring_alerts.log', '', { bypassPerms: true })
  }
}

export class MachineCluster {
  constructor(savedSnapshots = null) {
    this.machines = {}
    this.alerts = []

    for (const def of MACHINE_DEFINITIONS) {
      const snap = savedSnapshots?.[def.id] || null
      const sim = new VirtualSimulatorAdapter(snap)
      if (!snap) {
        configureMachine(def, sim)
      }
      this.machines[def.id] = sim
    }

    this._wireCrossHostCurl()
    this.syncTelemetry()
  }

  _wireCrossHostCurl() {
    for (const [sourceId, sim] of Object.entries(this.machines)) {
      const origCurl = sim.network.curl.bind(sim.network)
      sim.network.curl = (url) => {
        const match = url.match(/^(https?:\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/)
        if (match) {
          const host = match[2]
          const port = match[3] ? Number(match[3]) : 80
          const targetDef = MACHINE_DEFINITIONS.find((m) => m.hostname === host || m.ip === host)
          if (targetDef && targetDef.id !== sourceId) {
            const targetSim = this.machines[targetDef.id]
            const targetEth0 = targetSim.network.interfaces.find((i) => i.name === 'eth0')
            if (targetEth0?.state !== 'UP') {
              throw new Error(`curl: (7) Failed to connect to ${host} port ${port}: No route to host`)
            }
            const socket = targetSim.network.getSockets().find((s) => s.port === port)
            if (!socket) {
              throw new Error(`curl: (7) Failed to connect to ${host} port ${port}: Connection refused`)
            }
            return {
              status: 200,
              body: targetDef.id === 'server-01'
                ? targetSim.vfs.readFile('/var/www/html/index.html', { bypassPerms: true })
                : `HTTP/1.1 200 OK from ${targetDef.hostname}:${port}\n`,
            }
          }
        }
        return origCurl(url)
      }
    }
  }

  getMachine(machineId) {
    return this.machines[machineId] || this.machines['workstation-01']
  }

  getDefinition(machineId) {
    return MACHINE_DEFINITIONS.find((m) => m.id === machineId) || MACHINE_DEFINITIONS[4]
  }

  syncTelemetry() {
    const newAlerts = []
    const srv1 = this.machines['server-01']
    const srv4 = this.machines['server-04']

    // Check SERVER-01 web service
    const apache = srv1.services.getUnit('apache2')
    const eth0 = srv1.network.interfaces.find((i) => i.name === 'eth0')
    if (apache?.active !== 'active' || eth0?.state !== 'UP') {
      newAlerts.push({
        id: 'MON-SRV01-HTTP',
        machineId: 'server-01',
        severity: 'CRITICAL',
        message: 'SERVER-01 (10.10.20.10): Web service (apache2 / :80) unreachable!',
      })
    }

    // Check disk space across all servers
    for (const def of MACHINE_DEFINITIONS) {
      const m = this.machines[def.id]
      const disk = m.vfs.getDiskStats()
      if (disk.usedPct >= 95) {
        newAlerts.push({
          id: `MON-${def.id}-DISK`,
          machineId: def.id,
          severity: 'CRITICAL',
          message: `${def.label}: Disk usage critical (${disk.usedPct}% used)!`,
        })
      }
    }

    this.alerts = newAlerts
    if (srv4 && newAlerts.length > 0) {
      const content = newAlerts.map((a) => `[${a.severity}] ${a.message}`).join('\n') + '\n'
      srv4.vfs.writeFile('/var/log/monitoring_alerts.log', content, { bypassPerms: true })
    }
    return this.alerts
  }

  getMachineMetrics(machineId) {
    const sim = this.getMachine(machineId)
    const def = this.getDefinition(machineId)
    const procSummary = sim.processes.getTopSummary()
    const disk = sim.vfs.getDiskStats()
    const interfaces = sim.network.getInterfaces()
    const services = sim.services.listUnits()
    const processes = sim.processes.listProcesses()

    return {
      ...def,
      cpuPct: Number(procSummary.cpuTotal.toFixed(1)),
      memPct: Number(procSummary.memTotal.toFixed(1)),
      disk,
      uptime: '1d 04h 12m',
      interfaces,
      services,
      processes,
      alerts: this.alerts,
    }
  }

  serializeAll() {
    const out = {}
    for (const [id, sim] of Object.entries(this.machines)) {
      out[id] = sim.getSnapshot()
    }
    return out
  }
}
