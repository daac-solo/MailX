import type { ReactNode } from 'react'

const S = 2.5

const faces: Array<(c: string) => ReactNode> = [
  // happy blush
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <circle cx="8.5" cy="10" r={S} fill={c} />
    <circle cx="15.5" cy="10" r={S} fill={c} />
    <ellipse cx="6" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <ellipse cx="18" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <path d="M8.5 15.5c1.5 2 5.5 2 7 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
  // wink
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <circle cx="8.5" cy="10" r={S} fill={c} />
    <path d="M14 10h4" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M8.5 15.5c1.5 2 5.5 2 7 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
  // ^_^
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <path d="M6.5 9.5c1-2 3-2 4 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M13.5 9.5c1-2 3-2 4 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M8.5 15.5c1.5 2 5.5 2 7 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
  // O_O curious
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <circle cx="8.5" cy="10" r="3" stroke={c} strokeWidth="2" />
    <circle cx="8.5" cy="10" r="1.2" fill={c} />
    <circle cx="15.5" cy="10" r="3" stroke={c} strokeWidth="2" />
    <circle cx="15.5" cy="10" r="1.2" fill={c} />
    <ellipse cx="12" cy="16.5" rx="2" ry="1.5" fill={c} opacity="0.6" />
  </svg>,
  // >_< excited
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <path d="M6.5 8.5l2 2 2-2" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 8.5l2 2 2-2" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="6" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <ellipse cx="18" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <path d="M9 15.5c1.2 1.8 4.8 1.8 6 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
  // -_- chill
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <path d="M6.5 10h4" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M13.5 10h4" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M9 16h6" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
  // :3 cat mouth
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <circle cx="8.5" cy="10" r={S} fill={c} />
    <circle cx="15.5" cy="10" r={S} fill={c} />
    <ellipse cx="6" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <ellipse cx="18" cy="13.5" rx="2.5" ry="1.2" fill={c} opacity="0.3" />
    <path d="M9.5 15.5c1.2 1.5 2 1.5 2.5 0c.5 1.5 1.3 1.5 2.5 0" stroke={c} strokeWidth="2" strokeLinecap="round" />
  </svg>,
  // star eyes
  (c) => <svg viewBox="0 0 24 24" fill="none" width="100%" height="100%">
    <path d="M8.5 7l.7 2.2h2.3l-1.8 1.3.7 2.2-1.9-1.4-1.9 1.4.7-2.2-1.8-1.3h2.3z" fill={c} />
    <path d="M15.5 7l.7 2.2h2.3l-1.8 1.3.7 2.2-1.9-1.4-1.9 1.4.7-2.2-1.8-1.3h2.3z" fill={c} />
    <path d="M8.5 16.5c1.5 1.8 5.5 1.8 7 0" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
  </svg>,
]

function hashName(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function cuteFace(displayName: string, textColor: string): ReactNode {
  const index = hashName(displayName) % faces.length
  return faces[index](textColor)
}
