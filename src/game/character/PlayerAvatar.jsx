import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, useRapier } from '@react-three/rapier'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { HumanoidRig } from './HumanoidRig.jsx'
import {
  MOVEMENT_CONSTANTS,
  computeCameraRelativeDirection,
  resolveAnimationState,
} from './characterMovementMath.js'

export function PlayerAvatar({ keysRef, pollGamepad }) {
  const bodyRef = useRef(null)
  const rigWrapperRef = useRef(null)
  const yawRef = useRef(Math.PI)
  const animStateRef = useRef('idle')
  const turnLeanRef = useRef(0)
  const wasGroundedRef = useRef(true)
  const landingTimerRef = useRef(0)
  const staminaRef = useRef(100)
  const jumpCooldownRef = useRef(0)

  const lastSyncedRef = useRef({ x: 0, y: 1, z: 8, anim: 'idle', stamina: 100 })

  const { rapier, world } = useRapier()

  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const isElevatorOpen = useWorld3dStore((s) => s.interaction.isElevatorOpen)
  const isEquipmentOpen = useWorld3dStore((s) => s.interaction.isEquipmentOpen)
  const isDialogueOpen = useWorld3dStore((s) => s.npcDialogue.isOpen)
  const isSocOpen = useWorld3dStore((s) => s.cyberOps.isSocOpen)
  const isRedLabOpen = useWorld3dStore((s) => s.cyberOps.isRedLabOpen)
  const flashlightOn = useWorld3dStore((s) => s.player.flashlightOn)
  const updatePlayerTransform = useWorld3dStore((s) => s.updatePlayerTransform)

  useFrame((_, delta) => {
    const body = bodyRef.current
    if (!body) return

    // Handle Elevator floor teleport
    const pendingTeleport = useWorld3dStore.getState().interaction.pendingTeleport
    if (pendingTeleport) {
      body.setTranslation({ x: pendingTeleport[0], y: pendingTeleport[1], z: pendingTeleport[2] }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      useWorld3dStore.getState().clearPendingTeleport()
      updatePlayerTransform(pendingTeleport, yawRef.current, false, false)
      return
    }

    if (phase !== 'playing' || isTerminalOpen || isElevatorOpen || isEquipmentOpen || isDialogueOpen || isSocOpen || isRedLabOpen) {
      body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true)
      if (isTerminalOpen) {
        const dev = useWorld3dStore.getState().interaction.activeTerminalDevice
        if (dev) {
          // Seat character in front of workstation desk
          body.setTranslation({ x: dev.position[0], y: dev.position[1] + 0.9, z: dev.position[2] + 0.85 }, true)
          if (rigWrapperRef.current) {
            rigWrapperRef.current.rotation.y = Math.PI
          }
        }
        animStateRef.current = 'sit'
      } else {
        animStateRef.current = 'idle'
      }
      return
    }

    const keys = keysRef.current
    const pad = pollGamepad ? pollGamepad() : { moveX: 0, moveZ: 0, sprint: false, jump: false }

    const rawX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + pad.moveX
    const rawZ = (keys.backward ? 1 : 0) - (keys.forward ? 1 : 0) + pad.moveZ

    const cameraYaw = useWorld3dStore.getState().camera.yaw
    const dir = computeCameraRelativeDirection(rawX, rawZ, cameraYaw)

    // Ground detection via downward Rapier raycast from capsule center
    const t = body.translation()
    const ray = new rapier.Ray({ x: t.x, y: t.y - 0.1, z: t.z }, { x: 0, y: -1, z: 0 })
    const hit = world.castRay(ray, MOVEMENT_CONSTANTS.GROUND_RAY_LENGTH, true, undefined, undefined, undefined, body)
    const currVel = body.linvel()
    const isGrounded = Boolean(hit && hit.timeOfImpact <= 0.95) || Math.abs(currVel.y) < 0.05 && t.y < 1.25

    if (isGrounded && !wasGroundedRef.current) {
      landingTimerRef.current = 0.16
    } else if (landingTimerRef.current > 0) {
      landingTimerRef.current = Math.max(0, landingTimerRef.current - delta)
    }

    // Stamina & Sprint
    const wantsSprint = Boolean(keys.sprint || pad.sprint) && dir.moving
    const canSprint = wantsSprint && staminaRef.current > 4
    if (canSprint) {
      staminaRef.current = Math.max(0, staminaRef.current - MOVEMENT_CONSTANTS.STAMINA_DRAIN_PER_SEC * delta)
    } else {
      staminaRef.current = Math.min(100, staminaRef.current + MOVEMENT_CONSTANTS.STAMINA_REGEN_PER_SEC * delta)
    }

    const speed = canSprint ? MOVEMENT_CONSTANTS.RUN_SPEED : MOVEMENT_CONSTANTS.WALK_SPEED

    // Jump restriction: only when grounded & cooldown elapsed
    if (jumpCooldownRef.current > 0) jumpCooldownRef.current = Math.max(0, jumpCooldownRef.current - delta)
    let nextVelY = currVel.y
    if ((keys.jump || pad.jump) && isGrounded && jumpCooldownRef.current <= 0) {
      nextVelY = MOVEMENT_CONSTANTS.JUMP_VELOCITY
      jumpCooldownRef.current = 0.35
    }

    body.setLinvel({ x: dir.x * speed, y: nextVelY, z: dir.z * speed }, true)

    // Smooth turning + angular velocity for turn animation
    let angularSpeed = 0
    if (dir.moving) {
      const targetYaw = Math.atan2(dir.x, dir.z)
      let diff = targetYaw - yawRef.current
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      const step = diff * Math.min(1, delta * 12)
      angularSpeed = delta > 0 ? step / delta : 0
      yawRef.current += step
      turnLeanRef.current = Math.max(-0.18, Math.min(0.18, -diff * 0.25))
    } else {
      turnLeanRef.current = 0
    }

    if (rigWrapperRef.current) {
      rigWrapperRef.current.rotation.y = yawRef.current
    }

    const animState = resolveAnimationState({
      isGrounded,
      wasGrounded: wasGroundedRef.current,
      landingTimer: landingTimerRef.current,
      isMoving: dir.moving,
      isSprinting: canSprint,
      angularSpeed,
    })
    animStateRef.current = animState
    wasGroundedRef.current = isGrounded

    const statusLabel = !isGrounded
      ? 'AIRBORNE'
      : canSprint
        ? 'SPRINTING'
        : dir.moving
          ? 'NAVIGATING'
          : 'OPERATIONAL'

    // Throttle Zustand store updates so HUD stays reactive without 60Hz unnecessary re-renders
    const prev = lastSyncedRef.current
    const movedDist = Math.hypot(t.x - prev.x, t.y - prev.y, t.z - prev.z)
    const roundedStamina = Math.round(staminaRef.current)
    if (movedDist > 0.03 || prev.anim !== animState || prev.stamina !== roundedStamina) {
      lastSyncedRef.current = { x: t.x, y: t.y, z: t.z, anim: animState, stamina: roundedStamina }
      updatePlayerTransform([t.x, t.y, t.z], yawRef.current, dir.moving, canSprint, {
        isGrounded,
        animState,
        stamina: roundedStamina,
        statusLabel,
      })
    }
  })

  return (
    <RigidBody
      ref={bodyRef}
      position={[0, 1.0, 8]}
      enabledRotations={[false, false, false]}
      canSleep={false}
      linearDamping={0.1}
      colliders={false}
      name="player-body"
    >
      <CapsuleCollider args={[0.42, 0.32]} friction={0} restitution={0} />
      <group ref={rigWrapperRef}>
        <HumanoidRig animStateRef={animStateRef} turnLeanRef={turnLeanRef} flashlightOn={flashlightOn} />
      </group>
    </RigidBody>
  )
}
