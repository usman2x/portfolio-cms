import type { GlobalConfig } from 'payload'
import { publicGlobalAccess, publicGlobalCustom, publicGlobalHooks } from './shared'

const paragraphs = (...items: string[]): string => items.join('\n\n')

// /privacy/. Each section body is plain text; a blank line starts a new paragraph.
export const PrivacyPage: GlobalConfig = {
  slug: 'privacy-page',
  label: 'Privacy Page',
  access: publicGlobalAccess,
  custom: publicGlobalCustom,
  hooks: publicGlobalHooks,
  fields: [
    { name: 'seoTitle', type: 'text', defaultValue: 'Privacy' },
    {
      name: 'seoDescription',
      type: 'textarea',
      defaultValue: 'What the contact, handbook and newsletter forms collect, why, for how long, and how to remove it.',
    },
    { name: 'title', type: 'text', required: true, defaultValue: 'Privacy' },
    {
      name: 'intro',
      type: 'textarea',
      defaultValue:
        'This site has no accounts and no login. It only collects what you type into its three forms: contact, handbook request and newsletter.',
    },
    { name: 'lastUpdated', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
    {
      name: 'sections',
      type: 'array',
      fields: [
        { name: 'heading', type: 'text', required: true },
        { name: 'body', type: 'textarea', required: true },
      ],
      defaultValue: [
        {
          heading: 'Handbook requests',
          body: paragraphs(
            'When you request the handbook I store your work email, name, company, role, what you told me you are working on, and whether you asked for a readiness snapshot. I use them to email you the download link and, if you asked, to follow up.',
            'Your download link is personal and expires. I can see whether it was used.',
          ),
        },
        {
          heading: 'Newsletter',
          body: paragraphs(
            'If you subscribe I store your email address, where you signed up and when you confirmed. You are only added after you click the confirmation link I email you.',
            'Every newsletter email has an unsubscribe link that works with one click.',
          ),
        },
        {
          heading: 'Contact form',
          body: 'Messages from the contact form are stored so I can reply. Contact details are only collected when you ask for a reply.',
        },
        {
          heading: 'Who processes it',
          body: 'Submissions are stored in this site’s own database. Emails are sent through Resend. Page visits are measured with Google Analytics. I do not sell or share your details.',
        },
        {
          heading: 'How long I keep it',
          body: 'Handbook requests and contact messages are kept for up to two years, then deleted. Newsletter details are kept until you unsubscribe.',
        },
        {
          heading: 'Your choices',
          body: 'To see, correct or delete what I hold about you, reply to any email from me or write to the address in the footer. I will act on it within 30 days.',
        },
      ],
    },
  ],
}
