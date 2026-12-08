import { getLevelById } from '../../data/levels/index.js'

export function getMissionBriefForDevice(device, activeLevelId) {
  const targetLevelId = device?.levelId ?? activeLevelId ?? 0
  return getLevelById(targetLevelId)
}
