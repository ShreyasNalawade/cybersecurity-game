/**
 * BuildingLayout — 5-Story CyberTech Corporate Headquarters.
 * Floor 0 (y=0.0): Ground Floor (Reception, Security Desk, Lobby, Elevator, Staircase)
 * Floor 1 (y=4.5): First Floor (IT Office, Employee Workstations, Meeting Room, IT Manager Cabin)
 * Floor 2 (y=9.0): Second Floor (Data Center, Server Room, Network Equipment Room, Storage Room)
 * Floor 3 (y=13.5): Third Floor (SOC Operations Room, Monitoring Room, Incident Response Room)
 * Floor 4 (y=18.0): Fourth Floor (Cybersecurity Laboratory, Training Laboratory, Network Testing Room)
 */

export const FLOOR_HEIGHT = 4.5
export const BUILDING_BOUNDS = { minX: -16, maxX: 16, minZ: -14, maxZ: 14 }
export const STAIRWELL_BOUNDS = { minX: 10.5, maxX: 15.5, minZ: 4, maxZ: 13 }
export const ELEVATOR_POS = [-13.5, 0, 10.5]

export const FLOORS = [
  { index: 0, code: 'G', name: 'Ground Floor — Reception & Security', y: 0 },
  { index: 1, code: '1F', name: 'First Floor — IT Operations', y: 4.5 },
  { index: 2, code: '2F', name: 'Second Floor — Datacenter & Infrastructure', y: 9.0 },
  { index: 3, code: '3F', name: 'Third Floor — SOC Defense Center', y: 13.5 },
  { index: 4, code: '4F', name: 'Fourth Floor — Cybersecurity & Training Labs', y: 18.0 },
]

