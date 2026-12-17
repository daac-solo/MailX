import { describe, expect, it } from 'vitest'
import type { EmailSummary } from '@/generated/accounts'
import { fogCategoryOf } from './fog-category'

function email(address: string): EmailSummary {
  return { from: { name: '', address } } as unknown as EmailSummary
}

describe('fogCategoryOf', () => {
  const empty = new Set<string>()

  it('classifies notifications@ as notifications', () => {
    expect(fogCategoryOf(email('notifications@github.com'), empty)).toBe('notifications')
  })

  it('classifies notification@ as notifications', () => {
    expect(fogCategoryOf(email('notification@service.com'), empty)).toBe('notifications')
  })

  it('classifies noreply@ as notifications', () => {
    expect(fogCategoryOf(email('noreply@example.com'), empty)).toBe('notifications')
  })

  it('classifies no-reply@ as notifications', () => {
    expect(fogCategoryOf(email('no-reply@service.com'), empty)).toBe('notifications')
  })

  it('classifies donotreply@ as notifications', () => {
    expect(fogCategoryOf(email('donotreply@example.com'), empty)).toBe('notifications')
  })

  it('classifies mailer-daemon@ as notifications', () => {
    expect(fogCategoryOf(email('mailer-daemon@mail.example.com'), empty)).toBe('notifications')
  })

  it('classifies postmaster@ as notifications', () => {
    expect(fogCategoryOf(email('postmaster@example.com'), empty)).toBe('notifications')
  })

  it('does not promote automated sender to people via correspondents', () => {
    const correspondents = new Set(['notifications@github.com'])
    expect(fogCategoryOf(email('notifications@github.com'), correspondents)).toBe('notifications')
  })

  it('does not promote noreply to people via correspondents', () => {
    const correspondents = new Set(['noreply@example.com'])
    expect(fogCategoryOf(email('noreply@example.com'), correspondents)).toBe('notifications')
  })

  it('promotes non-automated sender to people via correspondents', () => {
    const correspondents = new Set(['alice@example.com'])
    expect(fogCategoryOf(email('alice@example.com'), correspondents)).toBe('people')
  })

  it('classifies personal address as people', () => {
    expect(fogCategoryOf(email('alice@example.com'), empty)).toBe('people')
  })
})
