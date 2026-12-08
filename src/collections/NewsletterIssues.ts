import type { CollectionConfig } from 'payload'

import { hiddenFromEditors, isAdmin } from '@/access/isAdmin'
import {
  guardNewsletterIssue,
  sendNewsletterTestOnSave,
  setNewsletterIssueDefaults,
} from '@/hooks/newsletterIssues'

// One newsletter email about one article. Publishing an article creates a draft here; set the
// status to Scheduled (with a time) and the CMS sends it to confirmed subscribers at that time.
export const NewsletterIssues: CollectionConfig = {
  slug: 'newsletter-issues',
  labels: { singular: 'Newsletter Send', plural: 'Newsletter Sends' },
  admin: {
    hidden: hiddenFromEditors,
    useAsTitle: 'subject',
    defaultColumns: ['subject', 'status', 'scheduledAt', 'sentCount', 'recipientCount', 'finishedAt'],
    description:
      'Draft: nothing is sent. Scheduled: sent at the scheduled time (at the earliest 10 minutes after the article is published, so its page is live). Tick "Send a test to me" and save to preview it in your inbox.',
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  hooks: {
    beforeValidate: [setNewsletterIssueDefaults],
    beforeChange: [guardNewsletterIssue],
    afterChange: [sendNewsletterTestOnSave],
  },
  fields: [
    {
      name: 'post',
      type: 'relationship',
      relationTo: 'posts',
      required: true,
      filterOptions: { kind: { equals: 'article' } },
      label: 'Article',
    },
    {
      name: 'subject',
      type: 'text',
      admin: { description: 'Empty uses the subject template from the Newsletter global.' },
    },
    {
      name: 'intro',
      type: 'textarea',
      admin: { description: 'Shown above the article. Empty uses the intro from the Newsletter global.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'draft',
          options: [
            { label: 'Draft', value: 'draft' },
            { label: 'Scheduled', value: 'scheduled' },
            { label: 'Sending', value: 'sending' },
            { label: 'Sent', value: 'sent' },
            { label: 'Paused (after errors)', value: 'paused' },
            { label: 'Cancelled', value: 'cancelled' },
          ],
          admin: {
            description: 'Set Scheduled to send. A paused send resumes where it stopped when set to Scheduled again.',
          },
        },
        {
          name: 'scheduledAt',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'dayAndTime' },
            description: 'Empty when scheduling means now.',
          },
        },
      ],
    },
    {
      name: 'sendTest',
      type: 'checkbox',
      defaultValue: false,
      label: 'Send a test to me when I save',
    },
    {
      type: 'collapsible',
      label: 'Progress',
      admin: { initCollapsed: false },
      fields: [
        { name: 'recipientCount', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'sentCount', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'failedCount', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'startedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'finishedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'lastError', type: 'text', admin: { readOnly: true } },
        {
          name: 'cursor',
          type: 'text',
          admin: { hidden: true, description: 'createdAt of the last subscriber handled; a resumed send continues after it.' },
        },
      ],
    },
  ],
}
