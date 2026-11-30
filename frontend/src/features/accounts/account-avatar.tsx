import { cn } from '@/lib/utils'
import { accountTextColor } from './account-color'
import { cuteFace } from './cute-faces'
import { logoShapeClass, providerOf } from './providers'

/**
 * A bundled provider mark when enabled, otherwise a cute kawaii face on a
 * colored circle. An optional identification color forms a thin border
 * around the inset mark.
 */
export function AccountAvatar({ displayName, color, providerId, useProviderIcon = true, className }: {
  displayName: string
  color: string | null
  providerId?: string | null
  useProviderIcon?: boolean
  className?: string
}) {
  const provider = providerOf(providerId ?? null)
  const logo = useProviderIcon ? provider.logo : undefined
  const textColor = color ? accountTextColor(color) : undefined
  return (
    <span
      aria-hidden
      data-slot="account-avatar"
      style={color ? logo ? { borderColor: color } : { backgroundColor: color, color: textColor } : undefined}
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium select-none',
        logo ? color && 'border p-0.5'
          : color ? '' : 'bg-muted text-muted-foreground ring-1 ring-border ring-inset',
        className,
      )}
    >
      {logo
        ? <img src={logo} alt="" aria-hidden className={cn('size-full object-contain', logoShapeClass(provider))} />
        : <span className="flex size-[70%] items-center justify-center">{cuteFace(displayName, textColor ?? 'currentColor')}</span>}
    </span>
  )
}
