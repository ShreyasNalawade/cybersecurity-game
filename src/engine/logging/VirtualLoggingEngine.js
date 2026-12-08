/**
 * VirtualLoggingEngine — Manages syslog, auth.log, service logs, ufw.log,
 * and structured journalctl entries, syncing directly to VFS /var/log/* files.
 */

export class VirtualLoggingEngine {
  constructor(vfs, initialData = null) {
    this.vfs = vfs
    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.journalEntries = []
      this.channels = {
        syslog: '/var/log/syslog',
        auth: '/var/log/auth.log',
        ufw: '/var/log/ufw.log',
        'nginx-access': '/var/log/nginx/access.log',
        'nginx-error': '/var/log/nginx/error.log',
      }
      this._seedBaseLogs()
    }
  }

  _timestamp() {
    const now = new Date()
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const m = months[now.getMonth()]
    const d = String(now.getDate()).padStart(2, ' ')
    const t = now.toTimeString().slice(0, 8)
    return `${m} ${d} ${t}`
  }

  _seedBaseLogs() {
    const baseSyslog = [
      'Dec  8 08:00:01 lq-server-01 systemd[1]: Started Journal Service.',
      'Dec  8 08:00:02 lq-server-01 systemd[1]: Reached target Network.',
      'Dec  8 08:00:03 lq-server-01 cron[615]: (CRON) INFO (Running @reboot jobs)',
    ]
    const baseAuth = [
      'Dec  8 08:05:00 lq-server-01 sshd[910]: Accepted publickey for analyst from 10.10.1.50 port 51234 ssh2',
      'Dec  8 08:05:01 lq-server-01 systemd-logind[502]: New session 1 of user analyst.',
    ]
    this.vfs.writeFile('/var/log/syslog', baseSyslog.join('\n') + '\n', { owner: 'syslog', group: 'adm', mode: 0o640, bypassPerms: true })
    this.vfs.writeFile('/var/log/auth.log', baseAuth.join('\n') + '\n', { owner: 'syslog', group: 'adm', mode: 0o640, bypassPerms: true })
    this.vfs.writeFile('/var/log/ufw.log', '', { owner: 'syslog', group: 'adm', mode: 0o640, bypassPerms: true })
    this.vfs.writeFile('/var/log/nginx/access.log', '', { owner: 'www-data', group: 'adm', mode: 0o640, bypassPerms: true })
    this.vfs.writeFile('/var/log/nginx/error.log', '', { owner: 'www-data', group: 'adm', mode: 0o640, bypassPerms: true })

    this.journalEntries = [
      { timestamp: 'Dec 08 08:00:01', unit: 'systemd', level: 'info', pid: 1, message: 'Started Journal Service.' },
      { timestamp: 'Dec 08 08:00:02', unit: 'systemd', level: 'info', pid: 1, message: 'Reached target Network.' },
      { timestamp: 'Dec 08 08:00:03', unit: 'cron', level: 'info', pid: 615, message: '(CRON) INFO (Running @reboot jobs)' },
    ]
  }

  log(channel, message, { unit = 'kernel', level = 'info', pid = 1, raw = false } = {}) {
    if (this.vfs.getDiskStats().isFull) {
      return // Disk is full; logging halts
    }
    const ts = this._timestamp()
    const line = raw ? message : `${ts} lq-server-01 ${unit}[${pid}]: ${message}`
    const path = this.channels[channel] || '/var/log/syslog'
    this.vfs.writeFile(path, line + '\n', { append: true, bypassPerms: true })

    this.journalEntries.push({
      timestamp: ts,
      unit,
      level,
      pid,
      message,
    })
  }

  journal({ unit = null, level = null, lines = 50 } = {}) {
    let entries = [...this.journalEntries]
    if (unit) {
      const normalized = unit.replace(/\.service$/, '')
      entries = entries.filter((e) => e.unit === normalized || e.unit === unit)
    }
    if (level) {
      entries = entries.filter((e) => e.level === level)
    }
    if (lines > 0) {
      entries = entries.slice(-lines)
    }
    return entries
  }

  serialize() {
    return JSON.parse(
      JSON.stringify({
        journalEntries: this.journalEntries,
        channels: this.channels,
      })
    )
  }

  deserialize(data) {
    this.journalEntries = JSON.parse(JSON.stringify(data.journalEntries))
    this.channels = JSON.parse(JSON.stringify(data.channels))
  }
}
