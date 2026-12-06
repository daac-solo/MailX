import { cn } from '@/lib/utils'

const GRADIENTS = [
  ['#fcd5ce', '#f9a8c9'],
  ['#d0f0c0', '#a8d8ea'],
  ['#ffd3b6', '#f4a261'],
  ['#c3b1e1', '#a78bfa'],
  ['#b5ead7', '#6ecfbd'],
  ['#fce38a', '#f9c846'],
  ['#f9caa7', '#ef9a9a'],
  ['#95e1d3', '#64b5f6'],
]

const FACES: Array<(s: number) => React.ReactNode> = [
  (s) => (
    <>
      <ellipse cx={13 * s} cy={14 * s} rx={1.2 * s} ry={0.6 * s} fill="rgba(80,60,60,0.55)" />
      <ellipse cx={23 * s} cy={14 * s} rx={1.2 * s} ry={0.6 * s} fill="rgba(80,60,60,0.55)" />
      <path d={`M${14 * s} ${20 * s} Q${18 * s} ${23.5 * s} ${22 * s} ${20 * s}`} fill="none" stroke="rgba(80,60,60,0.5)" strokeWidth={1.1 * s} strokeLinecap="round" />
    </>
  ),
  (s) => (
    <>
      <circle cx={13 * s} cy={14 * s} r={1.3 * s} fill="rgba(80,60,60,0.55)" />
      <circle cx={23 * s} cy={14 * s} r={1.3 * s} fill="rgba(80,60,60,0.55)" />
      <path d={`M${14.5 * s} ${20 * s} Q${18 * s} ${24 * s} ${21.5 * s} ${20 * s}`} fill="none" stroke="rgba(80,60,60,0.5)" strokeWidth={1.1 * s} strokeLinecap="round" />
      <ellipse cx={10 * s} cy={18 * s} rx={2.2 * s} ry={1.5 * s} fill="rgba(240,140,140,0.25)" />
      <ellipse cx={26 * s} cy={18 * s} rx={2.2 * s} ry={1.5 * s} fill="rgba(240,140,140,0.25)" />
    </>
  ),
  (s) => (
    <>
      <ellipse cx={13 * s} cy={13.5 * s} rx={1.2 * s} ry={1.5 * s} fill="rgba(80,60,60,0.55)" />
      <ellipse cx={23 * s} cy={13.5 * s} rx={1.2 * s} ry={1.5 * s} fill="rgba(80,60,60,0.55)" />
      <ellipse cx={18 * s} cy={21 * s} rx={2.5 * s} ry={1.8 * s} fill="rgba(80,60,60,0.45)" />
    </>
  ),
  (s) => (
    <>
      <path d={`M${11 * s} ${14 * s} Q${13 * s} ${11.5 * s} ${15 * s} ${14 * s}`} fill="none" stroke="rgba(80,60,60,0.55)" strokeWidth={1.2 * s} strokeLinecap="round" />
      <path d={`M${21 * s} ${14 * s} Q${23 * s} ${11.5 * s} ${25 * s} ${14 * s}`} fill="none" stroke="rgba(80,60,60,0.55)" strokeWidth={1.2 * s} strokeLinecap="round" />
      <path d={`M${15 * s} ${20 * s} Q${18 * s} ${23 * s} ${21 * s} ${20 * s}`} fill="none" stroke="rgba(80,60,60,0.5)" strokeWidth={1.1 * s} strokeLinecap="round" />
      <ellipse cx={10.5 * s} cy={18 * s} rx={2 * s} ry={1.3 * s} fill="rgba(240,140,140,0.25)" />
      <ellipse cx={25.5 * s} cy={18 * s} rx={2 * s} ry={1.3 * s} fill="rgba(240,140,140,0.25)" />
    </>
  ),
]

export function CuteAvatar({ index, color, className }: {
  index: number
  color: string | null
  className?: string
}) {
  const [from, to] = color
    ? [color, adjustColor(color, -20)]
    : GRADIENTS[index % GRADIENTS.length]
  const face = FACES[index % FACES.length]
  const gradId = `cute-grad-${index}`

  return (
    <span
      aria-hidden
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full select-none overflow-hidden', className)}
    >
      <svg viewBox="0 0 36 36" className="size-full">
        <defs>
          <radialGradient id={gradId} cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </radialGradient>
        </defs>
        <circle cx="18" cy="18" r="18" fill={`url(#${gradId})`} />
        {face(1)}
      </svg>
    </span>
  )
}

function adjustColor(hex: string, amount: number): string {
  const c = hex.replace('#', '')
  const num = parseInt(c.length === 3 ? c.split('').map((ch) => ch + ch).join('') : c, 16)
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount))
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount))
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}
