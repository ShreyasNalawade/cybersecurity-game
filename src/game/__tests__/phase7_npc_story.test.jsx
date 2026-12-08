import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { HQ_NPCS, getNpcById } from '../npc/NpcRegistry.js'
import { resolveNpcFsmState } from '../npc/NpcAgent.jsx'
import { STORY_MISSIONS, getStoryMissionById } from '../missions/StoryMissions.js'
import { MachineCluster } from '../../engine/infrastructure/MachineCluster.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { NpcDialogueModal } from '../ui/NpcDialogueModal.jsx'
import { MissionTrackerHud } from '../ui/MissionTrackerHud.jsx'

describe('Phase 7: NPCs, Storyline, Dialogue & Multi-Type Missions', () => {
  let cluster

  beforeEach(() => {
    cluster = new MachineCluster()
    useGameStore.setState({
      cluster,
      profile: { id: 'player', xp: 0, completedLevels: [], achievements: [], totalCommands: 0, currentLevelId: 0, xpHistory: [] },
    })
    useWorld3dStore.setState({
      world: { phase: 'playing', loadingProgress: 100, loadingMessage: '', serverPowerOnline: true, alertState: 'NOMINAL' },
      player: { position: [5, 4.5, 5], rotationY: 0, isMoving: false, isSprinting: false, isGrounded: true, animState: 'idle', stamina: 100, statusLabel: 'OPERATIONAL' },
      npcDialogue: { isOpen: false, activeNpc: null },
      mission: { activeTitle: '', showTracker: true, activeStoryMissionId: null, completedStoryMissionIds: [], timeRemainingSec: null },
    })
  })

  it('defines all 9 required NPC roles and all 6 mission types', () => {
    expect(HQ_NPCS).toHaveLength(9)
    const roles = HQ_NPCS.map((n) => n.role)
    expect(roles).toContain('IT Manager')
    expect(roles).toContain('Senior Linux Administrator')
    expect(roles).toContain('Network Engineer')
    expect(roles).toContain('SOC Team Lead')
    expect(roles).toContain('SOC Analyst')
    expect(roles).toContain('Cybersecurity Engineer')
    expect(roles).toContain('Helpdesk Employee')
    expect(roles).toContain('Company Employee')
    expect(roles.some((r) => r.includes('Simulated Attacker'))).toBe(true)

    const types = new Set(STORY_MISSIONS.map((m) => m.type))
    expect(types.has('tutorial')).toBe(true)
    expect(types.has('main')).toBe(true)
    expect(types.has('side')).toBe(true)
    expect(types.has('timed')).toBe(true)
    expect(types.has('incident')).toBe(true)
    expect(types.has('investigation')).toBe(true)
  })

  it('resolves NPC finite-state machine transitions accurately', () => {
    const helpdesk = getNpcById('npc-helpdesk')
    const netEng = getNpcById('npc-net-engineer')
    const emp = getNpcById('npc-employee')

    expect(resolveNpcFsmState({ npc: helpdesk, playerPos: [-1, 0, 2], npcPos: helpdesk.position, isDialogueOpen: false })).toBe('approach')
    expect(resolveNpcFsmState({ npc: helpdesk, playerPos: [-1, 0, 2], npcPos: helpdesk.position, isDialogueOpen: true })).toBe('talking')
    expect(resolveNpcFsmState({ npc: netEng, playerPos: [0, 0, 0], npcPos: netEng.position, isDialogueOpen: false })).toBe('patrol')
    expect(resolveNpcFsmState({ npc: emp, playerPos: [0, 0, 0], npcPos: emp.position, isDialogueOpen: false })).toBe('workstation')
  })

  it('allows talking to IT Manager, accepting onboarding mission, completing via Linux commands, and claiming XP', async () => {
    const itMgr = getNpcById('npc-it-manager')
    useWorld3dStore.getState().openNpcDialogue(itMgr)

    const { rerender } = render(<NpcDialogueModal />)
    expect(screen.getByText(/Good morning\. We have a new employee joining the company/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Accept Mission/i }))
    expect(useWorld3dStore.getState().mission.activeStoryMissionId).toBe('story-main-onboarding')

    // Render MissionTrackerHud and verify title, distance, and NPC contact
    render(<MissionTrackerHud />)
    expect(screen.getByText('New Employee Onboarding')).toBeInTheDocument()
    expect(screen.getAllByText(/David Morales/i).length).toBeGreaterThan(0)

    // Execute user creation commands on WORKSTATION-01
    const ws = cluster.getMachine('workstation-01')
    await ws.execute('sudo useradd -m maya && sudo usermod -aG adm maya')

    // Return to IT Manager and claim reward
    useWorld3dStore.getState().openNpcDialogue(itMgr)
    rerender(<NpcDialogueModal />)

    const claimBtn = screen.getByRole('button', { name: /Claim Reward \(\+250 XP\)/i })
    fireEvent.click(claimBtn)

    await waitFor(() => {
      expect(useGameStore.getState().profile.xp).toBe(250)
      expect(useWorld3dStore.getState().mission.completedStoryMissionIds).toContain('story-main-onboarding')
    })
  })

  it('triggers dynamic world alert state on outage mission and clears upon completion', async () => {
    useWorld3dStore.getState().acceptStoryMission('story-main-web-outage', cluster)
    expect(useWorld3dStore.getState().world.alertState).toBe('CRITICAL')
    expect(cluster.getMachine('server-01').services.getUnit('apache2').active).toBe('inactive')

    await cluster.getMachine('server-01').execute('sudo systemctl start apache2')
    const m = getStoryMissionById('story-main-web-outage')
    expect(m.objectives[0].validate(cluster)).toBe(true)

    useWorld3dStore.getState().completeStoryMission('story-main-web-outage')
    expect(useWorld3dStore.getState().world.alertState).toBe('NOMINAL')
  })
})
