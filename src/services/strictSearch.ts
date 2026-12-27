import { BUNDLED_GAMES, CONSOLE_BY_ID } from '../data/consoles'

export interface StrictSearchResult {
  id: string
  identifier: string
  title: string
  consoleId: string
  fileName: string
  extension: string // e.g. ".NES"
  sizeBytes: number
  corsRomUrl: string
  coverUrl?: string
  developer: string
  license: string
  description: string
  source: 'BUILT-IN' | 'ARCHIVE.ORG'
  isFromZip?: boolean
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

const DISC_CONSOLES = new Set(['ps1', 'ps2', 'psp', 'gc', 'wii', 'segacd', 'saturn', 'dreamcast'])

function asText(v: string | string[] | undefined, fallback: string): string {
  if (typeof v === 'string') return v
  if (Array.isArray(v) && v.length > 0) return String(v[0])
  return fallback
}

async function fetchWithTimeout(url: string, ms = 6500): Promise<Response> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), ms)
  try {
    return await fetch(url, { signal: ctrl.signal })
  } finally {
    window.clearTimeout(timer)
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let nextIdx = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++
      results[idx] = await fn(items[idx])
    }
  })
  await Promise.all(workers)
  return results
}

function encodePathSegments(path: string): string {
  return path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
}

function parseZipDirLinks(
  html: string,
  allowed: Set<string>,
  queryLower: string,
): Array<{ corsUrl: string; fileName: string; ext: string }> {
  const hits: Array<{ corsUrl: string; fileName: string; ext: string }> = []
  const seen = new Set<string>()
  const hrefRe = /href="([^"]+)"/gi
  let m: RegExpExecArray | null
  while ((m = hrefRe.exec(html)) !== null) {
    let raw = m[1]
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:')) continue
    const decoded = (() => {
      try {
        return decodeURIComponent(raw)
      } catch {
        return raw
      }
    })()
    const cleanFile = decoded.split('?')[0].split('/').pop() ?? ''
    if (!cleanFile || cleanFile.endsWith('_meta.xml') || cleanFile.endsWith('_files.xml')) continue
    const ext = cleanFile.includes('.') ? (cleanFile.split('.').pop()?.toLowerCase() ?? '') : ''
    if (!allowed.has(ext)) continue
    if (raw.startsWith('//')) raw = `https:${raw}`
    else if (raw.startsWith('/')) raw = `https://archive.org${raw}`
    if (!raw.includes('archive.org/download/')) continue
    const corsUrl = raw.replace(/^https?:\/\/archive\.org\/download\//i, 'https://cors.archive.org/cors/')
    if (seen.has(corsUrl)) continue
    seen.add(corsUrl)
    hits.push({ corsUrl, fileName: cleanFile, ext })
  }
  if (queryLower) {
    hits.sort((a, b) => {
      const am = a.fileName.toLowerCase().includes(queryLower) ? 0 : 1
      const bm = b.fileName.toLowerCase().includes(queryLower) ? 0 : 1
      return am - bm
    })
  }
  return hits.slice(0, 4)
}

