export type IconKind =
  | 'nes' | 'snes' | 'gb' | 'gba' | 'nds' | 'n64' | 'vb'
  | 'ps1' | 'ps2' | 'psp' | 'disc' | 'swirl'
  | 'cart' | 'arcade' | 'atari' | 'pc'

export interface ConsoleDef {
  id: string
  name: string
  shortName: string
  family: 'Nintendo' | 'Sony' | 'SEGA' | 'Arcade' | 'Atari' | 'Other'
  ejsCore: string | null // null = Android APK only (too heavy for WASM browser)
  extensions: string[]
  accent: string
  iconKind: IconKind
  archiveKeyword: string
  thumbRepo: string | null
  year: number
  note: string
  openBiosUrl?: string
  biosStatus?: 'OPEN_SOURCE' | 'HLE' | 'NONE' | 'USER_DUMP'
  biosNote?: string
}

const BASE = import.meta.env.BASE_URL

export const CONSOLES: ConsoleDef[] = [
  { id: 'nes', name: 'NES / Famicom', shortName: 'NES', family: 'Nintendo', ejsCore: 'nes', extensions: ['nes', 'unf', 'unif', 'fds'], accent: '#FF5252', iconKind: 'nes', archiveKeyword: '(nes OR famicom)', thumbRepo: 'Nintendo_-_Nintendo_Entertainment_System', year: 1983, note: 'Full 60 FPS in browser (1.0x native)', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'snes', name: 'SNES / Super Nintendo', shortName: 'SNES', family: 'Nintendo', ejsCore: 'snes', extensions: ['sfc', 'smc', 'swc', 'fig'], accent: '#7C4DFF', iconKind: 'snes', archiveKeyword: '(snes OR "super nintendo")', thumbRepo: 'Nintendo_-_Super_Nintendo_Entertainment_System', year: 1990, note: 'Full 60 FPS in browser', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'gb', name: 'Game Boy', shortName: 'GB', family: 'Nintendo', ejsCore: 'gb', extensions: ['gb'], accent: '#9CCC65', iconKind: 'gb', archiveKeyword: '("game boy" OR gameboy)', thumbRepo: 'Nintendo_-_Game_Boy', year: 1989, note: 'Strict .gb format only', openBiosUrl: `${BASE}bios/gb_bios.bin`, biosStatus: 'OPEN_SOURCE', biosNote: 'MIT SameBoy DMG boot ROM bundled' },
  { id: 'gbc', name: 'Game Boy Color', shortName: 'GBC', family: 'Nintendo', ejsCore: 'gbc', extensions: ['gbc'], accent: '#AB47BC', iconKind: 'gb', archiveKeyword: '("game boy color" OR gbc)', thumbRepo: 'Nintendo_-_Game_Boy_Color', year: 1998, note: 'Strict .gbc format only', openBiosUrl: `${BASE}bios/gbc_bios.bin`, biosStatus: 'OPEN_SOURCE', biosNote: 'MIT SameBoy CGB boot ROM bundled' },
  { id: 'gba', name: 'Game Boy Advance', shortName: 'GBA', family: 'Nintendo', ejsCore: 'gba', extensions: ['gba', 'agb'], accent: '#5C6BC0', iconKind: 'gba', archiveKeyword: '("game boy advance" OR gba)', thumbRepo: 'Nintendo_-_Game_Boy_Advance', year: 2001, note: 'Smooth WASM GBA core', openBiosUrl: `${BASE}bios/gba_bios.bin`, biosStatus: 'OPEN_SOURCE', biosNote: 'MIT Cult-of-GBA BIOS bundled' },
  { id: 'nds', name: 'Nintendo DS', shortName: 'NDS', family: 'Nintendo', ejsCore: 'nds', extensions: ['nds', 'dsi'], accent: '#26C6DA', iconKind: 'nds', archiveKeyword: '("nintendo ds" OR nds)', thumbRepo: 'Nintendo_-_Nintendo_DS', year: 2004, note: 'Touch screen supported', biosStatus: 'HLE', biosNote: 'FreeBIOS HLE built-in' },
  { id: 'n64', name: 'Nintendo 64', shortName: 'N64', family: 'Nintendo', ejsCore: 'n64', extensions: ['z64', 'n64', 'v64'], accent: '#26A69A', iconKind: 'n64', archiveKeyword: '(n64 OR "nintendo 64")', thumbRepo: 'Nintendo_-_Nintendo_64', year: 1996, note: 'WebGL WASM N64 core', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'vb', name: 'Virtual Boy', shortName: 'VB', family: 'Nintendo', ejsCore: 'vb', extensions: ['vb', 'vboy'], accent: '#E53935', iconKind: 'vb', archiveKeyword: '"virtual boy"', thumbRepo: 'Nintendo_-_Virtual_Boy', year: 1995, note: 'Stereoscopic red-LED emulation', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'ps1', name: 'PlayStation 1', shortName: 'PS1', family: 'Sony', ejsCore: 'psx', extensions: ['chd', 'pbp', 'cue', 'iso'], accent: '#448AFF', iconKind: 'ps1', archiveKeyword: '(playstation OR ps1 OR psx)', thumbRepo: 'Sony_-_PlayStation', year: 1994, note: 'Browser WASM PS1 (small ISOs/PBPs)', biosStatus: 'HLE', biosNote: 'HLE BIOS built-in (optional dump)' },
  { id: 'psp', name: 'PlayStation Portable', shortName: 'PSP', family: 'Sony', ejsCore: 'psp', extensions: ['iso', 'cso', 'pbp'], accent: '#00B0FF', iconKind: 'psp', archiveKeyword: '(psp OR "playstation portable")', thumbRepo: 'Sony_-_PlayStation_Portable', year: 2004, note: 'Experimental in browser; full in APK', biosStatus: 'HLE', biosNote: 'PPSSPP HLE firmware built-in' },
  { id: 'ps2', name: 'PlayStation 2', shortName: 'PS2', family: 'Sony', ejsCore: null, extensions: ['iso', 'chd', 'cso', 'elf'], accent: '#3D5AFE', iconKind: 'ps2', archiveKeyword: '(ps2 OR "playstation 2")', thumbRepo: 'Sony_-_PlayStation_2', year: 2000, note: 'Playable in RetroVerse X Android APK (Play!)', biosStatus: 'HLE', biosNote: 'Play! HLE BIOS in APK' },
  { id: 'gc', name: 'Nintendo GameCube', shortName: 'GC', family: 'Nintendo', ejsCore: null, extensions: ['rvz', 'gcm', 'gcz', 'iso'], accent: '#7E57C2', iconKind: 'disc', archiveKeyword: 'gamecube', thumbRepo: 'Nintendo_-_GameCube', year: 2001, note: 'Playable in RetroVerse X Android APK (Dolphin)', biosStatus: 'HLE', biosNote: 'Dolphin open pack in APK' },
  { id: 'wii', name: 'Nintendo Wii', shortName: 'Wii', family: 'Nintendo', ejsCore: null, extensions: ['wbfs', 'rvz', 'iso'], accent: '#4FC3F7', iconKind: 'disc', archiveKeyword: 'wii', thumbRepo: 'Nintendo_-_Wii', year: 2006, note: 'Playable in RetroVerse X Android APK (Dolphin)', biosStatus: 'HLE', biosNote: 'Dolphin open pack in APK' },
  { id: 'sms', name: 'Master System', shortName: 'SMS', family: 'SEGA', ejsCore: 'segaMS', extensions: ['sms', 'sg'], accent: '#00B8D4', iconKind: 'cart', archiveKeyword: '("master system" OR sms)', thumbRepo: 'Sega_-_Master_System_-_Mark_III', year: 1985, note: 'Full 60 FPS in browser', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'md', name: 'Mega Drive / Genesis', shortName: 'MD', family: 'SEGA', ejsCore: 'segaMD', extensions: ['md', 'gen', 'smd'], accent: '#1E88E5', iconKind: 'cart', archiveKeyword: '(genesis OR "mega drive")', thumbRepo: 'Sega_-_Mega_Drive_-_Genesis', year: 1988, note: 'Full 60 FPS in browser', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'gg', name: 'Game Gear', shortName: 'GG', family: 'SEGA', ejsCore: 'segaGG', extensions: ['gg'], accent: '#00ACC1', iconKind: 'gba', archiveKeyword: '"game gear"', thumbRepo: 'Sega_-_Game_Gear', year: 1990, note: 'Full 60 FPS handheld', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'segacd', name: 'Sega CD', shortName: 'SCD', family: 'SEGA', ejsCore: 'segaCD', extensions: ['chd', 'cue', 'iso'], accent: '#0091EA', iconKind: 'disc', archiveKeyword: '"sega cd"', thumbRepo: 'Sega_-_Mega-CD_-_Sega_CD', year: 1991, note: 'Requires BIOS / disc image', biosStatus: 'USER_DUMP', biosNote: 'Import legal bios_CD_U.bin' },
  { id: '32x', name: 'SEGA 32X', shortName: '32X', family: 'SEGA', ejsCore: 'sega32x', extensions: ['32x'], accent: '#FF6D00', iconKind: 'cart', archiveKeyword: '32x', thumbRepo: 'Sega_-_32X', year: 1994, note: 'Full speed in browser', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'saturn', name: 'Sega Saturn', shortName: 'SAT', family: 'SEGA', ejsCore: 'segaSaturn', extensions: ['chd', 'cue', 'iso'], accent: '#0288D1', iconKind: 'disc', archiveKeyword: 'saturn', thumbRepo: 'Sega_-_Saturn', year: 1994, note: 'Browser WASM Saturn (heavy)', biosStatus: 'HLE', biosNote: 'HLE fallback (optional dump)' },
  { id: 'dreamcast', name: 'Dreamcast', shortName: 'DC', family: 'SEGA', ejsCore: null, extensions: ['chd', 'cdi', 'gdi'], accent: '#FF7043', iconKind: 'swirl', archiveKeyword: 'dreamcast', thumbRepo: 'Sega_-_Dreamcast', year: 1998, note: 'Playable in RetroVerse X Android APK (Flycast)', biosStatus: 'HLE', biosNote: 'Flycast HLE BIOS in APK' },
  { id: 'neogeo', name: 'Neo Geo AES / MVS', shortName: 'NG', family: 'Arcade', ejsCore: 'arcade', extensions: ['neo', 'zip'], accent: '#FFD54F', iconKind: 'arcade', archiveKeyword: '("neo geo" OR neogeo)', thumbRepo: 'SNK_-_Neo_Geo', year: 1990, note: 'Arcade ZIP / Geolith .neo (APK)', biosStatus: 'USER_DUMP', biosNote: 'Import legal neogeo.zip' },
  { id: 'mame', name: 'MAME / Arcade', shortName: 'MAME', family: 'Arcade', ejsCore: 'mame2003', extensions: ['zip', '7z'], accent: '#FFC107', iconKind: 'arcade', archiveKeyword: 'arcade', thumbRepo: 'MAME', year: 1978, note: 'Classic MAME 2003 ROMsets', biosStatus: 'NONE', biosNote: 'Game-dependent / pack in APK' },
  { id: 'fbneo', name: 'FinalBurn Neo', shortName: 'FBNeo', family: 'Arcade', ejsCore: 'fbneo', extensions: ['zip', '7z'], accent: '#FF9100', iconKind: 'arcade', archiveKeyword: 'fbneo', thumbRepo: 'FBNeo_-_Arcade_Games', year: 1990, note: 'CPS1 / CPS2 / CPS3 / SNK', biosStatus: 'NONE', biosNote: 'hiscore.dat pack in APK' },
  { id: 'a2600', name: 'Atari 2600', shortName: '2600', family: 'Atari', ejsCore: 'atari2600', extensions: ['a26'], accent: '#FF7043', iconKind: 'atari', archiveKeyword: '"atari 2600"', thumbRepo: 'Atari_-_2600', year: 1977, note: 'Full 60 FPS in browser', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'a5200', name: 'Atari 5200', shortName: '5200', family: 'Atari', ejsCore: 'atari5200', extensions: ['a52'], accent: '#FF8A65', iconKind: 'atari', archiveKeyword: '"atari 5200"', thumbRepo: 'Atari_-_5200', year: 1982, note: 'Strict .a52 format', biosStatus: 'HLE', biosNote: 'Altirra open BIOS built-in' },
  { id: 'a7800', name: 'Atari 7800', shortName: '7800', family: 'Atari', ejsCore: 'atari7800', extensions: ['a78'], accent: '#FFAB40', iconKind: 'atari', archiveKeyword: '"atari 7800"', thumbRepo: 'Atari_-_7800', year: 1986, note: 'Strict .a78 format', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'lynx', name: 'Atari Lynx', shortName: 'LYNX', family: 'Atari', ejsCore: 'lynx', extensions: ['lnx'], accent: '#FF5722', iconKind: 'gba', archiveKeyword: '"atari lynx"', thumbRepo: 'Atari_-_Lynx', year: 1989, note: 'Strict .lnx format', biosStatus: 'USER_DUMP', biosNote: 'Import legal lynxboot.img' },
  { id: 'jaguar', name: 'Atari Jaguar', shortName: 'JAG', family: 'Atari', ejsCore: 'jaguar', extensions: ['j64', 'jag'], accent: '#EF5350', iconKind: 'atari', archiveKeyword: '"atari jaguar"', thumbRepo: 'Atari_-_Jaguar', year: 1993, note: 'Strict .j64 / .jag format', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'pce', name: 'PC Engine / TG-16', shortName: 'PCE', family: 'Other', ejsCore: 'pce', extensions: ['pce', 'sgx'], accent: '#EC407A', iconKind: 'cart', archiveKeyword: '("pc engine" OR turbografx)', thumbRepo: 'NEC_-_PC_Engine_-_TurboGrafx_16', year: 1987, note: 'Full 60 FPS HuCard', biosStatus: 'HLE', biosNote: 'No BIOS for HuCards' },
  { id: 'ws', name: 'WonderSwan / Color', shortName: 'WS', family: 'Other', ejsCore: 'ws', extensions: ['ws', 'wsc'], accent: '#66BB6A', iconKind: 'gba', archiveKeyword: 'wonderswan', thumbRepo: 'Bandai_-_WonderSwan_Color', year: 1999, note: 'Full 60 FPS handheld', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'coleco', name: 'ColecoVision', shortName: 'COL', family: 'Other', ejsCore: 'coleco', extensions: ['col', 'cv'], accent: '#26C6DA', iconKind: 'cart', archiveKeyword: 'colecovision', thumbRepo: 'Coleco_-_ColecoVision', year: 1982, note: 'Strict .col / .cv format', biosStatus: 'USER_DUMP', biosNote: 'Import legal colecovision.rom' },
  { id: 'c64', name: 'Commodore 64', shortName: 'C64', family: 'Other', ejsCore: 'c64', extensions: ['d64', 't64', 'prg', 'crt'], accent: '#5C6BC0', iconKind: 'pc', archiveKeyword: '("commodore 64" OR c64)', thumbRepo: 'Commodore_-_64', year: 1982, note: 'Classic home computer', biosStatus: 'NONE', biosNote: 'No BIOS needed' },
  { id: 'dos', name: 'MS-DOS', shortName: 'DOS', family: 'Other', ejsCore: 'dosbox', extensions: ['dosz', 'zip', 'exe', 'com'], accent: '#78909C', iconKind: 'pc', archiveKeyword: 'msdos', thumbRepo: 'DOS', year: 1981, note: 'DOSBox WASM games', biosStatus: 'NONE', biosNote: 'Built-in DOSBox shell' },
]

