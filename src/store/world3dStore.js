import { create } from 'zustand'
import { detectLocationAtPosition } from '../game/world/BuildingLayout.js'
import { getStoryMissionById } from '../game/missions/StoryMissions.js'
import { triggerIncidentInCluster } from '../engine/soc/RedTeamLabEngine.js'

const DEFAULT_INVENTORY = [
  {
    id: 'keycard-ops',
    name: 'Operations Keycard (Level 2)',
    category: 'Access',
    description: 'Grants physical entry to the Linux Operations Bullpen and Server Vault.',
    quantity: 1,
  },
  {
    id: 'usb-forensics',
    name: 'Live Forensics USB',
    category: 'Tool',
    description: 'Contains read-only incident response tools (sha256sum, tcpdump, strings).',
    quantity: 1,
  },
  {
    id: 'console-cable',
    name: 'USB-to-Serial Console Cable',
    category: 'Hardware',
    description: 'Direct out-of-band connection cable for headless server racks.',
    quantity: 1,
  },
]

export const useWorld3dStore = create((set, get) => ({
  // 1. World state
  world: {
    phase: 'menu', // 'menu' | 'loading' | 'playing' | 'paused'
    loadingProgress: 0,
    loadingMessage: 'Initializing 3D World...',
    serverPowerOnline: true,
    alertState: 'NOMINAL',
  },

  // 2. Player state
  player: {
    position: [0, 1.1, 10],
    rotationY: Math.PI,
    isMoving: false,
    isSprinting: false,
    isGrounded: true,
    animState: 'idle', // 'idle' | 'walk' | 'run' | 'jump' | 'land' | 'turn' | 'sit'
    stamina: 100, // 0-100 non-combat operative stamina
    statusLabel: 'OPERATIONAL',
    flashlightOn: false,
  },

  // 3. Camera state
  camera: {
    mode: 'third-person', // 'third-person' | 'workstation'
    viewPreset: 'standard', // 'standard' | 'close' | 'wide'
    distance: 5.8,
    minDistance: 2.2,
    heightOffset: 1.5,
    yaw: 0,
    pitch: 0.24,
  },

  // 4. Current location
  location: {
    floorIndex: 0,
    floorCode: 'G',
    floorName: 'Ground Floor — Reception & Security',
    roomId: 'gf-lobby',
    roomNumber: 'G-01',
    roomName: 'Main Lobby',
    zone: 'PUBLIC_ACCESS',
    accent: '#10b981',
  },

  // 5. Interaction state
  interaction: {
    nearbyTarget: null,
    activeTerminalDevice: null,
    isTerminalOpen: false,
    activeEquipmentDevice: null,
    isEquipmentOpen: false,
    isElevatorOpen: false,
    pendingTeleport: null, // [x, y, z] consumed by PlayerAvatar
    rackDoorsOpen: {}, // { [rackId]: boolean }
    equipmentPower: {
      'f2-rack-core': true,
      'f2-net-switch': true,
    },
    cableConnected: {
      'f2-rack-core': true,
      'f2-net-switch': true,
    },
    portConnections: {
      'GW-WAN': true,
      'SW-P1': true,
      'SW-P2': true,
      'SW-P3': true,
      'SW-P4': true,
      'SW-P5': true,
      'SW-P6': true,
    },
    heldCable: null, // { id, type: 'Cat6A RJ45', pinout: 'T568B' } | null
    pickedUpCableProp: false,
  },

  // 6. Mission state (synced with StoryMissions & Linux Quest levels)
  mission: {
    activeTitle: 'Talk to Samira Patel (Helpdesk) in the Lobby',
    showTracker: true,
    isMapPanelOpen: false,
    activeStoryMissionId: null,
    completedStoryMissionIds: [],
    timeRemainingSec: null,
  },

  // 6b. NPC Dialogue state
  npcDialogue: {
    isOpen: false,
    activeNpc: null,
  },

  // 6c. Blue Team SOC & Red Team Lab state
  cyberOps: {
    isSocOpen: false,
    isRedLabOpen: false,
    activeIncidents: ['INC-01'],
    resolvedIncidents: [],
    eventTimeline: [
      {
        id: 'EVT-INIT-1',
        timestamp: '08:05:00',
        source: 'SIEM',
        incidentId: 'INC-01',
        machineId: 'server-01',
        severity: 'HIGH',
        mitreId: 'T1110',
        message: '[SIEM] Baseline SSH brute-force sensor armed on SERVER-01',
      },
    ],
  },

  // 7. Inventory
  inventory: {
    items: DEFAULT_INVENTORY,
    selectedItemId: 'keycard-ops',
    isOpen: false,
  },

  // 8. Game settings
  settings: {
    graphicsQuality: 'medium', // 'low' | 'medium' | 'high'
    shadows: true,
    fov: 58,
    cameraSensitivity: 1.0,
    masterVolume: 0.4,
    muted: false,
    showMinimap: true,
    isOpen: false,
    isControlsOpen: false,
  },

  // Actions
  startNewSession() {
    set((s) => ({
      world: {
        ...s.world,
        phase: 'loading',
        loadingProgress: 10,
        loadingMessage: 'Loading CyberOps HQ Geometry & Physics...',
      },
    }))
  },

  setLoadingProgress(progress, message) {
    set((s) => ({
      world: {
        ...s.world,
        loadingProgress: progress,
        loadingMessage: message || s.world.loadingMessage,
        phase: progress >= 100 ? 'playing' : s.world.phase,
      },
    }))
  },

  setGamePhase(phase) {
    set((s) => ({
      world: { ...s.world, phase },
    }))
  },

  togglePause() {
    const { world, interaction, inventory, settings, npcDialogue, cyberOps, mission } = get()
    if (settings.isControlsOpen) {
      set((s) => ({ settings: { ...s.settings, isControlsOpen: false } }))
      return
    }
    if (mission.isMapPanelOpen) {
      set((s) => ({ mission: { ...s.mission, isMapPanelOpen: false } }))
      return
    }
    if (cyberOps.isSocOpen) {
      set((s) => ({ cyberOps: { ...s.cyberOps, isSocOpen: false } }))
      return
    }
    if (cyberOps.isRedLabOpen) {
      set((s) => ({ cyberOps: { ...s.cyberOps, isRedLabOpen: false } }))
      return
    }
    if (npcDialogue.isOpen) {
      set({ npcDialogue: { isOpen: false, activeNpc: null } })
      return
    }
    if (interaction.isElevatorOpen) {
      set((s) => ({ interaction: { ...s.interaction, isElevatorOpen: false } }))
      return
    }
    if (interaction.isEquipmentOpen) {
      set((s) => ({ interaction: { ...s.interaction, isEquipmentOpen: false, activeEquipmentDevice: null } }))
      return
    }
    if (interaction.isTerminalOpen) {
      get().closeTerminalInteraction()
      return
    }
    if (inventory.isOpen) {
      set((s) => ({ inventory: { ...s.inventory, isOpen: false } }))
      return
    }
    if (settings.isOpen) {
      set((s) => ({ settings: { ...s.settings, isOpen: false } }))
      return
    }
    if (world.phase === 'playing') {
      set((s) => ({ world: { ...s.world, phase: 'paused' } }))
    } else if (world.phase === 'paused') {
      set((s) => ({ world: { ...s.world, phase: 'playing' } }))
    }
  },

  updatePlayerTransform(position, rotationY, isMoving, isSprinting = false, extra = {}) {
    const loc = detectLocationAtPosition(position[0], position[1], position[2])
    const prevRoomId = get().location.roomId
    set((s) => ({
      player: {
        ...s.player,
        position,
        rotationY,
        isMoving,
        isSprinting,
        ...extra,
      },
      location:
        loc.roomId !== prevRoomId
          ? loc
          : s.location,
    }))
  },

  openElevatorModal() {
    set((s) => ({
      interaction: { ...s.interaction, isElevatorOpen: true },
    }))
  },

  closeElevatorModal() {
    set((s) => ({
      interaction: { ...s.interaction, isElevatorOpen: false },
    }))
  },

  teleportToFloor(floorIndex) {
    const targetY = floorIndex * 4.5 + 1.1
    set((s) => ({
      interaction: {
        ...s.interaction,
        isElevatorOpen: false,
        pendingTeleport: [-11.2, targetY, 10.5],
      },
    }))
  },

  clearPendingTeleport() {
    set((s) => ({
      interaction: { ...s.interaction, pendingTeleport: null },
    }))
  },

  setNearbyTarget(target) {
    const prev = get().interaction.nearbyTarget
    if (prev?.id === target?.id) return
    set((s) => ({
      interaction: { ...s.interaction, nearbyTarget: target },
    }))
  },

  openTerminalInteraction(device = null) {
    const target = device || get().interaction.nearbyTarget
    if (!target) return
    set((s) => ({
      interaction: {
        ...s.interaction,
        activeTerminalDevice: target,
        isTerminalOpen: true,
      },
      camera: {
        ...s.camera,
        mode: 'workstation',
      },
      player: {
        ...s.player,
        animState: 'sit',
        statusLabel: 'WORKSTATION_LINK',
      },
    }))
  },

  closeTerminalInteraction() {
    set((s) => ({
      interaction: {
        ...s.interaction,
        activeTerminalDevice: null,
        isTerminalOpen: false,
      },
      camera: {
        ...s.camera,
        mode: 'third-person',
      },
      player: {
        ...s.player,
        animState: 'idle',
        statusLabel: 'OPERATIONAL',
      },
    }))
  },

  openEquipmentInspector(device) {
    set((s) => ({
      interaction: {
        ...s.interaction,
        activeEquipmentDevice: device,
        isEquipmentOpen: true,
      },
    }))
  },

  closeEquipmentInspector() {
    set((s) => ({
      interaction: {
        ...s.interaction,
        activeEquipmentDevice: null,
        isEquipmentOpen: false,
      },
    }))
  },

  toggleRackDoor(rackId) {
    set((s) => ({
      interaction: {
        ...s.interaction,
        rackDoorsOpen: {
          ...s.interaction.rackDoorsOpen,
          [rackId]: !s.interaction.rackDoorsOpen[rackId],
        },
      },
    }))
  },

  setEquipmentPower(deviceId, powered) {
    set((s) => ({
      interaction: {
        ...s.interaction,
        equipmentPower: {
          ...s.interaction.equipmentPower,
          [deviceId]: powered,
        },
      },
    }))
  },

  setCableConnected(deviceId, connected) {
    set((s) => ({
      interaction: {
        ...s.interaction,
        cableConnected: {
          ...s.interaction.cableConnected,
          [deviceId]: connected,
        },
      },
    }))
  },

  setPortConnection(portId, connected) {
    set((s) => ({
      interaction: {
        ...s.interaction,
        portConnections: {
          ...s.interaction.portConnections,
          [portId]: connected,
        },
      },
    }))
  },

  pickupNetworkCable() {
    set((s) => ({
      interaction: {
        ...s.interaction,
        heldCable: { id: 'cat6-patch-01', type: 'Cat6A RJ45', pinout: 'T568B (EIA/TIA)' },
        pickedUpCableProp: true,
      },
      inventory: s.inventory.items.some((i) => i.id === 'cat6-patch')
        ? s.inventory
        : {
            ...s.inventory,
            items: [
              ...s.inventory.items,
              {
                id: 'cat6-patch',
                name: 'Cat6A Ethernet Patch Cable',
                category: 'Network',
                description: 'RJ45 T568B shielded copper patch cable (10 Gbps rated).',
                quantity: 1,
              },
            ],
          },
    }))
  },

  toggleInventory(force) {
    set((s) => ({
      inventory: {
        ...s.inventory,
        isOpen: typeof force === 'boolean' ? force : !s.inventory.isOpen,
      },
    }))
  },

  selectInventoryItem(itemId) {
    set((s) => ({
      inventory: { ...s.inventory, selectedItemId: itemId },
    }))
  },

  toggleSettings(force) {
    set((s) => ({
      settings: {
        ...s.settings,
        isOpen: typeof force === 'boolean' ? force : !s.settings.isOpen,
      },
    }))
  },

  updateSettings(partial) {
    set((s) => ({
      settings: { ...s.settings, ...partial },
    }))
  },

  updateCamera(partial) {
    set((s) => ({
      camera: { ...s.camera, ...partial },
    }))
  },

  openNpcDialogue(npc) {
    set({ npcDialogue: { isOpen: true, activeNpc: npc } })
  },

  closeNpcDialogue() {
    set({ npcDialogue: { isOpen: false, activeNpc: null } })
  },

  acceptStoryMission(missionId, cluster) {
    const mission = getStoryMissionById(missionId)
    if (!mission) return
    if (typeof mission.setup === 'function' && cluster) {
      mission.setup(cluster, { getState: get })
    }
    set((s) => ({
      mission: {
        ...s.mission,
        activeStoryMissionId: mission.id,
        activeTitle: mission.title,
        timeRemainingSec: mission.timeLimitSec || null,
      },
      world: {
        ...s.world,
        alertState: mission.triggersAlert ? 'CRITICAL' : s.world.alertState,
      },
    }))
  },

  completeStoryMission(missionId) {
    set((s) => {
      const completed = new Set(s.mission.completedStoryMissionIds)
      completed.add(missionId)
      return {
        mission: {
          ...s.mission,
          activeStoryMissionId: s.mission.activeStoryMissionId === missionId ? null : s.mission.activeStoryMissionId,
          completedStoryMissionIds: Array.from(completed),
          timeRemainingSec: null,
        },
        world: {
          ...s.world,
          alertState: 'NOMINAL',
        },
      }
    })
  },

  tickMissionTimer(deltaSec) {
    const rem = get().mission.timeRemainingSec
    if (rem === null || rem === undefined || rem <= 0) return
    set((s) => ({
      mission: {
        ...s.mission,
        timeRemainingSec: Math.max(0, rem - deltaSec),
      },
    }))
  },

  openSocOperations() {
    set((s) => ({ cyberOps: { ...s.cyberOps, isSocOpen: true } }))
  },

  closeSocOperations() {
    set((s) => ({ cyberOps: { ...s.cyberOps, isSocOpen: false } }))
  },

  openRedTeamLab() {
    set((s) => ({ cyberOps: { ...s.cyberOps, isRedLabOpen: true } }))
  },

  closeRedTeamLab() {
    set((s) => ({ cyberOps: { ...s.cyberOps, isRedLabOpen: false } }))
  },

  triggerCyberIncident(incidentId, cluster, source = 'RED_TEAM') {
    const evt = triggerIncidentInCluster(incidentId, cluster, source)
    if (!evt) return null
    set((s) => {
      const active = new Set(s.cyberOps.activeIncidents)
      active.add(incidentId)
      const resolved = s.cyberOps.resolvedIncidents.filter((id) => id !== incidentId)
      return {
        cyberOps: {
          ...s.cyberOps,
          activeIncidents: Array.from(active),
          resolvedIncidents: resolved,
          eventTimeline: [evt, ...s.cyberOps.eventTimeline].slice(0, 50),
        },
        world: { ...s.world, alertState: 'CRITICAL' },
      }
    })
    return evt
  },

  markCyberIncidentResolved(incidentId) {
    set((s) => {
      const resolved = new Set(s.cyberOps.resolvedIncidents)
      resolved.add(incidentId)
      const active = s.cyberOps.activeIncidents.filter((id) => id !== incidentId)
      const evt = {
        id: `EVT-RES-${Date.now()}`,
        timestamp: new Date().toTimeString().slice(0, 8),
        source: 'BLUE_TEAM',
        incidentId,
        severity: 'INFO',
        message: `[BLUE_TEAM] Incident ${incidentId} verified contained and resolved.`,
      }
      return {
        cyberOps: {
          ...s.cyberOps,
          activeIncidents: active,
          resolvedIncidents: Array.from(resolved),
          eventTimeline: [evt, ...s.cyberOps.eventTimeline].slice(0, 50),
        },
        world: { ...s.world, alertState: active.length > 0 ? 'CRITICAL' : 'NOMINAL' },
      }
    })
  },

  toggleFlashlight() {
    set((s) => ({
      player: { ...s.player, flashlightOn: !s.player.flashlightOn },
    }))
  },

  cycleCameraView() {
    const curr = get().camera.viewPreset
    const next = curr === 'standard' ? 'close' : curr === 'close' ? 'wide' : 'standard'
    const dist = next === 'close' ? 3.8 : next === 'wide' ? 8.2 : 5.8
    set((s) => ({
      camera: { ...s.camera, viewPreset: next, distance: dist },
    }))
  },

  toggleObjectivesTracker() {
    set((s) => ({
      mission: { ...s.mission, showTracker: !s.mission.showTracker },
    }))
  },

  toggleMissionPanel(force) {
    set((s) => ({
      mission: { ...s.mission, isMapPanelOpen: typeof force === 'boolean' ? force : !s.mission.isMapPanelOpen },
    }))
  },

  toggleControlsModal(force) {
    set((s) => ({
      settings: { ...s.settings, isControlsOpen: typeof force === 'boolean' ? force : !s.settings.isControlsOpen },
    }))
  },

  addInventoryItem(item) {
    set((s) => {
      if (s.inventory.items.some((i) => i.id === item.id)) return s
      return {
        inventory: { ...s.inventory, items: [...s.inventory.items, item] },
      }
    })
  },
}))
