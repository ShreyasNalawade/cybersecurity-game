/**
 * Pure movement & animation state-machine helpers for the third-person character.
 * Kept pure so they can be unit-tested independently of WebGL/Rapier.
 */

export const MOVEMENT_CONSTANTS = {
  WALK_SPEED: 5.2,
  RUN_SPEED: 8.6,
  JUMP_VELOCITY: 7.4,
  GROUND_RAY_LENGTH: 1.05,
  STAMINA_DRAIN_PER_SEC: 22,
  STAMINA_REGEN_PER_SEC: 16,
}

export function computeCameraRelativeDirection(inputX, inputZ, cameraYaw) {
  if (inputX === 0 && inputZ === 0) return { x: 0, z: 0, moving: false }
  const len = Math.hypot(inputX, inputZ)
  const nx = inputX / len
  const nz = inputZ / len

  // Rotate input vector by camera yaw around Y axis
  const cos = Math.cos(cameraYaw)
  const sin = Math.sin(cameraYaw)
  return {
    x: nx * cos + nz * sin,
    z: -nx * sin + nz * cos,
    moving: true,
  }
}

export function resolveAnimationState({ isGrounded, wasGrounded, landingTimer, isMoving, isSprinting, angularSpeed }) {
  if (!isGrounded) return 'jump'
  if (!wasGrounded || landingTimer > 0) return 'land'
  if (isMoving && isSprinting) return 'run'
  if (isMoving) return 'walk'
  if (Math.abs(angularSpeed) > 1.8) return 'turn'
  return 'idle'
}
