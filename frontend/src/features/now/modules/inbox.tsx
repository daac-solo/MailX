import { HugeiconsIcon } from '@hugeicons/react'
import { News01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { t } from '@/i18n'
import { AccountAvatar } from '@/features/accounts/account-avatar'
import { canArchive } from '@/features/mail/use-archive-email'
import { MailRowCard } from '../mail-row-card'
import { StatButton, ViewAllUnread } from './inbox-view'
import { isAutomatedSender } from '@/features/mail/classify-sender'
import type { NowModule, NowRenderEnv } from './types'
import type { EmailSummary } from '@/generated/accounts'
import type { AccountInboxUnread } from './types'

/** Rows of unread inbox mail the page lists; more are a link away. */
export const UNREAD_ROWS = 6
/** This much new mail since the last visit puts the inbox ahead of "while you were away". */
export const BUSY_NEW_MAIL = 20

function EmailRows({ rows, accountUnread, env }: {
  rows: EmailSummary[]
  accountUnread: AccountInboxUnread[]
  env: Pick<NowRenderEnv, 'language' | 'minute' | 'sinceTime' | 'folders' | 'mailActions' | 'actions'>
}) {
  if (rows.length === 0) return null
  return (
    <ul className="flex flex-col">
      {rows.map((email) => {
        const owner = accountUnread.length > 1
          ? accountUnread.find((item) => item.account.id === email.accountId)?.account
          : undefined
        return (
          <li key={email.id}>
            <MailRowCard
              email={email}
              language={env.language}
              now={env.minute}
              accountColor={owner?.color}
              accountName={owner?.displayName}
              isNew={Date.parse(email.receivedAt) > env.sinceTime}
              onOpen={env.actions.onOpenEmail}
              quickActions={env.mailActions && !email.localOnly ? {
                busy: env.mailActions.busy.has(email.id),
                onMarkRead: () => void env.mailActions!.markRead(email),
                onToggleStar: () => void env.mailActions!.toggleStar(email),
                onArchive: canArchive(email, env.folders) ? () => void env.mailActions!.archive(email) : undefined,
              } : undefined}
            />
          </li>
        )
      })}
    </ul>
  )
}

/** New, unread and starred mail, multi-account unread pills, and the newest unread messages split into People and Reading. */
export const inboxModule: NowModule = {
  id: 'inbox',
  zone: 'flow',
  hideable: true,
  fromOverview: true,
  title: () => t('now:inbox'),
  score: ({ data }) => (data.inbox.newMail >= BUSY_NEW_MAIL ? 295 : 260),
  signature: ({ inbox }) => `${inbox.newMail}|${inbox.unread}|${inbox.starredUnread}|${inbox.priorityUnread ?? 0}|${inbox.categoryUnread?.notifications ?? 0}|${inbox.categoryUnread?.newsletters ?? 0}`,
  hasContent: ({ inbox }) => inbox.newMail > 0 || inbox.unread > 0 || inbox.starredUnread > 0 || (inbox.priorityUnread ?? 0) > 0 || (inbox.categoryUnread?.notifications ?? 0) > 0 || (inbox.categoryUnread?.newsletters ?? 0) > 0 || inbox.rows.length > 0,
  render: (env) => {
    const { data, mode, actions } = env
    const { newMail, unread, starredUnread, priorityUnread = 0, categoryUnread, rows, accountUnread = [] } = data.inbox
    const activeAccounts = accountUnread.filter((item) => item.unread > 0)
    const notifUnread = categoryUnread?.notifications ?? 0
    const newsUnread = categoryUnread?.newsletters ?? 0

    const people = rows.filter((e) => !isAutomatedSender(e.from.address))
    const reading = rows.filter((e) => isAutomatedSender(e.from.address))

    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          {newMail > 0 && <StatButton value={newMail} label={t('now:statNew')} mode={mode} onClick={() => actions.onSelectMailbox({ kind: 'unified', role: 'inbox' })} />}
          <StatButton value={unread} label={t('now:statUnread')} mode={mode} onClick={actions.onOpenUnread} />
          {priorityUnread > 0 && (
            <StatButton
              value={priorityUnread}
              label={t('now:statPriorityUnread')}
              mode={mode}
              onClick={actions.onOpenPriority ?? actions.onOpenUnread}
            />
          )}
          {starredUnread > 0 && <StatButton value={starredUnread} label={t('now:starredUnread')} mode={mode} onClick={() => actions.onSelectMailbox({ kind: 'starred' })} />}
          {(notifUnread > 0 || newsUnread > 0) && (
            <div data-slot="now-category-pills" className="flex flex-wrap items-center gap-1.5">
              {notifUnread > 0 && (
                <button
                  type="button"
                  onClick={() => actions.onOpenCategory ? actions.onOpenCategory('notifications') : actions.onSelectMailbox({ kind: 'unified', role: 'inbox' })}
                  aria-label={t('now:categoryUnreadLabel', { category: t('mail:categoryNotifications'), count: notifUnread })}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-500/10 px-2.5 py-1 text-xs text-blue-700 transition-colors hover:bg-blue-500/18 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:bg-blue-400/12 dark:text-blue-300 dark:hover:bg-blue-400/20"
                >
                  <HugeiconsIcon icon={Notification03Icon} className="size-3.5 shrink-0" aria-hidden />
                  <span>{t('mail:categoryNotifications')}</span>
                  <span className="font-semibold tabular-nums">{notifUnread}</span>
                </button>
              )}
              {newsUnread > 0 && (
                <button
                  type="button"
                  onClick={() => actions.onOpenCategory ? actions.onOpenCategory('newsletters') : actions.onSelectMailbox({ kind: 'unified', role: 'inbox' })}
                  aria-label={t('now:categoryUnreadLabel', { category: t('mail:categoryNewsletters'), count: newsUnread })}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-700 transition-colors hover:bg-emerald-500/18 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:bg-emerald-400/12 dark:text-emerald-300 dark:hover:bg-emerald-400/20"
                >
                  <HugeiconsIcon icon={News01Icon} className="size-3.5 shrink-0" aria-hidden />
                  <span>{t('mail:categoryNewsletters')}</span>
                  <span className="font-semibold tabular-nums">{newsUnread}</span>
                </button>
              )}
            </div>
          )}
          {activeAccounts.length > 0 && (
            <div data-slot="now-account-pills" className="flex flex-wrap items-center gap-1.5 pl-1">
              {activeAccounts.map(({ account, folder, unread: count }) => (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => actions.onSelectMailbox({ kind: 'folder', folder })}
                  aria-label={t('now:accountUnreadLabel', { account: account.displayName, count })}
                  className="flex max-w-44 items-center gap-1.5 rounded-full bg-muted/40 py-1 pr-2.5 pl-1.5 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <AccountAvatar
                    displayName={account.displayName}
                    color={account.color}
                    providerId={account.providerId}
                    useProviderIcon={account.useProviderIcon}
                    className="size-4 text-[9px]"
                  />
                  <span className="truncate">{account.displayName}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-foreground">{count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {people.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="px-3 text-xs font-medium text-muted-foreground">{t('now:sectionPeople', { count: people.length })}</h3>
            <EmailRows rows={people} accountUnread={accountUnread} env={env} />
          </div>
        )}

        {reading.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="px-3 text-xs font-medium text-muted-foreground">{t('now:sectionReading', { count: reading.length })}</h3>
            <EmailRows rows={reading} accountUnread={accountUnread} env={env} />
          </div>
        )}

        {unread > UNREAD_ROWS && <ViewAllUnread unread={unread} onOpenUnread={actions.onOpenUnread} />}
      </>
    )
  },
}