export const HQ_ROOMS = [
  // GROUND FLOOR (0)
  { id: 'gf-lobby', floor: 0, roomNumber: 'G-01', name: 'Main Lobby', zone: 'PUBLIC_ACCESS', accent: '#10b981', bounds: { minX: -10, maxX: 10, minZ: -4, maxZ: 13 } },
  { id: 'gf-reception', floor: 0, roomNumber: 'G-02', name: 'Reception', zone: 'PUBLIC_ACCESS', accent: '#10b981', bounds: { minX: -15.5, maxX: 0, minZ: -13.5, maxZ: -4 } },
  { id: 'gf-security', floor: 0, roomNumber: 'G-03', name: 'Security Desk', zone: 'SECURITY_CHECKPOINT', accent: '#f59e0b', bounds: { minX: 0, maxX: 15.5, minZ: -13.5, maxZ: -4 } },
  { id: 'gf-elevator', floor: 0, roomNumber: 'G-ELV', name: 'Elevator Bay', zone: 'TRANSIT', accent: '#38bdf8', bounds: { minX: -15.5, maxX: -10, minZ: 4, maxZ: 13 } },
  { id: 'gf-stairs', floor: 0, roomNumber: 'G-STR', name: 'Staircase', zone: 'TRANSIT', accent: '#94a3b8', bounds: { minX: 10, maxX: 15.5, minZ: 4, maxZ: 13 } },

  // FIRST FLOOR (1)
  { id: 'f1-it-office', floor: 1, roomNumber: '1-01', name: 'IT Office', zone: 'INTERNAL_OPS', accent: '#06b6d4', bounds: { minX: -15.5, maxX: 0, minZ: 2, maxZ: 10 } },
  { id: 'f1-workstations', floor: 1, roomNumber: '1-02', name: 'Employee Workstations', zone: 'INTERNAL_OPS', accent: '#06b6d4', bounds: { minX: -15.5, maxX: 0, minZ: -13.5, maxZ: -2 } },
  { id: 'f1-meeting', floor: 1, roomNumber: '1-03', name: 'Meeting Room', zone: 'INTERNAL_OPS', accent: '#38bdf8', bounds: { minX: 0, maxX: 15.5, minZ: -13.5, maxZ: -2 } },
  { id: 'f1-manager', floor: 1, roomNumber: '1-04', name: 'IT Manager Cabin', zone: 'MANAGEMENT', accent: '#818cf8', bounds: { minX: 0, maxX: 10, minZ: 2, maxZ: 13 } },

  // SECOND FLOOR (2)
  { id: 'f2-datacenter', floor: 2, roomNumber: '2-01', name: 'Data Center', zone: 'RESTRICTED_INFRA', accent: '#3b82f6', bounds: { minX: -15.5, maxX: 0, minZ: -13.5, maxZ: -2 } },
  { id: 'f2-server-room', floor: 2, roomNumber: '2-02', name: 'Server Room', zone: 'RESTRICTED_INFRA', accent: '#3b82f6', bounds: { minX: 0, maxX: 15.5, minZ: -13.5, maxZ: -2 } },
  { id: 'f2-network', floor: 2, roomNumber: '2-03', name: 'Network Equipment Room', zone: 'RESTRICTED_INFRA', accent: '#0ea5e9', bounds: { minX: -15.5, maxX: 0, minZ: 2, maxZ: 10 } },
  { id: 'f2-storage', floor: 2, roomNumber: '2-04', name: 'Storage Room', zone: 'UTILITY', accent: '#64748b', bounds: { minX: 0, maxX: 10, minZ: 2, maxZ: 13 } },

  // THIRD FLOOR (3)
  { id: 'f3-soc-ops', floor: 3, roomNumber: '3-01', name: 'SOC Operations Room', zone: 'LEVEL_5_SOC', accent: '#f43f5e', bounds: { minX: -15.5, maxX: 0, minZ: -13.5, maxZ: -2 } },
  { id: 'f3-monitoring', floor: 3, roomNumber: '3-02', name: 'Monitoring Room', zone: 'LEVEL_5_SOC', accent: '#fb7185', bounds: { minX: 0, maxX: 15.5, minZ: -13.5, maxZ: -2 } },
  { id: 'f3-incident', floor: 3, roomNumber: '3-03', name: 'Incident Response Room', zone: 'LEVEL_5_SOC', accent: '#e11d48', bounds: { minX: -10, maxX: 10, minZ: 2, maxZ: 13 } },

  // FOURTH FLOOR (4)
  { id: 'f4-cyber-lab', floor: 4, roomNumber: '4-01', name: 'Cybersecurity Laboratory', zone: 'R_AND_D_LAB', accent: '#a855f7', bounds: { minX: -15.5, maxX: 0, minZ: -13.5, maxZ: -2 } },
  { id: 'f4-training-lab', floor: 4, roomNumber: '4-02', name: 'Training Laboratory', zone: 'R_AND_D_LAB', accent: '#c084fc', bounds: { minX: 0, maxX: 15.5, minZ: -13.5, maxZ: -2 } },
  { id: 'f4-net-test', floor: 4, roomNumber: '4-03', name: 'Network Testing Room', zone: 'R_AND_D_LAB', accent: '#8b5cf6', bounds: { minX: -10, maxX: 10, minZ: 2, maxZ: 13 } },
]

