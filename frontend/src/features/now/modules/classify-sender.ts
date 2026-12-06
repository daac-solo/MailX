const AUTOMATED_PATTERNS = [
  'noreply@',
  'no-reply@',
  'no_reply@',
  'do-not-reply@',
  'donotreply@',
  'notifications@',
  'notification@',
  'mailer-daemon@',
  'digest@',
  'newsletter@',
  'updates@',
  'alerts@',
  'info@',
  'support@',
  'billing@',
  'jobs-noreply@',
  'jobalerts',
  'postmaster@',
  'automated@',
  'auto-confirm@',
]

const AUTOMATED_DOMAINS = [
  'greenhouse-mail.io',
  'sendgrid.net',
  'mandrillapp.com',
  'mailchimp.com',
  'amazonses.com',
  'postmarkapp.com',
  'mailgun.org',
]

export function isAutomatedSender(address: string): boolean {
  const lower = address.toLowerCase()
  if (AUTOMATED_PATTERNS.some((p) => lower.includes(p))) return true
  const domain = lower.split('@')[1]
  if (domain && AUTOMATED_DOMAINS.some((d) => domain.endsWith(d))) return true
  return false
}
