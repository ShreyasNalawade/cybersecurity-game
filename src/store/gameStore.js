import { create } from 'zustand'
import { VirtualSimulatorAdapter } from '../engine/SimulatorAdapter.js'
import { SocSimulator } from '../engine/soc/SocSimulator.js'
import { evaluateLevelCompletion } from '../engine/missions/MissionEngine.js'
import { checkNewAchievements } from '../engine/progression/ProgressionEngine.js'
import { getLevelById } from '../data/levels/index.js'
import {
  DEFAULT_PROFILE,
  clearLevelSnapshot,
  loadLevelSnapshot,
  loadProfile,
  resetAllProgress,
  saveLevelSnapshot,
  saveProfile,
} from '../storage/ProgressStorage.js'

const initialSim = new VirtualSimulatorAdapter()
const initialSoc = new SocSimulator()

export const useGameStore = create((set, get) => ({
  isLoaded: false,
  profile: { ...DEFAULT_PROFILE },
  activeLevelId: 0,
  simulator: initialSim,
  soc: initialSoc,
  missionStatus: null,
  socMetrics: null,
  revealedHints: {},
  newlyUnlockedAchievements: [],
  levelJustCompleted: false,
  simVersion: 0,

  async initGame() {
    const profile = await loadProfile()
    set({ profile, isLoaded: true })
    await get().loadLevel(profile.currentLevelId ?? 0)
  },

  async loadLevel(levelId, forceReset = false) {
    const level = getLevelById(levelId)
    const sim = new VirtualSimulatorAdapter()

    let restored = false
    if (!forceReset) {
      const snap = await loadLevelSnapshot(level.id)
      if (snap) {
        sim.loadSnapshot(snap)
        restored = true
      }
    } else {
      await clearLevelSnapshot(level.id)
    }

    if (!restored && typeof level.setup === 'function') {
      level.setup(sim.getState())
    }

    const soc = new SocSimulator(level.socAlerts || [])
    const simState = sim.getState()
    const missionStatus = evaluateLevelCompletion(level, simState)
    const socMetrics = soc.getMetrics(simState)

    const profile = { ...get().profile, currentLevelId: level.id }
    await saveProfile(profile)

    set({
      activeLevelId: level.id,
      simulator: sim,
      soc,
      missionStatus,
      socMetrics,
      revealedHints: forceReset ? {} : get().revealedHints,
      levelJustCompleted: false,
      newlyUnlockedAchievements: [],
      profile,
      simVersion: get().simVersion + 1,
    })
  },

  async executeCommand(commandLine) {
    const { simulator, soc, activeLevelId, profile, revealedHints } = get()
    const level = getLevelById(activeLevelId)

    const result = await simulator.execute(commandLine)
    const simState = simulator.getState()
    const missionStatus = evaluateLevelCompletion(level, simState)
    const socMetrics = soc.getMetrics(simState)

    const updatedProfile = {
      ...profile,
      totalCommands: (profile.totalCommands || 0) + (commandLine.trim() ? 1 : 0),
    }

    let levelJustCompleted = false
    let newlyUnlockedAchievements = []

    const alreadyCompleted = updatedProfile.completedLevels.includes(level.id)
    if (missionStatus.isLevelComplete && !alreadyCompleted) {
      levelJustCompleted = true
      updatedProfile.completedLevels = [...updatedProfile.completedLevels, level.id]
      updatedProfile.xp = (updatedProfile.xp || 0) + level.xpReward
      updatedProfile.xpHistory = [
        ...(updatedProfile.xpHistory || []),
        { label: `L${level.id}`, xp: updatedProfile.xp },
      ]
    }

    const usedHint = Object.keys(revealedHints).some((k) => k.startsWith(`w${level.worldId}-${level.id}-`))
    const achRes = checkNewAchievements(updatedProfile, {
      levelCompleted: levelJustCompleted,
      usedHint,
    })
    updatedProfile.achievements = achRes.achievements
    newlyUnlockedAchievements = achRes.newlyUnlocked

    await saveProfile(updatedProfile)
    await saveLevelSnapshot(level.id, simulator.getSnapshot())

    set({
      profile: updatedProfile,
      missionStatus,
      socMetrics,
      levelJustCompleted: levelJustCompleted || get().levelJustCompleted,
      newlyUnlockedAchievements: [
        ...get().newlyUnlockedAchievements,
        ...newlyUnlockedAchievements,
      ],
      simVersion: get().simVersion + 1,
    })

    return result
  },

  revealHint(taskId) {
    set((state) => ({
      revealedHints: { ...state.revealedHints, [taskId]: true },
    }))
  },

  acknowledgeSocAlert(alertId) {
    const { soc, simulator } = get()
    soc.acknowledgeAlert(alertId)
    set({
      socMetrics: soc.getMetrics(simulator.getState()),
      simVersion: get().simVersion + 1,
    })
  },

  dismissVictoryModal() {
    set({ levelJustCompleted: false })
  },

  async resetCampaign() {
    await resetAllProgress()
    set({ profile: { ...DEFAULT_PROFILE }, revealedHints: {} })
    await get().loadLevel(0, true)
  },
}))
