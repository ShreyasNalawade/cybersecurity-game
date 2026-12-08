/**
 * VirtualUserManager — Manages Linux users, groups, UIDs, GIDs, sudoers,
 * and keeps /etc/passwd, /etc/group, and /etc/sudoers synced in VFS.
 */

export class UserError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UserError'
  }
}

export class VirtualUserManager {
  constructor(vfs, initialData = null) {
    this.vfs = vfs
    if (initialData) {
      this.deserialize(initialData)
    } else {
      this.nextUid = 1001
      this.nextGid = 1001
      this.currentUsername = 'analyst'
      this.users = {
        root: {
          uid: 0,
          gid: 0,
          username: 'root',
          home: '/root',
          shell: '/bin/bash',
          primaryGroup: 'root',
          groups: ['root'],
          sudoer: true,
          locked: false,
          passwordSet: true,
        },
        'www-data': {
          uid: 33,
          gid: 33,
          username: 'www-data',
          home: '/var/www',
          shell: '/usr/sbin/nologin',
          primaryGroup: 'www-data',
          groups: ['www-data'],
          sudoer: false,
          locked: true,
          passwordSet: false,
        },
        analyst: {
          uid: 1000,
          gid: 1000,
          username: 'analyst',
          home: '/home/analyst',
          shell: '/bin/bash',
          primaryGroup: 'analyst',
          groups: ['analyst', 'sudo', 'adm'],
          sudoer: true,
          locked: false,
          passwordSet: true,
        },
      }
      this.groups = {
        root: { gid: 0, name: 'root', members: ['root'] },
        adm: { gid: 4, name: 'adm', members: ['analyst'] },
        sudo: { gid: 27, name: 'sudo', members: ['analyst'] },
        'www-data': { gid: 33, name: 'www-data', members: ['www-data'] },
        analyst: { gid: 1000, name: 'analyst', members: ['analyst'] },
      }
      this.syncEtcFiles()
    }
  }

  getCurrentUser() {
    return this.users[this.currentUsername]
  }

  getUser(username) {
    return this.users[username] || null
  }

  isRoot() {
    return this.currentUsername === 'root'
  }

  canSudo(username = this.currentUsername) {
    const user = this.users[username]
    if (!user) return false
    return user.uid === 0 || user.sudoer || user.groups.includes('sudo')
  }

  switchUser(username) {
    const user = this.users[username]
    if (!user) {
      throw new UserError(`su: user ${username} does not exist or the user entry does not exist`)
    }
    if (user.locked) {
      throw new UserError(`su: account '${username}' is locked`)
    }
    this.currentUsername = username
    return user
  }

  useradd(username, { createHome = false, shell = '/bin/bash', groups = [], system = false, actor = null } = {}) {
    const actingUser = actor || this.getCurrentUser()
    if (actingUser.uid !== 0) {
      throw new UserError('useradd: Permission denied.')
    }
    if (this.users[username]) {
      throw new UserError(`useradd: user '${username}' already exists`)
    }
    const uid = system ? 100 + Object.keys(this.users).length : this.nextUid++
    const gid = system ? uid : this.nextGid++
    const home = `/home/${username}`

    this.groups[username] = { gid, name: username, members: [username] }
    const userGroups = [username]
    for (const g of groups) {
      if (this.groups[g] && !this.groups[g].members.includes(username)) {
        this.groups[g].members.push(username)
        userGroups.push(g)
      }
    }

    this.users[username] = {
      uid,
      gid,
      username,
      home,
      shell,
      primaryGroup: username,
      groups: userGroups,
      sudoer: userGroups.includes('sudo'),
      locked: false,
      passwordSet: false,
    }

    if (createHome) {
      this.vfs.mkdir(home, { recursive: true, mode: 0o750, owner: username, group: username, bypassPerms: true })
    }
    this.syncEtcFiles()
    return this.users[username]
  }

