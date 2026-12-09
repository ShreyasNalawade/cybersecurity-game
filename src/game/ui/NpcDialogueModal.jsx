import { useEffect } from 'react'
import { Award, CheckCircle2, MessageSquare, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { getStoryMissionById } from '../missions/StoryMissions.js'
import { saveProfile } from '../../storage/ProgressStorage.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function NpcDialogueModal() {
  const npcDialogue = useWorld3dStore((s) => s.npcDialogue)
  const missionState = useWorld3dStore((s) => s.mission)
  const worldState = useWorld3dStore((s) => s)
  const closeNpcDialogue = useWorld3dStore((s) => s.closeNpcDialogue)
  const acceptStoryMission = useWorld3dStore((s) => s.acceptStoryMission)
  const completeStoryMission = useWorld3dStore((s) => s.completeStoryMission)

  const cluster = useGameStore((s) => s.cluster)
  const profile = useGameStore((s) => s.profile)

  const npc = npcDialogue.activeNpc
  const mission = npc?.missionId ? getStoryMissionById(npc.missionId) : null
  const isCompleted = mission ? missionState.completedStoryMissionIds.includes(mission.id) : false
  const isActive = mission ? missionState.activeStoryMissionId === mission.id : false
  const isReady =
    isActive && mission?.objectives.every((o) => o.validate(cluster, worldState))

  const handleClaimReward = async () => {
    if (!mission) return
    const newXp = (profile.xp || 0) + mission.rewardXp
    const updatedProfile = {
      ...profile,
      xp: newXp,
      xpHistory: [...(profile.xpHistory || []), { label: mission.type.toUpperCase(), xp: newXp }],
    }
    useGameStore.setState({ profile: updatedProfile })
    await saveProfile(updatedProfile)
    completeStoryMission(mission.id)
    closeNpcDialogue()
  }

  useEffect(() => {
    if (!npcDialogue.isOpen || !npc) return
    const onKey = (e) => {
      if (e.key !== 'Enter') return
      if (mission && !isCompleted && !isActive) {
        acceptStoryMission(mission.id, cluster)
        closeNpcDialogue()
      } else if (isReady) {
        handleClaimReward()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!npcDialogue.isOpen || !npc) return null

  let dialogueText = npc.defaultGreeting
  if (mission) {
    if (isCompleted) dialogueText = mission.dialogue.completed
    else if (isReady) dialogueText = mission.dialogue.ready
    else if (isActive) dialogueText = mission.dialogue.inProgress
    else dialogueText = mission.dialogue.offer
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 backdrop-blur-xs p-4 sm:items-center">
      <div className="w-full max-w-xl rounded-2xl border border-slate-700/90 bg-slate-900/95 p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">{npc.name}</h2>
              <div className="font-mono text-xs text-slate-400">{npc.role}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeNpcDialogue}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-sm leading-relaxed text-slate-200">
          &ldquo;{dialogueText}&rdquo;
        </p>

        {mission && !isCompleted && (
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="cyan">{mission.type.toUpperCase()} MISSION</Badge>
              <span className="font-mono text-xs font-bold text-amber-400">+{mission.rewardXp} XP</span>
            </div>
            <div className="font-display text-sm font-bold text-white">{mission.title}</div>
            <p className="text-xs text-slate-400">{mission.story}</p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          {mission && !isCompleted && !isActive && (
            <Button
              onClick={() => {
                acceptStoryMission(mission.id, cluster)
                closeNpcDialogue()
              }}
            >
              Accept Mission
            </Button>
          )}
          {isReady && (
            <Button onClick={handleClaimReward}>
              <Award className="h-4 w-4" />
              Claim Reward (+{mission.rewardXp} XP)
            </Button>
          )}
          {isCompleted && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 mr-auto">
              <CheckCircle2 className="h-4 w-4" />
              Mission Completed
            </span>
          )}
          <Button variant="secondary" onClick={closeNpcDialogue}>
            Close [ESC]
          </Button>
        </div>
      </div>
    </div>
  )
}
