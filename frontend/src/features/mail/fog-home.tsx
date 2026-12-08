import { useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { t } from '@/i18n'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { ArrowDown01Icon, ArrowRight01Icon, UserMultipleIcon, BookOpen01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import type { Account, EmailSummary, FogCategory, ListDensity, MailboxLabel, PreviewLines, WeekStartsOn } from '@/generated/accounts'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { CorrespondentsContext } from './correspondents-context'
import { groupByFogCategory, type FogSection as FogSectionData } from './fog-category'
import { EmailCard, type RowClick } from './email-card'

const SECTION_ICONS: Record<FogCategory, IconSvgElement> = {
  people: UserMultipleIcon,
  reading: BookOpen01Icon,
  notifications: Notification03Icon,
}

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

type FogHomeProps = {
  emails: EmailSummary[]
  accounts: Account[] | null
  selectedId: string | null
  listDensity?: ListDensity
  previewLines: PreviewLines
  showOfflineMarker?: boolean
  mailboxLabel?: MailboxLabel
  weekStartsOn?: WeekStartsOn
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
}

export function FogHome(props: FogHomeProps) {
  useTranslation()
  const {
    emails, accounts, selectedId, listDensity, previewLines,
    showOfflineMarker, mailboxLabel, weekStartsOn,
    onFlag, onArchive, onSnooze, onUnsnooze, canSnooze,
    onDelete, onRemoveLocal, canArchive, onMoveSender, onSelect, loading,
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

  const handleSelect = useCallback((email: EmailSummary): ((intent: RowClick) => void) => () => {
    onSelect(email)
  }, [onSelect])

  if (loading) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-12 shrink-0 items-center px-3">
          <h1 className="display-serif text-xl">{t('mail:fogHome')}</h1>
        </div>
        <div className="flex flex-1 items-center justify-center text-muted-foreground">
          {t('common:loading')}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-12 shrink-0 items-center px-3">
        <h1 className="display-serif text-xl">{t('mail:fogHome')}</h1>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div role="list" className="pb-4">
          {sections.map((section) => (
            <FogSection
              key={section.category}
              section={section}
              folded={fold[section.category]}
              onToggle={() => toggle(section.category)}
              accounts={accounts}
              selectedId={selectedId}
              listDensity={listDensity}
              previewLines={previewLines}
              showOfflineMarker={showOfflineMarker}
              mailboxLabel={mailboxLabel}
              weekStartsOn={weekStartsOn}
              onFlag={onFlag}
              onArchive={onArchive}
              onSnooze={onSnooze}
              onUnsnooze={onUnsnooze}
              canSnooze={canSnooze}
              onDelete={onDelete}
              onRemoveLocal={onRemoveLocal}
              canArchive={canArchive}
              onMoveSender={onMoveSender}
              onSelectEmail={handleSelect}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

function FogSection({ section, folded, onToggle, accounts, selectedId, listDensity, previewLines, showOfflineMarker, mailboxLabel, weekStartsOn, onFlag, onArchive, onSnooze, onUnsnooze, canSnooze, onDelete, onRemoveLocal, canArchive, onMoveSender, onSelectEmail }: {
  section: FogSectionData
  folded: boolean
  onToggle: () => void
  accounts: Account[] | null
  selectedId: string | null
  listDensity?: ListDensity
  previewLines: PreviewLines
  showOfflineMarker?: boolean
  mailboxLabel?: MailboxLabel
  weekStartsOn?: WeekStartsOn
  onFlag?: FogHomeProps['onFlag']
  onArchive?: FogHomeProps['onArchive']
  onSnooze?: FogHomeProps['onSnooze']
  onUnsnooze?: FogHomeProps['onUnsnooze']
  canSnooze?: FogHomeProps['canSnooze']
  onDelete?: FogHomeProps['onDelete']
  onRemoveLocal?: FogHomeProps['onRemoveLocal']
  canArchive?: FogHomeProps['canArchive']
  onMoveSender?: FogHomeProps['onMoveSender']
  onSelectEmail: (email: EmailSummary) => (click: RowClick) => void
}) {
  const { category, emails } = section
  const unread = emails.filter((e) => !e.isRead).length
  const icon = SECTION_ICONS[category]
  const label = SECTION_LABELS[category]()
  const sectionRef = useRef<HTMLDivElement>(null)
  const [collapsing, setCollapsing] = useState<Set<string>>(() => new Set())

  const collapseRow = useCallback((emailId: string, then: () => void) => {
    setCollapsing((prev) => new Set(prev).add(emailId))
    setTimeout(then, 280)
  }, [])

  return (
    <div ref={sectionRef} role="listitem">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!folded}
        className="flex h-10 w-full items-center gap-2 px-4 text-sm font-medium text-muted-foreground transition-colors duration-[var(--motion-quick)] hover:text-foreground"
      >
        <HugeiconsIcon
          icon={folded ? ArrowRight01Icon : ArrowDown01Icon}
          className="size-3.5 shrink-0"
        />
        <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
        <span className="flex-1 text-left">{label}</span>
        {unread > 0 && (
          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] leading-none font-medium tabular-nums text-primary-foreground">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
        <span className="text-xs tabular-nums text-muted-foreground/60">
          {emails.length}
        </span>
      </button>
      {!folded && emails.length > 0 && (
        <div role="list" className="animate-[fog-section-unfold] [animation-duration:var(--motion-panel)]">
          {emails.map((email, i) => (
            <div
              key={email.id}
              className={collapsing.has(email.id) ? 'fog-row-collapse' : undefined}
            >
            <ContextMenu>
              <ContextMenuTrigger>
                <EmailCard
                  email={email}
                  sentView={false}
                  account={accounts?.find((a) => a.id === email.accountId) ?? null}
                  selected={email.id === selectedId}
                  listDensity={listDensity}
                  previewLines={previewLines}
                  showOfflineMarker={showOfflineMarker}
                  mailboxLabel={mailboxLabel}
                  weekStartsOn={weekStartsOn}
                  index={i}
                  count={emails.length}
                  style={{}}
                  inFlow
                  ref={undefined as unknown as React.Ref<HTMLDivElement>}
                  onFlag={onFlag}
                  onArchive={onArchive ? (e, a) => {
                    if (a && !collapsing.has(e.id)) collapseRow(e.id, () => onArchive(e, a))
                    else onArchive(e, a)
                  } : undefined}
                  onSnooze={onSnooze ? (e, until) => {
                    if (!collapsing.has(e.id)) collapseRow(e.id, () => onSnooze(e, until))
                    else onSnooze(e, until)
                  } : undefined}
                  onUnsnooze={onUnsnooze}
                  canSnooze={canSnooze}
                  onDelete={onDelete ? (e) => {
                    if (!collapsing.has(e.id)) collapseRow(e.id, () => onDelete(e))
                    else onDelete(e)
                  } : undefined}
                  onRemoveLocal={onRemoveLocal}
                  canArchive={canArchive}
                  onSelect={onSelectEmail(email)}
                />
              </ContextMenuTrigger>
              {onMoveSender && (
                <ContextMenuContent>
                  <div className="px-2 py-1 text-xs text-muted-foreground">{t('mail:fogMoveSender')}</div>
                  <ContextMenuSeparator />
                  {MOVE_TARGETS.map((target) => (
                    <ContextMenuItem
                      key={target}
                      onClick={() => onMoveSender(email.from.address, target)}
                    >
                      <HugeiconsIcon icon={SECTION_ICONS[target]} className="size-3.5" />
                      {MOVE_LABELS[target]()}
                      {category === target && <span className="ml-auto text-xs text-muted-foreground">✓</span>}
                    </ContextMenuItem>
                  ))}
                </ContextMenuContent>
              )}
            </ContextMenu>
            </div>
          ))}
        </div>
      )}
      {!folded && emails.length === 0 && (
        <div className="px-4 py-3 text-sm text-muted-foreground/60">
          {t('mail:fogEmpty')}
        </div>
      )}
    </div>
  )
}
