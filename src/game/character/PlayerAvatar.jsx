import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { useWorld3dStore } from '../../store/world3dStore.js'

const WALK_SPEED = 5.5
const SPRINT_SPEED = 8.8
const directionVec = new THREE.Vector3()

export function PlayerAvatar({ keysRef }) {
  const bodyRef = useRef(null)
  const meshGroupRef = useRef(null)
  const yawRef = useRef(Math.PI)

  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const updatePlayerTransform = useWorld3dStore((s) => s.updatePlayerTransform)

  useFrame(({ clock }, delta) => {
    const body = bodyRef.current
    if (!body) return

    if (phase !== 'playing' || isTerminalOpen) {
      body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true)
      return
    }

    const keys = keysRef.current
    const moveZ = (keys.backward ? 1 : 0) - (keys.forward ? 1 : 0)
    const moveX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)

    directionVec.set(moveX, 0, moveZ)
    const isMoving = directionVec.lengthSq() > 0
    const speed = keys.sprint ? SPRINT_SPEED : WALK_SPEED

    if (isMoving) {
      directionVec.normalize().multiplyScalar(speed)
      const targetYaw = Math.atan2(directionVec.x, directionVec.z)
      // Smooth angular interpolation
      let diff = targetYaw - yawRef.current
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      yawRef.current += diff * Math.min(1, delta * 12)
    }

    const currVel = body.linvel()
    body.setLinvel({ x: directionVec.x, y: currVel.y, z: directionVec.z }, true)

    const t = body.translation()
    if (meshGroupRef.current) {
      meshGroupRef.current.rotation.y = yawRef.current
      // Subtle walk bob
      meshGroupRef.current.position.y = isMoving ? Math.abs(Math.sin(clock.elapsedTime * 10)) * 0.05 : 0
    }

    updatePlayerTransform([t.x, t.y, t.z], yawRef.current, isMoving, keys.sprint)
  })

  return (
    <RigidBody
      ref={bodyRef}
      position={[0, 1.1, 10]}
      enabledRotations={[false, false, false]}
      linearDamping={0.5}
      colliders={false}
    >
      <CapsuleCollider args={[0.45, 0.35]} />
      <group ref={meshGroupRef}>
        {/* Torso */}
        <mesh position={[0, 0.15, 0]} castShadow>
          <boxGeometry args={[0.56, 0.72, 0.34]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Cyber Jacket Accent Strip */}
        <mesh position={[0, 0.18, 0.18]}>
          <boxGeometry args={[0.42, 0.45, 0.02]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        {/* Visor */}
        <mesh position={[0, 0.74, 0.19]}>
          <boxGeometry args={[0.3, 0.1, 0.1]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.9} />
        </mesh>
      </group>
    </RigidBody>
  )
}
