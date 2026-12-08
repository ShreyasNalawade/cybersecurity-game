import { VirtualFileSystem } from './vfs/VirtualFileSystem.js'
import { VirtualUserManager } from './users/VirtualUserManager.js'
import { VirtualProcessManager } from './processes/VirtualProcessManager.js'
import { VirtualLoggingEngine } from './logging/VirtualLoggingEngine.js'
import { VirtualNetworkSimulator } from './network/VirtualNetworkSimulator.js'
import { VirtualServiceManager } from './services/VirtualServiceManager.js'
import { VirtualPackageManager } from './packages/VirtualPackageManager.js'
import { ShellEngine } from './shell/ShellEngine.js'

/**
 * SimulatorAdapter — Container-ready abstraction boundary.
 * VirtualSimulatorAdapter runs 100% isolated in-memory; a future Docker/WebSocket
 * backend can implement the exact same interface (execute, getPrompt, getState, reset).
 */
export class VirtualSimulatorAdapter {
  constructor(snapshot = null) {
    this.loadSnapshot(snapshot)
  }

  loadSnapshot(snapshot = null) {
    this.vfs = new VirtualFileSystem(snapshot?.vfs || null)
    this.users = new VirtualUserManager(this.vfs, snapshot?.users || null)
    this.processes = new VirtualProcessManager(snapshot?.processes || null)
    this.logging = new VirtualLoggingEngine(this.vfs, snapshot?.logging || null)
    this.network = new VirtualNetworkSimulator(this.vfs, this.processes, this.logging, snapshot?.network || null)
    this.services = new VirtualServiceManager(this.vfs, this.processes, this.logging, snapshot?.services || null)
    this.packages = new VirtualPackageManager(this.vfs, this.services, snapshot?.packages || null)
    this.shell = new ShellEngine({
      vfs: this.vfs,
      users: this.users,
      processes: this.processes,
      services: this.services,
      packages: this.packages,
      network: this.network,
      logging: this.logging,
    })
    if (snapshot?.shell) {
      this.shell.deserialize(snapshot.shell)
    }
  }

  async execute(commandLine) {
    return this.shell.execute(commandLine)
  }

  getPrompt() {
    return this.shell.getPrompt()
  }

  getState() {
    return {
      vfs: this.vfs,
      users: this.users,
      processes: this.processes,
      services: this.services,
      packages: this.packages,
      network: this.network,
      logging: this.logging,
      shell: this.shell,
    }
  }

  getSnapshot() {
    return {
      vfs: this.vfs.serialize(),
      users: this.users.serialize(),
      processes: this.processes.serialize(),
      services: this.services.serialize(),
      packages: this.packages.serialize(),
      network: this.network.serialize(),
      logging: this.logging.serialize(),
      shell: this.shell.serialize(),
    }
  }

  reset() {
    this.loadSnapshot(null)
  }
}
