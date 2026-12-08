import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import {
  FLOORS,
  FLOOR_HEIGHT,
  HQ_ROOMS,
  detectLocationAtPosition,
  STAIRWELL_BOUNDS,
} from '../world/BuildingLayout.js'
import { ASSET_MANIFEST, getAssetEntry } from '../assets/AssetManifest.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { ElevatorModal } from '../ui/ElevatorModal.jsx'

describe('Phase 3: 5-Story CyberTech Corporate Headquarters', () => {
  beforeEach(() => {
    useWorld3dStore.setState({
      interaction: {
        nearbyTarget: null,
        activeTerminalDevice: null,
        isTerminalOpen: false,
        isElevatorOpen: false,
        pendingTeleport: null,
      },
    })
  })

  it('defines all 5 floors (G through 4F) and all 19 connected rooms', () => {
    expect(FLOORS).toHaveLength(5)
    expect(HQ_ROOMS).toHaveLength(19)

    const names = HQ_ROOMS.map((r) => r.name)
    const required = [
      'Reception',
      'Security Desk',
      'Main Lobby',
      'Elevator Bay',
      'Staircase',
      'IT Office',
      'Employee Workstations',
      'Meeting Room',
      'IT Manager Cabin',
      'Data Center',
      'Server Room',
      'Network Equipment Room',
      'Storage Room',
      'SOC Operations Room',
      'Monitoring Room',
      'Incident Response Room',
      'Cybersecurity Laboratory',
      'Training Laboratory',
      'Network Testing Room',
    ]
    for (const r of required) {
      expect(names).toContain(r)
    }
  })

  it('detects floor number, room number, and room name at 3D coordinates', () => {
    // Ground Floor Lobby
    const gf = detectLocationAtPosition(0, 1.0, 6)
    expect(gf.floorIndex).toBe(0)
    expect(gf.floorCode).toBe('G')
    expect(gf.roomName).toBe('Main Lobby')

    // First Floor Meeting Room
    const f1 = detectLocationAtPosition(7, 1 * FLOOR_HEIGHT + 1, -8)
    expect(f1.floorIndex).toBe(1)
    expect(f1.roomNumber).toBe('1-03')
    expect(f1.roomName).toBe('Meeting Room')

    // Second Floor Server Room
    const f2 = detectLocationAtPosition(7, 2 * FLOOR_HEIGHT + 1, -8)
    expect(f2.floorIndex).toBe(2)
    expect(f2.roomNumber).toBe('2-02')
    expect(f2.roomName).toBe('Server Room')

    // Third Floor SOC Operations Room
    const f3 = detectLocationAtPosition(-7, 3 * FLOOR_HEIGHT + 1, -8)
    expect(f3.floorIndex).toBe(3)
    expect(f3.roomNumber).toBe('3-01')
    expect(f3.roomName).toBe('SOC Operations Room')

    // Fourth Floor Cybersecurity Laboratory
    const f4 = detectLocationAtPosition(-7, 4 * FLOOR_HEIGHT + 1, -8)
    expect(f4.floorIndex).toBe(4)
    expect(f4.roomNumber).toBe('4-01')
    expect(f4.roomName).toBe('Cybersecurity Laboratory')
  })

  it('leaves stairwell bounds clear for vertical floor-to-floor navigation', () => {
    expect(STAIRWELL_BOUNDS.minX).toBe(10.5)
    expect(STAIRWELL_BOUNDS.maxX).toBe(15.5)
  })

  it('maintains a replaceable AssetManifest for PBR & GLB props', () => {
    expect(Object.keys(ASSET_MANIFEST).length).toBeGreaterThanOrEqual(8)
    const rack = getAssetEntry('server-rack')
    expect(rack).not.toBeNull()
    expect(rack.dimensions).toHaveLength(3)
    expect('modelUrl' in rack).toBe(true)
  })

  it('opens ElevatorModal and teleports player to selected floor', () => {
    useWorld3dStore.getState().openElevatorModal()
    render(<ElevatorModal />)

    const floor3Btn = screen.getByText(/Third Floor — SOC Defense Center/i)
    fireEvent.click(floor3Btn)

    const state = useWorld3dStore.getState()
    expect(state.interaction.isElevatorOpen).toBe(false)
    expect(state.interaction.pendingTeleport[1]).toBeCloseTo(3 * FLOOR_HEIGHT + 1.1, 2)
  })
})
