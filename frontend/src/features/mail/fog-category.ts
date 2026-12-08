import type { EmailSummary, FogCategory } from '@/generated/accounts'
import { isAutomatedSender } from './classify-sender'

/**
 * Assigns a fog category to an email. Uses the backend `fogCategory` when
 * available (from header hints + overrides), otherwise falls back to the
 * address heuristic. `correspondents` is the set of lowercased addresses the
 * user has written to, used to promote senders to `people`.
 */
export function fogCategoryOf(email: EmailSummary, correspondents: ReadonlySet<string>): FogCategory {
  if (email.fogCategory) return email.fogCategory
  const address = email.from.address.trim().toLowerCase()
  if (correspondents.has(address)) return 'people'
  if (isAutomatedSender(email.from.address)) return 'notifications'
  return 'people'
}

export type FogSection = {
  category: FogCategory
  emails: EmailSummary[]
}

const ORDER: FogCategory[] = ['people', 'reading', 'notifications']

/**
 * Groups inbox emails into the three fog sections. Preserves the original
 * order within each section. Sender-group rows are kept with their category.
 */
export function groupByFogCategory(emails: EmailSummary[], correspondents: ReadonlySet<string>): FogSection[] {
  const buckets: Record<FogCategory, EmailSummary[]> = {
    people: [],
    reading: [],
    notifications: [],
  }
  for (const email of emails) {
    buckets[fogCategoryOf(email, correspondents)].push(email)
  }
  return ORDER.map((category) => ({ category, emails: buckets[category] }))
}
