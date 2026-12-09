import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BLUE_TEAM_INCIDENTS } from '../../engine/soc/BlueTeamIncidents.js'
import { MITRE_TECHNIQUES } from '../../engine/soc/MitreAttackCatalog.js'
import {
  RED_TEAM_EXERCISES,
  VULNERABLE_LAB_TARGETS,
  verifyIncidentInvestigation,
} from '../../engine/soc/RedTeamLabEngine.js'
import { MachineCluster } from '../../engine/infrastructure/MachineCluster.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { RedTeamLabModal } from '../ui/RedTeamLabModal.jsx'
import { SocOperationsModal } from '../ui/SocOperationsModal.jsx'

describe('Phase 8: Blue Team & Red Team Cybersecurity Gameplay', () => {
  let cluster

  beforeEach(() => {
    cluster = new MachineCluster()
    useGameStore.setState({
      cluster,
      profile: { id: 'player', xp: 0, completedLevels: [], achievements: [], totalCommands: 0, currentLevelId: 0, xpHistory: [] },
    })
    useWorld3dStore.setState({
      cyberOps: {
        isSocOpen: false,
        isRedLabOpen: false,
        activeIncidents: [],
        resolvedIncidents: [],
        eventTimeline: [],
      },
    })
  })

  it('defines all 10 Blue Team incidents with MITRE ATT&CK mappings and live evidence setup', () => {
    expect(BLUE_TEAM_INCIDENTS).toHaveLength(10)
    expect(Object.keys(MITRE_TECHNIQUES).length).toBeGreaterThanOrEqual(10)

    for (const inc of BLUE_TEAM_INCIDENTS) {
      expect(inc.mitre?.id).toBeTruthy()
      expect(inc.mitre?.tactic).toBeTruthy()
      expect(inc.mitre?.observableEvidence).toBeTruthy()
      expect(inc.mitre?.detectionMethod).toBeTruthy()
      expect(inc.mitre?.defensiveResponse).toBeTruthy()
      inc.setup(cluster)
      expect(inc.validateContainment(cluster)).toBe(false)
    }
  })

  it('rejects random guessing and requires matching IOC, severity, and live containment', async () => {
    const inc1 = BLUE_TEAM_INCIDENTS.find((i) => i.id === 'INC-01')
    inc1.setup(cluster)

    // Random wrong IOC guess fails
    const badGuess = verifyIncidentInvestigation(inc1, cluster, '1.2.3.4', 'HIGH')
    expect(badGuess.passed).toBe(false)
    expect(badGuess.iocMatch).toBe(false)

    // Right IOC without containment fails
    const uncontained = verifyIncidentInvestigation(inc1, cluster, '45.155.205.99', 'HIGH')
    expect(uncontained.passed).toBe(false)
    expect(uncontained.iocMatch).toBe(true)
    expect(uncontained.contained).toBe(false)

    // Contain on SERVER-01 via UFW -> passes
    await cluster.getMachine('server-01').execute('sudo ufw deny from 45.155.205.99')
    const valid = verifyIncidentInvestigation(inc1, cluster, '45.155.205.99', 'HIGH')
    expect(valid.passed).toBe(true)
  })

  it('connects Red Team Lab attack simulation to Blue Team SIEM logs, timeline, and containment', async () => {
    expect(VULNERABLE_LAB_TARGETS).toHaveLength(3)
    expect(RED_TEAM_EXERCISES).toHaveLength(8)

    useWorld3dStore.getState().openRedTeamLab()
    render(<RedTeamLabModal />)

    // Run "7. Controlled Authentication Attack" (linked to INC-02)
    const runButtons = screen.getAllByRole('button', { name: /Run/i })
    fireEvent.click(runButtons[6])

    const ops = useWorld3dStore.getState().cyberOps
    expect(ops.activeIncidents).toContain('INC-02')
    expect(ops.eventTimeline[0].source).toBe('RED_TEAM_LAB')

    // Verify real log evidence was written to server-01 auth.log
    const authLog = cluster.getMachine('server-01').vfs.readFile('/var/log/auth.log', { bypassPerms: true })
    expect(authLog).toContain('185.220.101.42')

    // Switch to 3F SOC SIEM, remediate on server-01, and verify INC-02
    fireEvent.click(screen.getByRole('button', { name: /Switch to 3F SOC SIEM/i }))
    expect(useWorld3dStore.getState().cyberOps.isSocOpen).toBe(true)

    render(<SocOperationsModal />)
    fireEvent.click(screen.getByText('Suspicious Login Activity'))

    await cluster.getMachine('server-01').execute('sudo usermod -L temp_contractor && sudo ufw deny from 185.220.101.42')
    fireEvent.change(screen.getByPlaceholderText(/Observed IOC/i), { target: { value: '185.220.101.42' } })
    fireEvent.click(screen.getByRole('button', { name: /Verify Findings/i }))

    expect(useWorld3dStore.getState().cyberOps.resolvedIncidents).toContain('INC-02')
  })
})
