import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * HumanoidRig — Replaceable 3D human character rig.
 * Supports future GLB swap (via `modelUrl` prop) while providing a complete
 * articulated cybersecurity engineer character with idle, walk, run, jump, land, and turn animations.
 */
export function HumanoidRig({ animStateRef, turnLeanRef }) {
  const rootRef = useRef(null)
  const torsoRef = useRef(null)
  const headRef = useRef(null)
  const leftArmRef = useRef(null)
  const rightArmRef = useRef(null)
  const leftLegRef = useRef(null)
  const rightLegRef = useRef(null)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const state = animStateRef.current || 'idle'
    const turnLean = turnLeanRef?.current || 0

    let legAngle = 0
    let armAngle = 0
    let bodyBob = 0
    let torsoPitch = 0
    let torsoScaleY = 1

    if (state === 'idle') {
      bodyBob = Math.sin(t * 2.2) * 0.015
      armAngle = Math.sin(t * 1.8) * 0.05
    } else if (state === 'walk') {
      const freq = 9.0
      legAngle = Math.sin(t * freq) * 0.55
      armAngle = Math.sin(t * freq) * 0.45
      bodyBob = Math.abs(Math.sin(t * freq)) * 0.045
      torsoPitch = 0.06
    } else if (state === 'run') {
      const freq = 14.5
      legAngle = Math.sin(t * freq) * 0.85
      armAngle = Math.sin(t * freq) * 0.78
      bodyBob = Math.abs(Math.sin(t * freq)) * 0.08
      torsoPitch = 0.22
    } else if (state === 'jump') {
      legAngle = 0.35
      armAngle = -0.55
      torsoPitch = -0.08
    } else if (state === 'land') {
      bodyBob = -0.09
      torsoScaleY = 0.92
      legAngle = 0.2
      armAngle = 0.2
    } else if (state === 'turn') {
      legAngle = Math.sin(t * 10) * 0.18
      armAngle = 0.1
    } else if (state === 'sit') {
      bodyBob = -0.32
      torsoPitch = 0.05
      legAngle = -1.35
      armAngle = 0.55
    }

    const lerpRate = Math.min(1, delta * 14)

    if (rootRef.current) {
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, bodyBob, lerpRate)
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, turnLean, lerpRate)
    }
    if (torsoRef.current) {
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, torsoPitch, lerpRate)
      torsoRef.current.scale.y = THREE.MathUtils.lerp(torsoRef.current.scale.y, torsoScaleY, lerpRate)
    }
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legAngle, lerpRate)
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -legAngle, lerpRate)
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -armAngle, lerpRate)
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, armAngle, lerpRate)
    }
  })

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      {/* Torso + Tech Vest */}
      <group ref={torsoRef} position={[0, 0.22, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.48, 0.62, 0.28]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.35} />
        </mesh>
        {/* Glowing Security Badge / Chest Strip */}
        <mesh position={[0, 0.05, 0.15]}>
          <boxGeometry args={[0.32, 0.36, 0.02]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.55} />
        </mesh>
        {/* Tech Backpack */}
        <mesh position={[0, 0.02, -0.18]} castShadow>
          <boxGeometry args={[0.34, 0.44, 0.14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.4} />
        </mesh>

        {/* Head + Cyber Visor */}
        <group ref={headRef} position={[0, 0.48, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.02, 0.15]}>
            <boxGeometry args={[0.26, 0.09, 0.09]} />
            <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.95} />
          </mesh>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.31, 0.22, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.31, 0.22, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.13, 0.52, 0.14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.13, -0.1, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <boxGeometry args={[0.16, 0.58, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.13, -0.1, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <boxGeometry args={[0.16, 0.58, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
      </group>
    </group>
  )
}
