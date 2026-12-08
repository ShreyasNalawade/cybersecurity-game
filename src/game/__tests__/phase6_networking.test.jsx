import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MachineCluster } from '../../engine/infrastructure/MachineCluster.js'
import { applyPortStateToCluster, tracePortPath } from '../../engine/network/PhysicalNetworkTopology.js'
import { NETWORK_MISSIONS } from '../../data/networkMissions.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { NetworkTopologyView } from '../ui/NetworkTopologyView.jsx'

describe('Phase 6: Physical Networking Simulator & Missions A-E', () => {
  let cluster

  beforeEach(() => {
    cluster = new MachineCluster()
    useGameStore.setState({ cluster })
    useWorld3dStore.setState({
      interaction: {
        ...useWorld3dStore.getState().interaction,
        portConnections: {
          'GW-WAN': true,
          'SW-P1': true,
          'SW-P2': true,
          'SW-P3': true,
          'SW-P4': true,
          'SW-P5': true,
          'SW-P6': true,
        },
        heldCable: null,
        pickedUpCableProp: false,
      },
    })
  })

  it('allows picking up a Cat6A cable and tracing physical port connections', () => {
    useWorld3dStore.getState().pickupNetworkCable()
    expect(useWorld3dStore.getState().interaction.heldCable?.type).toBe('Cat6A RJ45')

    const traceUp = tracePortPath(cluster, 'SW-P1', useWorld3dStore.getState().interaction.portConnections)
    expect(traceUp[traceUp.length - 1].status).toBe('REACHABLE')

    applyPortStateToCluster(cluster, 'SW-P1', false)
    const traceDown = tracePortPath(cluster, 'SW-P1', { ...useWorld3dStore.getState().interaction.portConnections, 'SW-P1': false })
    expect(traceDown[traceDown.length - 1].status).toBe('UNREACHABLE')
  })

  it('solves Mission A (disconnected workstation cable) via physical port reconnect', () => {
    const mA = NETWORK_MISSIONS.find((m) => m.id === 'net-mission-a')
    mA.setup(cluster, useWorld3dStore.getState().setPortConnection)
    expect(mA.validate(cluster, useWorld3dStore.getState().interaction.portConnections)).toBe(false)

    useWorld3dStore.getState().setPortConnection('SW-P5', true)
    applyPortStateToCluster(cluster, 'SW-P5', true)
    expect(mA.validate(cluster, useWorld3dStore.getState().interaction.portConnections)).toBe(true)
  })

  it('solves Mission B (wrong IP) using sudo ip addr add', async () => {
    const mB = NETWORK_MISSIONS.find((m) => m.id === 'net-mission-b')
    mB.setup(cluster)
    expect(mB.validate(cluster)).toBe(false)

    await cluster.getMachine('server-02').execute('sudo ip addr add 10.10.20.20/24 dev eth0')
    expect(mB.validate(cluster)).toBe(true)
  })

  it('solves Mission C (gateway down) and verifies traceroute 8.8.8.8', async () => {
    const mC = NETWORK_MISSIONS.find((m) => m.id === 'net-mission-c')
    mC.setup(cluster, useWorld3dStore.getState().setPortConnection)
    expect(mC.validate(cluster, useWorld3dStore.getState().interaction.portConnections)).toBe(false)

    const failTrace = await cluster.getMachine('workstation-01').execute('traceroute 8.8.8.8')
    expect(failTrace.exitCode).toBe(1)

    useWorld3dStore.getState().setPortConnection('GW-WAN', true)
    applyPortStateToCluster(cluster, 'GW-WAN', true)
    expect(mC.validate(cluster, useWorld3dStore.getState().interaction.portConnections)).toBe(true)

    const okTrace = await cluster.getMachine('workstation-01').execute('traceroute 8.8.8.8')
    expect(okTrace.exitCode).toBe(0)
    expect(okTrace.stdout).toContain('fw-edge-01')
  })

  it('solves Mission D (UFW blocking port 80) and Mission E (DNS /etc/hosts misdirection)', async () => {
    const mD = NETWORK_MISSIONS.find((m) => m.id === 'net-mission-d')
    mD.setup(cluster)
    expect(mD.validate(cluster)).toBe(false)

    await cluster.getMachine('server-01').execute('sudo ufw delete 1 && sudo ufw allow 80/tcp')
    expect(mD.validate(cluster)).toBe(true)

    const mE = NETWORK_MISSIONS.find((m) => m.id === 'net-mission-e')
    mE.setup(cluster)
    expect(mE.validate(cluster)).toBe(false)

    await cluster.getMachine('workstation-01').execute('echo "10.10.20.10 portal.cybertech.local" | sudo tee /etc/hosts')
    expect(mE.validate(cluster)).toBe(true)
  })

  it('renders NetworkTopologyView and toggles cable connections interactively', () => {
    render(<NetworkTopologyView />)
    expect(screen.getByText(/INTERNET \(8\.8\.8\.8\)/i)).toBeInTheDocument()
    expect(screen.getByText(/CORE SWITCH \(SW-CORE-01\)/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Disconnect Cable/i }))
    expect(useWorld3dStore.getState().interaction.portConnections['SW-P1']).toBe(false)
  })
})
