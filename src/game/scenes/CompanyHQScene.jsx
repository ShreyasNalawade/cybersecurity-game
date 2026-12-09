import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PhysicsWorld } from '../physics/PhysicsWorld.jsx'
import { LightingRig } from '../environment/LightingRig.jsx'
import { BuildingStructure } from '../environment/BuildingStructure.jsx'
import { PlayerAvatar } from '../character/PlayerAvatar.jsx'
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.jsx'
import { InteractableObject } from '../interactions/InteractableObject.jsx'
import { ServerRack } from '../objects/ServerRack.jsx'
import { NetworkEquipmentRack } from '../objects/NetworkEquipmentRack.jsx'
import { NetworkCableProp } from '../objects/NetworkCableProp.jsx'
import { WorkstationDesk } from '../objects/WorkstationDesk.jsx'
import { WaypointMarker } from '../objects/WaypointMarker.jsx'
import { NpcAgent } from '../npc/NpcAgent.jsx'
import { HQ_NPCS } from '../npc/NpcRegistry.js'
import { BuildingDoor } from '../objects/BuildingDoor.jsx'
import { ElevatorSystem } from '../objects/ElevatorSystem.jsx'
import {
  ConferenceTable,
  CoolingUnit,
  LabBench,
  OfficeWhiteboard,
  PottedPlant,
  ReceptionDesk,
  SocMonitorWall,
  StorageCrates,
  WaitingSofa,
} from '../objects/RoomProps.jsx'
import { INTERACTABLE_DEVICES } from '../world/BuildingLayout.js'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { AssetRegistry } from '../core/AssetRegistry.js'
import { disposeObject3D } from '../../utils/disposal.js'

