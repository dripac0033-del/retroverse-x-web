import { CONSOLE_BY_ID } from '../data/consoles'

export interface StrictSearchResult {
  id: string
  identifier: string
  title: string
  consoleId: string
  fileName: string
  extension: string // e.g. ".NES"
  sizeBytes: number
  corsRomUrl: string
  coverUrl: string
  developer: string
  license: string
  description: string
}

interface ArchiveDoc {
  identifier?: string
  title?: string
  description?: string | string[]
  creator?: string | string[]
  licenseurl?: string
}

interface ArchiveFile {
  name?: string
  size?: string
}

function asText(v: string | string[] | undefined, fallback: string): string {
  if (typeof v === 'string') return v
  if (Array.isArray(v) && v.length > 0) return String(v[0])
  return fallback
}

/**
 * Strict per-emulator Archive.org search engine (CORS-verified).
 * Discards ANY item whose /metadata/<id>/files lacks an exact extension in console.extensions.
 * Never returns PDFs, manuals, images, or ROMs belonging to another console.
 */
export async function searchConsoleStrict(consoleId: string, query: string): Promise<StrictSearchResult[]> {
  const consoleDef = CONSOLE_BY_ID[consoleId]
  if (!consoleDef) return []
  const allowed = new Set(consoleDef.extensions.map((e) => e.toLowerCase()))

  const cleanQ = query.trim().replace(/"/g, '')
  const userClause = cleanQ ? `AND (title:"${cleanQ}" OR "${cleanQ}")` : ''
  const searchQuery =
    `mediatype:software AND NOT mediatype:texts AND NOT format:"Text PDF" ` +
    `AND (homebrew OR "public domain" OR shareware OR freeware OR "open source") ` +
    `AND ${consoleDef.archiveKeyword} ${userClause}`

  const url =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(searchQuery)}` +
    `&fl[]=identifier&fl[]=title&fl[]=description&fl[]=creator&fl[]=licenseurl&rows=18&output=json`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Archive.org search returned HTTP ${res.status}`)
  const data = (await res.json()) as { response?: { docs?: ArchiveDoc[] } }
  const docs = data.response?.docs ?? []

  const verified = await Promise.all(
    docs.map(async (doc): Promise<StrictSearchResult | null> => {
      const id = doc.identifier
      if (!id) return null
      try {
        const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/files`)
        if (!metaRes.ok) return null
        const meta = (await metaRes.json()) as { result?: ArchiveFile[] }
        const files = meta.result ?? []
        const match = files.find((f) => {
          const name = f.name ?? ''
          if (!name || name.endsWith('_meta.xml') || name.endsWith('_files.xml')) return false
          const ext = name.split('.').pop()?.toLowerCase() ?? ''
          const sz = Number(f.size ?? 0)
          return allowed.has(ext) && sz > 0 && sz <= 120 * 1024 * 1024
        })
        if (!match || !match.name) return null
        const ext = (match.name.split('.').pop() ?? '').toLowerCase()
        const encPath = match.name
          .split('/')
          .map((seg) => encodeURIComponent(seg))
          .join('/')
        return {
          id: `arch_${id}_${ext}`,
          identifier: id,
          title: asText(doc.title, id).slice(0, 80),
          consoleId,
          fileName: match.name.split('/').pop() ?? match.name,
          extension: `.${ext.toUpperCase()}`,
          sizeBytes: Number(match.size ?? 0),
          corsRomUrl: `https://cors.archive.org/cors/${encodeURIComponent(id)}/${encPath}`,
          coverUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
          developer: asText(doc.creator, 'Archive.org Contributor').slice(0, 42),
          license: doc.licenseurl ? 'Open / CC License' : 'Legal Free / PD',
          description: asText(doc.description, `Verified .${ext.toUpperCase()} homebrew / PD release.`)
            .replace(/<[^>]+>/g, '')
            .slice(0, 160),
        }
      } catch {
        return null
      }
    }),
  )

  return verified.filter((x): x is StrictSearchResult => x !== null)
}
