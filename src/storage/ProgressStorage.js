import { openDB } from 'idb'

const DB_NAME = 'linux-quest-db'
const DB_VERSION = 1

export const DEFAULT_PROFILE = {
  id: 'player',
  xp: 0,
  completedLevels: [],
  achievements: [],
  totalCommands: 0,
  currentLevelId: 0,
  xpHistory: [{ label: 'Start', xp: 0 }],
}

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'levelId' })
      }
    },
  })
}

export async function loadProfile() {
  try {
    const db = await getDb()
    const profile = await db.get('profile', 'player')
    return profile ? { ...DEFAULT_PROFILE, ...profile } : { ...DEFAULT_PROFILE }
  } catch {
    return { ...DEFAULT_PROFILE }
  }
}

export async function saveProfile(profile) {
  try {
    const db = await getDb()
    await db.put('profile', { ...DEFAULT_PROFILE, ...profile, id: 'player' })
  } catch {
    // Graceful fallback if storage quota or IndexedDB is blocked
  }
}

export async function loadLevelSnapshot(levelId) {
  try {
    const db = await getDb()
    const record = await db.get('snapshots', Number(levelId))
    return record?.snapshot || null
  } catch {
    return null
  }
}

export async function saveLevelSnapshot(levelId, snapshot) {
  try {
    const db = await getDb()
    await db.put('snapshots', { levelId: Number(levelId), snapshot, updatedAt: Date.now() })
  } catch {
    // ignore
  }
}

export async function clearLevelSnapshot(levelId) {
  try {
    const db = await getDb()
    await db.delete('snapshots', Number(levelId))
  } catch {
    // ignore
  }
}

export async function resetAllProgress() {
  try {
    const db = await getDb()
    await db.clear('profile')
    await db.clear('snapshots')
  } catch {
    // ignore
  }
}
