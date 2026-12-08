export function createInfraCommands() {
  return {
    systemctl(args, ctx) {
      const [action, unitName] = args
      if (!action || action === 'list-units') {
        const units = ctx.services.listUnits()
        const header = 'UNIT                     LOAD   ACTIVE   SUB     DESCRIPTION'
        const rows = units.map(
          (u) =>
            `${(u.name + '.service').padEnd(24)} loaded ${u.active.padEnd(8)} ${u.subState.padEnd(7)} ${u.description}`
        )
        return { stdout: [header, ...rows].join('\n') + '\n', exitCode: 0 }
      }

      if (!unitName) {
        return { stderr: `systemctl: missing unit name for '${action}'\n`, exitCode: 1 }
      }

      if (action === 'status') {
        const u = ctx.services.getUnit(unitName)
        if (!u) return { stderr: `Unit ${unitName}.service could not be found.\n`, exitCode: 4 }
        const lines = [
          `● ${u.name}.service - ${u.description}`,
          `     Loaded: loaded (/lib/systemd/system/${u.name}.service; ${u.enabled ? 'enabled' : 'disabled'})`,
          `     Active: ${u.active} (${u.subState})`,
          ...(u.pid ? [`   Main PID: ${u.pid} (${u.execStart.split('/').pop()})`] : []),
        ]
        return { stdout: lines.join('\n') + '\n', exitCode: u.active === 'active' ? 0 : 3 }
      }

      if (ctx.user.uid !== 0) {
        return { stderr: 'Interactive authentication required. Try running with `sudo`.\n', exitCode: 1 }
      }

      if (action === 'start') {
        ctx.services.start(unitName)
        return { stdout: '', exitCode: 0 }
      }
      if (action === 'stop') {
        ctx.services.stop(unitName)
        return { stdout: '', exitCode: 0 }
      }
      if (action === 'restart' || action === 'reload') {
        ctx.services.restart(unitName)
        return { stdout: '', exitCode: 0 }
      }
      if (action === 'enable') {
        return { stdout: ctx.services.enable(unitName) + '\n', exitCode: 0 }
      }
      if (action === 'disable') {
        return { stdout: ctx.services.disable(unitName) + '\n', exitCode: 0 }
      }
      return { stderr: `Unknown command verb ${action}.\n`, exitCode: 1 }
    },

    service(args, ctx) {
      const [unitName, action] = args
      if (!unitName || !action) return { stderr: 'Usage: service <name> <status|start|stop|restart>\n', exitCode: 1 }
      return this.systemctl([action, unitName], ctx)
    },

    journalctl(args, ctx) {
      let unit = null
      let lines = 30
      let level = null
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-u' && args[i + 1]) unit = args[++i]
        else if (args[i] === '-n' && args[i + 1]) lines = Number(args[++i])
        else if (args[i] === '-p' && args[i + 1]) level = args[++i]
      }
      const entries = ctx.logging.journal({ unit, level, lines })
      const out = entries.map((e) => `${e.timestamp} lq-server-01 ${e.unit}[${e.pid}]: ${e.message}`).join('\n')
      return { stdout: out + (out ? '\n' : ''), exitCode: 0 }
    },

    apt(args, ctx) {
      const sub = args[0]
      if (!sub) return { stderr: 'apt: missing command (update, install, remove, search, list)\n', exitCode: 1 }

      if (sub === 'search' && args[1]) {
        const res = ctx.packages.search(args[1])
        return {
          stdout: res.map((p) => `${p.name}/noble ${p.version} amd64${p.installed ? ' [installed]' : ''}\n  ${p.description}`).join('\n') + (res.length ? '\n' : ''),
          exitCode: 0,
        }
      }
      if (sub === 'list') {
        const installed = ctx.packages.listInstalled()
        return {
          stdout: installed.map((p) => `${p.name}/noble,now ${p.version} amd64 [installed]`).join('\n') + '\n',
          exitCode: 0,
        }
      }

      if (ctx.user.uid !== 0) {
        return { stderr: 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Are you root?\n', exitCode: 100 }
      }
      if (sub === 'update') {
        return { stdout: ctx.packages.update().join('\n') + '\n', exitCode: 0 }
      }
      if (sub === 'install') {
        const pkgs = args.slice(1).filter((a) => !a.startsWith('-'))
        if (pkgs.length === 0) return { stderr: 'E: No packages specified\n', exitCode: 100 }
        let out = []
        for (const p of pkgs) out.push(...ctx.packages.install(p))
        return { stdout: out.join('\n') + '\n', exitCode: 0 }
      }
      if (sub === 'remove' || sub === 'purge') {
        const pkgs = args.slice(1).filter((a) => !a.startsWith('-'))
        if (pkgs.length === 0) return { stderr: 'E: No packages specified\n', exitCode: 100 }
        let out = []
        for (const p of pkgs) out.push(...ctx.packages.remove(p))
        return { stdout: out.join('\n') + '\n', exitCode: 0 }
      }
      return { stderr: `E: Invalid operation ${sub}\n`, exitCode: 100 }
    },

    'apt-get'(args, ctx) {
      return this.apt(args, ctx)
    },

    dpkg(args, ctx) {
      if (args.includes('-l')) {
        const installed = ctx.packages.listInstalled()
        const header = 'ii  Name                 Version                  Description'
        const rows = installed.map(
          (p) => `ii  ${p.name.padEnd(20)} ${p.version.padEnd(24)} ${p.description}`
        )
        return { stdout: [header, ...rows].join('\n') + '\n', exitCode: 0 }
      }
      return { stderr: 'dpkg: try `dpkg -l` to list installed packages\n', exitCode: 1 }
    },

    ip(args, ctx) {
      const sub = args[0] || 'addr'
      if (sub === 'a' || sub === 'addr' || sub === 'address') {
        if (args[1] === 'add' && args[2] && args[3] === 'dev' && args[4]) {
          if (ctx.user.uid !== 0) return { stderr: 'RTNETLINK answers: Operation not permitted\n', exitCode: 2 }
          ctx.network.setInterfaceIp(args[4], args[2])
          return { stdout: '', exitCode: 0 }
        }
        const lines = ctx.network.getInterfaces().map(
          (i, idx) =>
            `${idx + 1}: ${i.name}: <${i.state}> mtu ${i.mtu} state ${i.state}\n    link/ether ${i.mac}\n    inet ${i.ipv4} scope global ${i.name}`
        )
        return { stdout: lines.join('\n') + '\n', exitCode: 0 }
      }
      if (sub === 'r' || sub === 'route') {
        if (args[1] === 'add' && args[2] === 'default' && args[3] === 'via' && args[4]) {
          if (ctx.user.uid !== 0) return { stderr: 'RTNETLINK answers: Operation not permitted\n', exitCode: 2 }
          ctx.network.setDefaultGateway(args[4], args[6] || 'eth0')
          return { stdout: '', exitCode: 0 }
        }
        const lines = ctx.network.getRoutes().map((r) =>
          r.gateway ? `${r.destination} via ${r.gateway} dev ${r.dev} proto ${r.proto}` : `${r.destination} dev ${r.dev} proto ${r.proto} src ${r.src}`
        )
        return { stdout: lines.join('\n') + '\n', exitCode: 0 }
      }
      if (sub === 'link' && args[1] === 'set' && args[2] && args[3]) {
        if (ctx.user.uid !== 0) return { stderr: 'RTNETLINK answers: Operation not permitted\n', exitCode: 2 }
        ctx.network.setInterfaceState(args[2], args[3])
        return { stdout: '', exitCode: 0 }
      }
      return { stderr: `Object "${sub}" is unknown.\n`, exitCode: 1 }
    },

    traceroute(args, ctx) {
      const host = args.find((a) => !a.startsWith('-'))
      if (!host) return { stderr: 'Usage: traceroute <host>\n', exitCode: 1 }
      const res = ctx.network.traceroute(host)
      return { stdout: res.lines.join('\n') + '\n', exitCode: res.reachable ? 0 : 1 }
    },

    ss(args, ctx) {
      const sockets = ctx.network.getSockets()
      const header = 'Netid State   Recv-Q Send-Q Local Address:Port   Peer Address:Port Process'
      const rows = sockets.map(
        (s) =>
          `${s.proto.padEnd(5)} ${s.state.padEnd(7)} 0      128    ${(s.localAddress + ':' + s.port).padEnd(20)} 0.0.0.0:*         users:(("${s.program}",pid=${s.pid}))`
      )
      return { stdout: [header, ...rows].join('\n') + '\n', exitCode: 0 }
    },

    netstat(args, ctx) {
      return this.ss(args, ctx)
    },

    ping(args, ctx) {
      let count = 4
      let host = null
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-c' && args[i + 1]) count = Number(args[++i])
        else if (!args[i].startsWith('-')) host = args[i]
      }
      if (!host) return { stderr: 'ping: usage error: Destination address required\n', exitCode: 1 }
      const res = ctx.network.ping(host, count)
      return { stdout: res.lines.join('\n') + '\n', exitCode: res.loss === 100 ? 1 : 0 }
    },

    curl(args, ctx) {
      const headOnly = args.includes('-I')
      const url = args.find((a) => !a.startsWith('-'))
      if (!url) return { stderr: 'curl: try `curl <url>`\n', exitCode: 2 }
      const res = ctx.network.curl(url)
      if (headOnly) {
        return { stdout: `HTTP/1.1 ${res.status} OK\nServer: nginx/1.24.0\nContent-Type: text/html\n\n`, exitCode: 0 }
      }
      return { stdout: res.body, exitCode: 0 }
    },

    dig(args, ctx) {
      const short = args.includes('+short')
      const domain = args.find((a) => !a.startsWith('+') && !a.startsWith('-'))
      if (!domain) return { stderr: 'dig: missing domain\n', exitCode: 1 }
      const type = args.find((a) => ['A', 'MX', 'TXT', 'CNAME'].includes(a.toUpperCase())) || 'A'
      const res = ctx.network.dig(domain, type)
      if (short) {
        return { stdout: res.answers.join('\n') + (res.answers.length ? '\n' : ''), exitCode: 0 }
      }
      const out = [
        `; <<>> DiG 9.18.28 <<>> ${domain} ${type}`,
        `;; status: ${res.status}, QUERY: 1, ANSWER: ${res.answers.length}`,
        '',
        ';; ANSWER SECTION:',
        ...res.answers.map((a) => `${domain}.\t\t300\tIN\t${type}\t${a}`),
      ].join('\n') + '\n'
      return { stdout: out, exitCode: 0 }
    },

    nslookup(args, ctx) {
      if (!args[0]) return { stderr: 'Usage: nslookup <domain>\n', exitCode: 1 }
      const res = ctx.network.dig(args[0], 'A')
      if (res.answers.length === 0) {
        return { stderr: `** server can't find ${args[0]}: NXDOMAIN\n`, exitCode: 1 }
      }
      return {
        stdout: `Server:\t\t127.0.0.53\nAddress:\t127.0.0.53#53\n\nName:\t${args[0]}\nAddress: ${res.answers[0]}\n`,
        exitCode: 0,
      }
    },

    ufw(args, ctx) {
      const sub = args[0]
      if (!sub || sub === 'status') {
        const ufw = ctx.network.ufw
        if (!ufw.enabled) return { stdout: 'Status: inactive\n', exitCode: 0 }
        const lines = ['Status: active', '', '     To                         Action      From', '     --                         ------      ----']
        ufw.rules.forEach((r, idx) => {
          const target = r.proto === 'any' ? r.port : `${r.port}/${r.proto}`
          lines.push(`[${idx + 1}] ${target.padEnd(26)} ${r.action.padEnd(11)} ${r.from}`)
        })
        return { stdout: lines.join('\n') + '\n', exitCode: 0 }
      }
      if (ctx.user.uid !== 0) return { stderr: 'ERROR: You need to be root to run this script\n', exitCode: 1 }
      if (sub === 'enable') return { stdout: ctx.network.ufwEnable() + '\n', exitCode: 0 }
      if (sub === 'disable') return { stdout: ctx.network.ufwDisable() + '\n', exitCode: 0 }
      if (sub === 'allow' || sub === 'deny') {
        const action = sub.toUpperCase()
        if (args[1] === 'from' && args[2]) {
          const msg = ctx.network.ufwAddRule({ action, port: 'any', proto: 'any', from: args[2] })
          return { stdout: msg + '\n', exitCode: 0 }
        }
        const spec = args[1] || ''
        const [portRaw, protoRaw] = spec.split('/')
        const portMap = { ssh: '22', http: '80', https: '443' }
        const port = portMap[portRaw] || portRaw
        const msg = ctx.network.ufwAddRule({ action, port, proto: protoRaw || 'tcp' })
        return { stdout: msg + '\n', exitCode: 0 }
      }
      if (sub === 'delete' && args[1]) {
        const msg = ctx.network.ufwDeleteRule(isNaN(Number(args[1])) ? args[1] : Number(args[1]))
        return { stdout: msg + '\n', exitCode: 0 }
      }
      return { stderr: `ERROR: Invalid ufw syntax '${args.join(' ')}'\n`, exitCode: 1 }
    },

    iptables(args, ctx) {
      if (args.includes('-L')) {
        const blocked = ctx.network.blockedIps
        const lines = [
          'Chain INPUT (policy ACCEPT)',
          'target     prot opt source               destination',
          ...blocked.map((ip) => `DROP       all  --  ${ip.padEnd(20)} anywhere`),
        ]
        return { stdout: lines.join('\n') + '\n', exitCode: 0 }
      }
      if (ctx.user.uid !== 0) return { stderr: 'iptables v1.8.10: Permission denied (you must be root)\n', exitCode: 4 }
      const sIdx = args.indexOf('-s')
      const jIdx = args.indexOf('-j')
      if (sIdx !== -1 && jIdx !== -1 && args[jIdx + 1] === 'DROP') {
        const ip = args[sIdx + 1]
        if (!ctx.network.blockedIps.includes(ip)) ctx.network.blockedIps.push(ip)
        return { stdout: '', exitCode: 0 }
      }
      return { stdout: '', exitCode: 0 }
    },

    nmap(args, ctx) {
      const target = args.find((a) => !a.startsWith('-')) || 'localhost'
      const sockets = ctx.network.getSockets()
      const lines = [
        `Starting Nmap 7.94 ( https://nmap.org )`,
        `Nmap scan report for ${target}`,
        `Host is up (0.00041s latency).`,
        `PORT     STATE SERVICE`,
        ...sockets.map((s) => `${(s.port + '/' + s.proto).padEnd(8)} open  ${s.program}`),
      ]
      return { stdout: lines.join('\n') + '\n', exitCode: 0 }
    },

    last(args, ctx) {
      const auth = ctx.vfs.readFile('/var/log/auth.log', { bypassPerms: true })
      const accepted = auth
        .split('\n')
        .filter((l) => l.includes('Accepted'))
        .slice(-10)
      return { stdout: accepted.join('\n') + (accepted.length ? '\n' : ''), exitCode: 0 }
    },

    lastb(args, ctx) {
      const auth = ctx.vfs.readFile('/var/log/auth.log', { bypassPerms: true })
      const failed = auth
        .split('\n')
        .filter((l) => l.includes('Failed password') || l.includes('Invalid user'))
        .slice(-15)
      return { stdout: failed.join('\n') + (failed.length ? '\n' : ''), exitCode: 0 }
    },
  }
}
