import { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { t } from '@/i18n'
import type { Account, EmailSummary } from '@/generated/accounts'
import type { FogCategory } from './fog-category'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { cn } from '@/lib/utils'
import { CorrespondentsContext } from './correspondents-context'
import { groupByFogCategory, type FogSection as FogSectionData } from './fog-category'
import { FogRow } from './fog-row'
import { SenderAvatar } from './sender-avatar'

const SECTION_LABELS: Record<FogCategory, () => string> = {
  people: () => t('mail:fogPeople'),
  reading: () => t('mail:fogReading'),
  notifications: () => t('mail:fogNotifications'),
}

const MOVE_TARGETS: FogCategory[] = ['people', 'reading', 'notifications']

const MOVE_LABELS: Record<FogCategory, () => string> = {
  people: () => t('mail:fogMoveToPeople'),
  reading: () => t('mail:fogMoveToReading'),
  notifications: () => t('mail:fogMoveToNotifications'),
}

const FOLD_KEY = 'fog-home-fold'

function loadFoldState(): Record<FogCategory, boolean> {
  try {
    const raw = localStorage.getItem(FOLD_KEY)
    if (raw) return { people: false, reading: false, notifications: false, ...JSON.parse(raw) }
  } catch { /* empty */ }
  return { people: false, reading: false, notifications: false }
}

function saveFoldState(state: Record<FogCategory, boolean>) {
  try { localStorage.setItem(FOLD_KEY, JSON.stringify(state)) } catch { /* empty */ }
}

function isCjk(): boolean {
  const lang = document.documentElement.lang || navigator.language || ''
  return /^(zh|ja|ko)/i.test(lang)
}

function timeGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return t('mail:fogGreetingMorning')
  if (hour < 18) return t('mail:fogGreetingAfternoon')
  return t('mail:fogGreetingEvening')
}

function StackedAvatars({ emails, limit = 3 }: { emails: EmailSummary[]; limit?: number }) {
  const unique = new Map<string, EmailSummary>()
  for (const email of emails) {
    const key = email.from.address.toLowerCase()
    if (!unique.has(key)) unique.set(key, email)
    if (unique.size >= limit) break
  }
  const items = Array.from(unique.values())
  return (
    <span className="inline-flex items-center -space-x-1.5 align-middle">
      {items.map((email) => (
        <SenderAvatar
          key={email.from.address}
          sender={email.from}
          accountId={email.accountId}
          className="size-5 shrink-0 rounded-full ring-2 ring-background text-[9px]"
        />
      ))}
    </span>
  )
}

export type FogHomeProps = {
  emails: EmailSummary[]
  accounts: Account[] | null
  userName?: string
  selectedId: string | null
  onFlag?: (email: EmailSummary, flag: 'read' | 'starred', wanted: boolean) => void
  onArchive?: (email: EmailSummary, archive: boolean) => void
  onSnooze?: (email: EmailSummary, until: Date) => void
  onUnsnooze?: (email: EmailSummary) => void
  canSnooze?: (email: EmailSummary) => boolean
  onDelete?: (email: EmailSummary) => void
  onRemoveLocal?: (email: EmailSummary) => void
  canArchive?: (email: EmailSummary) => boolean
  onMoveSender?: (address: string, category: FogCategory) => void
  onSelect: (email: EmailSummary) => void
  loading?: boolean
  narrow?: boolean
}

