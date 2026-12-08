import { describe, it, expect } from 'vitest'
import { ALL_LEVELS, getLevelById } from '../levels/index.js'
import { VirtualSimulatorAdapter } from '../../engine/SimulatorAdapter.js'
import { evaluateLevelCompletion } from '../../engine/missions/MissionEngine.js'

describe('30 Levels Curriculum Integrity (Levels 0-29)', () => {
  it('contains exactly 30 levels numbered 0 to 29 across 6 worlds', () => {
    expect(ALL_LEVELS).toHaveLength(30)
    ALL_LEVELS.forEach((lvl, idx) => {
      expect(lvl.id).toBe(idx)
      expect(lvl.worldId).toBeGreaterThanOrEqual(1)
      expect(lvl.worldId).toBeLessThanOrEqual(6)
      expect(lvl.learningObjectives.length).toBeGreaterThan(0)
      expect(lvl.theory.length).toBeGreaterThan(20)
      expect(lvl.practicalScenario.length).toBeGreaterThan(10)
      expect(lvl.commandChallenges.length).toBeGreaterThan(0)
      expect(lvl.guidedMissions.length).toBeGreaterThan(0)
      expect(lvl.independentMissions.length).toBeGreaterThan(0)
      expect(lvl.finalAssessment.tasks.length).toBeGreaterThan(0)
      expect(lvl.xpReward).toBeGreaterThan(0)
    })
  })

  it('initializes every level cleanly and starts incomplete', () => {
    for (const lvl of ALL_LEVELS) {
      const sim = new VirtualSimulatorAdapter()
      lvl.setup(sim.getState())
      const res = evaluateLevelCompletion(lvl, sim.getState())
      expect(res.isLevelComplete).toBe(false)
    }
  })

  it('completes Level 0 and Level 29 end-to-end via real shell commands', async () => {
    // Level 0
    const lvl0 = getLevelById(0)
    const sim0 = new VirtualSimulatorAdapter()
    lvl0.setup(sim0.getState())
    await sim0.execute('mkdir ~/workspace && whoami > ~/workspace/status.txt && touch ~/workspace/ready.flag')
    expect(evaluateLevelCompletion(lvl0, sim0.getState()).isLevelComplete).toBe(true)

    // Level 29 (Final Boss)
    const lvl29 = getLevelById(29)
    const sim29 = new VirtualSimulatorAdapter()
    lvl29.setup(sim29.getState())
    await sim29.execute('sudo ip link set eth0 up && sudo systemctl start nginx')
    await sim29.execute('sudo pkill -9 c2_agent && sudo userdel apt_backdoor')
    await sim29.execute('sudo ufw allow 22/tcp && sudo ufw allow 80/tcp && sudo ufw deny from 192.0.2.250 && sudo ufw enable')
    await sim29.execute('echo COMMANDER > ~/CERTIFIED.txt')
    expect(evaluateLevelCompletion(lvl29, sim29.getState()).isLevelComplete).toBe(true)
  })
})
