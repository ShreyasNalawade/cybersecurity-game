import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { INTERACTABLE_DEVICES } from '../world/BuildingLayout.js'
import { DesktopOSModal } from '../ui/desktop/DesktopOSModal.jsx'
import { EquipmentInspectorModal } from '../ui/EquipmentInspectorModal.jsx'
import { getLevelById } from '../../data/levels/index.js'

describe('Phase 4: Workstations, Desktop OS, Server Racks & Physical Interactions', () => {
  beforeEach(() => {
    useWorld3dStore.setState({
      world: { phase: 'playing', loadingProgress: 100, loadingMessage: '', serverPowerOnline: true, alertState: 'NOMINAL' },
      camera: { mode: 'third-person', distance: 6.2, minDistance: 2.0, heightOffset: 1.5, yaw: 0, pitch: 0.28 },
      interaction: {
        nearbyTarget: null,
        activeTerminalDevice: null,
        isTerminalOpen: false,
        activeEquipmentDevice: null,
        isEquipmentOpen: false,
        isElevatorOpen: false,
        pendingTeleport: null,
        rackDoorsOpen: {},
        equipmentPower: { 'f2-rack-core': true, 'f2-net-switch': true },
        cableConnected: { 'f2-rack-core': true, 'f2-net-switch': true },
      },
    })
  })

  it('transitions character to sit and camera to workstation view, then exits on ESC', () => {
    const workstation = INTERACTABLE_DEVICES[0]
    const store = useWorld3dStore.getState()

    store.openTerminalInteraction(workstation)
    expect(useWorld3dStore.getState().interaction.isTerminalOpen).toBe(true)
    expect(useWorld3dStore.getState().camera.mode).toBe('workstation')
    expect(useWorld3dStore.getState().player.animState).toBe('sit')

    store.togglePause() // ESC exits workstation
    expect(useWorld3dStore.getState().interaction.isTerminalOpen).toBe(false)
    expect(useWorld3dStore.getState().camera.mode).toBe('third-person')
    expect(useWorld3dStore.getState().player.animState).toBe('idle')
  })

  it('renders DesktopOSModal and switches across File Manager, SysInfo, Network, Browser, and Task Manager', () => {
    const dev = INTERACTABLE_DEVICES[0]
    const lvl = getLevelById(0)
    render(<DesktopOSModal device={dev} level={lvl} onResetLevel={() => {}} onClose={() => {}} />)

    fireEvent.click(screen.getByRole('button', { name: /Files/i }))
    expect(screen.getByText('/home/analyst')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /System Info/i }))
    expect(screen.getByText(/Ubuntu 24\.04\.1 LTS/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Network/i }))
    expect(screen.getByText(/Network Interfaces/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Browser/i }))
    expect(screen.getByText('http://localhost')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Task Manager/i }))
    expect(screen.getByText(/Live Process Table/i)).toBeInTheDocument()
  })

  it('updates live simulator network and rack door state via physical EquipmentInspectorModal', () => {
    const rack = INTERACTABLE_DEVICES.find((d) => d.type === 'server-rack')
    useWorld3dStore.getState().openEquipmentInspector(rack)

    render(<EquipmentInspectorModal />)

    // Open server rack door
    fireEvent.click(screen.getByRole('button', { name: /Open Rack Door/i }))
    expect(useWorld3dStore.getState().interaction.rackDoorsOpen[rack.id]).toBe(true)

    // Unplug eth0 cable -> updates live VirtualNetworkSimulator eth0 to DOWN
    fireEvent.click(screen.getByRole('button', { name: /eth0 Cable: CONNECTED/i }))
    expect(useWorld3dStore.getState().interaction.cableConnected[rack.id]).toBe(false)
    const eth0AfterUnplug = useGameStore.getState().simulator.network.getInterfaces().find((i) => i.name === 'eth0')
    expect(eth0AfterUnplug.state).toBe('DOWN')

    // Reconnect eth0 cable -> updates live VirtualNetworkSimulator eth0 back to UP
    fireEvent.click(screen.getByRole('button', { name: /eth0 Cable: UNPLUGGED/i }))
    const eth0AfterPlug = useGameStore.getState().simulator.network.getInterfaces().find((i) => i.name === 'eth0')
    expect(eth0AfterPlug.state).toBe('UP')

    // Toggle Power OFF
    fireEvent.click(screen.getByRole('button', { name: /Power: ON/i }))
    expect(useWorld3dStore.getState().interaction.equipmentPower[rack.id]).toBe(false)
  })
})
