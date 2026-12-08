/**
 * ProgressionEngine — Worlds, XP ranks, and Achievements system.
 */

export const WORLDS = [
  {
    id: 1,
    slug: 'linux-initiate',
    name: 'Linux Initiate',
    subtitle: 'Foundations, Navigation & File Operations',
    levelRange: [0, 4],
    color: 'emerald',
    description: 'Master the Linux terminal, filesystem hierarchy, file manipulation, and text inspection from absolute zero.',
  },
  {
    id: 2,
    slug: 'linux-operator',
    name: 'Linux Operator',
    subtitle: 'Permissions, Users, Pipelines & Text Processing',
    levelRange: [5, 9],
    color: 'cyan',
    description: 'Control ownership, POSIX permissions, users/groups, sudo, and build powerful command pipelines.',
  },
  {
    id: 3,
    slug: 'server-engineer',
    name: 'Server Engineer',
    subtitle: 'Processes, Services, Packages & Logs',
    levelRange: [10, 14],
    color: 'blue',
    description: 'Manage daemons with systemd, diagnose rogue processes, install packages, and read system journals.',
  },
  {
    id: 4,
    slug: 'linux-administrator',
    name: 'Linux Administrator',
    subtitle: 'Networking, Firewalls, DNS & Incident Recovery',
    levelRange: [15, 19],
    color: 'violet',
    description: 'Configure interfaces, inspect sockets, debug DNS/HTTP, harden UFW firewalls, and recover broken servers.',
  },
  {
    id: 5,
    slug: 'soc-defender',
    name: 'SOC Defender',
    subtitle: 'Threat Hunting, Brute Force, Malware & Containment',
    levelRange: [20, 24],
    color: 'amber',
    description: 'Investigate auth logs, hunt malicious processes, purge persistence cronjobs, and contain live intrusions.',
  },
  {
    id: 6,
    slug: 'elite-infrastructure-soc',
    name: 'Elite Infrastructure & SOC',
    subtitle: 'Full-Stack Production Hardening & Incident Command',
    levelRange: [25, 29],
    color: 'rose',
    description: 'Lead multi-vector incident response, forensic triage, service recovery, and zero-trust server hardening.',
  },
]

export const RANKS = [
  { minXp: 0, title: 'Terminal Cadet', badge: 'LVL 1' },
  { minXp: 400, title: 'Linux Initiate', badge: 'LVL 2' },
  { minXp: 1000, title: 'System Operator', badge: 'LVL 3' },
  { minXp: 2000, title: 'Server Engineer', badge: 'LVL 4' },
  { minXp: 3500, title: 'Linux Administrator', badge: 'LVL 5' },
  { minXp: 5200, title: 'SOC Defender', badge: 'LVL 6' },
  { minXp: 7500, title: 'Incident Commander', badge: 'LVL 7' },
  { minXp: 10000, title: 'Principal Architect', badge: 'MAX' },
]

export const ACHIEVEMENTS = [
  { id: 'first-boot', title: 'First Boot', description: 'Complete Level 0 and take your first steps in Linux.', icon: 'Terminal' },
  { id: 'world-1-clear', title: 'Initiate Graduated', description: 'Complete all levels in World 1: Linux Initiate.', icon: 'Compass' },
  { id: 'world-2-clear', title: 'Operator Certified', description: 'Complete all levels in World 2: Linux Operator.', icon: 'KeyRound' },
  { id: 'world-3-clear', title: 'Server Architect', description: 'Complete all levels in World 3: Server Engineer.', icon: 'Server' },
  { id: 'world-4-clear', title: 'NetOps Guardian', description: 'Complete all levels in World 4: Linux Administrator.', icon: 'Network' },
  { id: 'world-5-clear', title: 'SOC Sentinel', description: 'Complete all levels in World 5: SOC Defender.', icon: 'ShieldAlert' },
  { id: 'world-6-clear', title: 'Elite Commander', description: 'Complete all 30 levels of Linux Quest.', icon: 'Award' },
  { id: 'cmd-50', title: 'Keyboard Warrior', description: 'Execute 50 commands in the virtual terminal.', icon: 'Cpu' },
  { id: 'cmd-200', title: 'Shell Virtuoso', description: 'Execute 200 commands in the virtual terminal.', icon: 'Zap' },
  { id: 'zero-hints', title: 'Pure Instinct', description: 'Complete any level without revealing a hint.', icon: 'Eye' },
]

export function getRankForXp(xp) {
  let current = RANKS[0]
  let next = RANKS[1] || null
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i]
      next = RANKS[i + 1] || null
    }
  }
  const progress = next ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100)) : 100
  return { current, next, progress }
}

export function checkNewAchievements(profile, context = {}) {
  const unlocked = new Set(profile.achievements || [])
  const newlyUnlocked = []
  const completed = new Set(profile.completedLevels || [])

  const grant = (id) => {
    if (!unlocked.has(id)) {
      unlocked.add(id)
      newlyUnlocked.push(id)
    }
  }

  if (completed.has(0)) grant('first-boot')
  if ([0, 1, 2, 3, 4].every((l) => completed.has(l))) grant('world-1-clear')
  if ([5, 6, 7, 8, 9].every((l) => completed.has(l))) grant('world-2-clear')
  if ([10, 11, 12, 13, 14].every((l) => completed.has(l))) grant('world-3-clear')
  if ([15, 16, 17, 18, 19].every((l) => completed.has(l))) grant('world-4-clear')
  if ([20, 21, 22, 23, 24].every((l) => completed.has(l))) grant('world-5-clear')
  if (Array.from({ length: 30 }, (_, i) => i).every((l) => completed.has(l))) grant('world-6-clear')
  if ((profile.totalCommands || 0) >= 50) grant('cmd-50')
  if ((profile.totalCommands || 0) >= 200) grant('cmd-200')
  if (context.levelCompleted && !context.usedHint) grant('zero-hints')

  return {
    achievements: Array.from(unlocked),
    newlyUnlocked,
  }
}
