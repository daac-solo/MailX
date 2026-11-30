import { t } from '@/i18n'
import { useTranslation } from 'react-i18next'
import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  Archive03Icon,
  ArrowRight01Icon,
  AtSignIcon,
  Delete02Icon,
  File01Icon,
  InboxIcon,
  MailUpload01Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  SentIcon,
  Settings01Icon,
  SpamIcon,
  StarIcon,
  SunriseIcon,
} from '@hugeicons/core-free-icons'
import type { Account, AccountSyncState, Folder, FolderRole } from '@/generated/accounts'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { loadExpanded, saveExpanded } from './folder-tree'
import { type Mailbox } from './mailbox'
import { AccountAvatar } from '@/features/accounts/account-avatar'
import { visibleSyncFailure } from '@/features/accounts/sync-quiet'
import { openIntent } from '@/features/outbox/use-compose'
import { COMPOSE_SHORTCUT, type MailSidebarProps } from './sidebar-shared'

export function MailSidebar({ accounts, folders, loading, syncStates, mailbox, onSelect, onOpenAccounts, onOpenSettings, onCompose, draftCount, outboxCount, onRefresh }: MailSidebarProps) {
  useTranslation()
  const scroller = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState({ top: false, bottom: false })
  const updateFade = () => {
    const el = scroller.current
    if (!el) return
    const top = el.scrollTop > 1
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1
    setFade((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }))
  }
  // The list hides its scrollbar, so a fade at each clipped edge is the only hint that more lies beyond.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    updateFade()
    const observer = new ResizeObserver(updateFade)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    return () => observer.disconnect()
  }, [])

  // Accounts and top rows start closed; `expanded` is what the user opened and is
  // remembered. `revealed` is opened for this session only, to show a selection
  // made elsewhere (command palette, notification); closing a row clears both.
  const [expanded, setExpanded] = useState(loadExpanded)
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set())
  const isOpen = (id: string) => expanded.has(id) || revealed.has(id)
  const setOpen = (id: string, open: boolean) => {
    const next = new Set(expanded)
    if (open) next.add(id)
    else next.delete(id)
    setExpanded(next)
    saveExpanded(next)
    if (!open && revealed.has(id)) setRevealed((current) => new Set([...current].filter((item) => item !== id)))
  }

  const inboxes = folders.filter((folder) => folder.selectable && folder.role === 'inbox')
  const currentAccountId = mailbox.kind === 'folder' ? mailbox.folder.accountId : mailbox.kind === 'archived' ? mailbox.accountId : null
  const currentInbox = currentAccountId ? inboxes.find((f) => f.accountId === currentAccountId) : null
  const inboxUnread = currentInbox ? currentInbox.unreadCount : inboxes.reduce((total, folder) => total + folder.unreadCount, 0)
  const inboxCountsKnown = currentInbox ? currentInbox.countsKnown : inboxes.every((folder) => folder.countsKnown)
  // Locally archived inbox mail (not the server's archive folder), counted apart from the inbox number.
  const archivedUnread = currentInbox ? currentInbox.archivedUnreadCount : inboxes.reduce((total, folder) => total + folder.archivedUnreadCount, 0)
  const junkUnread = folders.some((folder) => folder.selectable && folder.role === 'junk' && (!currentAccountId || folder.accountId === currentAccountId) && folder.countsKnown && folder.unreadCount > 0)
  const selectedId = mailbox.kind === 'folder' ? mailbox.folder.id : null
  const hasSyncFailure = accounts.some((account) => visibleSyncFailure(syncStates[account.id]))

  /** Each account's folder of this role, in the user's account order. */
  const byAccount = (role: FolderRole): AccountChild[] => accounts.flatMap((account) => {
    const folder = folders.find((item) => item.accountId === account.id && item.selectable && item.role === role)
    if (!folder) return []
    const badge = role === 'inbox' ? countBadge(folder.unreadCount, folder.countsKnown)
      : role === 'junk' && folder.countsKnown && folder.unreadCount > 0 ? <UnreadDot /> : null
    return [{ account, badge, active: folder.id === selectedId, mailbox: { kind: 'folder', folder } }]
  })
  const archivedByAccount: AccountChild[] = accounts.flatMap((account) => {
    const inbox = inboxes.find((folder) => folder.accountId === account.id)
    if (!inbox) return []
    return [{
      account,
      badge: countBadge(inbox.archivedUnreadCount, true),
      active: mailbox.kind === 'archived' && mailbox.accountId === account.id,
      mailbox: { kind: 'archived', accountId: account.id },
    }]
  })
  const isUnified = (role: FolderRole) => mailbox.kind === 'unified' && mailbox.role === role
  const roleRow = (role: FolderRole, icon: IconSvgElement, label: string, badge: React.ReactNode = null) => (
    <TopRow
      icon={icon} label={label} badge={badge}
      active={isUnified(role)} onSelect={() => onSelect({ kind: 'unified', role })}
      accounts={byAccount(role)} open={isOpen(`role:${role}`)} onOpenChange={(next) => setOpen(`role:${role}`, next)} onSelectChild={onSelect}
    />
  )
  const moreRows: [string, () => React.ReactNode][] = [
    ['archived', () => (
      <TopRow
        icon={Archive03Icon} label={t('mail:archive')} badge={countBadge(archivedUnread, true)}
        active={mailbox.kind === 'archived' && !mailbox.accountId} onSelect={() => onSelect({ kind: 'archived', accountId: null })}
        accounts={archivedByAccount} open={isOpen('role:archived')} onOpenChange={(next) => setOpen('role:archived', next)} onSelectChild={onSelect}
      />
    )],
    ['junk', () => roleRow('junk', SpamIcon, t('mail:junk'), junkUnread ? <UnreadDot /> : null)],
    ['trash', () => roleRow('trash', Delete02Icon, t('mail:trash'))],
  ]
  const moreOpen = isOpen('more')

  const reveal: string[] = mailbox.kind === 'unified' && (mailbox.role === 'junk' || mailbox.role === 'trash') ? ['more']
    : mailbox.kind === 'archived' && !mailbox.accountId ? ['more']
      : []
  const selectionKey = JSON.stringify([mailbox.kind, mailbox.kind === 'folder' ? mailbox.folder.id : mailbox.kind === 'archived' ? mailbox.accountId : mailbox.kind === 'unified' ? mailbox.role : null])
  // `null` first, so a selection the sidebar starts with is revealed as well.
  const [revealedFor, setRevealedFor] = useState<string | null>(null)
  if (revealedFor !== selectionKey) {
    // Adjusting state during render: React re-renders before painting, so nothing flickers.
    setRevealedFor(selectionKey)
    const missing = reveal.filter((id) => !isOpen(id))
    if (missing.length > 0) setRevealed((current) => new Set([...current, ...missing]))
  }

  return (
    <div data-slot="mail-sidebar" className="flex h-full min-h-0 flex-col">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={(event) => onCompose(openIntent(event))} className="font-medium" title={t('mail:composeShortcut', { shortcut: COMPOSE_SHORTCUT })}>
              <HugeiconsIcon icon={PencilEdit02Icon} />
              <span>{t('mail:compose')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {/* No count: the page itself is the summary. */}
          <SidebarMenuItem>
            <SidebarMenuButton isActive={mailbox.kind === 'now'} onClick={() => onSelect({ kind: 'now' })}>
              <HugeiconsIcon icon={SunriseIcon} />
              <span>{t('mail:nowView')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent ref={scroller} onScroll={updateFade} style={fadeMask(fade)}>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {roleRow('inbox', InboxIcon, t('mail:inbox'), inboxCountsKnown ? countBadge(inboxUnread, true) : countBadge(0, false))}
              <SidebarMenuItem>
                <SidebarMenuButton isActive={mailbox.kind === 'starred'} onClick={() => onSelect({ kind: 'starred' })}>
                  <HugeiconsIcon icon={StarIcon} />
                  <span>{t('mail:starredView')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                {/* Drafts never clear themselves, so a standing number would turn into
                    noise. The count stays in the tooltip and the drafts view's own header. */}
                <SidebarMenuButton
                  isActive={mailbox.kind === 'drafts'} onClick={() => onSelect({ kind: 'drafts' })}
                  title={draftCount > 0 ? `${t('mail:drafts')} · ${t('mail:draftCount', { count: draftCount })}` : undefined}
                >
                  <HugeiconsIcon icon={File01Icon} />
                  <span>{t('mail:drafts')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {roleRow('sent', SentIcon, t('mail:sent'))}
              {outboxCount > 0 && (
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={mailbox.kind === 'outbox'} onClick={() => onSelect({ kind: 'outbox' })}>
                    <HugeiconsIcon icon={MailUpload01Icon} />
                    <span>{t('mail:outbox')}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge aria-label={t('mail:outboxCount', { count: outboxCount })}>{outboxCount}</SidebarMenuBadge>
                </SidebarMenuItem>
              )}
              <Collapsible open={moreOpen} onOpenChange={(next) => setOpen('more', next)} render={<SidebarMenuItem />}>
                <CollapsibleTrigger render={<SidebarMenuButton />}>
                  <HugeiconsIcon icon={MoreHorizontalIcon} />
                  <span className="flex-1">{t('mail:more')}</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} className={cn('transition-transform motion-reduce:transition-none', moreOpen && 'rotate-90')} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {moreRows.map(([key, row]) => <Fragment key={key}>{row()}</Fragment>)}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </Collapsible>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-0 px-0 pb-0">
        <AccountSwitcher
          accounts={accounts}
          inboxes={inboxes}
          syncStates={syncStates}
          mailbox={mailbox}
          onSelect={onSelect}
          onOpenAccounts={onOpenAccounts}
          onOpenSettings={onOpenSettings}
        />
      </SidebarFooter>
    </div>
  )
}

/** One account's entry under a top row such as 收件箱. */
type AccountChild = { account: Account; badge: React.ReactNode; active: boolean; mailbox: Mailbox }

/** An unread number, "—" while unknown, or nothing for none. */
function countBadge(count: number, known: boolean): React.ReactNode {
  if (!known) return <span aria-label={t('mail:unreadCountUnknown')}>—</span>
  return count > 0 ? count : null
}

/** Junk signals unread mail with a dot, never a number. */
function UnreadDot() {
  return (
    <span aria-label={t('mail:hasUnread')} className="flex items-center justify-center">
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  )
}

/**
 * A view across all accounts. With two or more accounts a chevron, shown on
 * hover or focus and while open, lists each account's own folder below it;
 * the badge slides left to make room rather than being covered. `--show` is set
 * by this row's own button or slot only, since the item holds its children too.
 */
function TopRow({ icon, label, badge, active, onSelect, accounts, open: wanted, onOpenChange, onSelectChild }: {
  icon: IconSvgElement
  label: string
  badge: React.ReactNode
  active: boolean
  onSelect: () => void
  accounts: AccountChild[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectChild: (mailbox: Mailbox) => void
}) {
  useTranslation()
  const expandable = accounts.length > 1
  const open = expandable && wanted
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} render={<SidebarMenuItem />}>
      <SidebarMenuButton isActive={active} onClick={onSelect} className={cn(expandable ? (badge != null ? 'pr-14' : 'pr-8') : badge != null && 'pr-8')}>
        <HugeiconsIcon icon={icon} />
        <span>{label}</span>
      </SidebarMenuButton>
      {(badge != null || expandable) && (
        <div
          className={cn(
            'pointer-events-none absolute top-2.5 right-1 flex h-5 items-center text-xs font-medium tabular-nums text-sidebar-foreground select-none group-data-[collapsible=icon]:hidden',
            // A selected row keeps light text when hovered too, like `SidebarMenuBadge`.
            'peer-hover/menu-button:text-sidebar-accent-foreground peer-data-active/menu-button:text-primary-foreground peer-data-active/menu-button:peer-hover/menu-button:text-primary-foreground',
            open ? '[--show:1]' : '[--show:0] peer-hover/menu-button:[--show:1] hover:[--show:1] focus-within:[--show:1]',
          )}
        >
          {badge != null && <span className="flex min-w-5 items-center justify-center px-1">{badge}</span>}
          {expandable && (
            <CollapsibleTrigger
              render={(
                <button
                  type="button"
                  aria-label={t('mail:toggleAccounts', { action: open ? t('mail:collapse') : t('mail:expand'), folder: label })}
                  className={cn(
                    'pointer-events-auto flex h-5 w-[calc(1.25rem*var(--show))] shrink-0 items-center justify-center overflow-hidden rounded-md opacity-(--show) outline-hidden transition-[width,opacity] motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                    // On a selected row, a light tint like `SidebarMenuAction`, not the light hover fill.
                    active ? 'hover:bg-primary-foreground/15 hover:text-primary-foreground' : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  )}
                />
              )}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-90')} />
            </CollapsibleTrigger>
          )}
        </div>
      )}
      {expandable && (
        <CollapsibleContent>
          <SidebarMenuSub>
            {accounts.map((child) => (
              <SidebarMenuItem key={child.account.id}>
                <SidebarMenuButton isActive={child.active} title={`${child.account.displayName}\n${child.account.emailAddress}`} onClick={() => onSelectChild(child.mailbox)} className={cn(child.badge != null && 'pr-8')}>
                  <AccountAvatar displayName={child.account.displayName} color={child.account.color} providerId={child.account.providerId} useProviderIcon={child.account.useProviderIcon} className="size-4 text-[9px]" />
                </SidebarMenuButton>
                {child.badge != null && <SidebarMenuBadge>{child.badge}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      )}
    </Collapsible>
  )
}

const FADE_SIZE = '1.75rem'

/** Fades the list out toward each edge that has more content behind it. */
function fadeMask({ top, bottom }: { top: boolean; bottom: boolean }): React.CSSProperties | undefined {
  if (!top && !bottom) return undefined
  const mask = `linear-gradient(to bottom, ${top ? `transparent, black ${FADE_SIZE}` : 'black'}, ${bottom ? `black calc(100% - ${FADE_SIZE}), transparent` : 'black'})`
  return { maskImage: mask, WebkitMaskImage: mask }
}

function AccountSwitcher({ accounts, inboxes, syncStates, mailbox, onSelect, onOpenAccounts, onOpenSettings }: {
  accounts: Account[]
  inboxes: Folder[]
  syncStates: Record<string, AccountSyncState>
  mailbox: Mailbox
  onSelect: (mailbox: Mailbox) => void
  onOpenAccounts: () => void
  onOpenSettings: () => void
}) {
  useTranslation()
  const barRef = useRef<HTMLDivElement>(null)
  const activeIndex = accounts.findIndex((a) => mailbox.kind === 'folder' && mailbox.folder.accountId === a.id)
  const shownIndex = activeIndex < 0 ? 0 : activeIndex
  const dirRef = useRef(1)
  const prevIndexRef = useRef(shownIndex)
  const [flashName, setFlashName] = useState<string | null>(null)

  useEffect(() => {
    if (shownIndex !== prevIndexRef.current) {
      prevIndexRef.current = shownIndex
      const name = accounts[shownIndex]?.displayName
      if (name) {
        setFlashName(name)
        const timer = setTimeout(() => setFlashName(null), 1200)
        return () => clearTimeout(timer)
      }
    }
  }, [shownIndex, accounts])

  const goTo = useCallback((index: number) => {
    const account = accounts[index]
    if (!account) return
    dirRef.current = index > shownIndex ? 1 : -1
    if (index === activeIndex) {
      onSelect({ kind: 'unified', role: 'inbox' })
      return
    }
    const inbox = inboxes.find((f) => f.accountId === account.id)
    if (inbox) onSelect({ kind: 'folder', folder: inbox })
  }, [accounts, activeIndex, shownIndex, inboxes, onSelect])

  useEffect(() => {
    const bar = barRef.current
    if (!bar || accounts.length < 2) return
    let cooldown = 0
    let accumulated = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) return
      e.preventDefault()
      if (cooldown) return
      accumulated += e.deltaX
      if (Math.abs(accumulated) < 40) return
      const dir = accumulated > 0 ? 1 : -1
      accumulated = 0
      const next = Math.max(0, Math.min(accounts.length - 1, shownIndex + dir))
      if (next !== shownIndex) goTo(next)
      cooldown = window.setTimeout(() => { cooldown = 0 }, 600)
    }
    bar.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      bar.removeEventListener('wheel', onWheel)
      if (cooldown) clearTimeout(cooldown)
    }
  }, [accounts.length, shownIndex, goTo])

  if (accounts.length === 0) return null

  const account = accounts[shownIndex]
  const failure = visibleSyncFailure(syncStates[account.id])

  return (
    <div ref={barRef} className="relative flex items-center gap-1.5 px-2.5 py-2">
      <button
        type="button"
        aria-label={account.displayName}
        title={`${account.displayName}\n${account.emailAddress}`}
        onClick={() => goTo(shownIndex)}
        className="relative shrink-0 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <AccountAvatar
          displayName={account.displayName} color={account.color}
          providerId={account.providerId} useProviderIcon={account.useProviderIcon}
          className="size-6 text-[10px]"
        />
        {failure && <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-destructive" />}
      </button>
      {flashName && (
        <span
          key={flashName + shownIndex}
          className="pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 truncate rounded-md bg-popover/90 px-2 py-0.5 text-[11px] font-medium text-popover-foreground shadow-sm backdrop-blur-sm animate-[flash-fade_1.2s_cubic-bezier(.2,0,0,1)_forwards]"
        >
          {flashName}
        </span>
      )}
      {accounts.length > 1 && (
        <div className="flex shrink-0 items-center gap-0.5">
          {accounts.map((a, i) => (
            <span key={a.id} className={cn('size-1 rounded-full transition-colors', i === shownIndex ? 'bg-sidebar-foreground/50' : 'bg-sidebar-foreground/15')} />
          ))}
        </div>
      )}
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          aria-label={t('mail:accounts')}
          onClick={onOpenAccounts}
          className="flex size-5 items-center justify-center rounded text-sidebar-foreground/35 outline-hidden transition-colors hover:text-sidebar-foreground/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <HugeiconsIcon icon={AtSignIcon} className="size-3" />
        </button>
        <button
          type="button"
          aria-label={t('mail:settings')}
          onClick={onOpenSettings}
          className="flex size-5 items-center justify-center rounded text-sidebar-foreground/35 outline-hidden transition-colors hover:text-sidebar-foreground/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <HugeiconsIcon icon={Settings01Icon} className="size-3" />
        </button>
      </div>
    </div>
  )
}

