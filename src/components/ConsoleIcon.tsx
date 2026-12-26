import type { ConsoleDef } from '../data/consoles'

interface Props {
  consoleDef: ConsoleDef
  size?: number
}

export function ConsoleIcon({ consoleDef, size = 44 }: Props) {
  const c = consoleDef.accent
  return (
    <div
      className="console-icon"
      style={{
        width: size,
        height: size,
        borderColor: `${c}99`,
        background: `linear-gradient(135deg, #0c1428 0%, ${c}38 100%)`,
      }}
      title={consoleDef.name}
    >
      <svg viewBox="0 0 64 64" width={Math.round(size * 0.72)} height={Math.round(size * 0.72)} fill="none">
        {consoleDef.iconKind === 'ps2' && (
          <>
            <rect x="18" y="6" width="28" height="52" rx="4" fill="#121c33" stroke={c} strokeWidth="3.5" />
            <line x1="25" y1="12" x2="25" y2="52" stroke="#40c4ff" strokeWidth="3" strokeLinecap="round" />
            <line x1="33" y1="14" x2="33" y2="50" stroke={c} strokeWidth="2.5" />
          </>
        )}
        {(consoleDef.iconKind === 'ps1' || consoleDef.iconKind === 'disc') && (
          <>
            <circle cx="32" cy="32" r="24" fill={`${c}33`} stroke={c} strokeWidth="4" />
            <circle cx="32" cy="32" r="8" fill="#070d1c" stroke="#fff" strokeWidth="2.5" />
            <path d="M18 22a18 18 0 0 1 16-8" stroke="#ffffffaa" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {consoleDef.iconKind === 'swirl' && (
          <>
            <path d="M32 10a22 22 0 1 1-19 11" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M32 20a12 12 0 1 1-10 6" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="32" cy="32" r="4" fill={c} />
          </>
        )}
        {(consoleDef.iconKind === 'psp' || consoleDef.iconKind === 'gba') && (
          <>
            <rect x="4" y="16" width="56" height="32" rx="14" fill={`${c}28`} stroke={c} strokeWidth="3.5" />
            <rect x="17" y="21" width="30" height="22" rx="3" fill="#070d1c" />
            <circle cx="11" cy="32" r="3.2" fill="#fff" />
            <circle cx="53" cy="29" r="2.4" fill={c} />
            <circle cx="55" cy="36" r="2.4" fill="#ff5252" />
          </>
        )}
        {consoleDef.iconKind === 'gb' && (
          <>
            <rect x="15" y="6" width="34" height="52" rx="6" fill={`${c}26`} stroke={c} strokeWidth="3.5" />
            <rect x="21" y="13" width="22" height="18" rx="2" fill="#9ccc65cc" />
            <path d="M25 40v10M20 45h10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <circle cx="42" cy="43" r="3" fill="#ff5252" />
            <circle cx="36" cy="48" r="3" fill="#ffb300" />
          </>
        )}
        {consoleDef.iconKind === 'nds' && (
          <>
            <rect x="12" y="6" width="40" height="22" rx="4" fill={`${c}28`} stroke={c} strokeWidth="3.5" />
            <rect x="12" y="36" width="40" height="22" rx="4" fill={`${c}28`} stroke={c} strokeWidth="3.5" />
            <line x1="12" y1="32" x2="52" y2="32" stroke="#ffffffaa" strokeWidth="3" />
          </>
        )}
        {consoleDef.iconKind === 'n64' && (
          <>
            <path d="M8 22h48l4 28-14-14H38l-6 18-6-18H18L4 50z" fill={`${c}2a`} stroke={c} strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx="46" cy="28" r="3.5" fill="#ffd600" />
            <circle cx="32" cy="28" r="3.5" fill="#fff" />
          </>
        )}
        {consoleDef.iconKind === 'arcade' && (
          <>
            <rect x="8" y="38" width="48" height="18" rx="5" fill={`${c}2a`} stroke={c} strokeWidth="3.5" />
            <line x1="24" y1="38" x2="24" y2="18" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <circle cx="24" cy="16" r="8" fill="#ff5252" />
            <circle cx="42" cy="47" r="4" fill="#00e676" />
            <circle cx="51" cy="44" r="4" fill="#ffd600" />
          </>
        )}
        {consoleDef.iconKind === 'atari' && (
          <>
            <line x1="32" y1="8" x2="32" y2="56" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <path d="M23 12c0 18-4 32-16 42" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <path d="M41 12c0 18 4 32 16 42" stroke={c} strokeWidth="5" strokeLinecap="round" />
          </>
        )}
        {consoleDef.iconKind === 'pc' && (
          <>
            <rect x="6" y="12" width="52" height="40" rx="6" fill="#080e1d" stroke={c} strokeWidth="3.5" />
            <path d="M18 24l10 8-10 8" stroke={c} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="33" y1="40" x2="46" y2="40" stroke="#00e676" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
        {(consoleDef.iconKind === 'nes' || consoleDef.iconKind === 'snes' || consoleDef.iconKind === 'vb' || consoleDef.iconKind === 'cart') && (
          <>
            <rect x="12" y="10" width="40" height="44" rx="5" fill={`${c}28`} stroke={c} strokeWidth="3.5" />
            <rect x="19" y="17" width="26" height="19" rx="2" fill={`${c}88`} />
            <line x1="19" y1="46" x2="45" y2="46" stroke="#ffffffaa" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  )
}
