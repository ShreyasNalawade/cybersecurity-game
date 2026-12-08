import { resolvePath } from '../../vfs/VirtualFileSystem.js'

const MAN_PAGES = {
  ls: 'ls [-la] [FILE...] — List directory contents. -l uses long listing format, -a includes hidden entries.',
  cd: 'cd [DIR] — Change the shell working directory.',
  chmod: 'chmod [-R] MODE FILE... — Change file mode bits (e.g. 755, 600, +x, u+rw,go-rwx).',
  chown: 'chown [-R] OWNER[:GROUP] FILE... — Change file owner and group (requires root/sudo).',
  grep: 'grep [-invrc] PATTERN [FILE...] — Search for lines matching PATTERN.',
  find: 'find [PATH] [-name PATTERN] [-type f|d] [-perm MODE] — Search for files in a directory hierarchy.',
  ps: 'ps [aux|-ef] — Report a snapshot of the current processes.',
  kill: 'kill [-9|-15] PID — Send a signal to a process by PID.',
  systemctl: 'systemctl [status|start|stop|restart|enable|disable|list-units] [UNIT] — Control systemd services.',
  journalctl: 'journalctl [-u UNIT] [-n LINES] [-p LEVEL] — Query the systemd journal.',
  ufw: 'ufw [status|enable|disable|allow|deny|delete] ... — Manage the Uncomplicated Firewall.',
  ss: 'ss [-tulnp] — Investigate listening sockets and network connections.',
  apt: 'apt [update|install|remove|search|list] [PKG] — Manage Debian/Ubuntu packages.',
}

