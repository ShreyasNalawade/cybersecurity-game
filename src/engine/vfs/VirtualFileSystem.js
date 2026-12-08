/**
 * VirtualFileSystem — In-memory POSIX-like filesystem with permissions, ownership,
 * symlinks, path resolution, and full JSON serialization for IndexedDB snapshots.
 */

export function formatMode(mode, type = 'file') {
  const typeChar = type === 'dir' ? 'd' : type === 'symlink' ? 'l' : '-'
  const perms = [
    (mode & 0o400) ? 'r' : '-',
    (mode & 0o200) ? 'w' : '-',
    (mode & 0o4000) ? ((mode & 0o100) ? 's' : 'S') : ((mode & 0o100) ? 'x' : '-'),
    (mode & 0o040) ? 'r' : '-',
    (mode & 0o020) ? 'w' : '-',
    (mode & 0o2000) ? ((mode & 0o010) ? 's' : 'S') : ((mode & 0o010) ? 'x' : '-'),
    (mode & 0o004) ? 'r' : '-',
    (mode & 0o002) ? 'w' : '-',
    (mode & 0o001) ? 'x' : '-',
  ]
  return typeChar + perms.join('')
}

export function normalizePath(path) {
  if (!path) return '/'
  const parts = path.split('/').filter(Boolean)
  const stack = []
  for (const part of parts) {
    if (part === '.') continue
    if (part === '..') {
      if (stack.length > 0) stack.pop()
    } else {
      stack.push(part)
    }
  }
  return '/' + stack.join('/')
}

export function resolvePath(cwd, target, homeDir = '/home/analyst') {
  if (!target || target === '~') return normalizePath(homeDir)
  if (target.startsWith('~/')) {
    return normalizePath(`${homeDir}/${target.slice(2)}`)
  }
  if (target.startsWith('/')) {
    return normalizePath(target)
  }
  return normalizePath(`${cwd}/${target}`)
}

export function dirname(path) {
  const norm = normalizePath(path)
  if (norm === '/') return '/'
  const idx = norm.lastIndexOf('/')
  return idx <= 0 ? '/' : norm.slice(0, idx)
}

export function basename(path) {
  const norm = normalizePath(path)
  if (norm === '/') return '/'
  const idx = norm.lastIndexOf('/')
  return norm.slice(idx + 1)
}

export class VFSError extends Error {
  constructor(code, message, path = '') {
    super(message)
    this.name = 'VFSError'
    this.code = code
    this.path = path
  }
}

export class VirtualFileSystem {
  constructor(initialTree = null) {
    this.nextInode = 100
    this.diskCapacityBytes = 40 * 1024 * 1024 // 40 MB simulated quota
    this.baseUsedBytes = 6.4 * 1024 * 1024
    if (initialTree) {
      this.deserialize(initialTree)
    } else {
      this.root = this._createDir('', 'root', 'root', 0o755)
      this._seedBaseFilesystem()
    }
  }

  getDiskStats() {
    let fileBytes = 0
    const walk = (node) => {
      if (node.type === 'file') {
        fileBytes += node.content.length
      } else if (node.type === 'dir') {
        for (const child of Object.values(node.children)) walk(child)
      }
    }
    walk(this.root)
    const usedBytes = Math.min(this.diskCapacityBytes, this.baseUsedBytes + fileBytes)
    const availBytes = Math.max(0, this.diskCapacityBytes - usedBytes)
    const usedPct = Math.round((usedBytes / this.diskCapacityBytes) * 100)
    return {
      totalBytes: this.diskCapacityBytes,
      usedBytes,
      availBytes,
      usedPct,
      isFull: availBytes <= 0,
    }
  }

  _createDir(name, owner = 'root', group = 'root', mode = 0o755) {
    return {
      inode: this.nextInode++,
      type: 'dir',
      name,
      owner,
      group,
      mode,
      mtime: Date.now(),
      children: {},
    }
  }

  _createFile(name, content = '', owner = 'root', group = 'root', mode = 0o644) {
    return {
      inode: this.nextInode++,
      type: 'file',
      name,
      owner,
      group,
      mode,
      content: String(content),
      mtime: Date.now(),
    }
  }

  _createSymlink(name, target, owner = 'root', group = 'root') {
    return {
      inode: this.nextInode++,
      type: 'symlink',
      name,
      owner,
      group,
      mode: 0o777,
      target,
      mtime: Date.now(),
    }
  }