export function FogHome(props: FogHomeProps) {
  useTranslation()
  const {
    emails, userName, selectedId,
    onArchive, onSnooze,
    onMoveSender, onSelect, loading, narrow,
  } = props

  const correspondents = useContext(CorrespondentsContext)
  const sections = useMemo(() => groupByFogCategory(emails, correspondents), [emails, correspondents])
  const [fold, setFold] = useState(loadFoldState)

  const toggle = useCallback((category: FogCategory) => {
    setFold((prev) => {
      const next = { ...prev, [category]: !prev[category] }
      saveFoldState(next)
      return next
    })
  }, [])

  const [collapsing, setCollapsing] = useState<Set<string>>(() => new Set())
  const collapseRow = useCallback((emailId: string, then: () => void) => {
    setCollapsing((prev) => new Set(prev).add(emailId))
    setTimeout(then, 280)
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        {t('common:loading')}
      </div>
    )
  }

  const greeting = timeGreeting()
  const counts = {
    people: sections.find((s) => s.category === 'people')?.emails.length ?? 0,
    reading: sections.find((s) => s.category === 'reading')?.emails.length ?? 0,
    notifications: sections.find((s) => s.category === 'notifications')?.emails.length ?? 0,
  }

  return (
    <ScrollArea className="h-full min-h-0">
      <div className={cn(
        'mx-auto pb-12 pt-10',
        narrow ? 'max-w-full px-4' : 'max-w-[800px] px-6',
      )}>
        {/* Greeting */}
        {!narrow && (
          <div className="mb-10 leading-relaxed">
            <div className="text-[15px] text-muted-foreground">
              {userName ? (
                <>{greeting}<span className="ml-1 text-foreground">{userName}{isCjk() ? '。' : '.'}</span></>
              ) : (
                <>{greeting.replace(/[,，]\s*$/, '')}{isCjk() ? '。' : '.'}</>
              )}
            </div>
            <div className="mt-1 text-[15px] text-muted-foreground">
              {t('mail:fogGreetingSummary')}{' '}
              {counts.people > 0 && (
                <>
                  <StackedAvatars emails={sections.find((s) => s.category === 'people')?.emails ?? []} />{' '}
                  <span className="text-foreground">{t('mail:fogGreetingLetters', { count: counts.people })}</span>
                </>
              )}
              {counts.reading > 0 && (
                <>
                  {counts.people > 0 ? (isCjk() ? '、' : ', ') : ''}
                  <StackedAvatars emails={sections.find((s) => s.category === 'reading')?.emails ?? []} />{' '}
                  <span className="text-foreground">{t('mail:fogGreetingReading', { count: counts.reading })}</span>
                </>
              )}
              {counts.notifications > 0 && (
                <>
                  {(counts.people > 0 || counts.reading > 0) ? (
                    <>{isCjk() ? '、' : ' '}{t('common:and', { defaultValue: isCjk() ? '' : 'and' })}{isCjk() ? '' : ' '}</>
                  ) : ''}
                  <StackedAvatars emails={sections.find((s) => s.category === 'notifications')?.emails ?? []} />{' '}
                  <span className="text-foreground">{t('mail:fogGreetingNotifications', { count: counts.notifications })}</span>
                </>
              )}
              {isCjk() ? '。' : '.'}
            </div>
          </div>
        )}

        {/* Sections */}
        <div className="space-y-1">
          {sections.map((section) => (
            <FogSectionView
              key={section.category}
              section={section}
              folded={fold[section.category]}
              onToggle={() => toggle(section.category)}
              selectedId={selectedId}
              collapsing={collapsing}
              onSelect={onSelect}
              onDone={(email) => {
                if (!email.isRead && props.onFlag) props.onFlag(email, 'read', true)
                if (onArchive && !collapsing.has(email.id)) {
                  collapseRow(email.id, () => onArchive(email, true))
                } else if (onArchive) onArchive(email, true)
              }}
              onLater={(email) => {
                if (onSnooze && !collapsing.has(email.id)) {
                  const tomorrow = new Date()
                  tomorrow.setDate(tomorrow.getDate() + 1)
                  tomorrow.setHours(9, 0, 0, 0)
                  collapseRow(email.id, () => onSnooze(email, tomorrow))
                }
              }}
              onMoveSender={onMoveSender}
            />
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}

function FogSectionView({ section, folded, onToggle, selectedId, collapsing, onSelect, onDone, onLater, onMoveSender }: {
  section: FogSectionData
  folded: boolean
  onToggle: () => void
  selectedId: string | null
  collapsing: Set<string>
  onSelect: (email: EmailSummary) => void
  onDone: (email: EmailSummary) => void
  onLater: (email: EmailSummary) => void
  onMoveSender?: (address: string, category: FogCategory) => void
}) {
  const { category, emails } = section
  const label = SECTION_LABELS[category]()
  const listRef = useRef<HTMLDivElement>(null)
  const prevRects = useRef(new Map<string, DOMRect>())

  useLayoutEffect(() => {
    const el = listRef.current
    if (!el || folded) return
    const old = prevRects.current
    const next = new Map<string, DOMRect>()
    for (const child of el.children) {
      const key = (child as HTMLElement).dataset.flipKey
      if (!key) continue
      next.set(key, child.getBoundingClientRect())
      const prev = old.get(key)
      if (!prev) continue
      const dy = prev.top - child.getBoundingClientRect().top
      if (Math.abs(dy) < 1) continue
      ;(child as HTMLElement).animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }],
        { duration: 300, easing: 'cubic-bezier(.2,0,0,1)' },
      )
    }
    prevRects.current = next
  })

  if (emails.length === 0) return null

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!folded}
        className="flex items-baseline gap-2 pb-1 pt-6 text-xs text-muted-foreground/70 transition-colors hover:text-muted-foreground"
      >
        <span>{label}</span>
        <span className="tabular-nums">{emails.length}</span>
      </button>
      {!folded && (
        <div ref={listRef} role="list" className="animate-[fog-section-unfold] [animation-duration:var(--motion-panel)]">
          {emails.map((email) => (
            <div
              key={email.id}
              role="listitem"
              data-flip-key={email.id}
              className={collapsing.has(email.id) ? 'fog-row-collapse' : undefined}
            >
              {onMoveSender ? (
                <ContextMenu>
                  <ContextMenuTrigger>
                    <FogRow
                      email={email}
                      category={category}
                      selected={email.id === selectedId}
                      onSelect={() => onSelect(email)}
                      onDone={() => onDone(email)}
                      onLater={() => onLater(email)}
                    />
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <div className="px-2 py-1 text-xs text-muted-foreground">{t('mail:fogMoveSender')}</div>
                    <ContextMenuSeparator />
                    {MOVE_TARGETS.map((target) => (
                      <ContextMenuItem
                        key={target}
                        onClick={() => onMoveSender(email.from.address, target)}
                      >
                        {MOVE_LABELS[target]()}
                        {category === target && <span className="ml-auto text-xs text-muted-foreground">✓</span>}
                      </ContextMenuItem>
                    ))}
                  </ContextMenuContent>
                </ContextMenu>
              ) : (
                <FogRow
                  email={email}
                  category={category}
                  selected={email.id === selectedId}
                  onSelect={() => onSelect(email)}
                  onDone={() => onDone(email)}
                  onLater={() => onLater(email)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
