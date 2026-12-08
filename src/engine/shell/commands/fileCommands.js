import { formatMode, normalizePath, resolvePath } from '../../vfs/VirtualFileSystem.js'

function parseFlags(args, valueFlags = []) {
  const flags = new Set()
  const values = {}
  const positional = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--') {
      positional.push(...args.slice(i + 1))
      break
    }
    if (arg.startsWith('--')) {
      const [k, v] = arg.slice(2).split('=')
      if (v !== undefined) values[k] = v
      else flags.add(k)
    } else if (arg.startsWith('-') && arg.length > 1) {
      const chars = arg.slice(1)
      if (valueFlags.includes(chars) && i + 1 < args.length) {
        values[chars] = args[++i]
      } else {
        for (let j = 0; j < chars.length; j++) {
          const ch = chars[j]
          if (valueFlags.includes(ch)) {
            const rest = chars.slice(j + 1)
            values[ch] = rest || (i + 1 < args.length ? args[++i] : '')
            break
          }
          flags.add(ch)
        }
      }
    } else {
      positional.push(arg)
    }
  }
  return { flags, values, positional }
}

function readTargetLines(ctx, target, stdin) {
  if (!target || target === '-') {
    return stdin ? stdin.split('\n') : []
  }
  const p = resolvePath(ctx.cwd, target, ctx.user.home)
  const content = ctx.vfs.readFile(p, { user: ctx.user })
  const lines = content.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

export function createFileCommands() {
  return {
    pwd(args, ctx) {
      return { stdout: ctx.cwd + '\n', exitCode: 0 }
    },

    cd(args, ctx) {
      const target = args[0] || '~'
      const dest = resolvePath(ctx.cwd, target, ctx.user.home)
      const stat = ctx.vfs.stat(dest)
      if (stat.type !== 'dir') {
        return { stderr: `bash: cd: ${target}: Not a directory\n`, exitCode: 1 }
      }
      if (!ctx.vfs.hasPermission(stat, ctx.user, 1)) {
        return { stderr: `bash: cd: ${target}: Permission denied\n`, exitCode: 1 }
      }
      ctx.setCwd(dest)
      return { stdout: '', exitCode: 0 }
    },

    ls(args, ctx) {
      const { flags, positional } = parseFlags(args)
      const targets = positional.length > 0 ? positional : ['.']
      const showAll = flags.has('a')
      const longFmt = flags.has('l')
      const human = flags.has('h')
      let out = ''

      for (let t = 0; t < targets.length; t++) {
        const target = targets[t]
        const p = resolvePath(ctx.cwd, target, ctx.user.home)
        const stat = ctx.vfs.stat(p, { followSymlinks: false })
        if (targets.length > 1) out += `${target}:\n`

        const items = stat.type === 'dir' ? ctx.vfs.readdir(p, { user: ctx.user }) : [stat]
        const filtered = showAll ? items : items.filter((i) => !i.name.startsWith('.'))

        if (longFmt) {
          if (stat.type === 'dir') out += `total ${filtered.length * 4}\n`
          for (const item of filtered) {
            const modeStr = formatMode(item.mode, item.type)
            const sizeVal = item.type === 'file' ? item.content.length : 4096
            const sizeStr = human && sizeVal >= 1024 ? `${(sizeVal / 1024).toFixed(1)}K` : String(sizeVal)
            const linkSuffix = item.type === 'symlink' ? ` -> ${item.target}` : ''
            out += `${modeStr} 1 ${item.owner.padEnd(8)} ${item.group.padEnd(8)} ${sizeStr.padStart(6)} Dec 08 08:00 ${item.name}${linkSuffix}\n`
          }
        } else {
          out += filtered.map((i) => (i.type === 'dir' ? `${i.name}/` : i.name)).join('  ') + (filtered.length ? '\n' : '')
        }
      }
      return { stdout: out, exitCode: 0 }
    },

    cat(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      const showNums = flags.has('n')
      let content = ''
      if (positional.length === 0) {
        content = stdin || ''
      } else {
        for (const f of positional) {
          const p = resolvePath(ctx.cwd, f, ctx.user.home)
          content += ctx.vfs.readFile(p, { user: ctx.user })
        }
      }
      if (showNums) {
        const lines = content.split('\n')
        if (lines[lines.length - 1] === '') lines.pop()
        content = lines.map((l, idx) => `${String(idx + 1).padStart(6)}  ${l}`).join('\n') + (lines.length ? '\n' : '')
      }
      return { stdout: content, exitCode: 0 }
    },

    head(args, ctx, stdin) {
      const { values, positional } = parseFlags(args, ['n'])
      const n = Number(values.n || 10)
      const lines = readTargetLines(ctx, positional[0], stdin)
      const slice = lines.slice(0, n)
      return { stdout: slice.join('\n') + (slice.length ? '\n' : ''), exitCode: 0 }
    },

    tail(args, ctx, stdin) {
      const { values, positional } = parseFlags(args, ['n'])
      const n = Number(values.n || 10)
      const lines = readTargetLines(ctx, positional[0], stdin)
      const slice = lines.slice(-n)
      return { stdout: slice.join('\n') + (slice.length ? '\n' : ''), exitCode: 0 }
    },

    touch(args, ctx) {
      if (args.length === 0) return { stderr: 'touch: missing file operand\n', exitCode: 1 }
      for (const f of args) {
        const p = resolvePath(ctx.cwd, f, ctx.user.home)
        ctx.vfs.touch(p, { user: ctx.user })
      }
      return { stdout: '', exitCode: 0 }
    },

    mkdir(args, ctx) {
      const { flags, positional } = parseFlags(args)
      if (positional.length === 0) return { stderr: 'mkdir: missing operand\n', exitCode: 1 }
      for (const dir of positional) {
        const p = resolvePath(ctx.cwd, dir, ctx.user.home)
        ctx.vfs.mkdir(p, { recursive: flags.has('p'), user: ctx.user })
      }
      return { stdout: '', exitCode: 0 }
    },

    rm(args, ctx) {
      const { flags, positional } = parseFlags(args)
      if (positional.length === 0) return { stderr: 'rm: missing operand\n', exitCode: 1 }
      const recursive = flags.has('r') || flags.has('R')
      const force = flags.has('f')
      for (const target of positional) {
        const p = resolvePath(ctx.cwd, target, ctx.user.home)
        ctx.vfs.rm(p, { recursive, force, user: ctx.user })
      }
      return { stdout: '', exitCode: 0 }
    },

    cp(args, ctx) {
      const { flags, positional } = parseFlags(args)
      if (positional.length < 2) return { stderr: 'cp: missing file operand\n', exitCode: 1 }
      const src = resolvePath(ctx.cwd, positional[0], ctx.user.home)
      const dest = resolvePath(ctx.cwd, positional[1], ctx.user.home)
      ctx.vfs.cp(src, dest, { recursive: flags.has('r') || flags.has('R'), user: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    mv(args, ctx) {
      if (args.length < 2) return { stderr: 'mv: missing file operand\n', exitCode: 1 }
      const src = resolvePath(ctx.cwd, args[0], ctx.user.home)
      const dest = resolvePath(ctx.cwd, args[1], ctx.user.home)
      ctx.vfs.mv(src, dest, { user: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    ln(args, ctx) {
      const { flags, positional } = parseFlags(args)
      if (!flags.has('s')) return { stderr: 'ln: only symbolic links (-s) are supported\n', exitCode: 1 }
      if (positional.length < 2) return { stderr: 'ln: missing file operand\n', exitCode: 1 }
      const linkPath = resolvePath(ctx.cwd, positional[1], ctx.user.home)
      ctx.vfs.symlink(positional[0], linkPath, { user: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    find(args, ctx) {
      let start = '.'
      let namePattern = null
      let typeFilter = null
      let permFilter = null

      let i = 0
      if (args[0] && !args[0].startsWith('-')) {
        start = args[0]
        i = 1
      }
      for (; i < args.length; i++) {
        if (args[i] === '-name' && args[i + 1]) {
          const glob = args[++i].replace(/\./g, '\\.').replace(/\*/g, '.*').replace(/\?/g, '.')
          namePattern = new RegExp(`^${glob}$`)
        } else if (args[i] === '-type' && args[i + 1]) {
          typeFilter = args[++i]
        } else if (args[i] === '-perm' && args[i + 1]) {
          permFilter = args[++i]
        }
      }

      const startNorm = resolvePath(ctx.cwd, start, ctx.user.home)
      const matches = ctx.vfs.find(startNorm, (node, p) => {
        if (namePattern && !namePattern.test(node.name)) return false
        if (typeFilter === 'f' && node.type !== 'file') return false
        if (typeFilter === 'd' && node.type !== 'dir') return false
        if (typeFilter === 'l' && node.type !== 'symlink') return false
        if (permFilter) {
          const clean = permFilter.replace(/^[/-]/, '')
          const wanted = parseInt(clean, 8)
          if (permFilter.startsWith('/')) {
            if ((node.mode & wanted) === 0) return false
          } else if (node.mode !== wanted) {
            return false
          }
        }
        return p.length > 0
      })
      return { stdout: matches.map((m) => m.path).join('\n') + (matches.length ? '\n' : ''), exitCode: 0 }
    },

    grep(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      const ignoreCase = flags.has('i')
      const lineNums = flags.has('n')
      const invert = flags.has('v')
      const countOnly = flags.has('c')
      const recursive = flags.has('r') || flags.has('R')

      if (positional.length === 0) {
        return { stderr: 'Usage: grep [OPTION]... PATTERNS [FILE]...\n', exitCode: 2 }
      }
      const pattern = positional[0]
      const regex = new RegExp(pattern, ignoreCase ? 'i' : '')
      const files = positional.slice(1)
      let out = ''
      let matchedAny = false

      const searchLines = (lines, prefix = '') => {
        let count = 0
        lines.forEach((line, idx) => {
          const isMatch = regex.test(line)
          if ((isMatch && !invert) || (!isMatch && invert)) {
            matchedAny = true
            count++
            if (!countOnly) {
              out += `${prefix}${lineNums ? `${idx + 1}:` : ''}${line}\n`
            }
          }
        })
        if (countOnly) out += `${prefix}${count}\n`
      }

      if (files.length === 0) {
        const lines = (stdin || '').split('\n')
        if (lines[lines.length - 1] === '') lines.pop()
        searchLines(lines)
      } else {
        for (const f of files) {
          const p = resolvePath(ctx.cwd, f, ctx.user.home)
          const st = ctx.vfs.stat(p)
          if (st.type === 'dir') {
            if (!recursive) {
              out += `grep: ${f}: Is a directory\n`
              continue
            }
            const found = ctx.vfs.find(p, (n) => n.type === 'file')
            for (const item of found) {
              const lines = ctx.vfs.readFile(item.path, { user: ctx.user }).split('\n')
              if (lines[lines.length - 1] === '') lines.pop()
              searchLines(lines, `${item.path}:`)
            }
          } else {
            const lines = ctx.vfs.readFile(p, { user: ctx.user }).split('\n')
            if (lines[lines.length - 1] === '') lines.pop()
            searchLines(lines, files.length > 1 ? `${f}:` : '')
          }
        }
      }

      return { stdout: out, exitCode: matchedAny ? 0 : 1 }
    },

    wc(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      const countL = flags.has('l')
      const countW = flags.has('w')
      const countC = flags.has('c')
      const showAll = !countL && !countW && !countC

      let text = stdin || ''
      let label = ''
      if (positional[0]) {
        const p = resolvePath(ctx.cwd, positional[0], ctx.user.home)
        text = ctx.vfs.readFile(p, { user: ctx.user })
        label = ` ${positional[0]}`
      }
      const lines = text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0
      const words = text.trim() ? text.trim().split(/\s+/).length : 0
      const bytes = text.length

      const parts = []
      if (showAll || countL) parts.push(String(lines))
      if (showAll || countW) parts.push(String(words))
      if (showAll || countC) parts.push(String(bytes))
      return { stdout: `  ${parts.join('  ')}${label}\n`, exitCode: 0 }
    },

    sort(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      const lines = readTargetLines(ctx, positional[0], stdin)
      lines.sort((a, b) => (flags.has('n') ? Number(a) - Number(b) : a.localeCompare(b)))
      if (flags.has('r')) lines.reverse()
      if (flags.has('u')) {
        const uniq = [...new Set(lines)]
        return { stdout: uniq.join('\n') + (uniq.length ? '\n' : ''), exitCode: 0 }
      }
      return { stdout: lines.join('\n') + (lines.length ? '\n' : ''), exitCode: 0 }
    },

    uniq(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      const lines = readTargetLines(ctx, positional[0], stdin)
      const out = []
      for (let i = 0; i < lines.length; i++) {
        let count = 1
        while (i + 1 < lines.length && lines[i + 1] === lines[i]) {
          count++
          i++
        }
        out.push(flags.has('c') ? `${String(count).padStart(4)} ${lines[i]}` : lines[i])
      }
      return { stdout: out.join('\n') + (out.length ? '\n' : ''), exitCode: 0 }
    },

    cut(args, ctx, stdin) {
      const { values, positional } = parseFlags(args, ['d', 'f'])
      const delim = values.d || '\t'
      const fieldIdx = Number(values.f || 1) - 1
      const lines = readTargetLines(ctx, positional[0], stdin)
      const out = lines.map((l) => (l.split(delim)[fieldIdx] ?? ''))
      return { stdout: out.join('\n') + (out.length ? '\n' : ''), exitCode: 0 }
    },

    awk(args, ctx, stdin) {
      const prog = args[0] || '{print $0}'
      const lines = readTargetLines(ctx, args[1], stdin)
      const match = prog.match(/\{print\s+\$(\d+)\}/)
      if (!match) return { stdout: lines.join('\n') + (lines.length ? '\n' : ''), exitCode: 0 }
      const col = Number(match[1])
      const out = lines.map((l) => (col === 0 ? l : l.trim().split(/\s+/)[col - 1] || ''))
      return { stdout: out.join('\n') + (out.length ? '\n' : ''), exitCode: 0 }
    },

    sed(args, ctx, stdin) {
      const expr = args[0] || ''
      const lines = readTargetLines(ctx, args[1], stdin)
      const m = expr.match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/)
      if (!m) return { stdout: lines.join('\n') + (lines.length ? '\n' : ''), exitCode: 0 }
      const regex = new RegExp(m[2], m[4])
      const out = lines.map((l) => l.replace(regex, m[3]))
      return { stdout: out.join('\n') + (out.length ? '\n' : ''), exitCode: 0 }
    },

    echo(args) {
      return { stdout: args.join(' ') + '\n', exitCode: 0 }
    },

    tee(args, ctx, stdin) {
      const { flags, positional } = parseFlags(args)
      for (const f of positional) {
        const p = resolvePath(ctx.cwd, f, ctx.user.home)
        ctx.vfs.writeFile(p, stdin || '', { append: flags.has('a'), user: ctx.user })
      }
      return { stdout: stdin || '', exitCode: 0 }
    },

    stat(args, ctx) {
      if (!args[0]) return { stderr: 'stat: missing operand\n', exitCode: 1 }
      const p = resolvePath(ctx.cwd, args[0], ctx.user.home)
      const st = ctx.vfs.stat(p, { followSymlinks: false })
      const oct = '0' + st.mode.toString(8)
      const out = [
        `  File: ${st.path}`,
        `  Size: ${st.size}\t\tBlocks: 8\t\tIO Block: 4096\t${st.type}`,
        `Inode: ${st.inode}\tLinks: 1`,
        `Access: (${oct}/${formatMode(st.mode, st.type)})  Uid: (${st.owner})   Gid: (${st.group})`,
      ].join('\n') + '\n'
      return { stdout: out, exitCode: 0 }
    },

    tree(args, ctx) {
      const start = resolvePath(ctx.cwd, args[0] || '.', ctx.user.home)
      const lines = [start]
      const walk = (dirPath, prefix) => {
        const children = ctx.vfs.readdir(dirPath, { user: ctx.user })
        children.forEach((child, idx) => {
          const isLast = idx === children.length - 1
          lines.push(`${prefix}${isLast ? '└── ' : '├── '}${child.name}`)
          if (child.type === 'dir') {
            walk(normalizePath(`${dirPath}/${child.name}`), prefix + (isLast ? '    ' : '│   '))
          }
        })
      }
      walk(start, '')
      return { stdout: lines.join('\n') + '\n', exitCode: 0 }
    },

    which(args, ctx) {
      if (!args[0]) return { stdout: '', exitCode: 1 }
      const bins = [`/usr/bin/${args[0]}`, `/bin/${args[0]}`, `/usr/sbin/${args[0]}`, `/sbin/${args[0]}`]
      for (const b of bins) {
        if (ctx.vfs.exists(b)) return { stdout: b + '\n', exitCode: 0 }
      }
      if (ctx.hasCommand(args[0])) return { stdout: `/usr/bin/${args[0]}\n`, exitCode: 0 }
      return { stdout: '', exitCode: 1 }
    },

    sha256sum(args, ctx) {
      if (!args[0]) return { stderr: 'sha256sum: missing file operand\n', exitCode: 1 }
      const p = resolvePath(ctx.cwd, args[0], ctx.user.home)
      const content = ctx.vfs.readFile(p, { user: ctx.user })
      // Deterministic lightweight hash for simulator verification
      let h1 = 0x811c9dc5
      let h2 = 0x9e3779b9
      for (let i = 0; i < content.length; i++) {
        h1 = Math.imul(h1 ^ content.charCodeAt(i), 0x01000193) >>> 0
        h2 = Math.imul(h2 ^ content.charCodeAt(i), 0x85ebca6b) >>> 0
      }
      const hex = (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).repeat(4)
      return { stdout: `${hex}  ${args[0]}\n`, exitCode: 0 }
    },

    fallocate(args, ctx) {
      const { values, positional } = parseFlags(args, ['l'])
      const sizeSpec = values.l || '1M'
      const target = positional[0]
      if (!target) return { stderr: 'fallocate: missing file operand\n', exitCode: 1 }
      const match = sizeSpec.match(/^(\d+)([KMG]?)$/i)
      if (!match) return { stderr: `fallocate: invalid length '${sizeSpec}'\n`, exitCode: 1 }
      const mult = match[2].toUpperCase() === 'G' ? 1024 * 1024 * 1024 : match[2].toUpperCase() === 'M' ? 1024 * 1024 : match[2].toUpperCase() === 'K' ? 1024 : 1
      const bytes = Number(match[1]) * mult
      const p = resolvePath(ctx.cwd, target, ctx.user.home)
      const stats = ctx.vfs.getDiskStats()
      if (bytes > stats.availBytes) {
        return { stderr: `fallocate: ${target}: fallocate failed: No space left on device\n`, exitCode: 1 }
      }
      ctx.vfs.writeFile(p, '0'.repeat(bytes), { user: ctx.user })
      return { stdout: '', exitCode: 0 }
    },

    dd(args, ctx) {
      const kv = {}
      for (const a of args) {
        const idx = a.indexOf('=')
        if (idx > 0) kv[a.slice(0, idx)] = a.slice(idx + 1)
      }
      if (!kv.of) return { stderr: 'dd: missing output file (of=)\n', exitCode: 1 }
      const bsRaw = kv.bs || '512'
      const count = Number(kv.count || 1)
      const mult = bsRaw.toUpperCase().endsWith('M') ? 1024 * 1024 : bsRaw.toUpperCase().endsWith('K') ? 1024 : 1
      const bsNum = parseInt(bsRaw, 10) || 512
      const bytes = bsNum * mult * count
      const p = resolvePath(ctx.cwd, kv.of, ctx.user.home)
      const stats = ctx.vfs.getDiskStats()
      if (bytes > stats.availBytes) {
        return { stderr: `dd: error writing '${kv.of}': No space left on device\n`, exitCode: 1 }
      }
      ctx.vfs.writeFile(p, '0'.repeat(bytes), { user: ctx.user })
      return { stdout: `${count}+0 records in\n${count}+0 records out\n${bytes} bytes copied\n`, exitCode: 0 }
    },
  }
}
