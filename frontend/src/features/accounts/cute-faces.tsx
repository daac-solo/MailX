import type { ReactNode } from 'react'

const faces: Array<(c: string) => ReactNode> = [
  // happy blush
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="13" r="2" fill={c} />
    <circle cx="21" cy="13" r="2" fill={c} />
    <ellipse cx="8" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <ellipse cx="24" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <path d="M11 19c2 2.5 8 2.5 10 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </svg>,
  // wink
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="13" r="2" fill={c} />
    <path d="M19 13h4" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11 19c2 2.5 8 2.5 10 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </svg>,
  // ^_^
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 12c1-2 3-2 4 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M19 12c1-2 3-2 4 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11 19c2 2.5 8 2.5 10 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </svg>,
  // O_O curious
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="13" r="2.5" stroke={c} strokeWidth="1.5" />
    <circle cx="11" cy="13" r="1" fill={c} />
    <circle cx="21" cy="13" r="2.5" stroke={c} strokeWidth="1.5" />
    <circle cx="21" cy="13" r="1" fill={c} />
    <ellipse cx="16" cy="20" rx="2" ry="1.5" fill={c} opacity="0.6" />
  </svg>,
  // >_< excited
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 11l2 2 2-2" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M19 11l2 2 2-2" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="8" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <ellipse cx="24" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <path d="M12 19c1.5 2 6.5 2 8 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </svg>,
  // -_- chill
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 13h4" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M19 13h4" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 19h8" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </svg>,
  // :3 cat mouth
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="13" r="2" fill={c} />
    <circle cx="21" cy="13" r="2" fill={c} />
    <ellipse cx="8" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <ellipse cx="24" cy="17" rx="3" ry="1.5" fill={c} opacity="0.25" />
    <path d="M13 19c1.5 1.5 2.5 1.5 3 0c.5 1.5 1.5 1.5 3 0" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
  </svg>,
  // star eyes
  (c) => <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M11 10l.8 2.5H14.5l-2.2 1.5.8 2.5-2.1-1.5-2.1 1.5.8-2.5-2.2-1.5H10.2z" fill={c} />
    <path d="M21 10l.8 2.5H24.5l-2.2 1.5.8 2.5-2.1-1.5-2.1 1.5.8-2.5-2.2-1.5H20.2z" fill={c} />
    <path d="M11 20c2 2 8 2 10 0" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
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
