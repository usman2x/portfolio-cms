import type { CollectionConfig } from 'payload'

import { hiddenFromEditors, isAdmin } from '@/access/isAdmin'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Newsletter Subscriber', plural: 'Newsletter Subscribers' },
  admin: {
    hidden: hiddenFromEditors,
    useAsTitle: 'email',
    defaultColumns: ['email', 'status', 'source', 'confirmedAt', 'createdAt'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      admin: {
        description: 'Only confirmed subscribers receive the newsletter (double opt-in).',
      },
      options: [
        { label: 'Pending confirmation', value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Unsubscribed', value: 'unsubscribed' },
        { label: 'Spam', value: 'spam' },
      ],
    },
    {
      name: 'source',
      type: 'text',
      admin: { readOnly: true, description: 'Where they signed up, e.g. home, article, popup, handbook.' },
    },
    { name: 'confirmationSentAt', type: 'date', admin: { readOnly: true } },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true } },
    { name: 'unsubscribedAt', type: 'date', admin: { readOnly: true } },
    { name: 'confirmToken', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'unsubscribeToken', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'sourceUrl', type: 'text', admin: { readOnly: true } },
  ],
}
