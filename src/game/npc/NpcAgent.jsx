import { Suspense, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { InteractableObject } from '../interactions/InteractableObject.jsx'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getStoryMissionById } from '../missions/StoryMissions.js'

/**
 * Pure FSM state resolver for NPCs (unit-testable).
 */
export function resolveNpcFsmState({ npc, playerPos, npcPos, isDialogueOpen }) {
  if (isDialogueOpen) return 'talking'
  const dy = Math.abs(playerPos[1] - npcPos[1])
  const dist = Math.hypot(playerPos[0] - npcPos[0], playerPos[2] - npcPos[2])
  if (npc.behavior === 'approach' && dy < 2.2 && dist < 5.2 && dist > 1.8) {
    return 'approach'
  }
  if (npc.behavior === 'patrol' && npc.patrolPoints?.length >= 2) {
    return 'patrol'
  }
  if (npc.behavior === 'workstation') {
    return 'workstation'
  }
  return 'idle'
}

export function NpcAgent({ npc }) {
  const groupRef = useRef(null)
  const posRef = useRef([...npc.position])
  const patrolIdxRef = useRef(0)

  const openNpcDialogue = useWorld3dStore((s) => s.openNpcDialogue)
  const activeDialogueNpcId = useWorld3dStore((s) => s.npcDialogue.activeNpc?.id)
  const activeMissionId = useWorld3dStore((s) => s.mission.activeStoryMissionId)
  const completedMissionIds = useWorld3dStore((s) => s.mission.completedStoryMissionIds)
  const cluster = useGameStore((s) => s.cluster)

  const mission = npc.missionId ? getStoryMissionById(npc.missionId) : null
  const isCompleted = mission ? completedMissionIds.includes(mission.id) : false
  const isActive = mission ? activeMissionId === mission.id : false
  const isReadyToTurnIn =
    isActive && mission?.objectives.every((o) => o.validate(cluster, useWorld3dStore.getState()))

  const markerChar = !mission || isCompleted ? '' : isReadyToTurnIn ? '?' : !isActive ? '!' : ''
  const markerColor = isReadyToTurnIn ? '#10b981' : '#f59e0b'

  useFrame(({ clock }, delta) => {
    const state = useWorld3dStore.getState()
    const playerPos = state.player.position
    const fsm = resolveNpcFsmState({
      npc,
      playerPos,
      npcPos: posRef.current,
      isDialogueOpen: activeDialogueNpcId === npc.id,
    })

    const g = groupRef.current
    if (!g) return

    if (fsm === 'patrol') {
      const target = npc.patrolPoints[patrolIdxRef.current]
      const dx = target[0] - posRef.current[0]
      const dz = target[2] - posRef.current[2]
      const dist = Math.hypot(dx, dz)
      if (dist < 0.25) {
        patrolIdxRef.current = (patrolIdxRef.current + 1) % npc.patrolPoints.length
      } else {
        const speed = 1.6 * delta
        posRef.current[0] += (dx / dist) * speed
        posRef.current[2] += (dz / dist) * speed
        g.position.set(posRef.current[0], posRef.current[1], posRef.current[2])
        g.rotation.y = Math.atan2(dx, dz)
      }
    } else if (fsm === 'approach') {
      const dx = playerPos[0] - posRef.current[0]
      const dz = playerPos[2] - posRef.current[2]
      const dist = Math.hypot(dx, dz) || 1
      const speed = 1.8 * delta
      posRef.current[0] += (dx / dist) * speed
      posRef.current[2] += (dz / dist) * speed
      g.position.set(posRef.current[0], posRef.current[1], posRef.current[2])
      g.rotation.y = Math.atan2(dx, dz)
    } else if (fsm === 'talking') {
      const dx = playerPos[0] - posRef.current[0]
      const dz = playerPos[2] - posRef.current[2]
      g.rotation.y = Math.atan2(dx, dz)
    } else if (fsm === 'workstation') {
      g.position.y = npc.position[1] + Math.sin(clock.elapsedTime * 6) * 0.015
    } else {
      g.position.y = npc.position[1] + Math.sin(clock.elapsedTime * 2) * 0.015
    }
  })

  return (
    <InteractableObject
      device={{
        id: npc.id,
        type: 'npc',
        title: npc.name,
        subtitle: npc.role,
        position: npc.position,
      }}
      interactionName={`Talk to ${npc.name}`}
      interactionRange={2.8}
      interactionType="npc"
      onInteract={() => openNpcDialogue(npc)}
    >
      {/* Visual NPC Rig */}
      <group ref={groupRef}>
        <Suspense fallback={null}>
          <Text position={[0, 2.25, 0]} fontSize={0.18} color="#f8fafc" anchorX="center">
            {`${npc.name} (${npc.role})`}
          </Text>
          {markerChar && (
            <Text position={[0, 2.55, 0]} fontSize={0.34} color={markerColor} anchorX="center">
              {markerChar}
            </Text>
          )}
        </Suspense>

        {/* Body */}
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[0.46, 0.72, 0.28]} />
          <meshStandardMaterial color={npc.jacketColor || '#38bdf8'} roughness={0.55} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <sphereGeometry args={[0.19, 14, 14]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        {/* Legs */}
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[0.34, 0.62, 0.22]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
      </group>
    </InteractableObject>
  )
}
