import type { Field, GlobalConfig } from 'payload'
import { publicGlobalAccess, publicGlobalCustom, publicGlobalHooks } from './shared'

const textList = (name: string, items: string[]): Field => ({
  name,
  type: 'array',
  fields: [{ name: 'text', type: 'text', required: true }],
  defaultValue: items.map((text) => ({ text })),
})

// Copy for /handbook/. Defaults are the launch copy, so saving the global once in Payload Admin
// stores them. The PDF itself is in Handbook Settings (admin-only).
export const HandbookPage: GlobalConfig = {
  slug: 'handbook-page',
  label: 'Handbook Page',
  access: publicGlobalAccess,
  custom: publicGlobalCustom,
  hooks: publicGlobalHooks,
  fields: [
    { name: 'seoTitle', type: 'text', required: true, defaultValue: 'Post-quantum cryptography handbook' },
    {
      name: 'seoDescription',
      type: 'textarea',
      required: true,
      defaultValue:
        'A practical handbook for moving TLS, VPNs, code signing and data at rest to post-quantum cryptography. Free to download.',
    },
    { name: 'eyebrow', type: 'text', defaultValue: 'Free handbook' },
    { name: 'title', type: 'text', required: true, defaultValue: 'Post-quantum cryptography handbook' },
    {
      name: 'lead',
      type: 'textarea',
      required: true,
      defaultValue:
        'A practical guide to getting your systems ready for post-quantum cryptography: what changes, which deadlines matter, and how to test your own endpoints.',
    },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'coverAlt', type: 'text', defaultValue: 'Cover of the post-quantum cryptography handbook' },
    { name: 'audienceTitle', type: 'text', defaultValue: 'Who it is for' },
    textList('audience', [
      'Security and platform leads planning the migration',
      'Engineers who own TLS, VPNs, PKI or code signing',
      'CTOs who need the deadlines and the business case',
    ]),
    { name: 'contentsTitle', type: 'text', defaultValue: 'What is inside' },
    textList('contents', [
      'The deadlines and the five messages for executives',
      'How hybrid key exchange works and where it is already on',
      'A cryptographic inventory you can run this week',
      'Hands-on labs to test your own endpoints',
    ]),
    { name: 'authorLine', type: 'text', defaultValue: 'Written by Muhammad Usman, software architect.' },
    {
      name: 'form',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', defaultValue: 'Get the handbook' },
        { name: 'description', type: 'textarea', defaultValue: 'I will email you a download link.' },
        { name: 'emailLabel', type: 'text', defaultValue: 'Work email' },
        { name: 'nameLabel', type: 'text', defaultValue: 'Name' },
        { name: 'companyLabel', type: 'text', defaultValue: 'Company' },
        { name: 'roleLabel', type: 'text', defaultValue: 'Role' },
        { name: 'workingOnLabel', type: 'text', defaultValue: 'What are you working on that made you want this?' },
        { name: 'snapshotLabel', type: 'text', defaultValue: "I'd like a free readiness snapshot of our endpoints" },
        {
          name: 'newsletterLabel',
          type: 'text',
          defaultValue: 'Also send me the newsletter (you will confirm by email)',
          admin: { description: 'Empty hides the newsletter tick box.' },
        },
        { name: 'submitLabel', type: 'text', defaultValue: 'Email me the handbook' },
        { name: 'submittingLabel', type: 'text', defaultValue: 'Sending…' },
        {
          name: 'consentText',
          type: 'textarea',
          defaultValue: 'I use these details to send the handbook and, if you ask, to follow up. No spam, no sharing.',
          admin: { description: 'Shown under the form, followed by a link to the privacy page.' },
        },
        { name: 'errorMessage', type: 'text', defaultValue: 'Your request could not be sent. Please try again.' },
      ],
    },
    {
      name: 'success',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', defaultValue: 'Check your inbox' },
        {
          name: 'message',
          type: 'textarea',
          defaultValue: 'The download link is on its way. If it has not arrived in a few minutes, check your spam folder.',
        },
        { name: 'bookCallText', type: 'text', defaultValue: 'Want help applying it to your systems?' },
        { name: 'bookCallLabel', type: 'text', defaultValue: 'Book a call' },
      ],
    },
    {
      name: 'linkNotices',
      type: 'group',
      admin: { description: 'Shown when someone arrives from an old or broken download link.' },
      fields: [
        { name: 'expired', type: 'text', defaultValue: 'That download link has expired. Request the handbook again and I will send a fresh one.' },
        { name: 'invalid', type: 'text', defaultValue: 'That download link is not valid. Request the handbook again below.' },
        { name: 'unavailable', type: 'text', defaultValue: 'The handbook is being updated. Please try your link again later.' },
      ],
    },
  ],
}
