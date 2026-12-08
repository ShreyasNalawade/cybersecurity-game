/**
 * BuildingLayout — Spatial definition of the CyberOps HQ 3D building.
 * Defines rooms, bounds (for location HUD detection), and interactable equipment.
 */

export const HQ_ROOMS = [
  {
    id: 'lobby',
    name: 'HQ Security Lobby',
    zone: 'PUBLIC_ACCESS',
    bounds: { minX: -14, maxX: 14, minZ: 4, maxZ: 14 },
    accent: '#10b981',
  },
  {
    id: 'ops-bullpen',
    name: 'Linux Operations Bullpen',
    zone: 'INTERNAL_OPS',
    bounds: { minX: -14, maxX: 0, minZ: -12, maxZ: 4 },
    accent: '#06b6d4',
  },
  {
    id: 'server-room',
    name: 'Core Datacenter & Server Vault',
    zone: 'RESTRICTED_INFRA',
    bounds: { minX: 0, maxX: 14, minZ: -12, maxZ: 4 },
    accent: '#3b82f6',
  },
  {
    id: 'soc-warroom',
    name: 'SOC Cyber Defense War Room',
    zone: 'LEVEL_5_SOC',
    bounds: { minX: -8, maxX: 8, minZ: -22, maxZ: -12 },
    accent: '#f43f5e',
  },
]

export const INTERACTABLE_DEVICES = [
  {
    id: 'desk-initiate-01',
    type: 'workstation',
    title: 'Ops Workstation Alpha',
    subtitle: 'Ubuntu 24.04 • General Linux Terminal',
    roomId: 'ops-bullpen',
    position: [-7, 0, -2],
    rotation: [0, Math.PI / 2, 0],
    targetRoute: 'terminal',
    levelId: 0,
  },
  {
    id: 'desk-operator-02',
    type: 'workstation',
    title: 'SysAdmin Console Beta',
    subtitle: 'Permissions, Users & Pipeline Lab',
    roomId: 'ops-bullpen',
    position: [-7, 0, -7],
    rotation: [0, Math.PI / 2, 0],
    targetRoute: 'terminal',
    levelId: 5,
  },
  {
    id: 'rack-prod-01',
    type: 'server-rack',
    title: 'Prod Rack A (lq-server-01)',
    subtitle: 'Systemd Services, Nginx & APT Node',
    roomId: 'server-room',
    position: [6, 0, -3],
    rotation: [0, -Math.PI / 2, 0],
    targetRoute: 'terminal',
    levelId: 12,
  },
  {
    id: 'rack-net-02',
    type: 'server-rack',
    title: 'Core Gateway & UFW Rack',
    subtitle: 'Interfaces, Sockets & Firewall Hardening',
    roomId: 'server-room',
    position: [6, 0, -8],
    rotation: [0, -Math.PI / 2, 0],
    targetRoute: 'terminal',
    levelId: 18,
  },
  {
    id: 'soc-mainframe-01',
    type: 'security-terminal',
    title: 'SOC Incident Command Desk',
    subtitle: 'Live Threat Hunting & Containment',
    roomId: 'soc-warroom',
    position: [0, 0, -18],
    rotation: [0, 0, 0],
    targetRoute: 'terminal',
    levelId: 20,
  },
]

export function detectRoomAtPosition(x, z) {
  for (const room of HQ_ROOMS) {
    const { minX, maxX, minZ, maxZ } = room.bounds
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return room
    }
  }
  return {
    id: 'corridor',
    name: 'HQ Corridor',
    zone: 'INTERNAL_OPS',
    accent: '#94a3b8',
  }
}