export const INTERACTABLE_DEVICES = [
  {
    id: 'gf-sec-console',
    machineId: 'workstation-01',
    type: 'workstation',
    title: 'WORKSTATION-01 (Lobby Terminal)',
    subtitle: '10.10.20.101 • Ubuntu 24.04 Desktop',
    roomId: 'gf-security',
    position: [6, 0, -9],
    rotation: [0, 0, 0],
    levelId: 0,
  },
  {
    id: 'f1-ws-alpha',
    machineId: 'workstation-01',
    type: 'workstation',
    title: 'WORKSTATION-01 (IT Ops Desk)',
    subtitle: '10.10.20.101 • Ubuntu 24.04 Desktop',
    roomId: 'f1-workstations',
    position: [-8, 4.5, -8],
    rotation: [0, 0, 0],
    levelId: 5,
  },
  {
    id: 'f2-rack-core',
    machineId: 'server-01',
    type: 'server-rack',
    title: 'SERVER-01 (Rack A / Unit 12)',
    subtitle: '10.10.20.10 • Web Server (Apache2)',
    roomId: 'f2-server-room',
    position: [7, 9.0, -8],
    rotation: [0, 0, 0],
    levelId: 12,
  },
  {
    id: 'f2-rack-db',
    machineId: 'server-02',
    type: 'server-rack',
    title: 'SERVER-02 (Rack A / Unit 08)',
    subtitle: '10.10.20.20 • Database Server (PostgreSQL)',
    roomId: 'f2-server-room',
    position: [11, 9.0, -8],
    rotation: [0, 0, 0],
    levelId: 13,
  },
  {
    id: 'f2-rack-app',
    machineId: 'server-03',
    type: 'server-rack',
    title: 'SERVER-03 (Rack B / Unit 10)',
    subtitle: '10.10.20.30 • Application Server (API)',
    roomId: 'f2-datacenter',
    position: [-8, 9.0, -8],
    rotation: [0, 0, 0],
    levelId: 14,
  },
  {
    id: 'f2-net-switch',
    machineId: 'server-01',
    type: 'network-equipment',
    title: 'Core Network & Firewall Rack (NET-2B)',
    subtitle: 'Switch, Router, Firewall & Patch Panel',
    roomId: 'f2-network',
    position: [-7, 9.0, 6],
    rotation: [0, Math.PI, 0],
    levelId: 15,
  },
  {
    id: 'f3-mon-srv',
    machineId: 'server-04',
    type: 'server-rack',
    title: 'SERVER-04 (Monitoring Server)',
    subtitle: '10.10.20.40 • Prometheus & Alertmanager',
    roomId: 'f3-monitoring',
    position: [7, 13.5, -8],
    rotation: [0, 0, 0],
    levelId: 19,
  },
  {
    id: 'f3-soc-cmd',
    machineId: 'soc-01',
    type: 'security-terminal',
    title: 'SOC-01 (Security Monitoring)',
    subtitle: '10.10.20.201 • Threat Hunting & Containment',
    roomId: 'f3-soc-ops',
    position: [-7, 13.5, -8],
    rotation: [0, 0, 0],
    levelId: 20,
  },
  {
    id: 'f4-lab-node',
    machineId: 'workstation-01',
    type: 'workstation',
    title: 'CyberLab Sandbox Node',
    subtitle: '10.10.20.101 • Forensics & Hardening Bench',
    roomId: 'f4-cyber-lab',
    position: [-7, 18.0, -8],
    rotation: [0, 0, 0],
    levelId: 25,
  },
  {
    id: 'f4-red-lab',
    machineId: 'workstation-01',
    type: 'red-team-console',
    title: 'Red Team Training Sandbox',
    subtitle: '10.99.0.0/24 • Authorized Attack Simulation',
    roomId: 'f4-training-lab',
    position: [7, 18.0, -8],
    rotation: [0, 0, 0],
    levelId: 26,
  },
]

export function detectFloorIndex(y) {
  const idx = Math.round((y - 0.5) / FLOOR_HEIGHT)
  return Math.max(0, Math.min(4, idx))
}

export function detectLocationAtPosition(x, y, z) {
  const floorIdx = detectFloorIndex(y)
  const floorObj = FLOORS[floorIdx]

  for (const room of HQ_ROOMS) {
    if (room.floor !== floorIdx) continue
    const { minX, maxX, minZ, maxZ } = room.bounds
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return {
        floorIndex: floorIdx,
        floorCode: floorObj.code,
        floorName: floorObj.name,
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomName: room.name,
        zone: room.zone,
        accent: room.accent,
      }
    }
  }

  return {
    floorIndex: floorIdx,
    floorCode: floorObj.code,
    floorName: floorObj.name,
    roomId: `f${floorIdx}-hallway`,
    roomNumber: `${floorObj.code}-HALL`,
    roomName: `${floorObj.code} Central Hallway`,
    zone: 'INTERNAL_CORRIDOR',
    accent: '#94a3b8',
  }
}

// Backwards-compatible helper
export function detectRoomAtPosition(x, z, y = 0) {
  const loc = detectLocationAtPosition(x, y, z)
  return { id: loc.roomId, name: loc.roomName, zone: loc.zone, accent: loc.accent }
}