export function CompanyHQScene({ keysRef, pollGamepad }) {
  const { scene } = useThree()
  const rackDoorsOpen = useWorld3dStore((s) => s.interaction.rackDoorsOpen)
  const equipmentPower = useWorld3dStore((s) => s.interaction.equipmentPower)
  const portConnections = useWorld3dStore((s) => s.interaction.portConnections)
  const alertState = useWorld3dStore((s) => s.world.alertState)
  const activeTerminalId = useWorld3dStore((s) => s.interaction.activeTerminalDevice?.id)
  const openEquipmentInspector = useWorld3dStore((s) => s.openEquipmentInspector)
  const openSocOperations = useWorld3dStore((s) => s.openSocOperations)
  const openRedTeamLab = useWorld3dStore((s) => s.openRedTeamLab)

  useEffect(() => {
    return () => {
      disposeObject3D(scene)
      AssetRegistry.disposeAll()
    }
  }, [scene])

  return (
    <>
      <LightingRig />

      <PhysicsWorld>
        <ThirdPersonCamera pollGamepad={pollGamepad} />
        <BuildingStructure />
        <ElevatorSystem />
        <PlayerAvatar keysRef={keysRef} pollGamepad={pollGamepad} />

        {/* Floor 0: Ground Floor Reception, Sofas & Plants */}
        <ReceptionDesk position={[-7, 0, -8]} />
        <WaitingSofa position={[5.5, 0, 8]} rotation={[0, Math.PI, 0]} />
        <PottedPlant position={[-8.5, 0, 11.5]} />
        <PottedPlant position={[8.5, 0, 11.5]} />
        <BuildingDoor id="door-g-rec" label="G-02 Reception" position={[-6, 0, -4]} />
        <BuildingDoor id="door-g-sec" label="G-03 Security Desk" position={[6, 0, -4]} defaultOpen />

        {/* Floor 1: First Floor IT Office, Desks, Whiteboard & Meeting Room */}
        <BuildingDoor id="door-1-ws" label="1-02 Workstations" position={[-7, 4.5, -2]} />
        <BuildingDoor id="door-1-mtg" label="1-03 Meeting Room" position={[7, 4.5, -2]} />
        <ConferenceTable position={[7, 4.5, -8]} />
        <OfficeWhiteboard position={[7, 6.4, -13.7]} />
        <PottedPlant position={[-13, 4.5, -12]} />

        {/* Floor 2: Second Floor Data Center, Cooling & Server Equipment */}
        <BuildingDoor id="door-2-dc" label="2-01 Data Center" position={[-7, 9.0, -2]} />
        <BuildingDoor id="door-2-srv" label="2-02 Server Room" position={[7, 9.0, -2]} />
        <CoolingUnit position={[13.5, 9.0, -12]} />
        <group position={[-10, 9.0, -8]}>
          <ServerRack rackId="DC-01" statusColor="#3b82f6" />
        </group>
        <group position={[-7, 9.0, -8]}>
          <ServerRack rackId="DC-02" statusColor="#10b981" />
        </group>
        <group position={[10, 9.0, -8]}>
          <ServerRack rackId="SRV-03" statusColor="#0ea5e9" />
        </group>
        <StorageCrates position={[4, 9.0, 7]} />

        {/* Floor 3: Third Floor SOC Operations */}
        <BuildingDoor id="door-3-soc" label="3-01 SOC Operations" position={[-7, 13.5, -2]} />
        <BuildingDoor id="door-3-mon" label="3-02 Monitoring" position={[7, 13.5, -2]} />
        <SocMonitorWall position={[-7, 13.5, -13.2]} />

        {/* Floor 4: Fourth Floor Cybersecurity Labs */}
        <BuildingDoor id="door-4-lab" label="4-01 Cyber Lab" position={[-7, 18.0, -2]} />
        <BuildingDoor id="door-4-trn" label="4-02 Training Lab" position={[7, 18.0, -2]} />
        <LabBench position={[7, 18.0, -8]} />

        {/* Physical Pickable Cat6A Cable in 2F Network Equipment Room */}
        <NetworkCableProp position={[-4.5, 9.0, 6]} />

        {/* In-World Mission Waypoint Beacon */}
        <WaypointMarker />

        {/* 9 HQ NPCs */}
        {HQ_NPCS.map((npc) => (
          <NpcAgent key={npc.id} npc={npc} />
        ))}

        {/* Interactive Workstations, Server Racks, SOC & Red Team Lab */}
        {INTERACTABLE_DEVICES.map((device) => {
          const isHardware = device.type === 'server-rack' || device.type === 'network-equipment'
          const isSoc = device.type === 'security-terminal'
          const isRed = device.type === 'red-team-console'
          const handleAction = isHardware
            ? () => openEquipmentInspector(device)
            : isSoc
              ? () => openSocOperations()
              : isRed
                ? () => openRedTeamLab()
                : undefined

          return (
            <InteractableObject
              key={device.id}
              device={device}
              interactionName={
                isHardware
                  ? `Inspect ${device.title}`
                  : isSoc
                    ? 'Open 3F SOC SIEM Console'
                    : isRed
                      ? 'Open 4F Red Team Training Lab'
                      : 'Use workstation'
              }
              interactionType={device.type}
              onInteract={handleAction}
            >
              {device.type === 'server-rack' ? (
                <ServerRack
                  rackId={device.machineId?.toUpperCase() || 'RACK-2A'}
                  statusColor={alertState === 'CRITICAL' && device.machineId === 'server-01' ? '#f43f5e' : '#10b981'}
                  powered={equipmentPower[device.id] ?? true}
                  doorOpen={Boolean(rackDoorsOpen[device.id])}
                />
              ) : device.type === 'network-equipment' ? (
                <NetworkEquipmentRack
                  label="NET-2B"
                  powered={equipmentPower[device.id] ?? true}
                  portConnections={portConnections}
                />
              ) : (
                <WorkstationDesk
                  screenColor={isSoc ? '#f43f5e' : isRed ? '#a855f7' : '#10b981'}
                  isActive={activeTerminalId === device.id}
                />
              )}
            </InteractableObject>
          )
        })}
      </PhysicsWorld>
    </>
  )
}
