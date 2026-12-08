/**
 * VirtualProcessManager — Simulates Linux processes (PID, PPID, user, state, CPU, MEM, ports).
 * Supports ps, top, kill, pkill, pgrep, nice/renice, and background jobs.
 */

export class ProcessError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ProcessError'
  }
}

export class VirtualProcessManager {
  constructor(initialData = null) {
    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.nextPid = 1200
      this.processes = [
        {
          pid: 1,
          ppid: 0,
          user: 'root',
          command: '/sbin/init',
          args: [],
          state: 'S',
          cpu: 0.1,
          mem: 0.4,
          nice: 0,
          tty: '?',
          startTime: '08:00',
          protected: true,
        },
        {
          pid: 412,
          ppid: 1,
          user: 'root',
          command: '/lib/systemd/systemd-journald',
          args: [],
          state: 'S',
          cpu: 0.2,
          mem: 0.8,
          nice: 0,
          tty: '?',
          startTime: '08:00',
          serviceUnit: 'systemd-journald',
          protected: true,
        },
        {
          pid: 615,
          ppid: 1,
          user: 'root',
          command: '/usr/sbin/cron',
          args: ['-f'],
          state: 'S',
          cpu: 0.0,
          mem: 0.2,
          nice: 0,
          tty: '?',
          startTime: '08:00',
          serviceUnit: 'cron',
        },
        {
          pid: 1050,
          ppid: 1,
          user: 'analyst',
          command: '-bash',
          args: [],
          state: 'S',
          cpu: 0.1,
          mem: 0.5,
          nice: 0,
          tty: 'pts/0',
          startTime: '08:05',
        },
      ]
    }
  }

  spawn({
    user = 'root',
    command,
    args = [],
    ppid = 1,
    state = 'S',
    cpu = 0.3,
    mem = 1.2,
    nice = 0,
    tty = '?',
    port = null,
    protocol = 'tcp',
    serviceUnit = null,
    malicious = false,
  }) {
    const pid = this.nextPid++
    const proc = {
      pid,
      ppid,
      user,
      command,
      args,
      state,
      cpu,
      mem,
      nice,
      tty,
      startTime: new Date().toTimeString().slice(0, 5),
      port,
      protocol,
      serviceUnit,
      malicious,
    }
    this.processes.push(proc)
    return proc
  }

  getByPid(pid) {
    return this.processes.find((p) => p.pid === Number(pid)) || null
  }

  findByPattern(pattern) {
    const regex = new RegExp(pattern, 'i')
    return this.processes.filter((p) => regex.test(`${p.command} ${p.args.join(' ')}`))
  }

  kill(pid, signal = 'TERM', currentUser = { username: 'root', uid: 0 }) {
    const numPid = Number(pid)
    const idx = this.processes.findIndex((p) => p.pid === numPid)
    if (idx === -1) {
      throw new ProcessError(`kill: (${pid}) - No such process`)
    }
    const proc = this.processes[idx]
    if (proc.pid === 1 || proc.protected) {
      throw new ProcessError(`kill: (${pid}) - Operation not permitted`)
    }
    if (currentUser.uid !== 0 && proc.user !== currentUser.username) {
      throw new ProcessError(`kill: (${pid}) - Operation not permitted`)
    }

    const sig = String(signal).toUpperCase().replace(/^SIG/, '')
    if (sig === 'STOP' || sig === '19') {
      proc.state = 'T'
      return { action: 'stopped', proc }
    }
    if (sig === 'CONT' || sig === '18') {
      proc.state = 'S'
      return { action: 'continued', proc }
    }
    // TERM (15), KILL (9), HUP (1), INT (2)
    this.processes.splice(idx, 1)
    return { action: 'terminated', proc }
  }

  pkill(pattern, signal = 'TERM', currentUser = { username: 'root', uid: 0 }) {
    const matches = this.findByPattern(pattern).filter((p) => p.pid !== 1 && !p.protected)
    if (matches.length === 0) {
      return []
    }
    const killed = []
    for (const m of matches) {
      if (currentUser.uid === 0 || m.user === currentUser.username) {
        this.kill(m.pid, signal, currentUser)
        killed.push(m)
      }
    }
    return killed
  }

  renice(pid, priority, currentUser = { username: 'root', uid: 0 }) {
    const proc = this.getByPid(pid)
    if (!proc) {
      throw new ProcessError(`renice: failed to get priority for ${pid} (process ID): No such process`)
    }
    if (currentUser.uid !== 0 && (priority < proc.nice || proc.user !== currentUser.username)) {
      throw new ProcessError(`renice: failed to set priority for ${pid}: Permission denied`)
    }
    proc.nice = Math.max(-20, Math.min(19, Number(priority)))
    return proc
  }

  listProcesses() {
    return [...this.processes].sort((a, b) => a.pid - b.pid)
  }

  getTopSummary() {
    const total = this.processes.length
    const running = this.processes.filter((p) => p.state === 'R').length
    const sleeping = this.processes.filter((p) => p.state === 'S').length
    const stopped = this.processes.filter((p) => p.state === 'T').length
    const cpuTotal = Math.min(99.9, this.processes.reduce((acc, p) => acc + p.cpu, 0))
    const memTotal = Math.min(98.0, this.processes.reduce((acc, p) => acc + p.mem, 0))
    return { total, running, sleeping, stopped, cpuTotal, memTotal }
  }

  serialize() {
    return JSON.parse(JSON.stringify({ nextPid: this.nextPid, processes: this.processes }))
  }

  deserialize(data) {
    this.nextPid = data.nextPid
    this.processes = JSON.parse(JSON.stringify(data.processes))
  }
}
