import { t } from '@/i18n'
import { useTranslation } from 'react-i18next'
import { errorText } from '@/i18n/errors'
import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  Archive03Icon,
  ArrowRight01Icon,
  Clock01Icon,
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
  UserAdd01Icon,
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
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { buildFolderTree, findFolderNode, folderMarkReadStats, loadExpanded, saveExpanded } from './folder-tree'
import { folderLabel, type Mailbox } from './mailbox'
import { AccountAvatar } from '@/features/accounts/account-avatar'
import { CuteAvatar } from '@/features/accounts/cute-avatar'
import { AccountBar } from '@/features/accounts/account-mark'
import { visibleSyncFailure } from '@/features/accounts/sync-quiet'
import { openIntent } from '@/features/outbox/use-compose'
import { FolderContextMenu, type MarkAllReadMenuAction } from './folder-context-menu'
import { COMPOSE_SHORTCUT, type MailSidebarProps } from './sidebar-shared'
import { LocalFolderDialog } from './local-folder-dialog'

export function MailSidebar({ accounts, folders, syncStates, mailbox, onSelect, onOpenAccounts, onOpenSettings, onCompose, draftCount, outboxCount, client, onFoldersChanged, onMarkScopeRead, hideNow }: MailSidebarProps) {
  useTranslation()
  const [creatingLocalFolder, setCreatingLocalFolder] = useState(false)
  const [renamingLocal, setRenamingLocal] = useState<Folder | null>(null)
  const [removingLocal, setRemovingLocal] = useState<Folder | null>(null)
  const [busyLocal, setBusyLocal] = useState(false)
  // The local container has no inbox and its own group at the foot of the list.
  const remoteAccounts = accounts.filter((account) => account.authentication.kind !== 'local')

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
  const unifiedUnread = inboxes.reduce((total, folder) => total + folder.unreadCount, 0)
  const unifiedCountsKnown = inboxes.every((folder) => folder.countsKnown)
  const snoozedTotal = currentInbox ? (currentInbox.snoozedCount ?? 0) : inboxes.reduce((total, folder) => total + (folder.snoozedCount ?? 0), 0)
  const showSnoozed = snoozedTotal > 0 || mailbox.kind === 'snoozed'
  const junkFolders = folders.filter((folder) => folder.selectable && folder.origin === 'remote' && folder.role === 'junk')
  const junkUnreadCount = junkFolders.reduce((total, folder) => total + folder.unreadCount, 0)
  const junkCountsKnown = junkFolders.every((folder) => folder.countsKnown)
  const trashFolders = folders.filter((folder) => folder.selectable && folder.origin === 'remote' && folder.role === 'trash')
  const trashUnreadCount = trashFolders.reduce((total, folder) => total + folder.unreadCount, 0)
  const trashCountsKnown = trashFolders.every((folder) => folder.countsKnown)
  const selectedId = mailbox.kind === 'folder' ? mailbox.folder.id : null
  const accountTrees = new Map(remoteAccounts.map((account) => [account.id, buildFolderTree(folders.filter((folder) => folder.accountId === account.id))]))

  /** Each account's folder of this role, in the user's account order. */
  const byAccount = (role: FolderRole): AccountChild[] => remoteAccounts.flatMap((account) => {
    const folder = folders.find((item) => item.accountId === account.id && item.selectable && item.role === role)
    if (!folder) return []
    const badge = role === 'inbox' ? countBadge(folder.unreadCount, folder.countsKnown)
      : role === 'junk' && folder.countsKnown && folder.unreadCount > 0 ? <UnreadDot /> : null
    const node = findFolderNode(accountTrees.get(account.id) ?? [], folder.id)
    const stats = node ? folderMarkReadStats(node) : null
    const markAllRead: MarkAllReadMenuAction | undefined = onMarkScopeRead && stats ? {
      enabled: !stats.countsKnown || stats.unreadCount > 0,
      onTrigger: () => onMarkScopeRead({
        scope: { kind: 'folder', folderId: folder.id },
        label: `${account.displayName} · ${folderLabel(folder)}`,
        unreadCount: stats.unreadCount,
        countsKnown: stats.countsKnown,
        alwaysConfirm: false,
      }),
    } : undefined
    return [{ account, badge, active: folder.id === selectedId, mailbox: { kind: 'folder', folder }, markAllRead }]
  })
  const archivedByAccount: AccountChild[] = remoteAccounts.flatMap((account) => {
    const inbox = inboxes.find((folder) => folder.accountId === account.id)
    if (!inbox) return []
    return [{
      account,
      badge: countBadge(inbox.archivedUnreadCount, true),
      active: mailbox.kind === 'archived' && mailbox.accountId === account.id,
      mailbox: { kind: 'archived', accountId: account.id },
      markAllRead: onMarkScopeRead ? {
        enabled: inbox.archivedUnreadCount > 0,
        onTrigger: () => onMarkScopeRead({
          scope: { kind: 'archived', accountId: account.id },
          label: `${account.displayName} · ${t('mail:archivedFolder')}`,
          unreadCount: inbox.archivedUnreadCount,
          countsKnown: true,
          alwaysConfirm: false,
        }),
      } : undefined,
    }]
  })
  const snoozedByAccount: AccountChild[] = remoteAccounts.flatMap((account) => {
    const inbox = inboxes.find((folder) => folder.accountId === account.id)
    const count = inbox?.snoozedCount ?? 0
    if (!inbox || (count === 0 && !(mailbox.kind === 'snoozed' && mailbox.accountId === account.id))) return []
    return [{
      account,
      badge: count > 0 ? <SidebarMenuBadge aria-label={t('mail:snoozedCount', { count })}>{count}</SidebarMenuBadge> : null,
      active: mailbox.kind === 'snoozed' && mailbox.accountId === account.id,
      mailbox: { kind: 'snoozed', accountId: account.id },
    }]
  })
  const isUnified = (role: FolderRole) => mailbox.kind === 'unified' && mailbox.role === role
  const unifiedMarkAllRead = (role: FolderRole, label: string): MarkAllReadMenuAction | undefined => {
    if (!onMarkScopeRead) return undefined
    if (role === 'inbox') {
      return {
        enabled: !unifiedCountsKnown || unifiedUnread > 0,
        onTrigger: () => onMarkScopeRead({ scope: { kind: 'unifiedRole', role: 'inbox' }, label, unreadCount: unifiedUnread, countsKnown: unifiedCountsKnown, alwaysConfirm: true }),
      }
    }
    if (role === 'junk') {
      return {
        enabled: !junkCountsKnown || junkUnreadCount > 0,
        onTrigger: () => onMarkScopeRead({ scope: { kind: 'unifiedRole', role: 'junk' }, label, unreadCount: junkUnreadCount, countsKnown: junkCountsKnown, alwaysConfirm: true }),
      }
    }
    if (role === 'trash') {
      return {
        enabled: !trashCountsKnown || trashUnreadCount > 0,
        onTrigger: () => onMarkScopeRead({ scope: { kind: 'unifiedRole', role: 'trash' }, label, unreadCount: trashUnreadCount, countsKnown: trashCountsKnown, alwaysConfirm: true }),
      }
    }
    return undefined
  }
  const roleRow = (role: FolderRole, icon: IconSvgElement, label: string, badge: React.ReactNode = null) => (
    <TopRow
      icon={icon} label={label} badge={badge}
      active={isUnified(role)} onSelect={() => onSelect({ kind: 'unified', role })}
      accounts={byAccount(role)} open={isOpen(`role:${role}`)} onOpenChange={(next) => setOpen(`role:${role}`, next)} onSelectChild={onSelect}
      markAllRead={unifiedMarkAllRead(role, label)}
    />
  )
  const moreRows: [string, () => React.ReactNode][] = [
    ['archived', () => (
      <TopRow
        icon={Archive03Icon} label={t('mail:archive')} badge={countBadge(archivedUnread, true)}
        active={mailbox.kind === 'archived' && !mailbox.accountId} onSelect={() => onSelect({ kind: 'archived', accountId: null })}
        accounts={archivedByAccount} open={isOpen('role:archived')} onOpenChange={(next) => setOpen('role:archived', next)} onSelectChild={onSelect}
        markAllRead={onMarkScopeRead ? {
          enabled: archivedUnread > 0,
          onTrigger: () => onMarkScopeRead({ scope: { kind: 'archived', accountId: null }, label: t('mail:archive'), unreadCount: archivedUnread, countsKnown: true, alwaysConfirm: true }),
        } : undefined}
      />
    )],
    ['junk', () => roleRow('junk', SpamIcon, t('mail:junk'), junkUnread ? <UnreadDot /> : null)],
    ['trash', () => roleRow('trash', Delete02Icon, t('mail:trash'))],
  ]
  const moreOpen = isOpen('more')

  // When the selection changes, open what it takes to show it, unless it is in sight
  // already: a view under 更多 opens 更多; a folder opens its account, unless the
  // top row it belongs to lists it.
  const shownUnderTop = (role: FolderRole, children: AccountChild[]) => {
    const rowId = role === 'inbox' || role === 'sent' || role === 'junk' || role === 'trash' ? `role:${role}` : null
    return rowId !== null && children.length > 1 && isOpen(rowId) && (role === 'inbox' || role === 'sent' || moreOpen)
  }
  const reveal: string[] = mailbox.kind === 'unified' && (mailbox.role === 'junk' || mailbox.role === 'trash') ? ['more']
    : mailbox.kind === 'archived' && !mailbox.accountId ? ['more']
      : mailbox.kind === 'snoozed' && mailbox.accountId && !(snoozedByAccount.length > 1 && isOpen('role:snoozed'))
        ? snoozedByAccount.length > 1 ? ['role:snoozed'] : [`account:${mailbox.accountId}`]
        : mailbox.kind === 'folder' && !shownUnderTop(mailbox.folder.role, byAccount(mailbox.folder.role)) ? [`account:${mailbox.folder.accountId}`]
          : mailbox.kind === 'archived' && mailbox.accountId && !(archivedByAccount.length > 1 && isOpen('role:archived') && moreOpen) ? [`account:${mailbox.accountId}`]
            : []
  const selectionKey = JSON.stringify([mailbox.kind, mailbox.kind === 'folder' ? mailbox.folder.id : (mailbox.kind === 'archived' || mailbox.kind === 'snoozed') ? mailbox.accountId : mailbox.kind === 'unified' ? mailbox.role : null])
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
            <SidebarMenuButton onClick={(event) => onCompose(openIntent(event))} className="primary-action font-medium" title={t('mail:composeShortcut', { shortcut: COMPOSE_SHORTCUT })}>
              <HugeiconsIcon icon={PencilEdit02Icon} />
              <span>{t('mail:compose')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {/* No count: the page itself is the summary. */}
          {!hideNow && <SidebarMenuItem>
            <SidebarMenuButton isActive={mailbox.kind === 'now'} onClick={() => onSelect({ kind: 'now' })}>
              <HugeiconsIcon icon={SunriseIcon} />
              <span>{t('mail:nowView')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>}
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
              {showSnoozed && (
                <TopRow
                  icon={Clock01Icon}
                  label={t('mail:snoozedView')}
                  badge={snoozedTotal > 0 ? <SidebarMenuBadge aria-label={t('mail:snoozedCount', { count: snoozedTotal })}>{snoozedTotal}</SidebarMenuBadge> : null}
                  active={mailbox.kind === 'snoozed' && !mailbox.accountId}
                  onSelect={() => onSelect({ kind: 'snoozed', accountId: null })}
                  accounts={snoozedByAccount}
                  open={isOpen('role:snoozed')}
                  onOpenChange={(next) => setOpen('role:snoozed', next)}
                  onSelectChild={onSelect}
                />
              )}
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
        {/* Mailboxes section hidden for cleaner Fog-style sidebar */}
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
      {client && creatingLocalFolder && (
        <LocalFolderDialog
          open
          title={t('mail:localFolderCreateTitle')}
          description={t('mail:localFoldersHint')}
          submitLabel={t('mail:localFolderCreate')}
          onClose={() => setCreatingLocalFolder(false)}
          onSubmit={async (name) => {
            await client.createLocalFolder(name)
            onFoldersChanged?.()
          }}
        />
      )}
      {client && renamingLocal && (
        <LocalFolderDialog
          open
          title={t('mail:localFolderRenameTitle')}
          initialName={folderLabel(renamingLocal)}
          submitLabel={t('mail:localFolderRename')}
          onClose={() => setRenamingLocal(null)}
          onSubmit={async (name) => {
            await client.renameLocalFolder(renamingLocal.id, name)
            onFoldersChanged?.()
          }}
        />
      )}
      <AlertDialog open={removingLocal !== null} onOpenChange={(open) => !open && setRemovingLocal(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('mail:localFolderDeleteTitle', { name: removingLocal ? folderLabel(removingLocal) : '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('mail:localFolderDeleteHint')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyLocal}>{t('mail:cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busyLocal}
              onClick={() => {
                if (!removingLocal || !client) return
                setBusyLocal(true)
                void client.deleteLocalFolder(removingLocal.id)
                  .then(() => onFoldersChanged?.())
                  .catch((cause) => toast.error(t('mail:localFolderFailed'), { description: errorText(cause) }))
                  .finally(() => {
                    setBusyLocal(false)
                    setRemovingLocal(null)
                  })
              }}
            >
              {t('mail:localFolderDelete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** One account's entry under a top row such as 收件箱. */
type AccountChild = { account: Account; badge: React.ReactNode; active: boolean; mailbox: Mailbox; markAllRead?: MarkAllReadMenuAction }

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
function TopRow({ icon, label, badge, active, onSelect, accounts, open: wanted, onOpenChange, onSelectChild, markAllRead }: {
  icon: IconSvgElement
  label: string
  badge: React.ReactNode
  active: boolean
  onSelect: () => void
  accounts: AccountChild[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectChild: (mailbox: Mailbox) => void
  markAllRead?: MarkAllReadMenuAction
}) {
  useTranslation()
  const expandable = accounts.length > 1
  const open = expandable && wanted
  const rowButton = (
    <SidebarMenuButton isActive={active} onClick={onSelect} className={cn(expandable ? (badge != null ? 'pr-14' : 'pr-8') : badge != null && 'pr-8')}>
      <HugeiconsIcon icon={icon} />
      <span>{label}</span>
    </SidebarMenuButton>
  )
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} render={<SidebarMenuItem />}>
      {markAllRead ? (
        <FolderContextMenu label={label} onOpen={onSelect} markAllRead={markAllRead}>
          {rowButton}
        </FolderContextMenu>
      ) : rowButton}
      {(badge != null || expandable) && (
        <div
          className={cn(
            'pointer-events-none absolute top-1.5 right-1 flex h-5 items-center text-xs font-medium tabular-nums text-sidebar-foreground select-none group-data-[collapsible=icon]:hidden',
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
            {accounts.map((child) => {
              const childButton = (
                <SidebarMenuButton isActive={child.active} title={child.account.emailAddress} onClick={() => onSelectChild(child.mailbox)} className={cn(child.badge != null && 'pr-8')}>
                  <AccountAvatar displayName={child.account.displayName} color={child.account.color} providerId={child.account.providerId} useProviderIcon={child.account.useProviderIcon} showColorRing={false} className="size-4 text-[9px]" />
                  <span>{child.account.displayName}</span>
                </SidebarMenuButton>
              )
              return (
                <SidebarMenuItem key={child.account.id} className="pl-1.5">
                  <AccountBar color={child.account.color} className="pointer-events-none absolute top-1/2 left-0 h-3 w-[2px] -translate-y-1/2" />
                  {child.markAllRead ? (
                    <FolderContextMenu label={child.account.displayName} onOpen={() => onSelectChild(child.mailbox)} markAllRead={child.markAllRead}>
                      {childButton}
                    </FolderContextMenu>
                  ) : childButton}
                  {child.badge != null && <SidebarMenuBadge>{child.badge}</SidebarMenuBadge>}
                </SidebarMenuItem>
              )
            })}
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

function shortName(name: string): string {
  if (name.includes('@')) return name.split('@')[0].split('.')[0]
  return name.split(/\s+/)[0]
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
  const activeAccountId = mailbox.kind === 'folder' ? mailbox.folder.accountId : mailbox.kind === 'archived' ? mailbox.accountId : null
  const activeIndex = accounts.findIndex((a) => a.id === activeAccountId)
  const shownIndex = activeIndex >= 0 ? activeIndex : 0
  const activeAccount = accounts[shownIndex]
  const barRef = useRef<HTMLDivElement>(null)

  const goTo = useCallback((index: number) => {
    const account = accounts[index]
    if (!account) return
    const inbox = inboxes.find((f) => f.accountId === account.id)
    if (inbox) onSelect({ kind: 'folder', folder: inbox })
  }, [accounts, inboxes, onSelect])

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
      cooldown = window.setTimeout(() => { cooldown = 0 }, 400)
    }
    bar.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      bar.removeEventListener('wheel', onWheel)
      if (cooldown) clearTimeout(cooldown)
    }
  }, [accounts.length, shownIndex, goTo])

  if (accounts.length === 0 || !activeAccount) return null

  const failure = visibleSyncFailure(syncStates[activeAccount.id])

  return (
    <div ref={barRef} className="flex items-center gap-2 px-2.5 py-2">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-1 py-0.5 outline-hidden transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          <span className="relative shrink-0">
            <CuteAvatar index={shownIndex} color={activeAccount.color} className="size-7" />
            {failure && <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-destructive ring-1 ring-sidebar" />}
          </span>
          <span className="truncate text-sm font-medium">{shortName(activeAccount.displayName)}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="min-w-48">
          <DropdownMenuItem onClick={onOpenAccounts}>
            <HugeiconsIcon icon={UserAdd01Icon} className="mr-2 size-4" />
            {t('mail:addAccount')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onOpenSettings}>
            <HugeiconsIcon icon={Settings01Icon} className="mr-2 size-4" />
            {t('mail:settings')}
          </DropdownMenuItem>
          {accounts.length > 1 && (
            <>
              <DropdownMenuSeparator />
              {accounts.map((account, i) => (
                <DropdownMenuItem key={account.id} onClick={() => goTo(i)}>
                  <CuteAvatar index={i} color={account.color} className="mr-2 size-5" />
                  <span className="truncate">{shortName(account.displayName)}</span>
                  {account.id === activeAccountId && <span className="ml-auto text-xs text-muted-foreground">✓</span>}
                </DropdownMenuItem>
              ))}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {accounts.length > 1 && (
        <div className="flex items-center gap-0.5">
          {accounts.map((_, i) => (
            <span key={accounts[i].id} className={cn('size-1 rounded-full transition-colors', i === shownIndex ? 'bg-sidebar-foreground/50' : 'bg-sidebar-foreground/15')} />
          ))}
        </div>
      )}
      <button
        type="button"
        aria-label={t('mail:settings')}
        onClick={onOpenSettings}
        className="ml-auto flex size-7 items-center justify-center rounded-md text-sidebar-foreground/30 outline-hidden transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <HugeiconsIcon icon={Settings01Icon} className="size-4" />
      </button>
    </div>
  )
}
