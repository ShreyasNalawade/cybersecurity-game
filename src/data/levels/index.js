import { world1Levels } from './world1.js'
import { world2Levels } from './world2.js'
import { world3Levels } from './world3.js'
import { world4Levels } from './world4.js'
import { world5Levels } from './world5.js'
import { world6Levels } from './world6.js'

export const ALL_LEVELS = [
  ...world1Levels,
  ...world2Levels,
  ...world3Levels,
  ...world4Levels,
  ...world5Levels,
  ...world6Levels,
].sort((a, b) => a.id - b.id)

export function getLevelById(id) {
  return ALL_LEVELS.find((lvl) => lvl.id === Number(id)) || ALL_LEVELS[0]
}

export function getLevelsByWorld(worldId) {
  return ALL_LEVELS.filter((lvl) => lvl.worldId === Number(worldId))
}
