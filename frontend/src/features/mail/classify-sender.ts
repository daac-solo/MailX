// Tells mail sent by a system (notifications, newsletters, marketing, receipts)
// apart from mail written by a person, from the sender address alone. It is a
// heuristic: a miss only changes how prominent a row looks, never what happens
// to the message.

/** Words that, anywhere in the local part, mark a machine sender (`noreply_ui`, `dailynews`). */
const CONTAINS = [
  'noreply',
  'donotreply',
  'notreply',
  'notification',
  'newsletter',
  'news',
  'digest',
  'alert',
  'marketing',
  'promo',
  'mailer',
  'bounce',
  'automated',
  'jobalert',
  'jobs',
  'subscription',
]

/** Words that, at the start of the local part, mark a role or bulk address (`hello@`, `email@`). */
const STARTS_WITH = [
  'account',
  'admin',
  'auto',
  'billing',
  'calendar',
  'campaign',
  'care',
  'careers',
  'community',
  'contact',
  'deals',
  'email',
  'events',
  'feedback',
  'hello',
  'help',
  'info',
  'invoice',
  'jobs',
  'mail',
  'member',
  'offers',
  'order',
  'postmaster',
  'receipt',
  'reminder',
  'reply',
  'rewards',
  'sales',
  'security',
  'service',
  'shop',
  'store',
  'support',
  'system',
  'team',
  'update',
  'welcome',
]

/** First labels of a sending subdomain used for bulk mail (`us.edm.uniqlo.com`, `e.brand.com`). */
const BULK_SUBDOMAINS = new Set([
  'bounce',
  'comms',
  'crm',
  'e',
  'edm',
  'em',
  'email',
  'emails',
  'info',
  'mail',
  'mailer',
  'mailing',
  'message',
  'messages',
  'marketing',
  'mkt',
  'msg',
  'news',
  'newsletter',
  'notify',
  'notifications',
  'reply',
  'send',
])

/** Sending services that only carry automated mail. */
const BULK_DOMAINS = [
  'amazonses.com',
  'docusign.net',
  'greenhouse-mail.io',
  'mailchimp.com',
  'mailgun.org',
  'mandrillapp.com',
  'mcsv.net',
  'postmarkapp.com',
  'sendgrid.net',
]

export function isAutomatedSender(address: string): boolean {
  const lower = address.trim().toLowerCase()
  const at = lower.lastIndexOf('@')
  if (at <= 0) return false
  // Separators and digits carry no meaning here: `no-reply`, `no_reply`, `noreply2` are one word.
  const local = lower.slice(0, at).split('+')[0].replace(/[-_.\d]/g, '')
  const domain = lower.slice(at + 1)
  if (CONTAINS.some((word) => local.includes(word))) return true
  if (STARTS_WITH.some((word) => local.startsWith(word))) return true
  if (BULK_DOMAINS.some((bulk) => domain === bulk || domain.endsWith(`.${bulk}`))) return true
  // Only subdomains count: `mail.com` or `email.com` themselves host people.
  const labels = domain.split('.')
  return labels.length > 2 && labels.slice(0, -2).some((label) => BULK_SUBDOMAINS.has(label))
}
