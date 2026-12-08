/**
 * VirtualPackageManager — Simulates apt / dpkg package management.
 * Installing packages creates binaries in /usr/bin and registers service units when applicable.
 */

export class PackageError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PackageError'
  }
}

const DEFAULT_CATALOG = {
  curl: { version: '8.5.0-2ubuntu10', description: 'command line tool for transferring data with URL syntax', installed: true, binary: '/usr/bin/curl' },
  'openssh-server': { version: '1:9.6p1-3ubuntu13', description: 'secure shell (SSH) server, for secure access from remote machines', installed: true, binary: '/usr/sbin/sshd', serviceUnit: 'ssh' },
  nginx: { version: '1.24.0-2ubuntu7', description: 'small, powerful, scalable web/proxy server', installed: false, binary: '/usr/sbin/nginx', serviceUnit: 'nginx' },
  ufw: { version: '0.36.2-6', description: 'program for managing a netfilter firewall', installed: true, binary: '/usr/sbin/ufw', serviceUnit: 'ufw' },
  fail2ban: { version: '1.0.2-3ubuntu1', description: 'ban hosts that cause multiple authentication errors', installed: false, binary: '/usr/bin/fail2ban-client', serviceUnit: 'fail2ban', port: null },
  htop: { version: '3.3.0-4build1', description: 'interactive processes viewer', installed: false, binary: '/usr/bin/htop' },
  jq: { version: '1.7.1-3build1', description: 'lightweight and flexible command-line JSON processor', installed: false, binary: '/usr/bin/jq' },
  nmap: { version: '7.94+dfsg1-1', description: 'The Network Mapper', installed: false, binary: '/usr/bin/nmap' },
  tcpdump: { version: '4.99.4-3ubuntu4', description: 'command-line network traffic analyzer', installed: false, binary: '/usr/bin/tcpdump' },
  'net-tools': { version: '2.10-0.1ubuntu4', description: 'NET-3 networking toolkit (netstat, ifconfig)', installed: true, binary: '/bin/netstat' },
  auditd: { version: '1:3.1.2-2.1build1', description: 'User space tools for security auditing', installed: false, binary: '/sbin/auditd', serviceUnit: 'auditd' },
  lynis: { version: '3.0.9-1', description: 'security auditing tool for Unix based systems', installed: false, binary: '/usr/sbin/lynis' },
}

export class VirtualPackageManager {
  constructor(vfs, serviceManager, initialData = null) {
    this.vfs = vfs
    this.serviceManager = serviceManager

    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.aptUpdated = false
      this.packages = JSON.parse(JSON.stringify(DEFAULT_CATALOG))
      this._syncBinaries()
    }
  }

  _syncBinaries() {
    for (const [name, pkg] of Object.entries(this.packages)) {
      if (pkg.installed && pkg.binary && !this.vfs.exists(pkg.binary)) {
        this.vfs.writeFile(pkg.binary, `#!/bin/sh\n# ${name} (${pkg.version}) simulated binary\n`, {
          owner: 'root',
          group: 'root',
          mode: 0o755,
          bypassPerms: true,
        })
      }
    }
  }

  update() {
    this.aptUpdated = true
    return [
      'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease',
      'Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]',
      'Fetched 126 kB in 1s (142 kB/s)',
      'Reading package lists... Done',
      'Building dependency tree... Done',
      `${Object.keys(this.packages).length} packages are available in the catalog.`,
    ]
  }

  install(pkgName) {
    const pkg = this.packages[pkgName]
    if (!pkg) {
      throw new PackageError(`E: Unable to locate package ${pkgName}`)
    }
    if (pkg.installed) {
      return [`${pkgName} is already the newest version (${pkg.version}).`]
    }
    pkg.installed = true
    if (pkg.binary) {
      this.vfs.writeFile(pkg.binary, `#!/bin/sh\n# ${pkgName} (${pkg.version}) simulated binary\n`, {
        owner: 'root',
        group: 'root',
        mode: 0o755,
        bypassPerms: true,
      })
    }
    if (pkg.serviceUnit && !this.serviceManager.getUnit(pkg.serviceUnit)) {
      this.serviceManager.registerUnit({
        name: pkg.serviceUnit,
        description: pkg.description,
        execStart: pkg.binary || `/usr/sbin/${pkg.serviceUnit}`,
        port: pkg.port ?? null,
      })
    }
    if (pkgName === 'nginx' && !this.vfs.exists('/etc/nginx/nginx.conf')) {
      this.vfs.writeFile(
        '/etc/nginx/nginx.conf',
        'worker_processes auto;\nevents {\n  worker_connections 768;\n}\nhttp {\n  server {\n    listen 80;\n    root /var/www/html;\n  }\n}\n',
        { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
      )
    }
    return [
      `Reading package lists... Done`,
      `Building dependency tree... Done`,
      `The following NEW packages will be installed:\n  ${pkgName}`,
      `Unpacking ${pkgName} (${pkg.version}) ...`,
      `Setting up ${pkgName} (${pkg.version}) ...`,
    ]
  }

  remove(pkgName) {
    const pkg = this.packages[pkgName]
    if (!pkg || !pkg.installed) {
      throw new PackageError(`Package '${pkgName}' is not installed, so not removed`)
    }
    pkg.installed = false
    if (pkg.binary && this.vfs.exists(pkg.binary)) {
      this.vfs.rm(pkg.binary, { force: true, bypassPerms: true })
    }
    return [`Removing ${pkgName} (${pkg.version}) ...`, `Purging configuration files for ${pkgName} ...`]
  }

  search(query) {
    const q = query.toLowerCase()
    return Object.entries(this.packages)
      .filter(([name, info]) => name.includes(q) || info.description.toLowerCase().includes(q))
      .map(([name, info]) => ({ name, ...info }))
  }

  listInstalled() {
    return Object.entries(this.packages)
      .filter(([, info]) => info.installed)
      .map(([name, info]) => ({ name, ...info }))
  }

  isInstalled(pkgName) {
    return Boolean(this.packages[pkgName]?.installed)
  }

  serialize() {
    return JSON.parse(JSON.stringify({ aptUpdated: this.aptUpdated, packages: this.packages }))
  }

  deserialize(data) {
    this.aptUpdated = Boolean(data.aptUpdated)
    this.packages = JSON.parse(JSON.stringify(data.packages))
  }
}
