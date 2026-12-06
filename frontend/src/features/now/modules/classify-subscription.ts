const SUBSCRIPTION_LOCAL_PARTS = [
  'billing@',
  'invoice@',
  'invoices@',
  'receipt@',
  'receipts@',
  'subscription@',
  'subscriptions@',
  'renewal@',
  'renewals@',
  'payment@',
  'payments@',
  'order@',
  'orders@',
  'account@',
  'accounts@',
  'membership@',
]

const SUBSCRIPTION_DOMAINS = [
  'stripe.com',
  'paddle.com',
  'chargebee.com',
  'recurly.com',
  'braintreepayments.com',
  'paypal.com',
  'apple.com',
  'google.com',
  'play.google.com',
  'netflix.com',
  'spotify.com',
  'notion.so',
  'slack.com',
  'figma.com',
  'linear.app',
  'vercel.com',
  'heroku.com',
  'digitalocean.com',
  'aws.amazon.com',
  'dropbox.com',
  'zoom.us',
  'canva.com',
  'adobe.com',
  'openai.com',
  'anthropic.com',
  'github.com',
  'gitlab.com',
  'atlassian.com',
  'jetbrains.com',
  '1password.com',
  'bitwarden.com',
  'grammarly.com',
  'icloud.com',
  'microsoft.com',
]

export function isSubscriptionSender(address: string): boolean {
  const lower = address.toLowerCase()
  if (SUBSCRIPTION_LOCAL_PARTS.some((p) => lower.startsWith(p))) return true
  const domain = lower.split('@')[1]
  if (domain && SUBSCRIPTION_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d))) return true
  return false
}