  userdel(username, { removeHome = false, actor = null } = {}) {
    const actingUser = actor || this.getCurrentUser()
    if (actingUser.uid !== 0) {
      throw new UserError('userdel: Permission denied.')
    }
    if (!this.users[username]) {
      throw new UserError(`userdel: user '${username}' does not exist`)
    }
    if (username === 'root') {
      throw new UserError('userdel: cannot remove root user')
    }
    const home = this.users[username].home
    delete this.users[username]
    for (const g of Object.values(this.groups)) {
      g.members = g.members.filter((m) => m !== username)
    }
    delete this.groups[username]
    if (removeHome && this.vfs.exists(home)) {
      this.vfs.rm(home, { recursive: true, force: true, bypassPerms: true })
    }
    this.syncEtcFiles()
  }

  usermod(username, { addGroups = [], lock = null, shell = null, actor = null } = {}) {
    const actingUser = actor || this.getCurrentUser()
    if (actingUser.uid !== 0) {
      throw new UserError('usermod: Permission denied.')
    }
    const user = this.users[username]
    if (!user) {
      throw new UserError(`usermod: user '${username}' does not exist`)
    }
    for (const gName of addGroups) {
      const grp = this.groups[gName]
      if (!grp) {
        throw new UserError(`usermod: group '${gName}' does not exist`)
      }
      if (!user.groups.includes(gName)) user.groups.push(gName)
      if (!grp.members.includes(username)) grp.members.push(username)
      if (gName === 'sudo') user.sudoer = true
    }
    if (lock !== null) user.locked = Boolean(lock)
    if (shell) user.shell = shell
    this.syncEtcFiles()
    return user
  }

  groupadd(groupName, { actor = null } = {}) {
    const actingUser = actor || this.getCurrentUser()
    if (actingUser.uid !== 0) {
      throw new UserError('groupadd: Permission denied.')
    }
    if (this.groups[groupName]) {
      throw new UserError(`groupadd: group '${groupName}' already exists`)
    }
    const gid = this.nextGid++
    this.groups[groupName] = { gid, name: groupName, members: [] }
    this.syncEtcFiles()
    return this.groups[groupName]
  }

  passwd(username, { lock = false, unlock = false, actor = null } = {}) {
    const actingUser = actor || this.getCurrentUser()
    if (actingUser.uid !== 0 && username !== actingUser.username) {
      throw new UserError('passwd: You may not view or modify password information for ' + username)
    }
    const user = this.users[username]
    if (!user) {
      throw new UserError(`passwd: user '${username}' does not exist`)
    }
    if (lock) user.locked = true
    else if (unlock) user.locked = false
    else user.passwordSet = true
    this.syncEtcFiles()
  }

  syncEtcFiles() {
    const passwdLines = Object.values(this.users)
      .sort((a, b) => a.uid - b.uid)
      .map((u) => `${u.username}:x:${u.uid}:${u.gid}:${u.username}:${u.home}:${u.shell}`)
      .join('\n') + '\n'

    const groupLines = Object.values(this.groups)
      .sort((a, b) => a.gid - b.gid)
      .map((g) => `${g.name}:x:${g.gid}:${g.members.filter((m) => m !== g.name).join(',')}`)
      .join('\n') + '\n'

    const sudoersContent = [
      '# /etc/sudoers',
      'root\tALL=(ALL:ALL) ALL',
      '%sudo\tALL=(ALL:ALL) ALL',
      ...Object.values(this.users)
        .filter((u) => u.sudoer && u.username !== 'root' && !u.groups.includes('sudo'))
        .map((u) => `${u.username}\tALL=(ALL:ALL) ALL`),
    ].join('\n') + '\n'

    this.vfs.writeFile('/etc/passwd', passwdLines, { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true })
    this.vfs.writeFile('/etc/group', groupLines, { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true })
    this.vfs.writeFile('/etc/sudoers', sudoersContent, { owner: 'root', group: 'root', mode: 0o440, bypassPerms: true })
  }

  serialize() {
    return JSON.parse(
      JSON.stringify({
        nextUid: this.nextUid,
        nextGid: this.nextGid,
        currentUsername: this.currentUsername,
        users: this.users,
        groups: this.groups,
      })
    )
  }

  deserialize(data) {
    this.nextUid = data.nextUid
    this.nextGid = data.nextGid
    this.currentUsername = data.currentUsername
    this.users = JSON.parse(JSON.stringify(data.users))
    this.groups = JSON.parse(JSON.stringify(data.groups))
  }
}
