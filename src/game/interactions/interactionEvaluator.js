/**
 * Pure interaction range & player-state validator.
 */
export function evaluateInteraction(playerPos, targetPos, range, requiredPlayerState, playerState, inventory) {
  const dx = playerPos[0] - targetPos[0]
  const dz = playerPos[2] - targetPos[2]
  const inRange = dx * dx + dz * dz <= range * range

  if (!inRange) {
    return { inRange: false, allowed: false, reason: null }
  }

  if (typeof requiredPlayerState === 'function') {
    const res = requiredPlayerState(playerState, inventory)
    if (res && res.allowed === false) {
      return { inRange: true, allowed: false, reason: res.reason || 'Requirements not met' }
    }
  }

  return { inRange: true, allowed: true, reason: null }
}
