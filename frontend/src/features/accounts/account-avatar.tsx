import { cn } from '@/lib/utils'
import { accountTextColor } from './account-color'
import { cuteFace } from './cute-faces'

/**
 * A cute kawaii face on the account's identification color circle.
 * Every account gets a deterministic expression from its display name.
 */
export function AccountAvatar({ displayName, color, className }: {
  displayName: string
  color: string | null
  providerId?: string | null
  useProviderIcon?: boolean
  className?: string
}) {
  const textColor = color ? accountTextColor(color) : undefined
  return (
    <span
      aria-hidden
      data-slot="account-avatar"
      style={color ? { backgroundColor: color, color: textColor } : undefined}
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium select-none',
        color ? '' : 'bg-muted text-muted-foreground ring-1 ring-border ring-inset',
        className,
      )}
    >
      <span className="flex size-[85%] items-center justify-center [&>svg]:size-full [&>svg]:shrink-0">{cuteFace(displayName, textColor ?? 'currentColor')}</span>
    </span>
  )
}
