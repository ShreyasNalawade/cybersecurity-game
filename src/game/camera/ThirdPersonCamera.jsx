import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import * as THREE from 'three'
import { useWorld3dStore } from '../../store/world3dStore.js'

const pivotVec = new THREE.Vector3()
const desiredPos = new THREE.Vector3()
const rayDir = new THREE.Vector3()

export function ThirdPersonCamera({ pollGamepad }) {
  const { camera, gl } = useThree()
  const { rapier, world } = useRapier()

  const fov = useWorld3dStore((s) => s.settings.fov)
  const sensitivity = useWorld3dStore((s) => s.settings.cameraSensitivity)
  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)

  const yawRef = useRef(0)
  const pitchRef = useRef(0.28)
  const isDraggingRef = useRef(false)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (camera && camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, [camera, fov])

  useEffect(() => {
    const dom = gl.domElement
    if (!dom) return

    const onMouseDown = (e) => {
      if (phase !== 'playing' || isTerminalOpen) return
      if (e.button === 0 || e.button === 2) {
        isDraggingRef.current = true
      }
    }

    const onMouseUp = () => {
      isDraggingRef.current = false
    }

    const onMouseMove = (e) => {
      if (phase !== 'playing' || isTerminalOpen) return
      const locked = document.pointerLockElement === dom
      if (!locked && !isDraggingRef.current) return

      const scale = 0.0032 * sensitivity
      yawRef.current -= e.movementX * scale
      pitchRef.current = Math.max(0.05, Math.min(1.15, pitchRef.current + e.movementY * scale))
      useWorld3dStore.getState().updateCamera({ yaw: yawRef.current, pitch: pitchRef.current })
    }

    const onWheel = (e) => {
      if (phase !== 'playing' || isTerminalOpen) return
      const curr = useWorld3dStore.getState().camera.distance
      const next = Math.max(2.8, Math.min(10.5, curr + e.deltaY * 0.004))
      useWorld3dStore.getState().updateCamera({ distance: next })
    }

    dom.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('mousemove', onMouseMove)
    dom.addEventListener('wheel', onWheel, { passive: true })

    return () => {
      dom.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('mousemove', onMouseMove)
      dom.removeEventListener('wheel', onWheel)
    }
  }, [gl, phase, isTerminalOpen, sensitivity])

  useFrame((_, delta) => {
    if (phase === 'playing' && !isTerminalOpen && pollGamepad) {
      const pad = pollGamepad()
      if (Math.abs(pad.camX) > 0 || Math.abs(pad.camY) > 0) {
        yawRef.current -= pad.camX * delta * 2.2 * sensitivity
        pitchRef.current = Math.max(0.05, Math.min(1.15, pitchRef.current + pad.camY * delta * 1.5 * sensitivity))
        useWorld3dStore.getState().updateCamera({ yaw: yawRef.current, pitch: pitchRef.current })
      }
    }

    const state = useWorld3dStore.getState()
    const p = state.player.position
    const camCfg = state.camera

    if (camCfg.mode === 'workstation' && state.interaction.activeTerminalDevice) {
      const devPos = state.interaction.activeTerminalDevice.position
      desiredPos.set(devPos[0], devPos[1] + 1.55, devPos[2] + 1.35)
      pivotVec.set(devPos[0], devPos[1] + 1.18, devPos[2] - 0.15)
      camera.position.lerp(desiredPos, Math.min(1, delta * 8))
      camera.lookAt(pivotVec)
      return
    }

    const yaw = yawRef.current
    const pitch = pitchRef.current

    pivotVec.set(p[0], p[1] + 0.9, p[2])

    const horizDist = camCfg.distance * Math.cos(pitch)
    const vertDist = camCfg.distance * Math.sin(pitch)
    desiredPos.set(
      pivotVec.x + Math.sin(yaw) * horizDist,
      pivotVec.y + vertDist,
      pivotVec.z + Math.cos(yaw) * horizDist
    )

    // Camera collision detection via Rapier raycast so camera never enters walls
    rayDir.subVectors(desiredPos, pivotVec)
    const maxDist = rayDir.length()
    if (maxDist > 0.01) {
      rayDir.normalize()
      const ray = new rapier.Ray(
        { x: pivotVec.x, y: pivotVec.y, z: pivotVec.z },
        { x: rayDir.x, y: rayDir.y, z: rayDir.z }
      )
      const hit = world.castRay(ray, maxDist, true)
      if (hit && hit.timeOfImpact > 0.4 && hit.timeOfImpact < maxDist) {
        const safeDist = Math.max(camCfg.minDistance || 1.8, hit.timeOfImpact - 0.35)
        desiredPos.copy(pivotVec).addScaledVector(rayDir, safeDist)
      }
    }

    if (!initializedRef.current) {
      camera.position.copy(desiredPos)
      camera.lookAt(pivotVec)
      initializedRef.current = true
      return
    }

    camera.position.lerp(desiredPos, Math.min(1, delta * 10))
    camera.lookAt(pivotVec)
  })

  return null
}
