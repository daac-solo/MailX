import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { t } from '@/i18n'
import type { EmailSummary } from '@/generated/accounts'
import type { FogCategory } from './fog-category'
import { cn } from '@/lib/utils'
import { displayName, formatListTime } from './format'
import { SenderAvatar } from './sender-avatar'
import { isAutomatedSender } from './classify-sender'

type FogRowProps = {
  email: EmailSummary
  category: FogCategory
  selected?: boolean
  onSelect: () => void
  onDone?: () => void
  onLater?: () => void
}

export function FogRow({ email, category, selected, onSelect, onDone, onLater }: FogRowProps) {
  useTranslation()
  const [hovered, setHovered] = useState(false)
  const name = displayName(email.from)
  const automated = isAutomatedSender(email.from.address)
  const snippet = email.bodyState === 'ready' || email.previewState === 'ready' ? email.preview : ''
  const secondLine = category === 'people' ? snippet || email.subject : email.subject
  const returned = Boolean(email.snoozeAwakenedAt && email.snoozePending)
  const time = formatListTime(email.receivedAt)

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-selected={selected ? '' : undefined}
      className={cn(
        'fog-row group/fog-row flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
        'hover:bg-foreground/[0.04] data-[selected]:bg-foreground/[0.08] dark:data-[selected]:bg-foreground/[0.12]',
      )}
    >
      <SenderAvatar
        sender={email.from}
        accountId={email.accountId}
        className={cn('size-9 shrink-0 text-xs', automated ? 'rounded-lg' : 'rounded-full')}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1">
          <span className={cn(
            'truncate text-sm',
            !email.isRead ? 'font-medium text-foreground' : 'text-foreground/80',
          )}>
            {name}
          </span>
          {returned && (
            <span className="shrink-0 text-[11px] text-muted-foreground">{t('mail:fogBackFromLater')}</span>
          )}
          <span className="ml-auto shrink-0">
            {hovered && (onDone || onLater) ? (
              <span className="flex items-center gap-1.5">
                {onDone && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); onDone() }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onDone() } }}
                    className="flex size-6 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-foreground/10 hover:text-foreground"
                    title={t('mail:fogDone')}
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="size-3.5">
                      <path d="M3 8.5 6.5 12 13 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
                {onLater && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); onLater() }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onLater() } }}
                    className="flex size-6 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-foreground/10 hover:text-foreground"
                    title={t('mail:fogLater')}
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="size-3.5">
                      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M8 5.5V8l2 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </span>
            ) : (
              <span className="text-xs tabular-nums text-muted-foreground">{time}</span>
            )}
          </span>
        </div>
        <div className="mt-0.5 truncate text-[13px] leading-snug text-muted-foreground">
          {secondLine || ' '}
        </div>
      </div>
    </button>
  )
}
