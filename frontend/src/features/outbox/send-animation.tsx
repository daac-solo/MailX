import { useEffect, useState } from 'react'

let listeners: Array<() => void> = []

export function triggerSendAnimation() {
  for (const fn of listeners) fn()
}

export function SendAnimation() {
  const [flying, setFlying] = useState(false)

  useEffect(() => {
    const show = () => setFlying(true)
    listeners.push(show)
    return () => { listeners = listeners.filter((fn) => fn !== show) }
  }, [])

  if (!flying) return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999]"
      onAnimationEnd={() => setFlying(false)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-foreground/70"
        style={{ animation: 'paper-fly 650ms cubic-bezier(.2,0,0,1) forwards' }}
      >
        <path
          d="M2.5 12.1 21 3l-6.4 18.5-3.8-7.2L2.5 12Zm0 0 8.3 2.3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
