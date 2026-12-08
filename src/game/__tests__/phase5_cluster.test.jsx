import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MachineCluster, MACHINE_DEFINITIONS } from '../../engine/infrastructure/MachineCluster.js'
import { saveMachineCluster, loadMachineCluster, clearMachineCluster } from '../../storage/ProgressStorage.js'
import { ServerDashboardView } from '../ui/ServerDashboardView.jsx'
import { useGameStore } from '../../store/gameStore.js'

describe('Phase 5: Multi-Machine Linux Cluster & Physical Integration', () => {
  let cluster

  beforeEach(async () => {
    cluster = new MachineCluster()
    await clearMachineCluster()
  })

  it('creates 6 independent machines with unique hostnames, IPs, and isolated filesystems', async () => {
    expect(MACHINE_DEFINITIONS).toHaveLength(6)
    const srv1 = cluster.getMachine('server-01')
    const srv2 = cluster.getMachine('server-02')

    await srv1.execute('echo "web-secret" > ~/web_only.txt')
    expect(srv1.vfs.exists('/home/analyst/web_only.txt')).toBe(true)
    expect(srv2.vfs.exists('/home/analyst/web_only.txt')).toBe(false)

    const h1 = await srv1.execute('hostname')
    const h2 = await srv2.execute('hostname')
    expect(h1.stdout.trim()).toBe('server-01')
    expect(h2.stdout.trim()).toBe('server-02')
  })

  it('stops port 80, breaks cross-host curl, and alerts monitoring server when apache2 stops', async () => {
    const srv1 = cluster.getMachine('server-01')
    const ws1 = cluster.getMachine('workstation-01')

    // Initially curl from workstation-01 -> server-01 works
    const okCurl = await ws1.execute('curl http://10.10.20.10')
    expect(okCurl.exitCode).toBe(0)
    expect(okCurl.stdout).toContain('SERVER-01')

    // Stop apache2 on server-01
    await srv1.execute('sudo systemctl stop apache2')
    const alerts = cluster.syncTelemetry()
    expect(alerts.some((a) => a.id === 'MON-SRV01-HTTP')).toBe(true)

    const failCurl = await ws1.execute('curl http://10.10.20.10')
    expect(failCurl.exitCode).toBe(1)
    expect(failCurl.stderr).toContain('Connection refused')

    // Restart apache2 -> alert clears
    await srv1.execute('sudo systemctl start apache2')
    const clearedAlerts = cluster.syncTelemetry()
    expect(clearedAlerts.some((a) => a.id === 'MON-SRV01-HTTP')).toBe(false)
  })

  it('enforces disk space limits, updates df -h, and triggers ENOSPC when full', async () => {
    const srv3 = cluster.getMachine('server-03')
    const fillRes = await srv3.execute('fallocate -l 33M ~/huge.bin')
    expect(fillRes.exitCode).toBe(0)

    const dfRes = await srv3.execute('df -h')
    expect(dfRes.stdout).toContain('99%')

    const alerts = cluster.syncTelemetry()
    expect(alerts.some((a) => a.id === 'MON-server-03-DISK')).toBe(true)

    const overflowRes = await srv3.execute('fallocate -l 5M ~/too_big.bin')
    expect(overflowRes.exitCode).toBe(1)
    expect(overflowRes.stderr).toContain('No space left on device')
  })

  it('renders ServerDashboardView with live CPU, RAM, Disk, Uptime, and Services', () => {
    useGameStore.setState({ cluster })
    render(<ServerDashboardView machineId="server-01" />)

    expect(screen.getByText('CPU')).toBeInTheDocument()
    expect(screen.getByText('RAM')).toBeInTheDocument()
    expect(screen.getByText('DISK')).toBeInTheDocument()
    expect(screen.getByText('apache2')).toBeInTheDocument()
  })

  it('persists all 6 machines and player 3D location in IndexedDB', async () => {
    const srv2 = cluster.getMachine('server-02')
    await srv2.execute('echo "db-persisted" > ~/db_note.txt')

    await saveMachineCluster(cluster.serializeAll(), [7, 9.0, -6])
    const loaded = await loadMachineCluster()
    expect(loaded).not.toBeNull()
    expect(loaded.playerPosition).toEqual([7, 9.0, -6])

    const restoredCluster = new MachineCluster(loaded.snapshots)
    const check = await restoredCluster.getMachine('server-02').execute('cat ~/db_note.txt')
    expect(check.stdout.trim()).toBe('db-persisted')
  })
})
