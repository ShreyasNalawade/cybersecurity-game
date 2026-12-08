import { parseCommandLine } from '../parser/CommandParser.js'
import { resolvePath } from '../vfs/VirtualFileSystem.js'
import { createFileCommands } from './commands/fileCommands.js'
import { createSystemCommands } from './commands/systemCommands.js'
import { createInfraCommands } from './commands/infraCommands.js'

export class ShellEngine {
  constructor({ vfs, users, processes, services, packages, network, logging }) {
    this.vfs = vfs
    this.users = users
    this.processes = processes
    this.services = services
    this.packages = packages
    this.network = network
    this.logging = logging

    const currentUser = this.users.getCurrentUser()
    const hostname = this.vfs.exists('/etc/hostname')
      ? this.vfs.readFile('/etc/hostname', { bypassPerms: true }).trim()
      : 'lq-server-01'
    this.cwd = currentUser.home
    this.lastExitCode = 0
    this.history = []
    this.env = {
      USER: currentUser.username,
      HOME: currentUser.home,
      PWD: this.cwd,
      HOSTNAME: hostname,
      SHELL: '/bin/bash',
      PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      TERM: 'xterm-256color',
    }

    this.commands = {
      ...createFileCommands(),
      ...createSystemCommands(),
      ...createInfraCommands(),
    }
  }

  _buildContext(overrideUser = null) {
    const activeUser = overrideUser || this.users.getCurrentUser()
    return {
      vfs: this.vfs,
      users: this.users,
      processes: this.processes,
      services: this.services,
      packages: this.packages,
      network: this.network,
      logging: this.logging,
      user: activeUser,
      cwd: this.cwd,
      env: this.env,
      history: this.history,
      setCwd: (newCwd) => {
        this.cwd = newCwd
        this.env.PWD = newCwd
      },
      setEnv: (k, v) => {
        this.env[k] = v
      },
      hasCommand: (name) => Boolean(this.commands[name]),
      runAsRoot: async (args, stdin = '') => {
        const rootUser = this.users.getUser('root')
        return this._executeSimple({ args, redirects: [] }, stdin, rootUser)
      },
    }
  }

  async execute(input) {
    const trimmed = input.trim()
    if (!trimmed) {
      return { stdout: '', stderr: '', exitCode: 0, clear: false }
    }
    this.history.push(trimmed)

    let statements
    try {
      statements = parseCommandLine(trimmed, this.env, this.lastExitCode)
    } catch (err) {
      this.lastExitCode = 2
      return { stdout: '', stderr: err.message + '\n', exitCode: 2, clear: false }
    }

    let totalStdout = ''
    let totalStderr = ''
    let clearFlag = false

    for (const stmt of statements) {
      for (let i = 0; i < stmt.entries.length; i++) {
        const entry = stmt.entries[i]
        if (entry.op === '&&' && this.lastExitCode !== 0) continue
        if (entry.op === '||' && this.lastExitCode === 0) continue

        const res = await this._executePipeline(entry.pipeline)
        totalStdout += res.stdout
        totalStderr += res.stderr
        if (res.clear) clearFlag = true
        this.lastExitCode = res.exitCode
      }
    }

    return {
      stdout: totalStdout,
      stderr: totalStderr,
      exitCode: this.lastExitCode,
      clear: clearFlag,
    }
  }

  async _executePipeline(commands) {
    let stdin = ''
    let lastRes = { stdout: '', stderr: '', exitCode: 0, clear: false }
    let allStderr = ''

    for (const cmd of commands) {
      lastRes = await this._executeSimple(cmd, stdin)
      if (lastRes.stderr) allStderr += lastRes.stderr
      stdin = lastRes.stdout
    }

    return {
      stdout: lastRes.stdout,
      stderr: allStderr,
      exitCode: lastRes.exitCode,
      clear: Boolean(lastRes.clear),
    }
  }

  async _executeSimple(cmd, stdin = '', overrideUser = null) {
    const { args, redirects } = cmd
    if (!args || args.length === 0) {
      return { stdout: '', stderr: '', exitCode: 0 }
    }

    // Handle inline VAR=val assignment
    if (args.length === 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(args[0])) {
      const idx = args[0].indexOf('=')
      this.env[args[0].slice(0, idx)] = args[0].slice(idx + 1)
      return { stdout: '', stderr: '', exitCode: 0 }
    }

    const [cmdName, ...cmdArgs] = args
    const handler = this.commands[cmdName]
    if (!handler) {
      return {
        stdout: '',
        stderr: `bash: ${cmdName}: command not found\n`,
        exitCode: 127,
      }
    }

    const ctx = this._buildContext(overrideUser)
    let inputStdin = stdin

    // Handle '<' input redirection
    for (const redir of redirects) {
      if (redir.op === '<') {
        try {
          const p = resolvePath(ctx.cwd, redir.target, ctx.user.home)
          inputStdin = this.vfs.readFile(p, { user: ctx.user })
        } catch (err) {
          return { stdout: '', stderr: `bash: ${err.message}\n`, exitCode: 1 }
        }
      }
    }

    let result
    try {
      result = await handler.call(this.commands, cmdArgs, ctx, inputStdin)
    } catch (err) {
      return {
        stdout: '',
        stderr: `${cmdName}: ${err.message}\n`,
        exitCode: 1,
      }
    }

    let stdout = result.stdout || ''
    let stderr = result.stderr || ''
    let exitCode = result.exitCode ?? 0

    // Handle '>', '>>', '2>' output redirections
    for (const redir of redirects) {
      if (redir.op === '>' || redir.op === '>>') {
        try {
          const p = resolvePath(ctx.cwd, redir.target, ctx.user.home)
          this.vfs.writeFile(p, stdout, { append: redir.op === '>>', user: ctx.user })
          stdout = ''
        } catch (err) {
          stderr += `bash: ${err.message}\n`
          exitCode = 1
        }
      } else if (redir.op === '2>') {
        try {
          const p = resolvePath(ctx.cwd, redir.target, ctx.user.home)
          this.vfs.writeFile(p, stderr, { append: false, user: ctx.user })
          stderr = ''
        } catch (err) {
          stderr += `bash: ${err.message}\n`
          exitCode = 1
        }
      }
    }

    return {
      stdout,
      stderr,
      exitCode,
      clear: Boolean(result.clear),
    }
  }

  getPrompt() {
    const user = this.users.getCurrentUser()
    const hostname = this.vfs.exists('/etc/hostname')
      ? this.vfs.readFile('/etc/hostname', { bypassPerms: true }).trim()
      : this.env.HOSTNAME || 'lq-server-01'
    const displayCwd = this.cwd.startsWith(user.home)
      ? '~' + this.cwd.slice(user.home.length)
      : this.cwd
    const symbol = user.uid === 0 ? '#' : '$'
    return `${user.username}@${hostname}:${displayCwd || '/'}${symbol} `
  }

  serialize() {
    return JSON.parse(
      JSON.stringify({
        cwd: this.cwd,
        lastExitCode: this.lastExitCode,
        history: this.history,
        env: this.env,
      })
    )
  }

  deserialize(data) {
    this.cwd = data.cwd || '/home/analyst'
    this.lastExitCode = data.lastExitCode || 0
    this.history = [...(data.history || [])]
    this.env = { ...(data.env || {}) }
  }
}
