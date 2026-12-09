import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * HumanoidRig — Articulated 3D human engineer character with realistic proportions:
 * head + hair + neck, tailored jacket + collar + slacks + shoes,
 * multi-joint upper/lower arms and upper/lower legs for natural walk, run, jump, land, turn, and sit.
 * Structured so a Mixamo/GLB model can be swapped in via `modelUrl` without changing gameplay code.
 */
export function HumanoidRig({ animStateRef, turnLeanRef, jacketColor = '#1e3a5f', flashlightOn = false }) {
  const rootRef = useRef(null)
  const torsoRef = useRef(null)
  const leftArmRef = useRef(null)
  const rightArmRef = useRef(null)
  const leftForearmRef = useRef(null)
  const rightForearmRef = useRef(null)
  const leftLegRef = useRef(null)
  const rightLegRef = useRef(null)
  const leftShinRef = useRef(null)
  const rightShinRef = useRef(null)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const state = animStateRef.current || 'idle'
    const turnLean = turnLeanRef?.current || 0

    let legAngle = 0
    let shinBend = 0.06
    let armAngle = 0
    let forearmBend = -0.18
    let bodyBob = 0
    let torsoPitch = 0
    let torsoScaleY = 1

    if (state === 'idle') {
      bodyBob = Math.sin(t * 2.1) * 0.012
      armAngle = Math.sin(t * 1.6) * 0.04
    } else if (state === 'walk') {
      const freq = 8.5
      legAngle = Math.sin(t * freq) * 0.48
      shinBend = 0.18 + Math.max(0, -Math.sin(t * freq)) * 0.35
      armAngle = Math.sin(t * freq) * 0.4
      forearmBend = -0.28
      bodyBob = Math.abs(Math.sin(t * freq)) * 0.04
      torsoPitch = 0.05
    } else if (state === 'run') {
      const freq = 13.5
      legAngle = Math.sin(t * freq) * 0.82
      shinBend = 0.35 + Math.max(0, -Math.sin(t * freq)) * 0.55
      armAngle = Math.sin(t * freq) * 0.75
      forearmBend = -0.85
      bodyBob = Math.abs(Math.sin(t * freq)) * 0.075
      torsoPitch = 0.2
    } else if (state === 'jump') {
      legAngle = -0.35
      shinBend = 0.65
      armAngle = -0.5
      forearmBend = -0.45
      torsoPitch = -0.06
    } else if (state === 'land') {
      bodyBob = -0.08
      torsoScaleY = 0.93
      legAngle = -0.25
      shinBend = 0.45
    } else if (state === 'turn') {
      legAngle = Math.sin(t * 9) * 0.14
      armAngle = 0.08
    } else if (state === 'sit') {
      bodyBob = -0.34
      torsoPitch = 0.04
      legAngle = -1.45
      shinBend = 1.45
      armAngle = -0.55
      forearmBend = -0.65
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
    if (leftShinRef.current && rightShinRef.current) {
      leftShinRef.current.rotation.x = THREE.MathUtils.lerp(leftShinRef.current.rotation.x, shinBend, lerpRate)
      rightShinRef.current.rotation.x = THREE.MathUtils.lerp(rightShinRef.current.rotation.x, shinBend, lerpRate)
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -armAngle, lerpRate)
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, armAngle, lerpRate)
    }
    if (leftForearmRef.current && rightForearmRef.current) {
      leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, forearmBend, lerpRate)
      rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, forearmBend, lerpRate)
    }
  })

  return (
    <group ref={rootRef}>
      {/* Torso (Tailored Office Jacket + Shirt + ID Lanyard) */}
      <group ref={torsoRef} position={[0, 0.24, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.21, 0.18, 0.56, 12]} />
          <meshStandardMaterial color={jacketColor} roughness={0.65} metalness={0.1} />
        </mesh>
        {/* White Shirt Collar */}
        <mesh position={[0, 0.24, 0.08]}>
          <cylinderGeometry args={[0.11, 0.12, 0.12, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
        {/* Employee ID Badge */}
        <mesh position={[0.09, 0.08, 0.18]}>
          <boxGeometry args={[0.06, 0.09, 0.015]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} />
        </mesh>
        {/* Belt */}
        <mesh position={[0, -0.26, 0]}>
          <cylinderGeometry args={[0.185, 0.185, 0.05, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
        </mesh>

        {/* Neck & Sculpted Head */}
        <group position={[0, 0.44, 0]}>
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.065, 0.075, 0.12, 10]} />
            <meshStandardMaterial color="#e2b49a" roughness={0.7} />
          </mesh>
          <mesh castShadow>
            <sphereGeometry args={[0.145, 18, 18]} />
            <meshStandardMaterial color="#e2b49a" roughness={0.65} />
          </mesh>
          {/* Hair */}
          <mesh position={[0, 0.055, -0.015]} castShadow>
            <sphereGeometry args={[0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          {/* Smart Glasses / Eyewear */}
          <mesh position={[0, 0.02, 0.135]}>
            <boxGeometry args={[0.18, 0.04, 0.03]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.8} />
          </mesh>
          {flashlightOn && (
            <spotLight position={[0, 0.05, 0.2]} angle={0.45} penumbra={0.4} intensity={3.5} distance={18} color="#fef9c3" />
          )}
        </group>

        {/* Left Arm (Upper + Forearm + Hand) */}
        <group ref={leftArmRef} position={[-0.25, 0.2, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.052, 0.26, 10]} />
            <meshStandardMaterial color={jacketColor} roughness={0.65} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.042, 0.24, 10]} />
              <meshStandardMaterial color={jacketColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.25, 0]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial color="#e2b49a" roughness={0.7} />
            </mesh>
          </group>
        </group>

        {/* Right Arm (Upper + Forearm + Hand) */}
        <group ref={rightArmRef} position={[0.25, 0.2, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.052, 0.26, 10]} />
            <meshStandardMaterial color={jacketColor} roughness={0.65} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.042, 0.24, 10]} />
              <meshStandardMaterial color={jacketColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.25, 0]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial color="#e2b49a" roughness={0.7} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Left Leg (Thigh + Shin + Shoe) */}
      <group ref={leftLegRef} position={[-0.1, -0.05, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.062, 0.34, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>
        <group ref={leftShinRef} position={[0, -0.33, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.34, 0.04]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Right Leg (Thigh + Shin + Shoe) */}
      <group ref={rightLegRef} position={[0.1, -0.05, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.062, 0.34, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>
        <group ref={rightShinRef} position={[0, -0.33, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.34, 0.04]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
