import { useLayoutEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { t } from '@/i18n'
import type { EmailSummary, WeekStartsOn } from '@/generated/accounts'
import type { FogCategory } from './fog-category'
import { ScrollArea } from '@/components/ui/scroll-area'
import { dateGroupBoundaries, emailDateGroup, type DateGroup } from './date-groups'
import { FogRow } from './fog-row'

const GROUP_LABELS: Record<DateGroup, () => string> = {
  today: () => t('mail:dateGroupToday'),
  yesterday: () => t('mail:dateGroupYesterday'),
  thisWeek: () => t('mail:dateGroupThisWeek'),
  lastWeek: () => t('mail:dateGroupLastWeek'),
  earlier: () => t('mail:dateGroupEarlier'),
  future: () => t('mail:dateGroupFuture'),
}

const GROUP_ORDER: DateGroup[] = ['future', 'today', 'yesterday', 'thisWeek', 'lastWeek', 'earlier']

type FogListViewProps = {
  emails: EmailSummary[]
  selectedId: string | null
  weekStartsOn?: WeekStartsOn
  category?: FogCategory
  onSelect: (email: EmailSummary) => void
  loading?: boolean
}

export function FogListView({ emails, selectedId, weekStartsOn = 'monday', category = 'people', onSelect, loading }: FogListViewProps) {
  useTranslation()

  const groups = useMemo(() => {
    const now = new Date()
    const bounds = dateGroupBoundaries(now, weekStartsOn)
    const map = new Map<DateGroup, EmailSummary[]>()
    for (const email of emails) {
      const group = emailDateGroup(email.receivedAt, bounds)
      const list = map.get(group)
      if (list) list.push(email)
      else map.set(group, [email])
    }
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({ group: g, emails: map.get(g)! }))
  }, [emails, weekStartsOn])

  const containerRef = useRef<HTMLDivElement>(null)
  const prevRects = useRef(new Map<string, DOMRect>())

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const old = prevRects.current
    const next = new Map<string, DOMRect>()
    for (const item of el.querySelectorAll<HTMLElement>('[data-flip-key]')) {
      const key = item.dataset.flipKey!
      next.set(key, item.getBoundingClientRect())
      const prev = old.get(key)
      if (!prev) continue
      const dy = prev.top - item.getBoundingClientRect().top
      if (Math.abs(dy) < 1) continue
      item.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }],
        { duration: 300, easing: 'cubic-bezier(.2,0,0,1)' },
      )
    }
    prevRects.current = next
  })

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        {t('common:loading')}
      </div>
    )
  }

  if (emails.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        {t('mail:fogEmpty')}
      </div>
    )
  }

  return (
    <ScrollArea className="h-full min-h-0">
      <div ref={containerRef} className="mx-auto max-w-[800px] px-6 pb-12 pt-4">
        {groups.map(({ group, emails: groupEmails }) => (
          <div key={group}>
            <div className="pb-1 pt-6 text-xs text-muted-foreground/70 first:pt-2">
              {GROUP_LABELS[group]()}
            </div>
            <div role="list">
              {groupEmails.map((email) => (
                <div key={email.id} role="listitem" data-flip-key={email.id}>
                  <FogRow
                    email={email}
                    category={category}
                    selected={email.id === selectedId}
                    onSelect={() => onSelect(email)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}