export function createSystemCommands() {
  return {
    whoami(args, ctx) {
      return { stdout: ctx.user.username + '\n', exitCode: 0 }
    },

    id(args, ctx) {
      const targetName = args[0] || ctx.user.username
      const u = ctx.users.getUser(targetName)
      if (!u) return { stderr: `id: '${targetName}': no such user\n`, exitCode: 1 }
      const groupStr = u.groups
        .map((gName) => {
          const grp = ctx.users.groups[gName]
          return grp ? `${grp.gid}(${grp.name})` : gName
        })
        .join(',')
      return {
        stdout: `uid=${u.uid}(${u.username}) gid=${u.gid}(${u.primaryGroup}) groups=${groupStr}\n`,
        exitCode: 0,
      }
    },

    groups(args, ctx) {
      const targetName = args[0] || ctx.user.username
      const u = ctx.users.getUser(targetName)
      if (!u) return { stderr: `groups: '${targetName}': no such user\n`, exitCode: 1 }
      return { stdout: u.groups.join(' ') + '\n', exitCode: 0 }
    },

    su(args, ctx) {
      const target = args.filter((a) => a !== '-')[0] || 'root'
      const newUser = ctx.users.switchUser(target)
      ctx.setEnv('USER', newUser.username)
      ctx.setEnv('HOME', newUser.home)
      if (args.includes('-')) {
        ctx.setCwd(newUser.home)
      }
      return { stdout: '', exitCode: 0 }
    },

    async sudo(args, ctx, stdin) {
      if (args.length === 0) {
        return { stderr: 'usage: sudo <command> [args...]\n', exitCode: 1 }
      }
      if (!ctx.users.canSudo(ctx.user.username)) {
        ctx.logging.log('auth', `${ctx.user.username} : user NOT in sudoers ; TTY=pts/0 ; COMMAND=${args.join(' ')}`, {
          unit: 'sudo',
          level: 'warning',
        })
        return {
          stderr: `${ctx.user.username} is not in the sudoers file. This incident will be reported.\n`,
          exitCode: 1,
        }
      }
      if (args[0] === '-l') {
        return {
          stdout: `User ${ctx.user.username} may run the following commands on lq-server-01:\n    (ALL : ALL) ALL\n`,
          exitCode: 0,
        }
      }
      if (args[0] === '-i' || args[0] === 'su') {
        const rootUser = ctx.users.switchUser('root')
        ctx.setEnv('USER', 'root')
        ctx.setEnv('HOME', rootUser.home)
        ctx.setCwd('/root')
        return { stdout: '', exitCode: 0 }
      }
      ctx.logging.log('auth', `${ctx.user.username} : TTY=pts/0 ; PWD=${ctx.cwd} ; USER=root ; COMMAND=${args.join(' ')}`, {
        unit: 'sudo',
        level: 'info',
      })
      return ctx.runAsRoot(args, stdin)
    },

    chmod(args, ctx) {
      const recursive = args.includes('-R')
      const filtered = args.filter((a) => a !== '-R')
      if (filtered.length < 2) {
        return { stderr: 'chmod: missing operand\n', exitCode: 1 }
      }
      const [modeSpec, ...files] = filtered
      for (const f of files) {
        const p = resolvePath(ctx.cwd, f, ctx.user.home)
        ctx.vfs.chmod(p, modeSpec, { recursive, user: ctx.user })
      }
      return { stdout: '', exitCode: 0 }
    },

    chown(args, ctx) {
      const recursive = args.includes('-R')
      const filtered = args.filter((a) => a !== '-R')
      if (filtered.length < 2) {
        return { stderr: 'chown: missing operand\n', exitCode: 1 }
      }
      const [ownerSpec, ...files] = filtered
      for (const f of files) {
        const p = resolvePath(ctx.cwd, f, ctx.user.home)
        ctx.vfs.chown(p, ownerSpec, { recursive, user: ctx.user })
      }
      return { stdout: '', exitCode: 0 }
    },

    useradd(args, ctx) {
      let createHome = false
      let shell = '/bin/bash'
      let groups = []
      let username = null
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-m') createHome = true
        else if (args[i] === '-s' && args[i + 1]) shell = args[++i]
        else if (args[i] === '-G' && args[i + 1]) groups = args[++i].split(',')
        else if (!args[i].startsWith('-')) username = args[i]
      }
      if (!username) return { stderr: 'useradd: missing username\n', exitCode: 1 }
      ctx.users.useradd(username, { createHome, shell, groups, actor: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    userdel(args, ctx) {
      const removeHome = args.includes('-r')
      const username = args.find((a) => !a.startsWith('-'))
      if (!username) return { stderr: 'userdel: missing username\n', exitCode: 1 }
      ctx.users.userdel(username, { removeHome, actor: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    usermod(args, ctx) {
      let addGroups = []
      let lock = null
      let shell = null
      let username = null
      for (let i = 0; i < args.length; i++) {
        if ((args[i] === '-aG' || args[i] === '-G') && args[i + 1]) addGroups = args[++i].split(',')
        else if (args[i] === '-L') lock = true
        else if (args[i] === '-U') lock = false
        else if (args[i] === '-s' && args[i + 1]) shell = args[++i]
        else if (!args[i].startsWith('-')) username = args[i]
      }
      if (!username) return { stderr: 'usermod: missing username\n', exitCode: 1 }
      ctx.users.usermod(username, { addGroups, lock, shell, actor: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    groupadd(args, ctx) {
      if (!args[0]) return { stderr: 'groupadd: missing group name\n', exitCode: 1 }
      ctx.users.groupadd(args[0], { actor: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    passwd(args, ctx) {
      const lock = args.includes('-l')
      const unlock = args.includes('-u')
      const username = args.find((a) => !a.startsWith('-')) || ctx.user.username
      ctx.users.passwd(username, { lock, unlock, actor: ctx.user })
      return { stdout: `passwd: password updated successfully\n`, exitCode: 0 }
    },

    ps(args, ctx) {
      const procs = ctx.processes.listProcesses()
      const showAll = args.some((a) => a.includes('a') || a.includes('e') || a.includes('f') || a.includes('u'))
      const filtered = showAll ? procs : procs.filter((p) => p.user === ctx.user.username)
      const header = 'USER       PID %CPU %MEM STAT START   COMMAND'
      const rows = filtered.map(
        (p) =>
          `${p.user.padEnd(10)} ${String(p.pid).padStart(4)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.state.padEnd(4)} ${p.startTime.padEnd(7)} ${p.command}${p.args.length ? ' ' + p.args.join(' ') : ''}`
      )
      return { stdout: [header, ...rows].join('\n') + '\n', exitCode: 0 }
    },

    top(args, ctx) {
      const summary = ctx.processes.getTopSummary()
      const procs = ctx.processes.listProcesses().slice(0, 12)
      const lines = [
        `top - ${new Date().toTimeString().slice(0, 8)} up 1 day,  4:12,  1 user,  load average: 0.24, 0.19, 0.15`,
        `Tasks: ${summary.total} total,   ${summary.running} running,  ${summary.sleeping} sleeping,   ${summary.stopped} stopped`,
        `%Cpu(s):  ${summary.cpuTotal.toFixed(1)} us,  1.2 sy,  0.0 ni, ${(98.8 - summary.cpuTotal).toFixed(1)} id`,
        `MiB Mem :   4096.0 total,   2140.5 free,   1120.2 used,    835.3 buff/cache`,
        '',
        '  PID USER      PR  NI  S  %CPU  %MEM COMMAND',
        ...procs.map(
          (p) =>
            `${String(p.pid).padStart(5)} ${p.user.padEnd(9)} ${String(20 + p.nice).padStart(2)} ${String(p.nice).padStart(3)}  ${p.state}  ${p.cpu.toFixed(1).padStart(4)}  ${p.mem.toFixed(1).padStart(4)} ${p.command}`
        ),
      ]
      return { stdout: lines.join('\n') + '\n', exitCode: 0 }
    },

    kill(args, ctx) {
      if (args.length === 0) return { stderr: 'kill: usage: kill [-s sigspec | -signum] pid ...\n', exitCode: 1 }
      let signal = 'TERM'
      const pids = []
      for (const a of args) {
        if (a.startsWith('-')) signal = a.slice(1)
        else pids.push(a)
      }
      if (pids.length === 0) return { stderr: 'kill: missing PID\n', exitCode: 1 }
      for (const pid of pids) {
        const res = ctx.processes.kill(pid, signal, ctx.user)
        if (res.proc.serviceUnit && res.action === 'terminated') {
          const unit = ctx.services.getUnit(res.proc.serviceUnit)
          if (unit) {
            unit.active = 'inactive'
            unit.subState = 'dead'
            unit.pid = null
          }
        }
      }
      return { stdout: '', exitCode: 0 }
    },

    pkill(args, ctx) {
      let signal = 'TERM'
      let pattern = null
      for (const a of args) {
        if (a.startsWith('-')) signal = a.slice(1)
        else pattern = a
      }
      if (!pattern) return { stderr: 'pkill: no pattern specified\n', exitCode: 1 }
      const killed = ctx.processes.pkill(pattern, signal, ctx.user)
      return { stdout: '', exitCode: killed.length > 0 ? 0 : 1 }
    },

    pgrep(args, ctx) {
      const pattern = args.find((a) => !a.startsWith('-'))
      if (!pattern) return { stderr: 'pgrep: no pattern specified\n', exitCode: 1 }
      const matches = ctx.processes.findByPattern(pattern)
      if (matches.length === 0) return { stdout: '', exitCode: 1 }
      return {
        stdout: matches.map((m) => (args.includes('-a') ? `${m.pid} ${m.command}` : String(m.pid))).join('\n') + '\n',
        exitCode: 0,
      }
    },

    renice(args, ctx) {
      if (args.length < 2) return { stderr: 'usage: renice <priority> [-p] <pid>\n', exitCode: 1 }
      const prio = Number(args[0])
      const pid = args[args.length - 1]
      ctx.processes.renice(pid, prio, ctx.user)
      return { stdout: `${pid} (process ID) old priority 0, new priority ${prio}\n`, exitCode: 0 }
    },

    uname(args) {
      if (args.includes('-a')) {
        return { stdout: 'Linux lq-server-01 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux\n', exitCode: 0 }
      }
      return { stdout: 'Linux\n', exitCode: 0 }
    },

    hostname(args, ctx) {
      return { stdout: ctx.vfs.readFile('/etc/hostname', { bypassPerms: true }), exitCode: 0 }
    },

    uptime() {
      return { stdout: ' 08:15:22 up 1 day,  4:12,  1 user,  load average: 0.24, 0.19, 0.15\n', exitCode: 0 }
    },

    date() {
      return { stdout: new Date().toUTCString() + '\n', exitCode: 0 }
    },

    free() {
      return {
        stdout: [
          '               total        used        free      shared  buff/cache   available',
          'Mem:           3.9Gi       1.1Gi       2.1Gi        12Mi       835Mi       2.7Gi',
          'Swap:          2.0Gi          0B       2.0Gi',
        ].join('\n') + '\n',
        exitCode: 0,
      }
    },

    df(args, ctx) {
      const stats = ctx.vfs.getDiskStats()
      const toMb = (b) => `${(b / (1024 * 1024)).toFixed(1)}M`
      return {
        stdout: [
          'Filesystem      Size  Used Avail Use% Mounted on',
          `/dev/vda1       ${toMb(stats.totalBytes).padEnd(5)} ${toMb(stats.usedBytes).padEnd(5)} ${toMb(stats.availBytes).padEnd(5)} ${String(stats.usedPct + '%').padEnd(4)} /`,
          'tmpfs           2.0G  1.2M  2.0G   1% /run',
        ].join('\n') + '\n',
        exitCode: 0,
      }
    },

    env(args, ctx) {
      return {
        stdout: Object.entries(ctx.env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n',
        exitCode: 0,
      }
    },

    export(args, ctx) {
      for (const a of args) {
        const idx = a.indexOf('=')
        if (idx > 0) {
          ctx.setEnv(a.slice(0, idx), a.slice(idx + 1))
        }
      }
      return { stdout: '', exitCode: 0 }
    },

    history(args, ctx) {
      return {
        stdout: ctx.history.map((cmd, i) => `${String(i + 1).padStart(5)}  ${cmd}`).join('\n') + (ctx.history.length ? '\n' : ''),
        exitCode: 0,
      }
    },

    clear() {
      return { stdout: '', clear: true, exitCode: 0 }
    },

    help() {
      return {
        stdout: [
          'Linux Quest Shell — Available Command Categories:',
          '  Files & Text   : pwd, cd, ls, cat, head, tail, touch, mkdir, rm, cp, mv, ln, find, grep, wc, sort, uniq, cut, awk, sed, tee, stat, tree',
          '  Users & Perms  : whoami, id, groups, su, sudo, chmod, chown, useradd, userdel, usermod, groupadd, passwd',
          '  Processes      : ps, top, kill, pkill, pgrep, renice, uptime, free, df',
          '  Services & Logs: systemctl, service, journalctl, tail /var/log/syslog, tail /var/log/auth.log',
          '  Packages       : apt, dpkg, which',
          '  Net & Security : ip, ss, netstat, ping, curl, dig, ufw, iptables, nmap, sha256sum, crontab, last, lastb',
          'Type `man <command>` for usage details.',
        ].join('\n') + '\n',
        exitCode: 0,
      }
    },

    man(args) {
      const topic = args[0]
      if (!topic) return { stderr: 'What manual page do you want?\n', exitCode: 1 }
      if (MAN_PAGES[topic]) return { stdout: `NAME\n  ${MAN_PAGES[topic]}\n`, exitCode: 0 }
      return { stderr: `No manual entry for ${topic}\n`, exitCode: 16 }
    },

    crontab(args, ctx) {
      const cronDir = '/etc/cron.d'
      if (args.includes('-l')) {
        const files = ctx.vfs.readdir(cronDir, { bypassPerms: true })
        if (files.length === 0) return { stdout: `no crontab for ${ctx.user.username}\n`, exitCode: 0 }
        let out = ''
        for (const f of files) {
          out += `# ${cronDir}/${f.name}\n` + ctx.vfs.readFile(`${cronDir}/${f.name}`, { bypassPerms: true })
        }
        return { stdout: out, exitCode: 0 }
      }
      if (args.includes('-r')) {
        const files = ctx.vfs.readdir(cronDir, { bypassPerms: true })
        for (const f of files) {
          ctx.vfs.rm(`${cronDir}/${f.name}`, { force: true, bypassPerms: true })
        }
        return { stdout: '', exitCode: 0 }
      }
      return { stderr: 'usage: crontab [-l | -r]\n', exitCode: 1 }
    },
  }
}
