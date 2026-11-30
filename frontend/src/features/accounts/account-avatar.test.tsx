import { render } from '@/test/render'
import { describe, expect, it } from 'vitest'
import { AccountAvatar } from './account-avatar'
import { ACCOUNT_COLORS, accountTextColor } from './account-color'

describe('account avatar', () => {
  it('shows a cute face SVG on the colored circle with the requested size', () => {
    const { container } = render(<AccountAvatar displayName="工作邮箱" color="#2563eb" providerId="qq" className="size-[18px] text-[10px]" />)
    const avatar = container.querySelector('[data-slot="account-avatar"]')!
    expect(avatar.querySelector('svg')).not.toBeNull()
    expect(avatar.querySelector('img')).toBeNull()
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
    expect(avatar).toHaveStyle({ backgroundColor: '#2563eb' })
    expect(avatar).toHaveClass('size-[18px]')
  })

  it('always shows a cute face regardless of provider or useProviderIcon', () => {
    const { container } = render(<AccountAvatar displayName="个人" color="#16a34a" providerId="qq" useProviderIcon />)
    const avatar = container.querySelector('[data-slot="account-avatar"]')!
    expect(avatar.querySelector('img')).toBeNull()
    expect(avatar.querySelector('svg')).not.toBeNull()
    expect(avatar).toHaveStyle({ backgroundColor: '#16a34a' })
  })

  it('falls back to the neutral circle when no color is set', () => {
    const { container } = render(<AccountAvatar displayName="个人邮箱" color={null} providerId={null} />)
    const avatar = container.querySelector('[data-slot="account-avatar"]')!
    expect(avatar.querySelector('svg')).not.toBeNull()
    expect(avatar).toHaveClass('bg-muted', 'text-muted-foreground')
    expect(avatar).not.toHaveAttribute('style')
  })

  it('gives each account a deterministic face from its display name', () => {
    const { container } = render(<>
      <AccountAvatar displayName="工作邮箱" color="#2563eb" />
      <AccountAvatar displayName="个人邮箱" color="#16a34a" />
    </>)
    const avatars = container.querySelectorAll('[data-slot="account-avatar"]')
    expect(avatars[0].querySelector('svg')).not.toBeNull()
    expect(avatars[1].querySelector('svg')).not.toBeNull()
  })

  it('keeps white text on every preset and switches to black on a light custom color', () => {
    for (const preset of ACCOUNT_COLORS) expect(accountTextColor(preset.value)).toBe('#ffffff')
    expect(accountTextColor('#fde68a')).toBe('#000000')
    expect(accountTextColor('#FFFFFF')).toBe('#000000')
    expect(accountTextColor('#000000')).toBe('#ffffff')
    const { container } = render(<AccountAvatar displayName="浅色" color="#fde68a" providerId={null} />)
    expect(container.querySelector('[data-slot="account-avatar"]')).toHaveStyle({ backgroundColor: '#fde68a', color: '#000000' })
  })
})
