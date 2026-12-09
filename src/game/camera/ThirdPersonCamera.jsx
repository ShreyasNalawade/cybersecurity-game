import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import * as THREE from 'three'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { FLOOR_HEIGHT } from '../world/BuildingLayout.js'

const pivotVec = new THREE.Vector3()
const lookVec = new THREE.Vector3()
const desiredPos = new THREE.Vector3()
const rayDir = new THREE.Vector3()

export function ThirdPersonCamera({ pollGamepad }) {
  const { camera, gl } = useThree()
  const { rapier, world } = useRapier()

  const fov = useWorld3dStore((s) => s.settings.fov)
  const sensitivity = useWorld3dStore((s) => s.settings.cameraSensitivity)
  const phase = useWorld3dStore((s) => s.world.phase)
  const isTerminalOpen = useWorld3dStore((s) => s.interaction.isTerminalOpen)
  const isEquipmentOpen = useWorld3dStore((s) => s.interaction.isEquipmentOpen)
  const isDialogueOpen = useWorld3dStore((s) => s.npcDialogue.isOpen)
  const isSocOpen = useWorld3dStore((s) => s.cyberOps.isSocOpen)
  const isRedLabOpen = useWorld3dStore((s) => s.cyberOps.isRedLabOpen)
  const isInventoryOpen = useWorld3dStore((s) => s.inventory.isOpen)
  const isMapOpen = useWorld3dStore((s) => s.mission.isMapPanelOpen)
  const isSettingsOpen = useWorld3dStore((s) => s.settings.isOpen)
  const isControlsOpen = useWorld3dStore((s) => s.settings.isControlsOpen)

  const modalActive =
    phase !== 'playing' ||
    isTerminalOpen ||
    isEquipmentOpen ||
    isDialogueOpen ||
    isSocOpen ||
    isRedLabOpen ||
    isInventoryOpen ||
    isMapOpen ||
    isSettingsOpen ||
    isControlsOpen

  const yawRef = useRef(0)
  const pitchRef = useRef(0.24)
  const isDraggingRef = useRef(false)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (camera && camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, [camera, fov])

  // Release pointer lock automatically whenever any menu/modal/terminal opens
  useEffect(() => {
    if (modalActive && document.pointerLockElement) {
      document.exitPointerLock?.()
    }
  }, [modalActive])

  useEffect(() => {
    const dom = gl.domElement
    if (!dom) return

    const onMouseDown = (e) => {
      if (modalActive) return
      if (e.button === 0 || e.button === 2) {
        isDraggingRef.current = true
        if (document.pointerLockElement !== dom && dom.requestPointerLock) {
          try {
            dom.requestPointerLock()
          } catch {
            // fallback to drag
          }
        }
      }
    }

    const onMouseUp = () => {
      isDraggingRef.current = false
    }

    const onMouseMove = (e) => {
      if (modalActive) return
      const locked = document.pointerLockElement === dom
      if (!locked && !isDraggingRef.current) return

      const scale = 0.003 * sensitivity
      yawRef.current -= e.movementX * scale
      pitchRef.current = Math.max(0.08, Math.min(0.95, pitchRef.current + e.movementY * scale))
      useWorld3dStore.getState().updateCamera({ yaw: yawRef.current, pitch: pitchRef.current })
    }

    const onWheel = (e) => {
      if (modalActive) return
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
  }, [gl, modalActive, sensitivity])

  useFrame((_, delta) => {
    if (!modalActive && pollGamepad) {
      const pad = pollGamepad()
      if (Math.abs(pad.camX) > 0 || Math.abs(pad.camY) > 0) {
        yawRef.current -= pad.camX * delta * 2.2 * sensitivity
        pitchRef.current = Math.max(0.08, Math.min(0.95, pitchRef.current + pad.camY * delta * 1.5 * sensitivity))
        useWorld3dStore.getState().updateCamera({ yaw: yawRef.current, pitch: pitchRef.current })
      }
    }

    const state = useWorld3dStore.getState()
    const p = state.player.position
    const camCfg = state.camera

    // Close-up workstation inspection camera
    if (camCfg.mode === 'workstation' && state.interaction.activeTerminalDevice) {
      const devPos = state.interaction.activeTerminalDevice.position
      desiredPos.set(devPos[0], devPos[1] + 1.55, devPos[2] + 1.35)
      lookVec.set(devPos[0], devPos[1] + 1.18, devPos[2] - 0.15)
      camera.position.lerp(desiredPos, Math.min(1, delta * 8))
      camera.lookAt(lookVec)
      return
    }

    const yaw = yawRef.current
    const pitch = pitchRef.current

    // Pivot at upper torso; look target slightly higher & forward so character sits in lower-middle of screen
    pivotVec.set(p[0], p[1] + 1.1, p[2])
    lookVec.set(p[0] - Math.sin(yaw) * 1.2, p[1] + 1.35, p[2] - Math.cos(yaw) * 1.2)

    const horizDist = camCfg.distance * Math.cos(pitch)
    const vertDist = camCfg.distance * Math.sin(pitch)
    desiredPos.set(
      pivotVec.x + Math.sin(yaw) * horizDist,
      pivotVec.y + vertDist,
      pivotVec.z + Math.cos(yaw) * horizDist
    )

    // Prevent camera from entering floor or ceiling of current floor
    const floorBaseY = state.location.floorIndex * FLOOR_HEIGHT
    desiredPos.y = Math.max(floorBaseY + 0.55, Math.min(floorBaseY + FLOOR_HEIGHT - 0.55, desiredPos.y))

    // Camera collision detection via Rapier raycast (ignoring close hits inside player capsule)
    rayDir.subVectors(desiredPos, pivotVec)
    const maxDist = rayDir.length()
    if (maxDist > 0.01) {
      rayDir.normalize()
      const rayOrigin = pivotVec.clone().addScaledVector(rayDir, 0.55)
      const ray = new rapier.Ray(
        { x: rayOrigin.x, y: rayOrigin.y, z: rayOrigin.z },
        { x: rayDir.x, y: rayDir.y, z: rayDir.z }
      )
      const hit = world.castRay(ray, Math.max(0.1, maxDist - 0.55), true)
      if (hit && hit.timeOfImpact > 0.1) {
        const safeDist = Math.max(camCfg.minDistance || 2.0, hit.timeOfImpact + 0.2)
        desiredPos.copy(pivotVec).addScaledVector(rayDir, Math.min(maxDist, safeDist))
      }
    }

    if (!initializedRef.current) {
      camera.position.copy(desiredPos)
      camera.lookAt(lookVec)
      initializedRef.current = true
      return
    }

    camera.position.lerp(desiredPos, Math.min(1, delta * 12))
    camera.lookAt(lookVec)
  })

  return null
}
