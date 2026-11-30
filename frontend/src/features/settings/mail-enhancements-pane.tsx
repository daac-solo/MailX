import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import type { SyncWindow, TriageSettings } from '@/generated/accounts'
import { ErrorNotice } from '@/components/error-notice'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { sortAccountsForDisplay } from '@/features/accounts/account-order'
import { AccountAvatar } from '@/features/accounts/account-avatar'
import type { MailxClient } from '@/lib/mailx-client'
import { mailKeys } from '@/lib/query-client'
import { loadMailTree } from '@/features/mail/mail-tree'
import { errorText } from '@/i18n/errors'
import { SettingsGroup, SettingsPage, SettingsRow, SettingsSaveError } from './settings-layout'
import { useSettings, useUpdateMailSettings } from './settings-queries'

const SYNC_WINDOWS: SyncWindow[] = ['days30', 'days90', 'year1', 'all']
const DEFAULT_TRIAGE: TriageSettings = { enabled: false, accountIds: [], notifyCategories: ['interview', 'humanFollowup'] }

export function MailEnhancementsPane({ client }: { client: MailxClient }) {
  const { t } = useTranslation('settings')
  const settings = useSettings(client)
  const update = useUpdateMailSettings(client)
  const syncWindow = settings.data?.settings.mail.syncWindow ?? 'days30'
  const syncWindowItems: Record<SyncWindow, string> = Object.fromEntries(
    SYNC_WINDOWS.map((option) => [option, t(`syncWindowOption.${option}`)]),
  ) as Record<SyncWindow, string>
  return <SettingsPage>
    <SettingsGroup title={t('syncHistory')}>
      <SettingsRow label={t('syncWindow')} description={t('syncWindowDescription')} htmlFor="mail.syncWindow">
        <Select value={syncWindow} items={syncWindowItems} disabled={!settings.data || update.isPending}
          onValueChange={(value) => { if (value) update.mutate({ syncWindow: value as SyncWindow }) }}>
          <SelectTrigger id="mail.syncWindow" aria-label={t('syncWindow')} className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SYNC_WINDOWS.map((option) => (
              <SelectItem key={option} value={option}>{syncWindowItems[option]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingsRow>
    </SettingsGroup>
    <SettingsGroup title={t('actionItemsDetection')}>
      <SettingsRow label={t('detectActionItems')} description={t('detectActionItemsHint')} htmlFor="mail.detectActionItems">
        <Switch id="mail.detectActionItems" checked={settings.data?.settings.mail.detectActionItems ?? true}
          disabled={!settings.data || update.isPending}
          onCheckedChange={(detectActionItems) => update.mutate({ detectActionItems })} />
      </SettingsRow>
    </SettingsGroup>
    <SettingsGroup title={t('verificationCodes')}>
      <SettingsRow label={t('autoCopyVerificationCodes')} description={t('autoCopyVerificationCodesHint')} htmlFor="mail.autoCopyVerificationCodes">
        <Switch id="mail.autoCopyVerificationCodes" checked={settings.data?.settings.mail.autoCopyVerificationCodes ?? false}
          disabled={!settings.data || update.isPending}
          onCheckedChange={(autoCopyVerificationCodes) => update.mutate({ autoCopyVerificationCodes })} />
      </SettingsRow>
      <SettingsRow label={t('trashVerificationMailAfterCopy')} description={t('trashVerificationMailAfterCopyHint')} htmlFor="mail.trashVerificationMailAfterCopy">
        <Switch id="mail.trashVerificationMailAfterCopy" checked={settings.data?.settings.mail.trashVerificationMailAfterCopy ?? false}
          disabled={!settings.data || update.isPending}
          onCheckedChange={(trashVerificationMailAfterCopy) => update.mutate({ trashVerificationMailAfterCopy })} />
      </SettingsRow>
    </SettingsGroup>
    <TriageGroup client={client} triage={settings.data?.settings.mail.triage ?? DEFAULT_TRIAGE}
      disabled={!settings.data || update.isPending}
      onUpdate={(next) => update.mutate({ triage: { ...(settings.data?.settings.mail.triage ?? DEFAULT_TRIAGE), ...next } })} />
    {settings.isError && <ErrorNotice message={t('readFailed')} detail={errorText(settings.error)} actionLabel={t('retry')}
      onAction={() => void settings.refetch()} actionDisabled={settings.isFetching} />}
    <SettingsSaveError update={update} />
  </SettingsPage>
}

function TriageGroup({ client, triage, disabled, onUpdate }: {
  client: MailxClient; triage: TriageSettings; disabled: boolean
  onUpdate: (patch: Partial<TriageSettings>) => void
}) {
  const { t } = useTranslation('settings')
  const settings = useSettings(client)
  const accounts = useQuery({ queryKey: mailKeys.tree(), queryFn: () => loadMailTree(client), select: (tree) => tree.accounts })
  const list = sortAccountsForDisplay(accounts.data ?? [], settings.data?.settings.layout.accountOrder ?? [])
  const enabled = new Set(triage.accountIds)
  const toggle = (id: string, on: boolean) => {
    const next = new Set(enabled)
    if (on) next.add(id)
    else next.delete(id)
    onUpdate({ accountIds: [...next].sort() })
  }
  return <SettingsGroup title={t('triageGroup')}>
    <SettingsRow label={t('triageEnabled')} description={t('triageEnabledHint')} htmlFor="mail.triage.enabled">
      <Switch id="mail.triage.enabled" checked={triage.enabled} disabled={disabled}
        onCheckedChange={(on) => onUpdate({ enabled: on })} />
    </SettingsRow>
    {triage.enabled && list.length > 0 && <SettingsRow label={t('triageAccounts')} description={t('triageAccountsHint')}>
      <div role="group" aria-label={t('triageAccounts')} className="flex flex-col items-start gap-2">
        {list.map((account) => (
          <label key={account.id} className="flex min-w-0 items-center gap-2 text-sm">
            <Checkbox checked={enabled.has(account.id)} disabled={disabled} aria-label={account.displayName}
              onCheckedChange={(on) => toggle(account.id, Boolean(on))} />
            <AccountAvatar displayName={account.displayName} color={account.color} providerId={account.providerId} useProviderIcon={account.useProviderIcon} className="size-[18px] text-[10px]" />
            <span className="truncate">{account.displayName}</span>
          </label>
        ))}
      </div>
    </SettingsRow>}
  </SettingsGroup>
}
