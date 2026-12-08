import { useEffect, useRef, useState } from 'react'
import { t } from '@/i18n'
import { cn } from '@/lib/utils'

type SendPhase = 'queued' | 'sending' | 'sent' | null
type Transition = 'enter' | 'shrink' | 'crossfade' | null

interface QueuedPayload { seconds: number; onUndo: () => void }

let phaseListeners: Array<(phase: SendPhase, payload?: QueuedPayload) => void> = []

export function triggerSendAnimation() {
  for (const fn of phaseListeners) fn('sent')
}

export function triggerSendPhase(phase: SendPhase, payload?: QueuedPayload) {
  for (const fn of phaseListeners) fn(phase, payload)
}


const PaperPlane = () => (
  <svg viewBox="0 0 24 24" fill="none" className="size-4 animate-[plane-bob_1s_ease-in-out_infinite]">
    <path
      d="M2.5 12.1 21 3l-6.4 18.5-3.8-7.2L2.5 12Zm0 0 8.3 2.3"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
)

const Spinner = () => (
  <svg viewBox="0 0 16 16" className="size-3.5 animate-spin">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="28 10" strokeLinecap="round" opacity="0.6" />
  </svg>
)

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" className="size-3.5 text-green-600 dark:text-green-400">
    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function SendAnimation() {
  const [phase, setPhase] = useState<SendPhase>(null)
  const [transition, setTransition] = useState<Transition>(null)
  const [exiting, setExiting] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const undoRef = useRef<(() => void) | null>(null)
  const timerRef = useRef(0)

  useEffect(() => {
    let prev: SendPhase = null
    const handler = (p: SendPhase, payload?: QueuedPayload) => {
      if (p === 'queued' && payload) {
        undoRef.current = payload.onUndo
        setCountdown(payload.seconds)
        setExiting(false)
        setTransition(prev === null ? 'enter' : null)
        setPhase('queued')
        prev = 'queued'
      } else if (p === 'sending') {
        setExiting(false)
        setTransition(prev === 'queued' ? 'shrink' : prev === null ? 'enter' : null)
        setPhase('sending')
        prev = 'sending'
      } else if (p === 'sent') {
        setExiting(false)
        setTransition(prev === 'sending' ? 'crossfade' : prev === null ? 'enter' : null)
        setPhase('sent')
        prev = 'sent'
      } else {
        setExiting(false)
        setTransition(null)
        setPhase(null)
        prev = null
      }
    }
    phaseListeners.push(handler)
    return () => { phaseListeners = phaseListeners.filter((fn) => fn !== handler) }
  }, [])

  useEffect(() => {
    if (phase === 'queued' && countdown > 0) {
      timerRef.current = window.setTimeout(() => setCountdown((c) => c - 1), 1000)
      return () => clearTimeout(timerRef.current)
    }
  }, [phase, countdown])

  useEffect(() => {
    if (phase === 'sent') {
      const id = setTimeout(() => setExiting(true), 1400)
      return () => clearTimeout(id)
    }
  }, [phase])

  useEffect(() => {
    if (exiting) {
      const id = setTimeout(() => { setPhase(null); setExiting(false); setTransition(null) }, 500)
      return () => clearTimeout(id)
    }
  }, [exiting])

  if (!phase) return null

  return (
    <div
      className={cn(
        'pointer-events-auto fixed top-3 left-1/2 z-[9999] -translate-x-1/2',
        transition === 'enter' && 'animate-[pill-enter_300ms_cubic-bezier(.2,0,0,1)]',
        exiting && 'animate-[pill-exit_500ms_cubic-bezier(.4,0,1,1)_forwards]',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium shadow-lg backdrop-blur-md',
          'bg-sky-100/80 text-sky-900 ring-1 ring-sky-200/50',
          'dark:bg-sky-900/60 dark:text-sky-100 dark:ring-sky-700/40',
          transition === 'shrink' && 'animate-[pill-shrink_400ms_cubic-bezier(.34,1.56,.64,1)]',
          transition === 'crossfade' && 'animate-[pill-crossfade_350ms_ease]',
        )}
      >
        {phase === 'queued' && (
          <>
            <Spinner />
            <span>{t('composer:send.sending')}</span>
            <span className="mx-0.5 h-3 w-px bg-sky-300/50 dark:bg-sky-500/40" />
            <button
              type="button"
              className="font-medium text-primary hover:text-primary/80 transition-colors"
              onClick={() => { undoRef.current?.(); setPhase(null) }}
            >
              {t('composer:action.undo')}
            </button>
          </>
        )}
        {phase === 'sending' && (
          <>
            <PaperPlane />
            <span>{t('composer:send.sending')}</span>
          </>
        )}
        {phase === 'sent' && (
          <>
            <Check />
            <span>{t('composer:toast.sent')}</span>
          </>
        )}
      </div>
    </div>
  )
}
