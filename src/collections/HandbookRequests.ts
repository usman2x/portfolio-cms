import type { CollectionConfig } from 'payload'

import { hiddenFromEditors, isAdmin } from '@/access/isAdmin'

export const HandbookRequests: CollectionConfig = {
  slug: 'handbook-requests',
  labels: { singular: 'Handbook Request', plural: 'Handbook Requests' },
  admin: {
    hidden: hiddenFromEditors,
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'company', 'wantsSnapshot', 'downloadCount', 'status', 'createdAt'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  fields: [
    { name: 'email', type: 'email', required: true, index: true, label: 'Work email' },
    { name: 'name', type: 'text', required: true },
    { name: 'company', type: 'text' },
    { name: 'role', type: 'text' },
    { name: 'workingOn', type: 'textarea', label: 'What they are working on' },
    {
      name: 'wantsSnapshot',
      type: 'checkbox',
      defaultValue: false,
      label: 'Wants a free readiness snapshot',
    },
    {
      name: 'wantsNewsletter',
      type: 'checkbox',
      defaultValue: false,
      label: 'Asked for the newsletter',
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Closed', value: 'closed' },
        { label: 'Spam', value: 'spam' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Delivery',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'emailSent',
          type: 'checkbox',
          defaultValue: false,
          label: 'Handbook email sent',
          admin: { readOnly: true },
        },
        {
          name: 'downloadToken',
          type: 'text',
          unique: true,
          index: true,
          admin: { hidden: true },
        },
        { name: 'linkExpiresAt', type: 'date', admin: { readOnly: true } },
        { name: 'downloadCount', type: 'number', defaultValue: 0, admin: { readOnly: true } },
        { name: 'firstDownloadedAt', type: 'date', admin: { readOnly: true } },
        { name: 'lastDownloadedAt', type: 'date', admin: { readOnly: true } },
      ],
    },
    { name: 'sourceUrl', type: 'text', admin: { readOnly: true } },
    { name: 'userAgent', type: 'text', admin: { readOnly: true } },
  ],
}