export const CONSOLE_BY_ID: Record<string, ConsoleDef> = Object.fromEntries(
  CONSOLES.map((c) => [c.id, c]),
)

export interface LibraryGame {
  id: string
  title: string
  consoleId: string
  fileName: string
  extension: string // e.g. ".NES"
  sizeBytes: number
  developer: string
  year: number
  genre: string
  license: string
  description: string
  coverUrl?: string
  romUrl?: string // relative URL for bundled ROMs OR cors.archive.org URL
  storedInDb?: boolean // true if saved in IndexedDB
  isBundled?: boolean
}

export const BUNDLED_GAMES: LibraryGame[] = [
  {
    id: 'starter_alter_ego_nes',
    title: 'Alter Ego',
    consoleId: 'nes',
    fileName: 'Alter_Ego.nes',
    extension: '.NES',
    sizeBytes: 40976,
    developer: 'Shiru / Kulor',
    year: 2011,
    genre: 'Puzzle Platformer',
    license: 'Free Homebrew',
    description: 'Swap between your physical self and your mirrored phantom to collect every pixel.',
    romUrl: `${BASE}roms/Alter_Ego.nes`,
    isBundled: true,
  },
  {
    id: 'starter_bobl_nes',
    title: 'Bobl (v1.1)',
    consoleId: 'nes',
    fileName: 'Bobl_v1.1.nes',
    extension: '.NES',
    sizeBytes: 65552,
    developer: 'Morphcat Games',
    year: 2018,
    genre: 'Platformer',
    license: 'Free Homebrew',
    description: 'Guide a bouncy bubble hero across clever NES traps and subterranean rooms.',
    romUrl: `${BASE}roms/Bobl_v1.1.nes`,
    isBundled: true,
  },
  {
    id: 'starter_keeping_snes',
    title: 'Keeping SNES Alive',
    consoleId: 'snes',
    fileName: 'KeepingSNESalive.sfc',
    extension: '.SFC',
    sizeBytes: 262144,
    developer: 'SNES Homebrew',
    year: 2019,
    genre: '16-Bit Showcase',
    license: 'Free Homebrew',
    description: 'Playable 16-bit Super Nintendo homebrew showcase cartridge.',
    romUrl: `${BASE}roms/KeepingSNESalive.sfc`,
    isBundled: true,
  },
  {
    id: 'starter_deadeus_gb',
    title: 'Deadeus',
    consoleId: 'gb',
    fileName: 'Deadeus.gb',
    extension: '.GB',
    sizeBytes: 1048576,
    developer: 'IZMA',
    year: 2019,
    genre: 'Adventure',
    license: 'Free Homebrew',
    description: 'Atmospheric Game Boy adventure featuring 11 unique endings.',
    romUrl: `${BASE}roms/Deadeus.gb`,
    isBundled: true,
  },
  {
    id: 'starter_break_an_egg_md',
    title: 'Break An Egg',
    consoleId: 'md',
    fileName: 'Break_An_Egg.md',
    extension: '.MD',
    sizeBytes: 262144,
    developer: 'Homebrew Community',
    year: 2018,
    genre: 'Arcade Action',
    license: 'Free Homebrew',
    description: 'Fast-paced Sega Mega Drive / Genesis homebrew arcade challenge.',
    romUrl: `${BASE}roms/Break_An_Egg.md`,
    isBundled: true,
  },
  {
    id: 'starter_sheep_it_up_a26',
    title: 'Sheep It Up!',
    consoleId: 'a2600',
    fileName: 'Sheep_It_Up.a26',
    extension: '.A26',
    sizeBytes: 4096,
    developer: 'Dr. Ludos',
    year: 2017,
    genre: 'Arcade Jumper',
    license: 'Free Homebrew',
    description: 'Climb upward across moving Velcro strips on classic Atari 2600.',
    romUrl: `${BASE}roms/Sheep_It_Up.a26`,
    isBundled: true,
  },
  {
    id: 'starter_vb_racing_vb',
    title: 'VB Racing',
    consoleId: 'vb',
    fileName: 'VB_Racing.vb',
    extension: '.VB',
    sizeBytes: 524288,
    developer: 'PVBCC',
    year: 2019,
    genre: 'Racing',
    license: 'Free Homebrew',
    description: 'Retro red-monochrome stereoscopic arcade racer for Virtual Boy.',
    romUrl: `${BASE}roms/VB_Racing.vb`,
    isBundled: true,
  },
  {
    id: 'starter_swandriving_ws',
    title: 'SwanDriving',
    consoleId: 'ws',
    fileName: 'swandriving.wsc',
    extension: '.WSC',
    sizeBytes: 65536,
    developer: 'WS Homebrew',
    year: 2017,
    genre: 'Racing',
    license: 'Free Homebrew',
    description: 'Fast WonderSwan Color top-down driving game.',
    romUrl: `${BASE}roms/swandriving.wsc`,
    isBundled: true,
  },
  {
    id: 'starter_padtest_pce',
    title: 'PadTest (PCE)',
    consoleId: 'pce',
    fileName: 'PadTest.pce',
    extension: '.PCE',
    sizeBytes: 65536,
    developer: 'PCE Homebrew',
    year: 2018,
    genre: 'Utility',
    license: 'Public Domain',
    description: 'Public-domain PC Engine HuCard controller & display test.',
    romUrl: `${BASE}roms/PadTest.pce`,
    isBundled: true,
  },
  {
    id: 'starter_sms_padtest',
    title: 'SMS Controller Test',
    consoleId: 'sms',
    fileName: 'Controller_Test.sms',
    extension: '.SMS',
    sizeBytes: 32768,
    developer: 'Charles MacDonald',
    year: 2002,
    genre: 'Utility',
    license: 'Public Domain',
    description: 'Public-domain Master System & 6-button input diagnostic.',
    romUrl: `${BASE}roms/Controller_Test.sms`,
    isBundled: true,
  },
]

export function detectConsoleByFilename(fileName: string): ConsoleDef | null {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (!ext) return null
  return CONSOLES.find((c) => c.extensions.includes(ext)) ?? null
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}
