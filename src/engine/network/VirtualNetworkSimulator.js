/**
 * VirtualNetworkSimulator — Simulates Linux networking: interfaces, routes,
 * listening sockets (via ProcessManager), UFW firewall, ping, curl, and dig.
 */

export class NetworkError extends Error {
  constructor(message) {
    super(message)
    this.name = 'NetworkError'
  }
}

export class VirtualNetworkSimulator {
  constructor(vfs, processManager, loggingEngine, initialData = null) {
    this.vfs = vfs
    this.processManager = processManager
    this.loggingEngine = loggingEngine

    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.interfaces = [
        {
          name: 'lo',
          state: 'UP',
          mtu: 65536,
          mac: '00:00:00:00:00:00',
          ipv4: '127.0.0.1/8',
          ipv6: '::1/128',
        },
        {
          name: 'eth0',
          state: 'UP',
          mtu: 1500,
          mac: '02:42:ac:14:00:05',
          ipv4: '10.10.20.5/24',
          ipv6: 'fe80::42:acff:fe14:5/64',
        },
      ]
      this.routes = [
        { destination: 'default', gateway: '10.10.20.1', dev: 'eth0', proto: 'dhcp' },
        { destination: '10.10.20.0/24', gateway: null, dev: 'eth0', proto: 'kernel', src: '10.10.20.5' },
      ]
      this.dnsRecords = {
        localhost: { A: ['127.0.0.1'] },
        'lq-server-01': { A: ['10.10.20.5'] },
        'web-01.internal': { A: ['10.10.20.10'], CNAME: ['lq-server-01'] },
        'db-01.internal': { A: ['10.10.20.20'] },
        'security.linuxquest.io': { A: ['192.0.2.50'], TXT: ['v=spf1 include:_spf.linuxquest.io ~all'] },
        'archive.ubuntu.com': { A: ['91.189.91.81', '91.189.91.82'] },
        'malicious-c2.bad': { A: ['185.220.101.42'] },
      }
      this.remoteHosts = {
        '127.0.0.1': { reachable: true, latency: 0.04 },
        '10.10.20.1': { reachable: true, latency: 0.45 },
        '10.10.20.5': { reachable: true, latency: 0.05 },
        '10.10.20.10': { reachable: true, latency: 0.62, httpBody: '{"service":"web-01","status":"healthy"}' },
        '10.10.20.20': { reachable: true, latency: 0.81 },
        '8.8.8.8': { reachable: true, latency: 12.4 },
        '192.0.2.50': { reachable: true, latency: 18.2, httpBody: 'Linux Quest Security Feed v2.4' },
        '91.189.91.81': { reachable: true, latency: 22.1 },
      }
      this.ufw = {
        enabled: false,
        defaultIncoming: 'deny',
        defaultOutgoing: 'allow',
        rules: [], // { id, action: 'ALLOW'|'DENY', port, proto, from, direction }
      }
      this.blockedIps = []
    }
  }

  getInterfaces() {
    return this.interfaces
  }

  setInterfaceState(name, state) {
    const iface = this.interfaces.find((i) => i.name === name)
    if (!iface) throw new NetworkError(`Cannot find device "${name}"`)
    iface.state = state.toUpperCase()
    return iface
  }

  setInterfaceIp(name, cidr) {
    const iface = this.interfaces.find((i) => i.name === name)
    if (!iface) throw new NetworkError(`Cannot find device "${name}"`)
    iface.ipv4 = cidr
    return iface
  }

  setDefaultGateway(gatewayIp, dev = 'eth0') {
    const existing = this.routes.find((r) => r.destination === 'default')
    if (existing) {
      existing.gateway = gatewayIp
      existing.dev = dev
    } else {
      this.routes.unshift({ destination: 'default', gateway: gatewayIp, dev, proto: 'static' })
    }
    return this.routes
  }

  removeDefaultGateway() {
    this.routes = this.routes.filter((r) => r.destination !== 'default')
  }

  traceroute(host) {
    const eth0 = this.interfaces.find((i) => i.name === 'eth0')
    const ip = this.resolveHost(host)
    if (!ip) {
      throw new NetworkError(`traceroute: ${host}: Temporary failure in name resolution`)
    }
    if (eth0?.state !== 'UP') {
      throw new NetworkError(`traceroute: connect: Network is unreachable`)
    }
    const defaultRoute = this.routes.find((r) => r.destination === 'default')
    const lines = [`traceroute to ${host} (${ip}), 30 hops max, 60 byte packets`]
    if (ip.startsWith('10.10.20.')) {
      lines.push(` 1  ${host} (${ip})  0.421 ms  0.398 ms  0.410 ms`)
      return { reachable: true, lines }
    }
    if (!defaultRoute) {
      lines.push(` 1  * * * (No default gateway route)`)
      return { reachable: false, lines }
    }
    const gwTarget = this.remoteHosts[defaultRoute.gateway]
    if (!gwTarget || !gwTarget.reachable) {
      lines.push(` 1  * * * (Gateway ${defaultRoute.gateway} unreachable)`)
      return { reachable: false, lines }
    }
    lines.push(` 1  gateway (${defaultRoute.gateway})  0.512 ms  0.489 ms  0.501 ms`)
    lines.push(` 2  fw-edge-01 (192.168.100.1)  1.420 ms  1.380 ms  1.410 ms`)
    lines.push(` 3  ${host} (${ip})  12.410 ms  12.190 ms  12.305 ms`)
    return { reachable: true, lines }
  }

  getRoutes() {
    return this.routes
  }

  getSockets() {
    return this.processManager
      .listProcesses()
      .filter((p) => p.port !== null && p.port !== undefined)
      .map((p) => ({
        proto: p.protocol || 'tcp',
        state: 'LISTEN',
        localAddress: p.bindAddress || '0.0.0.0',
        port: p.port,
        pid: p.pid,
        program: p.command.split('/').pop(),
        user: p.user,
      }))
  }

  isPortAllowed(port, proto = 'tcp', sourceIp = '0.0.0.0') {
    if (this.blockedIps.includes(sourceIp)) return false
    if (!this.ufw.enabled) return true

    for (const rule of this.ufw.rules) {
      const portMatch = rule.port === 'any' || Number(rule.port) === Number(port)
      const protoMatch = !rule.proto || rule.proto === 'any' || rule.proto === proto
      const fromMatch = !rule.from || rule.from === 'Anywhere' || rule.from === sourceIp
      if (portMatch && protoMatch && fromMatch) {
        return rule.action === 'ALLOW'
      }
    }
    return this.ufw.defaultIncoming === 'allow'
  }

  ufwEnable() {
    this.ufw.enabled = true
    this.loggingEngine.log('ufw', 'Firewall is active and enabled on system startup', { unit: 'ufw' })
    return 'Firewall is active and enabled on system startup'
  }

  ufwDisable() {
    this.ufw.enabled = false
    this.loggingEngine.log('ufw', 'Firewall stopped and disabled on system startup', { unit: 'ufw' })
    return 'Firewall stopped and disabled on system startup'
  }

  ufwAddRule({ action = 'ALLOW', port = 'any', proto = 'any', from = 'Anywhere', direction = 'IN' }) {
    const exists = this.ufw.rules.find(
      (r) => r.action === action && String(r.port) === String(port) && r.proto === proto && r.from === from
    )
    if (exists) return 'Skipping adding existing rule'
    const rule = {
      id: this.ufw.rules.length + 1,
      action: action.toUpperCase(),
      port: String(port),
      proto: proto.toLowerCase(),
      from,
      direction,
    }
    this.ufw.rules.push(rule)
    this.loggingEngine.log('ufw', `Rule added: ${rule.action} ${rule.port}/${rule.proto} from ${rule.from}`, { unit: 'ufw' })
    return 'Rule added'
  }

  ufwDeleteRule(indexOrSpec) {
    if (typeof indexOrSpec === 'number') {
      if (indexOrSpec < 1 || indexOrSpec > this.ufw.rules.length) {
        throw new NetworkError(`Could not delete non-existent rule ${indexOrSpec}`)
      }
      this.ufw.rules.splice(indexOrSpec - 1, 1)
      this.ufw.rules.forEach((r, idx) => (r.id = idx + 1))
      return 'Rule deleted'
    }
    const before = this.ufw.rules.length
    this.ufw.rules = this.ufw.rules.filter((r) => String(r.port) !== String(indexOrSpec))
    this.ufw.rules.forEach((r, idx) => (r.id = idx + 1))
    return before !== this.ufw.rules.length ? 'Rule deleted' : 'Could not delete non-existent rule'
  }

  resolveHost(host) {
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host
    try {
      const hostsContent = this.vfs.readFile('/etc/hosts', { bypassPerms: true })
      for (const line of hostsContent.split('\n')) {
        const clean = line.split('#')[0].trim()
        if (!clean) continue
        const parts = clean.split(/\s+/)
        if (parts.slice(1).includes(host)) return parts[0]
      }
    } catch {
      // ignore
    }
    if (this.dnsRecords[host]?.A?.length) {
      return this.dnsRecords[host].A[0]
    }
    return null
  }

  ping(host, count = 4) {
    const eth0 = this.interfaces.find((i) => i.name === 'eth0')
    const ip = this.resolveHost(host)
    if (!ip) {
      throw new NetworkError(`ping: ${host}: Temporary failure in name resolution`)
    }
    if (ip !== '127.0.0.1' && eth0?.state !== 'UP') {
      throw new NetworkError(`ping: connect: Network is unreachable`)
    }
    const target = this.remoteHosts[ip]
    if (!target || !target.reachable) {
      return {
        ip,
        transmitted: count,
        received: 0,
        loss: 100,
        lines: [`PING ${host} (${ip}) 56(84) bytes of data.`],
      }
    }
    const lines = [`PING ${host} (${ip}) 56(84) bytes of data.`]
    for (let i = 1; i <= count; i++) {
      const jitter = (target.latency + i * 0.03).toFixed(2)
      lines.push(`64 bytes from ${ip}: icmp_seq=${i} ttl=64 time=${jitter} ms`)
    }
    lines.push(
      `--- ${host} ping statistics ---`,
      `${count} packets transmitted, ${count} received, 0% packet loss, time ${count * 10}ms`
    )
    return { ip, transmitted: count, received: count, loss: 0, lines }
  }

  curl(url) {
    const match = url.match(/^(https?:\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/)
    if (!match) {
      throw new NetworkError(`curl: (3) URL using bad/illegal format or missing URL`)
    }
    const host = match[2]
    const port = match[3] ? Number(match[3]) : url.startsWith('https://') ? 443 : 80
    const path = match[4] || '/'

    const ip = this.resolveHost(host)
    if (!ip) {
      throw new NetworkError(`curl: (6) Could not resolve host: ${host}`)
    }

    if (ip === '127.0.0.1' || ip === '10.10.20.5' || host === 'localhost') {
      const socket = this.getSockets().find((s) => s.port === port)
      if (!socket) {
        throw new NetworkError(`curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Connection refused`)
      }
      if (!this.isPortAllowed(port, 'tcp', ip) && ip !== '127.0.0.1') {
        throw new NetworkError(`curl: (28) Failed to connect to ${host} port ${port}: Connection timed out`)
      }
      if (socket.program.includes('nginx')) {
        this.loggingEngine.log('nginx-access', `127.0.0.1 - - "GET ${path} HTTP/1.1" 200 112 "-" "curl/8.5.0"`, { raw: true })
        try {
          const docRootFile = path === '/' ? '/var/www/html/index.html' : `/var/www/html${path}`
          return { status: 200, body: this.vfs.readFile(docRootFile, { bypassPerms: true }) }
        } catch {
          return { status: 404, body: '<html><body><h1>404 Not Found</h1></body></html>\n' }
        }
      }
      return { status: 200, body: `Connected to ${socket.program} on port ${port}\n` }
    }

    const remote = this.remoteHosts[ip]
    if (!remote || !remote.reachable) {
      throw new NetworkError(`curl: (28) Failed to connect to ${host} port ${port}: Connection timed out`)
    }
    return { status: 200, body: remote.httpBody || `HTTP/1.1 200 OK from ${host}\n` }
  }

  dig(domain, recordType = 'A') {
    const rec = this.dnsRecords[domain]
    const type = recordType.toUpperCase()
    const answers = rec?.[type] || []
    return {
      domain,
      type,
      status: rec ? 'NOERROR' : 'NXDOMAIN',
      answers,
    }
  }

  serialize() {
    return JSON.parse(
      JSON.stringify({
        interfaces: this.interfaces,
        routes: this.routes,
        dnsRecords: this.dnsRecords,
        remoteHosts: this.remoteHosts,
        ufw: this.ufw,
        blockedIps: this.blockedIps,
      })
    )
  }

  deserialize(data) {
    this.interfaces = JSON.parse(JSON.stringify(data.interfaces))
    this.routes = JSON.parse(JSON.stringify(data.routes))
    this.dnsRecords = JSON.parse(JSON.stringify(data.dnsRecords))
    this.remoteHosts = JSON.parse(JSON.stringify(data.remoteHosts))
    this.ufw = JSON.parse(JSON.stringify(data.ufw))
    this.blockedIps = JSON.parse(JSON.stringify(data.blockedIps || []))
  }
}
