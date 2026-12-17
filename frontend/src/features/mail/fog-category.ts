import type { EmailSummary } from '@/generated/accounts'
import { isAutomatedSender } from './classify-sender'

export type FogCategory = 'people' | 'reading' | 'notifications'

/**
 * Assigns a fog category to an email based on address heuristics.
 * `correspondents` is the set of lowercased addresses the user has written to,
 * used to promote senders to `people`.
 */
export function fogCategoryOf(email: EmailSummary, correspondents: ReadonlySet<string>): FogCategory {
  if (isAutomatedSender(email.from.address)) return 'notifications'
  const address = email.from.address.trim().toLowerCase()
  if (correspondents.has(address)) return 'people'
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
