import { describe, it, expect, beforeEach } from 'vitest'
import { VirtualSimulatorAdapter } from '../SimulatorAdapter.js'
import { SocSimulator } from '../soc/SocSimulator.js'
import { evaluateLevelCompletion } from '../missions/MissionEngine.js'
import { checkNewAchievements, getRankForXp } from '../progression/ProgressionEngine.js'
import { saveProfile, loadProfile, saveLevelSnapshot, loadLevelSnapshot, resetAllProgress } from '../../storage/ProgressStorage.js'

describe('Phase 4: SOC, Mission, Progression & IndexedDB Persistence', () => {
  let sim

  beforeEach(async () => {
    sim = new VirtualSimulatorAdapter()
    await resetAllProgress()
  })

  it('evaluates SOC alert containment against live simulator state', async () => {
    const rogue = sim.processes.spawn({
      user: 'www-data',
      command: '/tmp/.miner',
      port: 4444,
      malicious: true,
    })

    const soc = new SocSimulator([
      {
        id: 'alert-miner',
        title: 'Suspicious Crypto Miner',
        severity: 'CRITICAL',
        checkResolved: (s) => !s.processes.getByPid(rogue.pid) && s.network.blockedIps.includes('185.220.101.42'),
      },
    ])

    let metrics = soc.getMetrics(sim.getState())
    expect(metrics.threatLevel).toBe('CRITICAL')
    expect(metrics.open).toBe(1)

    await sim.execute(`sudo kill -9 ${rogue.pid}`)
    await sim.execute('sudo iptables -A INPUT -s 185.220.101.42 -j DROP')

    metrics = soc.getMetrics(sim.getState())
    expect(metrics.threatLevel).toBe('NOMINAL')
    expect(metrics.resolved).toBe(1)
  })

  it('validates guided, independent, and assessment missions against live state', async () => {
    const mockLevel = {
      id: 0,
      guidedMissions: [
        { id: 'g1', text: 'Create ~/notes.txt', validate: (s) => s.vfs.exists('/home/analyst/notes.txt') },
      ],
      independentMissions: [
        { id: 'i1', text: 'Write hello in ~/notes.txt', validate: (s) => s.vfs.readFile('/home/analyst/notes.txt', { bypassPerms: true }).includes('hello') },
      ],
      finalAssessment: {
        tasks: [
          { id: 'a1', text: 'Set permissions to 600', validate: (s) => s.vfs.stat('/home/analyst/notes.txt').mode === 0o600 },
        ],
      },
    }

    let evalRes = evaluateLevelCompletion(mockLevel, sim.getState())
    expect(evalRes.isLevelComplete).toBe(false)
    expect(evalRes.progressPercent).toBe(0)

    await sim.execute('echo "hello" > ~/notes.txt && chmod 600 ~/notes.txt')
    evalRes = evaluateLevelCompletion(mockLevel, sim.getState())
    expect(evalRes.isLevelComplete).toBe(true)
    expect(evalRes.progressPercent).toBe(100)
  })

  it('calculates ranks and unlocks achievements accurately', () => {
    const rank = getRankForXp(1200)
    expect(rank.current.title).toBe('System Operator')

    const res = checkNewAchievements(
      { xp: 500, completedLevels: [0, 1, 2, 3, 4], achievements: [], totalCommands: 55 },
      { levelCompleted: true, usedHint: false }
    )
    expect(res.newlyUnlocked).toContain('first-boot')
    expect(res.newlyUnlocked).toContain('world-1-clear')
    expect(res.newlyUnlocked).toContain('cmd-50')
    expect(res.newlyUnlocked).toContain('zero-hints')
  })

  it('persists profile and simulator snapshots in IndexedDB', async () => {
    await saveProfile({ xp: 750, completedLevels: [0, 1], totalCommands: 22 })
    const loaded = await loadProfile()
    expect(loaded.xp).toBe(750)
    expect(loaded.completedLevels).toEqual([0, 1])

    await sim.execute('echo "saved" > ~/persisted.txt')
    await saveLevelSnapshot(0, sim.getSnapshot())
    const snap = await loadLevelSnapshot(0)
    expect(snap).not.toBeNull()

    const restoredSim = new VirtualSimulatorAdapter(snap)
    const cat = await restoredSim.execute('cat ~/persisted.txt')
    expect(cat.stdout.trim()).toBe('saved')
  })
})
