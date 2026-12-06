import { t } from '@/i18n'
import { AccountAvatar } from '@/features/accounts/account-avatar'
import { isSubscriptionSender } from './classify-subscription'
import type { NowModule, NowRenderEnv, AccountInboxUnread } from './types'
import type { EmailSummary } from '@/generated/accounts'

function groupBySender(emails: EmailSummary[]): Map<string, EmailSummary[]> {
  const groups = new Map<string, EmailSummary[]>()
  for (const email of emails) {
    const domain = email.from.address.toLowerCase().split('@')[1] ?? email.from.address
    const existing = groups.get(domain)
    if (existing) existing.push(email)
    else groups.set(domain, [email])
  }
  return groups
}

function SenderGroup({ domain, emails, accountUnread, env }: {
  domain: string
  emails: EmailSummary[]
  accountUnread: AccountInboxUnread[]
  env: Pick<NowRenderEnv, 'language' | 'minute' | 'sinceTime' | 'actions'>
}) {
  const latest = emails[0]
  const name = latest.from.name ?? domain
  const owner = accountUnread.length > 1
    ? accountUnread.find((item) => item.account.id === latest.accountId)?.account
    : undefined

  return (
    <button
      type="button"
      onClick={() => env.actions.onOpenContact({ address: latest.from.address, name: latest.from.name })}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-left outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex shrink-0 items-center">
        {owner && (
          <AccountAvatar
            displayName={owner.displayName}
            color={owner.color}
            providerId={owner.providerId}
            useProviderIcon={owner.useProviderIcon}
            className="mr-1.5 size-4 text-[9px]"
          />
        )}
        <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground uppercase">
          {domain.slice(0, 2)}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{name}</span>
        <span className="truncate text-xs text-muted-foreground">{latest.subject}</span>
      </div>
      {emails.length > 1 && (
        <span className="shrink-0 rounded-full bg-muted/60 px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
          {emails.length}
        </span>
      )}
    </button>
  )
}

export const subscriptionsModule: NowModule = {
  id: 'subscriptions',
  zone: 'review',
  hideable: true,
  fromOverview: true,
  title: () => t('now:subscriptions'),
  score: () => 120,
  signature: ({ inbox }) => {
    const subs = inbox.rows.filter((e) => isSubscriptionSender(e.from.address))
    return subs.map((e) => e.id).join('|')
  },
  hasContent: ({ inbox }) => inbox.rows.some((e) => isSubscriptionSender(e.from.address)),
  render: (env) => {
    const { data } = env
    const { rows, accountUnread = [] } = data.inbox
    const subscriptionEmails = rows.filter((e) => isSubscriptionSender(e.from.address))
    const groups = groupBySender(subscriptionEmails)
    const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)

    return (
      <div className="flex flex-col">
        {sorted.map(([domain, emails]) => (
          <SenderGroup
            key={domain}
            domain={domain}
            emails={emails}
            accountUnread={accountUnread}
            env={env}
          />
        ))}
      </div>
    )
  },
}
