import { render, screen, within } from '@/test/render'
import { describe, expect, it, vi } from 'vitest'
import type { EmailSummary } from '@/generated/accounts'
import { CorrespondentsContext } from './correspondents-context'
import { EmailList } from './email-list'

function email(id: string, address: string, isRead = false): EmailSummary {
  return {
    senderGroup: null,
    id, accountId: 'work', folderId: 'inbox', subject: `Subject ${id}`,
    from: { name: id, address }, preview: '', receivedAt: '2026-10-20T00:00:00Z',
    isRead, isStarred: false, hasAttachment: false, bodyState: 'ready', previewState: 'ready', offlineState: 'offlineReady',
    pendingChanges: false, matchSnippet: null, to: { addresses: [], total: 0 }, localOnly: false, archived: false,
  }
}

function rows(emails: EmailSummary[], correspondents: string[] = []) {
  render(
    <CorrespondentsContext.Provider value={new Set(correspondents)}>
      <EmailList
        title="Inbox" emails={emails} accounts={null} loading={false}
        syncStatus={{ phase: 'idle', failure: null, windowCapped: false }}
        hasMore={false} loadingMore={false} refreshing={false} stale={false} loadMoreError={null} error={null}
        filter="all" search="" selectedId={null} previewLines="one"
        onFilterChange={vi.fn()} onSelect={vi.fn()} onLoadMore={vi.fn()}
      />
    </CorrespondentsContext.Provider>,
  )
  return within(screen.getByRole('list', { name: '邮件列表' })).getAllByRole('listitem')
}

describe('inbox importance', () => {
  it('raises unread mail from people and lets automated mail recede', () => {
    const [person, shop, read] = rows([
      email('person', 'jane.doe@gmail.com'),
      email('shop', 'hello@shop.example'),
      email('read', 'friend@gmail.com', true),
    ])
    expect(person).toHaveAttribute('data-important')
    expect(shop).not.toHaveAttribute('data-important')
    expect(shop).toHaveAttribute('data-automated')
    // Read mail is never marked important, but is not automated either.
    expect(read).not.toHaveAttribute('data-important')
    expect(read).not.toHaveAttribute('data-automated')
  })

  it('counts anyone you have written to as a person, whatever the address looks like', () => {
    const [recruiter] = rows([email('recruiter', 'Info@Corp.example')], ['info@corp.example'])
    expect(recruiter).toHaveAttribute('data-important')
    expect(recruiter).not.toHaveAttribute('data-automated')
  })
})
