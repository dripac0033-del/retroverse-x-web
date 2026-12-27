import type { LibraryGame } from '../data/consoles'

const DB_NAME = 'retroverse_x_web_v1'
const DB_VERSION = 1
const STORE_ROMS = 'saved_roms'
const BIOS_PREFIX = 'bios::'
const FAVS_KEY = 'rvx_favorites'
const RECENT_KEY = 'rvx_recent'

interface StoredRomEntry {
  meta: LibraryGame
  buffer: ArrayBuffer
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_ROMS)) {
        db.createObjectStore(STORE_ROMS, { keyPath: 'meta.id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveRomToDb(meta: LibraryGame, buffer: ArrayBuffer): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ROMS, 'readwrite')
    tx.objectStore(STORE_ROMS).put({ meta: { ...meta, storedInDb: true }, buffer })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function loadAllSavedRomMetas(): Promise<LibraryGame[]> {
  const db = await openDb()
  const rows = await new Promise<StoredRomEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE_ROMS, 'readonly')
    const req = tx.objectStore(STORE_ROMS).getAll()
    req.onsuccess = () => resolve((req.result as StoredRomEntry[]) ?? [])
    req.onerror = () => reject(req.error)
  })
  db.close()
  return rows.filter((r) => !r.meta.id.startsWith(BIOS_PREFIX)).map((r) => r.meta)
}

export async function saveBiosToDb(consoleId: string, fileName: string, buffer: ArrayBuffer): Promise<void> {
  const meta: LibraryGame = {
    id: `${BIOS_PREFIX}${consoleId}`,
    title: fileName,
    consoleId,
    fileName,
    extension: '.BIN',
    sizeBytes: buffer.byteLength,
    developer: 'User Imported BIOS',
    year: 0,
    genre: 'BIOS',
    license: 'User Hardware Dump',
    description: 'Local BIOS stored in browser IndexedDB.',
    storedInDb: true,
  }
  await saveRomToDb(meta, buffer)
}

export async function loadBiosBuffer(consoleId: string): Promise<ArrayBuffer | null> {
  return loadRomBuffer(`${BIOS_PREFIX}${consoleId}`)
}

export async function listSavedBiosConsoleIds(): Promise<Set<string>> {
  const db = await openDb()
  const rows = await new Promise<StoredRomEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE_ROMS, 'readonly')
    const req = tx.objectStore(STORE_ROMS).getAll()
    req.onsuccess = () => resolve((req.result as StoredRomEntry[]) ?? [])
    req.onerror = () => reject(req.error)
  })
  db.close()
  const out = new Set<string>()
  for (const r of rows) {
    if (r.meta.id.startsWith(BIOS_PREFIX)) {
      out.add(r.meta.id.slice(BIOS_PREFIX.length))
    }
  }
  return out
}

export async function loadRomBuffer(id: string): Promise<ArrayBuffer | null> {
  const db = await openDb()
  const entry = await new Promise<StoredRomEntry | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_ROMS, 'readonly')
    const req = tx.objectStore(STORE_ROMS).get(id)
    req.onsuccess = () => resolve(req.result as StoredRomEntry | undefined)
    req.onerror = () => reject(req.error)
  })
  db.close()
  return entry?.buffer ?? null
}

export async function deleteSavedRom(id: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ROMS, 'readwrite')
    tx.objectStore(STORE_ROMS).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export function loadFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(FAVS_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : ['starter_alter_ego_nes'])
  } catch {
    return new Set()
  }
}

export function saveFavorites(favs: Set<string>): void {
  localStorage.setItem(FAVS_KEY, JSON.stringify([...favs]))
}

export function loadRecentId(): string | null {
  try {
    return localStorage.getItem(RECENT_KEY)
  } catch {
    return null
  }
}

export function saveRecentId(id: string): void {
  try {
    localStorage.setItem(RECENT_KEY, id)
  } catch {
    // ignore storage quota errors
  }
}
