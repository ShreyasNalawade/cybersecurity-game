/**
 * VirtualServiceManager — Simulates systemd service management (`systemctl`, `service`).
 * Binds real processes in VirtualProcessManager and ports in VirtualNetworkSimulator.
 */

export class ServiceError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ServiceError'
  }
}

export class VirtualServiceManager {
  constructor(vfs, processManager, loggingEngine, initialData = null) {
    this.vfs = vfs
    this.processManager = processManager
    this.loggingEngine = loggingEngine

    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.units = {
        ssh: {
          name: 'ssh',
          description: 'OpenBSD Secure Shell server',
          active: 'active',
          subState: 'running',
          enabled: true,
          user: 'root',
          execStart: '/usr/sbin/sshd',
          port: 22,
          protocol: 'tcp',
          configFile: '/etc/ssh/sshd_config',
          pid: null,
        },
        cron: {
          name: 'cron',
          description: 'Regular background program processing daemon',
          active: 'active',
          subState: 'running',
          enabled: true,
          user: 'root',
          execStart: '/usr/sbin/cron',
          port: null,
          protocol: 'tcp',
          configFile: null,
          pid: 615,
        },
        nginx: {
          name: 'nginx',
          description: 'A high performance web server and a reverse proxy server',
          active: 'inactive',
          subState: 'dead',
          enabled: false,
          user: 'www-data',
          execStart: '/usr/sbin/nginx',
          port: 80,
          protocol: 'tcp',
          configFile: '/etc/nginx/nginx.conf',
          pid: null,
        },
        ufw: {
          name: 'ufw',
          description: 'Uncomplicated firewall',
          active: 'inactive',
          subState: 'dead',
          enabled: false,
          user: 'root',
          execStart: '/lib/ufw/ufw-init',
          port: null,
          protocol: 'tcp',
          configFile: '/etc/ufw/ufw.conf',
          pid: null,
        },
      }
      // Spawn initial sshd process if active
      const sshProc = this.processManager.spawn({
        user: 'root',
        command: '/usr/sbin/sshd',
        args: ['-D'],
        port: 22,
        protocol: 'tcp',
        serviceUnit: 'ssh',
      })
      this.units.ssh.pid = sshProc.pid
    }
  }

  _normalizeName(name) {
    return name.replace(/\.service$/, '')
  }

  getUnit(name) {
    const key = this._normalizeName(name)
    return this.units[key] || null
  }

  registerUnit(unitDef) {
    const key = this._normalizeName(unitDef.name)
    this.units[key] = {
      active: 'inactive',
      subState: 'dead',
      enabled: false,
      user: 'root',
      port: null,
      protocol: 'tcp',
      configFile: null,
      pid: null,
      ...unitDef,
      name: key,
    }
    return this.units[key]
  }

  _validateUnitConfig(unit) {
    if (unit.name === 'nginx' && unit.configFile && this.vfs.exists(unit.configFile)) {
      const content = this.vfs.readFile(unit.configFile, { bypassPerms: true })
      if (content.includes('SYNTAX_ERROR') || content.includes('invalid_directive')) {
        return `nginx: [emerg] unknown directive in ${unit.configFile}`
      }
      const openBraces = (content.match(/\{/g) || []).length
      const closeBraces = (content.match(/\}/g) || []).length
      if (openBraces !== closeBraces) {
        return `nginx: [emerg] unexpected end of file, expecting "}" in ${unit.configFile}`
      }
    }
    return null
  }

  start(name) {
    const unit = this.getUnit(name)
    if (!unit) {
      throw new ServiceError(`Unit ${name}.service could not be found.`)
    }
    if (unit.active === 'active' && unit.pid && this.processManager.getByPid(unit.pid)) {
      return unit
    }
    const configErr = this._validateUnitConfig(unit)
    if (configErr) {
      unit.active = 'failed'
      unit.subState = 'failed'
      unit.pid = null
      this.loggingEngine.log('syslog', configErr, { unit: unit.name, level: 'err', pid: 1 })
      throw new ServiceError(`Job for ${unit.name}.service failed because the control process exited with error code.\n${configErr}`)
    }

    const proc = this.processManager.spawn({
      user: unit.user,
      command: unit.execStart,
      port: unit.port,
      protocol: unit.protocol,
      serviceUnit: unit.name,
    })
    unit.active = 'active'
    unit.subState = 'running'
    unit.pid = proc.pid
    this.loggingEngine.log('syslog', `Started ${unit.description}.`, { unit: unit.name, level: 'info', pid: proc.pid })
    return unit
  }

  stop(name) {
    const unit = this.getUnit(name)
    if (!unit) {
      throw new ServiceError(`Unit ${name}.service could not be found.`)
    }
    if (unit.pid && this.processManager.getByPid(unit.pid)) {
      this.processManager.kill(unit.pid, 'TERM', { username: 'root', uid: 0 })
    }
    unit.active = 'inactive'
    unit.subState = 'dead'
    unit.pid = null
    this.loggingEngine.log('syslog', `Stopped ${unit.description}.`, { unit: unit.name, level: 'info', pid: 1 })
    return unit
  }

  restart(name) {
    const unit = this.getUnit(name)
    if (!unit) {
      throw new ServiceError(`Unit ${name}.service could not be found.`)
    }
    if (unit.pid && this.processManager.getByPid(unit.pid)) {
      this.processManager.kill(unit.pid, 'TERM', { username: 'root', uid: 0 })
    }
    unit.active = 'inactive'
    unit.pid = null
    return this.start(name)
  }

  enable(name) {
    const unit = this.getUnit(name)
    if (!unit) {
      throw new ServiceError(`Unit file ${name}.service does not exist.`)
    }
    unit.enabled = true
    return `Created symlink /etc/systemd/system/multi-user.target.wants/${unit.name}.service.`
  }

  disable(name) {
    const unit = this.getUnit(name)
    if (!unit) {
      throw new ServiceError(`Unit file ${name}.service does not exist.`)
    }
    unit.enabled = false
    return `Removed "/etc/systemd/system/multi-user.target.wants/${unit.name}.service".`
  }

  listUnits() {
    return Object.values(this.units).sort((a, b) => a.name.localeCompare(b.name))
  }

  serialize() {
    return JSON.parse(JSON.stringify({ units: this.units }))
  }

  deserialize(data) {
    this.units = JSON.parse(JSON.stringify(data.units))
  }
}
