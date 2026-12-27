import { useEffect, useMemo, useRef, useState } from 'react'
import { ConsoleIcon } from './components/ConsoleIcon'
import {
  BUNDLED_GAMES,
  CONSOLE_BY_ID,
  CONSOLES,
  detectConsoleByFilename,
  formatBytes,
  type LibraryGame,
} from './data/consoles'
import {
  deleteSavedRom,
  listSavedBiosConsoleIds,
  loadAllSavedRomMetas,
  loadBiosBuffer,
  loadFavorites,
  loadRecentId,
  loadRomBuffer,
  saveBiosToDb,
  saveFavorites,
  saveRecentId,
  saveRomToDb,
} from './services/romStorage'
import {
  createSearchCursor,
  searchConsolePageStrict,
  type SearchCursor,
  type StrictSearchResult,
} from './services/strictSearch'

type Tab = 'home' | 'search' | 'consoles'

interface ActiveSession {
  game: LibraryGame
  src: string
  blobBuffer?: ArrayBuffer
  biosBuffer?: ArrayBuffer
  biosUrl?: string
}

const BASE = import.meta.env.BASE_URL

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [savedGames, setSavedGames] = useState<LibraryGame[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(() => loadFavorites())
  const [recentId, setRecentId] = useState<string | null>(() => loadRecentId())

  // Home filters (first screen shows ALL games immediately)
  const [homeQuery, setHomeQuery] = useState('')
  const [homeConsole, setHomeConsole] = useState('ALL')

  // Strict per-emulator infinite web search state
  const [searchConsole, setSearchConsole] = useState('nes')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<StrictSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [totalIndexed, setTotalIndexed] = useState(0)
  const [searchPage, setSearchPage] = useState(0)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedBiosConsoles, setSavedBiosConsoles] = useState<Set<string>>(new Set())
  const searchSeqRef = useRef(0)
  const searchCursorRef = useRef<SearchCursor>(createSearchCursor())
  const loadingMoreRef = useRef(false)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const biosInputRef = useRef<HTMLInputElement>(null)
  const biosTargetConsoleRef = useRef<string | null>(null)

  // Player modal state
  const [session, setSession] = useState<ActiveSession | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [toast, setToast] = useState<string | null>(null)
  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200)
  }

  useEffect(() => {
    loadAllSavedRomMetas()
      .then(setSavedGames)
      .catch(() => {})
    listSavedBiosConsoleIds()
      .then(setSavedBiosConsoles)
      .catch(() => {})
  }, [])

  const postBlobToIframe = () => {
    if (!session?.blobBuffer || !iframeRef.current?.contentWindow) return
    const core = CONSOLE_BY_ID[session.game.consoleId]?.ejsCore ?? 'nes'
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'RETROVERSE_LOAD_ROM',
        core,
        title: session.game.title,
        buffer: session.blobBuffer,
        biosUrl: session.biosUrl,
        biosBuffer: session.biosBuffer,
      },
      '*',
    )
  }

  // Dual-sided postMessage handshake for IndexedDB / imported ROM blobs
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'RETROVERSE_PLAYER_READY') {
        postBlobToIframe()
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  })

  const allGames = useMemo(() => [...BUNDLED_GAMES, ...savedGames], [savedGames])

  const homeConsoleIds = useMemo(() => {
    const ids = Array.from(new Set(allGames.map((g) => g.consoleId))).sort()
    return ['ALL', 'FAVS', ...ids]
  }, [allGames])

  const filteredHomeGames = useMemo(() => {
    const q = homeQuery.trim().toLowerCase()
    return allGames.filter((g) => {
      const okConsole =
        homeConsole === 'ALL' ? true : homeConsole === 'FAVS' ? favorites.has(g.id) : g.consoleId === homeConsole
      const okQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.consoleId.toLowerCase().includes(q) ||
        g.extension.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q)
      return okConsole && okQ
    })
  }, [allGames, homeQuery, homeConsole, favorites])

  const lastPlayed = useMemo(() => allGames.find((g) => g.id === recentId) ?? null, [allGames, recentId])

  const toggleFav = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      saveFavorites(next)
      return next
    })
  }

  const launchGame = async (game: LibraryGame) => {
    const cDef = CONSOLE_BY_ID[game.consoleId]
    if (!cDef?.ejsCore) {
      notify(`${cDef?.shortName ?? game.consoleId} requires the Android APK (RetroVerse X V2.2).`)
      return
    }
    setRecentId(game.id)
    saveRecentId(game.id)

    const userBiosBuf = await loadBiosBuffer(game.consoleId).catch(() => null)
    const fallbackOpenBiosUrl = cDef.openBiosUrl

    if (game.storedInDb) {
      const buf = await loadRomBuffer(game.id)
      if (!buf) {
        notify('Saved ROM buffer missing from browser storage.')
        return
      }
      setSession({
        game,
        src: `${BASE}player.html?mode=blob`,
        blobBuffer: buf,
        biosBuffer: userBiosBuf ?? undefined,
        biosUrl: userBiosBuf ? undefined : fallbackOpenBiosUrl,
      })
    } else if (game.romUrl) {
      if (userBiosBuf) {
        const resp = await fetch(game.romUrl)
        const buf = await resp.arrayBuffer()
        setSession({
          game,
          src: `${BASE}player.html?mode=blob`,
          blobBuffer: buf,
          biosBuffer: userBiosBuf,
        })
      } else {
        const biosParam = fallbackOpenBiosUrl ? `&biosUrl=${encodeURIComponent(fallbackOpenBiosUrl)}` : ''
        const src =
          `${BASE}player.html?core=${encodeURIComponent(cDef.ejsCore)}` +
          `&romUrl=${encodeURIComponent(game.romUrl)}` +
          `&title=${encodeURIComponent(game.title)}` +
          biosParam
        setSession({ game, src })
      }
    }
  }

  const launchSearchResult = (res: StrictSearchResult) => {
    const cDef = CONSOLE_BY_ID[res.consoleId]
    if (!cDef?.ejsCore) {
      notify(`${cDef?.shortName ?? res.consoleId} plays in the Android APK (downloadable locally).`)
      return
    }
    const g: LibraryGame = {
      id: res.id,
      title: res.title,
      consoleId: res.consoleId,
      fileName: res.fileName,
      extension: res.extension,
      sizeBytes: res.sizeBytes,
      developer: res.developer,
      year: 0,
      genre: cDef.shortName,
      license: res.license,
      description: res.description,
      coverUrl: res.coverUrl,
      romUrl: res.corsRomUrl,
      isBundled: res.source === 'BUILT-IN',
    }
    void launchGame(g)
  }

  const saveSearchResultToLibrary = async (res: StrictSearchResult) => {
    if (res.source === 'BUILT-IN') {
      notify(`"${res.title}" is already built into your Library!`)
      return
    }
    setSavingId(res.id)
    try {
      const resp = await fetch(res.corsRomUrl)
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const buf = await resp.arrayBuffer()
      const meta: LibraryGame = {
        id: res.id,
        title: res.title,
        consoleId: res.consoleId,
        fileName: res.fileName,
        extension: res.extension,
        sizeBytes: buf.byteLength,
        developer: res.developer,
        year: 0,
        genre: CONSOLE_BY_ID[res.consoleId]?.shortName ?? res.consoleId,
        license: res.license,
        description: res.description,
        coverUrl: res.coverUrl,
        storedInDb: true,
      }
      await saveRomToDb(meta, buf)
      setSavedGames((prev) => [...prev.filter((x) => x.id !== meta.id), meta])
      notify(`Saved "${meta.title}" (${meta.extension}) to your Library!`)
    } catch (e) {
      notify(`Failed to save ROM: ${e instanceof Error ? e.message : 'CORS/network error'}`)
    } finally {
      setSavingId(null)
    }
  }

  const handleImportFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    let added = 0
    for (const file of Array.from(files)) {
      const detected = detectConsoleByFilename(file.name)
      if (!detected) {
        notify(`Unsupported extension: ${file.name}`)
        continue
      }
      const ext = `.${(file.name.split('.').pop() ?? '').toUpperCase()}`
      const buf = await file.arrayBuffer()
      const meta: LibraryGame = {
        id: `local_${file.name}_${file.size}`,
        title: file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' '),
        consoleId: detected.id,
        fileName: file.name,
        extension: ext,
        sizeBytes: file.size,
        developer: 'Imported Legal ROM',
        year: 0,
        genre: detected.shortName,
        license: 'User Provided',
        description: `Imported locally (${ext}) for ${detected.name}.`,
        storedInDb: true,
      }
      await saveRomToDb(meta, buf)
      setSavedGames((prev) => [...prev.filter((x) => x.id !== meta.id), meta])
      added++
    }
    if (added > 0) notify(`Imported ${added} ROM(s) into your browser Library!`)
  }

  const removeSaved = async (id: string) => {
    await deleteSavedRom(id)
    setSavedGames((prev) => prev.filter((x) => x.id !== id))
    notify('Removed saved ROM from browser storage.')
  }

  const handleImportBios = async (files: FileList | null) => {
    const cid = biosTargetConsoleRef.current
    if (!cid || !files || files.length === 0) return
    const file = files[0]
    try {
      const buf = await file.arrayBuffer()
      await saveBiosToDb(cid, file.name, buf)
      setSavedBiosConsoles((prev) => new Set([...prev, cid]))
      notify(`Saved legal BIOS "${file.name}" for ${CONSOLE_BY_ID[cid]?.shortName ?? cid}.`)
    } catch {
      notify('Failed to store BIOS file in browser storage.')
    }
  }

  const runStrictSearch = async (cid: string, q: string) => {
    const seq = ++searchSeqRef.current
    const cursor = createSearchCursor()
    searchCursorRef.current = cursor
    loadingMoreRef.current = false
    setSearching(true)
    setLoadingMore(false)
    setHasMore(false)
    setTotalIndexed(0)
    setSearchPage(0)
    setSearchError(null)
    setSearchResults([])
    try {
      const pageRes = await searchConsolePageStrict(cid, q, cursor, 1)
      if (seq !== searchSeqRef.current) return
      setSearchResults(pageRes.items)
      setHasMore(pageRes.hasMore)
      setTotalIndexed(pageRes.totalIndexed)
      setSearchPage(1)
      if (pageRes.items.length === 0) {
        const exts = CONSOLE_BY_ID[cid]?.extensions.map((e) => '.' + e).join(', ') ?? ''
        setSearchError(
          q.trim()
            ? `No verified ${exts} games matched "${q.trim()}". Try clearing the filter to browse all verified releases.`
            : `No Archive.org files matched exact ${exts} format right now. Try again in a moment.`,
        )
      }
    } catch (e) {
      if (seq !== searchSeqRef.current) return
      setSearchResults([])
      setSearchError(e instanceof Error ? e.message : 'Search failed.')
    } finally {
      if (seq === searchSeqRef.current) setSearching(false)
    }
  }

  const loadMoreSearch = async (pages = 1) => {
    if (searching || loadingMoreRef.current || !hasMore) return
    const seq = searchSeqRef.current
    const cid = searchConsole
    const q = searchQuery
    loadingMoreRef.current = true
    setLoadingMore(true)
    let curPage = searchPage
    try {
      for (let i = 0; i < pages; i++) {
        if (seq !== searchSeqRef.current) return
        const nextPageNum = curPage + 1
        const pageRes = await searchConsolePageStrict(cid, q, searchCursorRef.current, nextPageNum)
        if (seq !== searchSeqRef.current) return
        curPage = nextPageNum
        if (pageRes.items.length > 0) {
          setSearchResults((prev) => {
            const existingIds = new Set(prev.map((x) => x.id))
            const fresh = pageRes.items.filter((x) => !existingIds.has(x.id))
            return fresh.length > 0 ? [...prev, ...fresh] : prev
          })
        }
        setSearchPage(curPage)
        setHasMore(pageRes.hasMore)
        if (pageRes.totalIndexed > 0) {
          setTotalIndexed((prev) => Math.max(prev, pageRes.totalIndexed))
        }
        if (!pageRes.hasMore) break
      }
    } catch {
      notify('Could not fetch more pages from Archive.org right now.')
    } finally {
      if (seq === searchSeqRef.current) {
        loadingMoreRef.current = false
        setLoadingMore(false)
      }
    }
  }

  // Infinite scroll IntersectionObserver sentinel for endless page loading
  useEffect(() => {
    if (tab !== 'search' || !hasMore || searching) return
    const el = sentinelRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMoreRef.current) {
          void loadMoreSearch(1)
        }
      },
      { rootMargin: '280px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  })

  const switchSearchConsole = (cid: string) => {
    setSearchConsole(cid)
    setSearchResults([])
    setSearchError(null)
    void runStrictSearch(cid, searchQuery)
  }

  const openSearchTab = () => {
    setTab('search')
    if (searchResults.length === 0 && !searching) {
      void runStrictSearch(searchConsole, searchQuery)
    }
  }

  const openSearchForConsole = (cid: string) => {
    setTab('search')
    setSearchQuery('')
    setSearchConsole(cid)
    setSearchResults([])
    setSearchError(null)
    void runStrictSearch(cid, '')
  }

  const enterFullscreen = () => {
    modalRef.current?.requestFullscreen?.().catch(() => {})
  }

  const activeSearchDef = CONSOLE_BY_ID[searchConsole]

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">RX</div>
          <div>
            <h1>RETROVERSE X</h1>
            <p>{allGames.length} games ready · 1.0x native timing · Strict format search</p>
          </div>
        </div>
        <nav className="nav-tabs">
          <button className={`tab-btn ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
            All Games ({allGames.length})
          </button>
          <button className={`tab-btn ${tab === 'search' ? 'active' : ''}`} onClick={openSearchTab}>
            Auto-Search Web
          </button>
          <button className={`tab-btn ${tab === 'consoles' ? 'active' : ''}`} onClick={() => setTab('consoles')}>
            Consoles ({CONSOLES.length})
          </button>
        </nav>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          void handleImportFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <input
        ref={biosInputRef}
        type="file"
        hidden
        onChange={(e) => {
          void handleImportBios(e.target.files)
          e.target.value = ''
        }}
      />

      {/* ==================== TAB 1: ALL GAMES (FIRST SCREEN) ==================== */}
      {tab === 'home' && (
        <main>
          {lastPlayed && (
            <div className="continue-strip">
              <ConsoleIcon consoleDef={CONSOLE_BY_ID[lastPlayed.consoleId] ?? CONSOLES[0]} size={46} />
              <div className="continue-info">
                <span className="badge badge-cyan">CONTINUE · {lastPlayed.extension}</span>
                <strong>{lastPlayed.title}</strong>
              </div>
              <button className="btn-primary" onClick={() => void launchGame(lastPlayed)}>
                ▶ Play
              </button>
            </div>
          )}

          <div className="controls-row">
            <input
              className="search-input"
              placeholder="Filter all games by title, console, or extension (.nes, .sfc, .gb)..."
              value={homeQuery}
              onChange={(e) => setHomeQuery(e.target.value)}
            />
            <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
              + Import ROM
            </button>
            <button className="btn-primary" onClick={openSearchTab}>
              Search By Format
            </button>
          </div>

          <div className="chip-row">
            {homeConsoleIds.map((cid) => {
              const label =
                cid === 'ALL'
                  ? `ALL (${allGames.length})`
                  : cid === 'FAVS'
                    ? `FAVS (${favorites.size})`
                    : `${cid.toUpperCase()} (${allGames.filter((g) => g.consoleId === cid).length})`
              return (
                <button
                  key={cid}
                  className={`chip ${homeConsole === cid ? 'active' : ''}`}
                  onClick={() => setHomeConsole(cid)}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div className="section-head">
            <h2>All Games ({filteredHomeGames.length})</h2>
            <span className="badge badge-green">1.0x Natural Speed</span>
          </div>

          <div className="games-grid">
            {filteredHomeGames.map((game) => {
              const cDef = CONSOLE_BY_ID[game.consoleId] ?? CONSOLES[0]
              const isFav = favorites.has(game.id)
              return (
                <article key={game.id} className="game-card" style={{ borderColor: `${cDef.accent}44` }}>
                  <div
                    className="game-art"
                    style={{ background: `linear-gradient(160deg, ${cDef.accent}40 0%, #090f20 80%)` }}
                  >
                    {game.coverUrl && <img src={game.coverUrl} alt={game.title} loading="lazy" />}
                    <div className="art-top">
                      <span className="badge badge-cyan" style={{ color: cDef.accent }}>
                        {cDef.shortName} · {game.extension}
                      </span>
                      <button
                        className={`fav-btn ${isFav ? 'on' : ''}`}
                        onClick={() => toggleFav(game.id)}
                        title="Favorite"
                      >
                        {isFav ? '♥' : '♡'}
                      </button>
                    </div>
                    {!game.coverUrl && <ConsoleIcon consoleDef={cDef} size={64} />}
                    <div className="art-bottom">
                      {game.storedInDb ? (
                        <button
                          className="fav-btn"
                          title="Delete saved ROM"
                          onClick={() => void removeSaved(game.id)}
                        >
                          ✕
                        </button>
                      ) : (
                        <span className="badge badge-green">{game.isBundled ? 'READY' : 'SAVED'}</span>
                      )}
                      <button className="play-fab" onClick={() => void launchGame(game)} title="Play Now">
                        ▶
                      </button>
                    </div>
                  </div>
                  <div className="game-body">
                    <h3 className="game-title" title={game.title}>
                      {game.title}
                    </h3>
                    <div className="game-meta">
                      {formatBytes(game.sizeBytes)} · {game.developer}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          <div
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void handleImportFiles(e.dataTransfer.files)
            }}
          >
            Drag &amp; drop your own legal ROM files here (auto-detected by exact extension and stored offline in your browser IndexedDB).
          </div>
        </main>
      )}

      {/* ==================== TAB 2: STRICT PER-EMULATOR WEB SEARCH ==================== */}
      {tab === 'search' && (
        <main>
          <div className="controls-row">
            <input
              className="search-input"
              placeholder={`Search legal ${activeSearchDef?.shortName ?? ''} homebrew / PD games...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runStrictSearch(searchConsole, searchQuery)
              }}
            />
            <button
              className="btn-primary"
              disabled={searching}
              onClick={() => void runStrictSearch(searchConsole, searchQuery)}
            >
              {searching ? 'Verifying...' : `Search ${activeSearchDef?.shortName}`}
            </button>
          </div>

          <div className="chip-row">
            {CONSOLES.map((c) => (
              <button
                key={c.id}
                className={`chip ${searchConsole === c.id ? 'active' : ''}`}
                onClick={() => switchSearchConsole(c.id)}
              >
                {c.shortName}
              </button>
            ))}
          </div>

          {activeSearchDef && (
            <div className="format-banner">
              <div>
                <strong>Strict format filter ({activeSearchDef.name}):</strong>{' '}
                <span className="badge badge-cyan">
                  {activeSearchDef.extensions.map((e) => `.${e}`).join(', ')}
                </span>
              </div>
              <span className={`badge ${activeSearchDef.ejsCore ? 'badge-green' : 'badge-amber'}`}>
                {searching
                  ? 'Inspecting files & ZIPs...'
                  : `${searchResults.length} verified` +
                    (totalIndexed > 0 ? ` · ~${totalIndexed.toLocaleString()} indexed` : '') +
                    (searchPage > 0 ? ` · p.${searchPage} · ∞` : '') +
                    ` · ${activeSearchDef.ejsCore ? 'Web' : 'APK'}`}
              </span>
            </div>
          )}

          {searching && (
            <div className="empty-box" style={{ marginBottom: 12 }}>
              Searching &amp; verifying exact <strong>{activeSearchDef?.extensions.map((e) => `.${e}`).join(', ')}</strong> files (including inside ZIP archives)...
            </div>
          )}

          {!searching && searchError && (
            <div className="empty-box" style={{ marginBottom: 12 }}>
              <p>{searchError}</p>
              <button
                className="btn-primary"
                onClick={() => {
                  setSearchQuery('')
                  void runStrictSearch(searchConsole, '')
                }}
              >
                Show All Verified {activeSearchDef?.shortName} Games
              </button>
            </div>
          )}

          <div className="search-list">
            {searchResults.map((res) => {
              const cDef = CONSOLE_BY_ID[res.consoleId] ?? CONSOLES[0]
              const isSaved = res.source === 'BUILT-IN' || savedGames.some((g) => g.id === res.id)
              return (
                <div key={res.id} className="result-card">
                  {res.coverUrl ? (
                    <img
                      className="result-thumb"
                      src={res.coverUrl}
                      alt={res.title}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <ConsoleIcon consoleDef={cDef} size={56} />
                  )}
                  <div className="result-info">
                    <h3>{res.title}</h3>
                    <p>{res.description}</p>
                    <div className="badges-row">
                      <span className="badge badge-cyan">{res.extension}</span>
                      {res.isFromZip && <span className="badge badge-amber">ZIP-VERIFIED</span>}
                      <span className="badge badge-violet">
                        {res.source === 'BUILT-IN' ? 'BUILT-IN' : formatBytes(res.sizeBytes)}
                      </span>
                      <span className="badge badge-green">{res.license}</span>
                    </div>
                  </div>
                  <div className="result-actions">
                    {cDef.ejsCore && (
                      <button className="btn-primary" onClick={() => launchSearchResult(res)}>
                        ▶ Play
                      </button>
                    )}
                    {res.source !== 'BUILT-IN' && (
                      <button
                        className="btn-secondary"
                        disabled={savingId === res.id || isSaved}
                        onClick={() => void saveSearchResultToLibrary(res)}
                      >
                        {isSaved ? 'Saved' : savingId === res.id ? 'Saving...' : 'Save'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {!searching && searchResults.length > 0 && (
            <div ref={sentinelRef} className="infinite-sentinel">
              {loadingMore ? (
                <span>Loading page {searchPage + 1} from Archive.org...</span>
              ) : hasMore ? (
                <>
                  <span>
                    Showing {searchResults.length} verified
                    {totalIndexed > 0 ? ` · ~${totalIndexed.toLocaleString()} indexed on Archive.org` : ''}
                    {` (Page ${searchPage})`}
                  </span>
                  <div className="infinite-actions">
                    <button className="btn-primary" onClick={() => void loadMoreSearch(1)}>
                      Load More Games
                    </button>
                    <button className="btn-secondary" onClick={() => void loadMoreSearch(3)}>
                      Turbo +3 Pages
                    </button>
                  </div>
                </>
              ) : (
                <span className="badge badge-green">
                  End of verified Archive.org index ({searchResults.length} total loaded)
                </span>
              )}
            </div>
          )}
        </main>
      )}

      {/* ==================== TAB 3: CONSOLES EXPLORER ==================== */}
      {tab === 'consoles' && (
        <main>
          <div className="section-head">
            <h2>All Supported Systems ({CONSOLES.length})</h2>
            <span className="badge badge-violet">Exact Extensions Enforced</span>
          </div>
          <div className="console-grid">
            {CONSOLES.map((c) => (
              <div key={c.id} className="console-card" style={{ borderColor: `${c.accent}55` }}>
                <ConsoleIcon consoleDef={c} size={50} />
                <div className="result-info">
                  <h3>{c.name}</h3>
                  <p>
                    {c.year} · Formats: <strong>{c.extensions.map((e) => `.${e}`).join(', ')}</strong>
                  </p>
                  <div className="badges-row">
                    <span className={`badge ${c.ejsCore ? 'badge-green' : 'badge-amber'}`}>
                      {c.ejsCore ? 'Web Playable' : 'Android APK'}
                    </span>
                    <span className="badge badge-cyan">{c.family}</span>
                    <span
                      className={`badge ${
                        savedBiosConsoles.has(c.id) || c.biosStatus === 'OPEN_SOURCE'
                          ? 'badge-green'
                          : c.biosStatus === 'USER_DUMP'
                            ? 'badge-amber'
                            : 'badge-violet'
                      }`}
                    >
                      {savedBiosConsoles.has(c.id)
                        ? 'BIOS Imported'
                        : c.biosStatus === 'OPEN_SOURCE'
                          ? 'Open-Source BIOS'
                          : c.biosStatus === 'HLE'
                            ? 'HLE Built-in'
                            : c.biosStatus === 'USER_DUMP'
                              ? 'Import Legal BIOS'
                              : 'No BIOS Needed'}
                    </span>
                  </div>
                  {c.biosNote && <p style={{ fontSize: 10, marginTop: 4 }}>{c.biosNote}</p>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button className="btn-secondary" onClick={() => openSearchForConsole(c.id)}>
                    Find
                  </button>
                  {(c.biosStatus === 'USER_DUMP' || c.biosStatus === 'HLE') && c.ejsCore && (
                    <button
                      className="btn-secondary"
                      style={{ fontSize: 11, padding: '6px 10px' }}
                      onClick={() => {
                        biosTargetConsoleRef.current = c.id
                        biosInputRef.current?.click()
                      }}
                    >
                      BIOS
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* ==================== FULLSCREEN EMULATORJS WASM PLAYER ==================== */}
      {session && (
        <div className="player-modal" ref={modalRef}>
          <div className="player-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="badge badge-cyan">{session.game.extension}</span>
              <strong style={{ fontSize: 14 }}>{session.game.title}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-secondary" onClick={enterFullscreen}>
                ⛶ Fullscreen
              </button>
              <button className="btn-danger" onClick={() => setSession(null)}>
                ✕ Close
              </button>
            </div>
          </div>
          <iframe
            ref={iframeRef}
            className="player-frame"
            src={session.src}
            title={session.game.title}
            allow="fullscreen; autoplay; gamepad"
            onLoad={postBlobToIframe}
          />
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
