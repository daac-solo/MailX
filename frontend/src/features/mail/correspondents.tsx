import { useMemo, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { MailxClient } from '@/lib/mailx-client'
import { contactKeys } from '@/lib/query-client'
import { CorrespondentsContext } from './correspondents-context'

/**
 * Provides the people you have written to, so list rows can rank their mail
 * above automated mail. If the list cannot be read it stays empty and rows
 * fall back to judging the sender address alone (reading-first.md).
 */
export function CorrespondentsProvider({ client, children }: { client: MailxClient; children: ReactNode }) {
  const query = useQuery({
    queryKey: contactKeys.sentTo(),
    queryFn: () => client.listSentRecipients(),
    staleTime: 5 * 60_000,
  })
  const set = useMemo(() => new Set(query.data ?? []), [query.data])
  return <CorrespondentsContext.Provider value={set}>{children}</CorrespondentsContext.Provider>
}
