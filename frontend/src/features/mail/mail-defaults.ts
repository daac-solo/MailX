import type { MailSettings } from '@/generated/accounts'

export const DEFAULT_MAIL_SETTINGS: MailSettings = {
  autoCopyVerificationCodes: false,
  trashVerificationMailAfterCopy: false,
  syncWindow: 'days30',
  detectActionItems: true,
  swipeLeft: 'archive',
  swipeRight: 'read',
  autoMarkAsRead: true,
  triage: { enabled: false, accountIds: [], notifyCategories: [] },
  markReadOnArchiveOrDelete: false,
}
