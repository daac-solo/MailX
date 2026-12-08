import { describe, expect, it } from 'vitest'
import { isAutomatedSender } from './classify-sender'

describe('isAutomatedSender', () => {
  it.each([
    'noreply@glassdoor.com',
    'noreply_UI@edd.ca.gov',
    'no-reply@zoom.us',
    'do_not_reply@example.com',
    'dailynews@chineseinla.com',
    'hello@sayweee.com',
    'email@us.edm.uniqlo.com',
    'deals@e.brand.com',
    'news+weekly@example.com',
    'bounce-123@mcsv.net',
    'someone@us.mail.brand.com',
    'subscriptions@message.bloomberg.com',
    'CalJOBS@edd.ca.gov',
    'dse_NA3@docusign.net',
    'notifications@github.com',
    'notification@service.com',
    'donotreply@example.com',
    'mailer-daemon@mail.example.com',
    'postmaster@example.com',
  ])('treats %s as automated', (address) => {
    expect(isAutomatedSender(address)).toBe(true)
  })

  it.each([
    'jane.doe@gmail.com',
    'li.wei@company.cn',
    'alex@mail.com',
    'sam@email.com',
    'newton@lab.org',
    'not-an-address',
    '',
  ])('treats %s as a person', (address) => {
    expect(isAutomatedSender(address)).toBe(false)
  })
})
