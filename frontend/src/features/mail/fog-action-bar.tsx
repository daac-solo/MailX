import { useTranslation } from 'react-i18next'
import { t } from '@/i18n'

type FogActionBarProps = {
  onDone?: () => void
  onLater?: () => void
  onStar?: () => void
  starred?: boolean
  onReply?: () => void
}

export function FogActionBar({ onDone, onLater, onStar, starred, onReply }: FogActionBarProps) {
  useTranslation()
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-6 z-50 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-popover/95 px-2 py-1.5 shadow-lg ring-1 ring-border/30 backdrop-blur-md">
        {onDone && <Pill label={t('mail:fogActionDone')} hint="E" onClick={onDone} />}
        {onLater && <Pill label={t('mail:fogActionLater')} hint="L" onClick={onLater} />}
        {onStar && <Pill label={starred ? t('mail:fogActionUnstar') : t('mail:fogActionStar')} hint="S" onClick={onStar} />}
        {onReply && <Pill label={t('mail:fogActionReply')} hint="R" onClick={onReply} />}
      </div>
    </div>
  )
}

function Pill({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-foreground/80 transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
    >
      <span>{label}</span>
      <kbd className="text-[11px] font-normal text-muted-foreground/60">{hint}</kbd>
    </button>
  )
}