async function queryArchiveDocs(searchQuery: string): Promise<ArchiveDoc[]> {
  const url =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(searchQuery)}` +
    `&fl[]=identifier&fl[]=title&fl[]=description&fl[]=creator&fl[]=licenseurl&rows=20&output=json`
  const res = await fetchWithTimeout(url, 8000)
  if (!res.ok) throw new Error(`Archive.org search returned HTTP ${res.status}`)
  const data = (await res.json()) as { response?: { docs?: ArchiveDoc[] } }
  return data.response?.docs ?? []
}

async function verifyArchiveDoc(
  doc: ArchiveDoc,
  consoleId: string,
  allowed: Set<string>,
  maxSizeBytes: number,
  queryLower: string,
): Promise<StrictSearchResult[]> {
  const id = doc.identifier
  if (!id) return []

  const title = asText(doc.title, id).slice(0, 80)
  const dev = asText(doc.creator, 'Archive.org Contributor').slice(0, 42)
  const license = doc.licenseurl ? 'Open / CC License' : 'Legal Free / PD'
  const coverUrl = `https://archive.org/services/img/${encodeURIComponent(id)}`
  const baseDesc = asText(doc.description, 'Verified Archive.org legal software.')
    .replace(/<[^>]+>/g, '')
    .slice(0, 140)

  let files: ArchiveFile[] = []
  try {
    const metaRes = await fetchWithTimeout(
      `https://archive.org/metadata/${encodeURIComponent(id)}/files`,
      6500,
    )
    if (!metaRes.ok) return []
    const meta = (await metaRes.json()) as { result?: ArchiveFile[] }
    files = meta.result ?? []
  } catch {
    return []
  }

  // 1. Direct raw file matches strictly inside allowed console extensions
  const directMatches = files
    .filter((f) => {
      const name = f.name ?? ''
      if (!name || name.endsWith('_meta.xml') || name.endsWith('_files.xml')) return false
      const ext = name.includes('.') ? (name.split('.').pop()?.toLowerCase() ?? '') : ''
      const sz = Number(f.size ?? 0)
      return allowed.has(ext) && sz > 0 && sz <= maxSizeBytes
    })
    .sort((a, b) => {
      if (!queryLower) return 0
      const am = (a.name ?? '').toLowerCase().includes(queryLower) ? 0 : 1
      const bm = (b.name ?? '').toLowerCase().includes(queryLower) ? 0 : 1
      return am - bm
    })
    .slice(0, 4)

  if (directMatches.length > 0) {
    return directMatches.map((match) => {
      const fullName = match.name ?? ''
      const fileName = fullName.split('/').pop() ?? fullName
      const ext = (fileName.split('.').pop() ?? '').toLowerCase()
      const displayTitle =
        directMatches.length > 1
          ? fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' ').slice(0, 80)
          : title
      return {
        id: `arch_${id}_${fileName.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
        identifier: id,
        title: displayTitle,
        consoleId,
        fileName,
        extension: `.${ext.toUpperCase()}`,
        sizeBytes: Number(match.size ?? 0),
        corsRomUrl: `https://cors.archive.org/cors/${encodeURIComponent(id)}/${encodePathSegments(fullName)}`,
        coverUrl,
        developer: dev,
        license,
        description: baseDesc || `Verified .${ext.toUpperCase()} release.`,
        source: 'ARCHIVE.ORG',
        isFromZip: false,
      }
    })
  }

  // 2. Fallback: strictly inspect up to 2 ZIP archives inside this Archive.org item
  const zipCandidates = files
    .filter((f) => {
      const name = f.name ?? ''
      const sz = Number(f.size ?? 0)
      return name.toLowerCase().endsWith('.zip') && sz > 0 && sz <= 200 * 1024 * 1024
    })
    .slice(0, 2)

  const out: StrictSearchResult[] = []
  for (const z of zipCandidates) {
    const zName = z.name ?? ''
    if (!zName) continue
    try {
      const zUrl = `https://archive.org/download/${encodeURIComponent(id)}/${encodePathSegments(zName)}/`
      const zRes = await fetchWithTimeout(zUrl, 6000)
      if (!zRes.ok) continue
      const zHtml = await zRes.text()
      const innerHits = parseZipDirLinks(zHtml, allowed, queryLower)
      for (const hit of innerHits) {
        const displayTitle =
          innerHits.length > 1
            ? hit.fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' ').slice(0, 80)
            : title
        out.push({
          id: `archz_${id}_${hit.fileName.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
          identifier: id,
          title: displayTitle,
          consoleId,
          fileName: hit.fileName,
          extension: `.${hit.ext.toUpperCase()}`,
          sizeBytes: Number(z.size ?? 0),
          corsRomUrl: hit.corsUrl,
          coverUrl,
          developer: dev,
          license,
          description: `Inside ZIP verified as .${hit.ext.toUpperCase()} — ${baseDesc}`,
          source: 'ARCHIVE.ORG',
          isFromZip: true,
        })
        if (out.length >= 4) return out
      }
    } catch {
      // skip inaccessible zip directory
    }
  }
  return out
}

/**
 * Multi-pass strict per-emulator legal ROM search (CORS-ready).
 *  1) Instant 0ms matching Built-In legal ROMs for this console
 *  2) Archive.org Pass 1 (homebrew/PD/shareware/freeware/open source)
 *  3) Archive.org Pass 2 (extension-targeted fallback + demo if < 4 results)
 *  4) Inspects both raw files AND Archive.org ZIP interiors strictly against console.extensions.
 */
export async function searchConsoleStrict(
  consoleId: string,
  query: string,
): Promise<StrictSearchResult[]> {
  const consoleDef = CONSOLE_BY_ID[consoleId]
  if (!consoleDef) return []

  const allowed = new Set(consoleDef.extensions.map((e) => e.toLowerCase()))
  const maxSizeBytes = DISC_CONSOLES.has(consoleId) ? 650 * 1024 * 1024 : 120 * 1024 * 1024
  const cleanQ = query.trim().replace(/"/g, '')
  const queryLower = cleanQ.toLowerCase()

  const results: StrictSearchResult[] = []
  const seenKeys = new Set<string>()

  const pushUnique = (item: StrictSearchResult) => {
    const k = `${item.identifier}|${item.fileName.toLowerCase()}`
    if (seenKeys.has(k)) return
    seenKeys.add(k)
    results.push(item)
  }

  // 1. Instant matching built-in legal ROMs (0ms)
  for (const g of BUNDLED_GAMES) {
    if (g.consoleId !== consoleId) continue
    if (
      queryLower &&
      !g.title.toLowerCase().includes(queryLower) &&
      !g.genre.toLowerCase().includes(queryLower)
    ) {
      continue
    }
    pushUnique({
      id: g.id,
      identifier: g.id,
      title: g.title,
      consoleId: g.consoleId,
      fileName: g.fileName,
      extension: g.extension,
      sizeBytes: g.sizeBytes,
      corsRomUrl: g.romUrl ?? '',
      coverUrl: g.coverUrl,
      developer: g.developer,
      license: g.license,
      description: g.description,
      source: 'BUILT-IN',
      isFromZip: false,
    })
  }

  const checkedIds = new Set<string>()
  const userClause = cleanQ ? `AND (title:"${cleanQ}" OR "${cleanQ}")` : ''

  // 2. Pass 1: targeted legal homebrew / PD / shareware / open-source search
  const pass1Query =
    `mediatype:software AND NOT mediatype:texts AND NOT format:"Text PDF" ` +
    `AND (homebrew OR "public domain" OR shareware OR freeware OR "open source") ` +
    `AND ${consoleDef.archiveKeyword} ${userClause}`

  let docs: ArchiveDoc[] = []
  let lastError: Error | null = null
  try {
    docs = await queryArchiveDocs(pass1Query)
  } catch (e) {
    lastError = e instanceof Error ? e : new Error('Archive.org unavailable')
  }

  const batch1 = docs.filter((d) => {
    if (!d.identifier || checkedIds.has(d.identifier)) return false
    checkedIds.add(d.identifier)
    return true
  }).slice(0, 12)

  const verified1 = await mapWithConcurrency(batch1, 4, (doc) =>
    verifyArchiveDoc(doc, consoleId, allowed, maxSizeBytes, queryLower),
  )
  for (const list of verified1) {
    for (const item of list) pushUnique(item)
  }

  // 3. Pass 2 fallback if fewer than 4 remote results found
  const remoteCount = results.filter((r) => r.source === 'ARCHIVE.ORG').length
  if (remoteCount < 4) {
    const extTokens = consoleDef.extensions
      .filter((e) => e !== 'zip' && e !== '7z')
      .map((e) => `".${e}"`)
      .join(' OR ')
    const targetClause = extTokens ? `(${consoleDef.archiveKeyword} OR ${extTokens})` : consoleDef.archiveKeyword
    const pass2Query =
      `mediatype:software AND NOT mediatype:texts AND NOT format:"Text PDF" ` +
      `AND (homebrew OR "public domain" OR shareware OR freeware OR "open source" OR demo OR indie) ` +
      `AND ${targetClause} ${userClause}`
    try {
      const moreDocs = await queryArchiveDocs(pass2Query)
      const batch2 = moreDocs.filter((d) => {
        if (!d.identifier || checkedIds.has(d.identifier)) return false
        checkedIds.add(d.identifier)
        return true
      }).slice(0, 10)

      const verified2 = await mapWithConcurrency(batch2, 4, (doc) =>
        verifyArchiveDoc(doc, consoleId, allowed, maxSizeBytes, queryLower),
      )
      for (const list of verified2) {
        for (const item of list) pushUnique(item)
      }
    } catch (e) {
      if (!lastError) lastError = e instanceof Error ? e : new Error('Archive.org fallback failed')
    }
  }

  if (results.length === 0 && lastError) {
    throw lastError
  }

  return results.slice(0, 36)
}