  _seedBaseFilesystem() {
    const dirs = [
      ['/bin', 0o755, 'root', 'root'],
      ['/boot', 0o755, 'root', 'root'],
      ['/dev', 0o755, 'root', 'root'],
      ['/etc', 0o755, 'root', 'root'],
      ['/etc/nginx', 0o755, 'root', 'root'],
      ['/etc/nginx/sites-available', 0o755, 'root', 'root'],
      ['/etc/nginx/sites-enabled', 0o755, 'root', 'root'],
      ['/etc/ssh', 0o755, 'root', 'root'],
      ['/etc/systemd', 0o755, 'root', 'root'],
      ['/etc/systemd/system', 0o755, 'root', 'root'],
      ['/etc/ufw', 0o755, 'root', 'root'],
      ['/etc/cron.d', 0o755, 'root', 'root'],
      ['/home', 0o755, 'root', 'root'],
      ['/home/analyst', 0o750, 'analyst', 'analyst'],
      ['/home/analyst/documents', 0o755, 'analyst', 'analyst'],
      ['/home/analyst/scripts', 0o755, 'analyst', 'analyst'],
      ['/opt', 0o755, 'root', 'root'],
      ['/proc', 0o555, 'root', 'root'],
      ['/root', 0o700, 'root', 'root'],
      ['/run', 0o755, 'root', 'root'],
      ['/sbin', 0o755, 'root', 'root'],
      ['/srv', 0o755, 'root', 'root'],
      ['/tmp', 0o1777, 'root', 'root'],
      ['/usr', 0o755, 'root', 'root'],
      ['/usr/bin', 0o755, 'root', 'root'],
      ['/usr/sbin', 0o755, 'root', 'root'],
      ['/usr/local', 0o755, 'root', 'root'],
      ['/usr/local/bin', 0o755, 'root', 'root'],
      ['/var', 0o755, 'root', 'root'],
      ['/var/log', 0o755, 'root', 'adm'],
      ['/var/log/nginx', 0o755, 'www-data', 'adm'],
      ['/var/www', 0o755, 'root', 'root'],
      ['/var/www/html', 0o755, 'www-data', 'www-data'],
    ]
    for (const [p, mode, owner, group] of dirs) {
      this.mkdir(p, { recursive: true, mode, owner, group, bypassPerms: true })
    }

    this.writeFile(
      '/etc/hostname',
      'lq-server-01\n',
      { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
    )
    this.writeFile(
      '/etc/hosts',
      '127.0.0.1\tlocalhost\n127.0.1.1\tlq-server-01\n10.10.20.10\tweb-01.internal\n10.10.20.20\tdb-01.internal\n',
      { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
    )
    this.writeFile(
      '/etc/os-release',
      'PRETTY_NAME="Ubuntu 24.04.1 LTS (Linux Quest Edition)"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\n',
      { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
    )
    this.writeFile(
      '/var/www/html/index.html',
      '<!DOCTYPE html><html><head><title>Linux Quest App</title></head><body><h1>Production Web Server Online</h1></body></html>\n',
      { owner: 'www-data', group: 'www-data', mode: 0o644, bypassPerms: true }
    )
    this.writeFile(
      '/home/analyst/README.txt',
      'Welcome to Linux Quest!\nUse `ls`, `cd`, `cat`, `pwd`, and `help` to explore your environment.\n',
      { owner: 'analyst', group: 'analyst', mode: 0o644, bypassPerms: true }
    )
  }

  _getNodeRaw(path, followSymlinks = true, depth = 0) {
    if (depth > 16) {
      throw new VFSError('ELOOP', `Too many levels of symbolic links: '${path}'`, path)
    }
    const norm = normalizePath(path)
    if (norm === '/') return { node: this.root, resolvedPath: '/' }

    const parts = norm.split('/').filter(Boolean)
    let current = this.root
    let builtPath = ''

    for (let i = 0; i < parts.length; i++) {
      if (current.type !== 'dir') {
        throw new VFSError('ENOTDIR', `Not a directory: '${builtPath || '/'}'`, norm)
      }
      const part = parts[i]
      const next = current.children[part]
      if (!next) {
        return { node: null, resolvedPath: norm }
      }
      builtPath += '/' + part
      if (next.type === 'symlink' && (followSymlinks || i < parts.length - 1)) {
        const target = next.target.startsWith('/')
          ? next.target
          : normalizePath(`${dirname(builtPath)}/${next.target}`)
        const rest = parts.slice(i + 1).join('/')
        const nextPath = rest ? `${target}/${rest}` : target
        return this._getNodeRaw(nextPath, followSymlinks, depth + 1)
      }
      current = next
    }
    return { node: current, resolvedPath: builtPath || '/' }
  }

  hasPermission(node, user, permBit) {
    if (!user || user.uid === 0 || user.username === 'root') {
      if (permBit === 1) {
        return (node.mode & 0o111) !== 0 || node.type === 'dir'
      }
      return true
    }
    if (node.owner === user.username) {
      return ((node.mode >> 6) & permBit) === permBit
    }
    const userGroups = user.groups || [user.username]
    if (userGroups.includes(node.group)) {
      return ((node.mode >> 3) & permBit) === permBit
    }
    return (node.mode & permBit) === permBit
  }

  _checkTraverse(path, user, bypassPerms = false) {
    if (bypassPerms || !user || user.uid === 0 || user.username === 'root') return
    const norm = normalizePath(path)
    if (norm === '/') return
    const parts = norm.split('/').filter(Boolean)
    let current = this.root
    let built = ''
    for (let i = 0; i < parts.length - 1; i++) {
      built += '/' + parts[i]
      current = current.children[parts[i]]
      if (!current) return
      if (current.type === 'symlink') {
        const res = this._getNodeRaw(built, true)
        current = res.node
      }
      if (current && current.type === 'dir' && !this.hasPermission(current, user, 1)) {
        throw new VFSError('EACCES', `Permission denied: '${built}'`, built)
      }
    }
  }

  exists(path) {
    try {
      const { node } = this._getNodeRaw(path, true)
      return node !== null
    } catch {
      return false
    }
  }

  stat(path, { followSymlinks = true } = {}) {
    const { node, resolvedPath } = this._getNodeRaw(path, followSymlinks)
    if (!node) {
      throw new VFSError('ENOENT', `No such file or directory: '${path}'`, path)
    }
    return {
      ...node,
      path: resolvedPath,
      size: node.type === 'file' ? node.content.length : node.type === 'dir' ? Object.keys(node.children).length * 40 + 4096 : node.target.length,
    }
  }

  readdir(path, { user = null, bypassPerms = false } = {}) {
    this._checkTraverse(path, user, bypassPerms)
    const { node } = this._getNodeRaw(path, true)
    if (!node) {
      throw new VFSError('ENOENT', `cannot access '${path}': No such file or directory`, path)
    }
    if (node.type !== 'dir') {
      return [node]
    }
    if (!bypassPerms && !this.hasPermission(node, user, 4)) {
      throw new VFSError('EACCES', `cannot open directory '${path}': Permission denied`, path)
    }
    return Object.values(node.children).sort((a, b) => a.name.localeCompare(b.name))
  }

  readFile(path, { user = null, bypassPerms = false } = {}) {
    this._checkTraverse(path, user, bypassPerms)
    const { node } = this._getNodeRaw(path, true)
    if (!node) {
      throw new VFSError('ENOENT', `${path}: No such file or directory`, path)
    }
    if (node.type === 'dir') {
      throw new VFSError('EISDIR', `${path}: Is a directory`, path)
    }
    if (!bypassPerms && !this.hasPermission(node, user, 4)) {
      throw new VFSError('EACCES', `${path}: Permission denied`, path)
    }
    return node.content
  }

  writeFile(path, content, { user = null, owner, group, mode = 0o644, append = false, bypassPerms = false } = {}) {
    const norm = normalizePath(path)
    const parentPath = dirname(norm)
    const fileName = basename(norm)
    if (!fileName || fileName === '/') {
      throw new VFSError('EISDIR', `${path}: Is a directory`, path)
    }

    this._checkTraverse(norm, user, bypassPerms)
    const { node: parent } = this._getNodeRaw(parentPath, true)
    if (!parent) {
      throw new VFSError('ENOENT', `${path}: No such file or directory`, path)
    }
    if (parent.type !== 'dir') {
      throw new VFSError('ENOTDIR', `${path}: Not a directory`, path)
    }

    const existing = parent.children[fileName]
    if (!bypassPerms) {
      const stats = this.getDiskStats()
      const deltaBytes = append ? String(content).length : String(content).length - (existing?.content?.length || 0)
      if (deltaBytes > 0 && stats.availBytes < deltaBytes) {
        throw new VFSError('ENOSPC', `write error: No space left on device`, path)
      }
    }

    if (existing) {
      let targetNode = existing
      if (existing.type === 'symlink') {
        const res = this._getNodeRaw(norm, true)
        targetNode = res.node
      }
      if (!targetNode) {
        throw new VFSError('ENOENT', `${path}: No such file or directory`, path)
      }
      if (targetNode.type === 'dir') {
        throw new VFSError('EISDIR', `${path}: Is a directory`, path)
      }
      if (!bypassPerms && !this.hasPermission(targetNode, user, 2)) {
        throw new VFSError('EACCES', `${path}: Permission denied`, path)
      }
      targetNode.content = append ? targetNode.content + String(content) : String(content)
      targetNode.mtime = Date.now()
      return targetNode
    }

    if (!bypassPerms && !this.hasPermission(parent, user, 2)) {
      throw new VFSError('EACCES', `${path}: Permission denied`, path)
    }
    const effectiveOwner = owner || user?.username || 'root'
    const effectiveGroup = group || user?.primaryGroup || effectiveOwner
    const fileNode = this._createFile(fileName, content, effectiveOwner, effectiveGroup, mode)
    parent.children[fileName] = fileNode
    parent.mtime = Date.now()
    return fileNode
  }

  touch(path, opts = {}) {
    if (this.exists(path)) {
      const { node } = this._getNodeRaw(path, true)
      if (!opts.bypassPerms && !this.hasPermission(node, opts.user, 2)) {
        throw new VFSError('EACCES', `cannot touch '${path}': Permission denied`, path)
      }
      node.mtime = Date.now()
      return node
    }
    return this.writeFile(path, '', opts)
  }

  mkdir(path, { recursive = false, mode = 0o755, owner, group, user = null, bypassPerms = false } = {}) {
    const norm = normalizePath(path)
    if (norm === '/') return this.root
    const parts = norm.split('/').filter(Boolean)
    let current = this.root
    let currentPath = ''

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      currentPath += '/' + part
      const isLast = i === parts.length - 1
      let next = current.children[part]

      if (!next) {
        if (!isLast && !recursive) {
          throw new VFSError('ENOENT', `cannot create directory '${path}': No such file or directory`, path)
        }
        if (!bypassPerms && !this.hasPermission(current, user, 2)) {
          throw new VFSError('EACCES', `cannot create directory '${path}': Permission denied`, path)
        }
        const effectiveOwner = owner || user?.username || 'root'
        const effectiveGroup = group || user?.primaryGroup || effectiveOwner
        next = this._createDir(part, effectiveOwner, effectiveGroup, mode)
        current.children[part] = next
        current.mtime = Date.now()
      } else {
        if (next.type === 'symlink') {
          next = this._getNodeRaw(currentPath, true).node
        }
        if (isLast && !recursive) {
          throw new VFSError('EEXIST', `cannot create directory '${path}': File exists`, path)
        }
        if (next.type !== 'dir') {
          throw new VFSError('ENOTDIR', `cannot create directory '${path}': File exists`, path)
        }
        if (!bypassPerms && !this.hasPermission(next, user, 1)) {
          throw new VFSError('EACCES', `cannot create directory '${path}': Permission denied`, path)
        }
      }
      current = next
    }
    return current
  }

  rm(path, { recursive = false, force = false, user = null, bypassPerms = false } = {}) {
    const norm = normalizePath(path)
    if (norm === '/') {
      throw new VFSError('EPERM', `it is dangerous to operate recursively on '/'`, path)
    }
    const parentPath = dirname(norm)
    const name = basename(norm)
    this._checkTraverse(norm, user, bypassPerms)

    const { node: parent } = this._getNodeRaw(parentPath, true)
    if (!parent || !parent.children[name]) {
      if (force) return false
      throw new VFSError('ENOENT', `cannot remove '${path}': No such file or directory`, path)
    }

    const target = parent.children[name]
    if (target.type === 'dir' && !recursive) {
      throw new VFSError('EISDIR', `cannot remove '${path}': Is a directory`, path)
    }
    if (!bypassPerms && !this.hasPermission(parent, user, 2)) {
      throw new VFSError('EACCES', `cannot remove '${path}': Permission denied`, path)
    }
    if (!bypassPerms && (parent.mode & 0o1000) && user && user.uid !== 0 && target.owner !== user.username) {
      throw new VFSError('EPERM', `cannot remove '${path}': Operation not permitted`, path)
    }

    delete parent.children[name]
    parent.mtime = Date.now()
    return true
  }

  cp(srcPath, destPath, { recursive = false, user = null, bypassPerms = false } = {}) {
    const srcStat = this.stat(srcPath)
    let resolvedDest = normalizePath(destPath)
    if (this.exists(resolvedDest)) {
      const destStat = this.stat(resolvedDest)
      if (destStat.type === 'dir') {
        resolvedDest = normalizePath(`${resolvedDest}/${basename(srcPath)}`)
      }
    }

    if (srcStat.type === 'dir') {
      if (!recursive) {
        throw new VFSError('EISDIR', `-r not specified; omitting directory '${srcPath}'`, srcPath)
      }
      this.mkdir(resolvedDest, { recursive: true, mode: srcStat.mode, user, bypassPerms })
      const children = this.readdir(srcPath, { user, bypassPerms })
      for (const child of children) {
        this.cp(
          `${normalizePath(srcPath)}/${child.name}`,
          `${resolvedDest}/${child.name}`,
          { recursive: true, user, bypassPerms }
        )
      }
      return
    }

    const content = this.readFile(srcPath, { user, bypassPerms })
    this.writeFile(resolvedDest, content, { user, mode: srcStat.mode, bypassPerms })
  }

  mv(srcPath, destPath, { user = null, bypassPerms = false } = {}) {
    const srcNorm = normalizePath(srcPath)
    const srcParentPath = dirname(srcNorm)
    const srcName = basename(srcNorm)

    const { node: srcParent } = this._getNodeRaw(srcParentPath, true)
    if (!srcParent || !srcParent.children[srcName]) {
      throw new VFSError('ENOENT', `cannot stat '${srcPath}': No such file or directory`, srcPath)
    }
    if (!bypassPerms && !this.hasPermission(srcParent, user, 2)) {
      throw new VFSError('EACCES', `cannot move '${srcPath}': Permission denied`, srcPath)
    }

    let resolvedDest = normalizePath(destPath)
    if (this.exists(resolvedDest)) {
      const destStat = this.stat(resolvedDest)
      if (destStat.type === 'dir') {
        resolvedDest = normalizePath(`${resolvedDest}/${srcName}`)
      }
    }
    const destParentPath = dirname(resolvedDest)
    const destName = basename(resolvedDest)
    const { node: destParent } = this._getNodeRaw(destParentPath, true)
    if (!destParent || destParent.type !== 'dir') {
      throw new VFSError('ENOENT', `cannot move '${srcPath}' to '${destPath}': No such file or directory`, destPath)
    }
    if (!bypassPerms && !this.hasPermission(destParent, user, 2)) {
      throw new VFSError('EACCES', `cannot move to '${destPath}': Permission denied`, destPath)
    }

    const movingNode = srcParent.children[srcName]
    delete srcParent.children[srcName]
    movingNode.name = destName
    movingNode.mtime = Date.now()
    destParent.children[destName] = movingNode
  }

  symlink(target, linkPath, { user = null, bypassPerms = false } = {}) {
    const norm = normalizePath(linkPath)
    const parentPath = dirname(norm)
    const name = basename(norm)
    const { node: parent } = this._getNodeRaw(parentPath, true)
    if (!parent || parent.type !== 'dir') {
      throw new VFSError('ENOENT', `failed to create symbolic link '${linkPath}': No such file or directory`, linkPath)
    }
    if (parent.children[name]) {
      throw new VFSError('EEXIST', `failed to create symbolic link '${linkPath}': File exists`, linkPath)
    }
    if (!bypassPerms && !this.hasPermission(parent, user, 2)) {
      throw new VFSError('EACCES', `failed to create symbolic link '${linkPath}': Permission denied`, linkPath)
    }
    const link = this._createSymlink(name, target, user?.username || 'root', user?.primaryGroup || 'root')
    parent.children[name] = link
    return link
  }

  chmod(path, modeSpec, { recursive = false, user = null, bypassPerms = false } = {}) {
    const { node } = this._getNodeRaw(path, true)
    if (!node) {
      throw new VFSError('ENOENT', `cannot access '${path}': No such file or directory`, path)
    }
    if (!bypassPerms && user && user.uid !== 0 && node.owner !== user.username) {
      throw new VFSError('EPERM', `changing permissions of '${path}': Operation not permitted`, path)
    }

    const applyMode = (targetNode) => {
      if (/^[0-7]{3,4}$/.test(modeSpec)) {
        targetNode.mode = parseInt(modeSpec, 8)
      } else {
        targetNode.mode = this._parseSymbolicMode(targetNode.mode, modeSpec)
      }
      targetNode.mtime = Date.now()
    }

    applyMode(node)
    if (recursive && node.type === 'dir') {
      const walk = (dir) => {
        for (const child of Object.values(dir.children)) {
          applyMode(child)
          if (child.type === 'dir') walk(child)
        }
      }
      walk(node)
    }
  }

  _parseSymbolicMode(currentMode, spec) {
    let mode = currentMode
    const clauses = spec.split(',')
    for (const clause of clauses) {
      const match = clause.match(/^([ugoa]*)([+\-=])([rwxst]+)$/)
      if (!match) {
        throw new VFSError('EINVAL', `invalid mode: '${spec}'`)
      }
      const [, whoRaw, op, permsRaw] = match
      const who = whoRaw || 'a'
      let bits = 0
      if (permsRaw.includes('r')) bits |= 4
      if (permsRaw.includes('w')) bits |= 2
      if (permsRaw.includes('x')) bits |= 1

      let mask = 0
      if (who.includes('u') || who.includes('a')) mask |= bits << 6
      if (who.includes('g') || who.includes('a')) mask |= bits << 3
      if (who.includes('o') || who.includes('a')) mask |= bits

      if (permsRaw.includes('s')) {
        if (who.includes('u') || who.includes('a')) mask |= 0o4000
        if (who.includes('g') || who.includes('a')) mask |= 0o2000
      }

      if (op === '+') mode |= mask
      else if (op === '-') mode &= ~mask
      else if (op === '=') {
        let clearMask = 0
        if (who.includes('u') || who.includes('a')) clearMask |= 0o700
        if (who.includes('g') || who.includes('a')) clearMask |= 0o070
        if (who.includes('o') || who.includes('a')) clearMask |= 0o007
        mode = (mode & ~clearMask) | mask
      }
    }
    return mode
  }

  chown(path, ownerSpec, { recursive = false, user = null, bypassPerms = false } = {}) {
    const { node } = this._getNodeRaw(path, true)
    if (!node) {
      throw new VFSError('ENOENT', `cannot access '${path}': No such file or directory`, path)
    }
    if (!bypassPerms && user && user.uid !== 0) {
      throw new VFSError('EPERM', `changing ownership of '${path}': Operation not permitted`, path)
    }
    const [newOwner, newGroup] = ownerSpec.split(':')
    const apply = (targetNode) => {
      if (newOwner) targetNode.owner = newOwner
      if (newGroup) targetNode.group = newGroup
      targetNode.mtime = Date.now()
    }
    apply(node)
    if (recursive && node.type === 'dir') {
      const walk = (dir) => {
        for (const child of Object.values(dir.children)) {
          apply(child)
          if (child.type === 'dir') walk(child)
        }
      }
      walk(node)
    }
  }

  find(startPath = '/', predicate = () => true) {
    const results = []
    const norm = normalizePath(startPath)
    const { node } = this._getNodeRaw(norm, true)
    if (!node) {
      throw new VFSError('ENOENT', `'${startPath}': No such file or directory`, startPath)
    }
    const walk = (curr, currPath) => {
      if (predicate(curr, currPath)) {
        results.push({ path: currPath, node: curr })
      }
      if (curr.type === 'dir') {
        for (const child of Object.values(curr.children).sort((a, b) => a.name.localeCompare(b.name))) {
          const childPath = currPath === '/' ? `/${child.name}` : `${currPath}/${child.name}`
          walk(child, childPath)
        }
      }
    }
    walk(node, norm)
    return results
  }

  serialize() {
    return JSON.parse(
      JSON.stringify({
        nextInode: this.nextInode,
        diskCapacityBytes: this.diskCapacityBytes,
        baseUsedBytes: this.baseUsedBytes,
        root: this.root,
      })
    )
  }

  deserialize(data) {
    this.nextInode = data.nextInode || 100
    this.diskCapacityBytes = data.diskCapacityBytes || 40 * 1024 * 1024
    this.baseUsedBytes = data.baseUsedBytes ?? 6.4 * 1024 * 1024
    this.root = JSON.parse(JSON.stringify(data.root))
  }
}
