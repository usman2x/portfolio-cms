import type { GlobalConfig } from 'payload'

import { hiddenFromEditors, isAdmin } from '@/access/isAdmin'

// Admin-only: which PDF the handbook emails link to. A new edition is an upload in Private
// Downloads and a change here; no deploy or UI rebuild is needed.
export const HandbookSettings: GlobalConfig = {
  slug: 'handbook-settings',
  label: 'Handbook Settings',
  admin: { hidden: hiddenFromEditors },
  access: {
    read: isAdmin,
    update: isAdmin,
  },
  fields: [
    {
      name: 'file',
      type: 'upload',
      relationTo: 'downloads',
      admin: { description: 'The PDF readers receive. Requests still store and notify while this is empty.' },
    },
    {
      name: 'linkValidDays',
      type: 'number',
      required: true,
      defaultValue: 30,
      min: 1,
      max: 365,
      admin: { description: 'How long each emailed download link works.' },
    },
    {
      name: 'emailSubject',
      type: 'text',
      required: true,
      defaultValue: 'Your post-quantum cryptography handbook',
    },
    {
      name: 'emailIntro',
      type: 'textarea',
      required: true,
      defaultValue:
        'Thanks for requesting the post-quantum cryptography handbook. Your download link is below.',
    },
    {
      name: 'bookCallUrl',
      type: 'text',
      admin: { description: 'Optional booking link added to the handbook email.' },
    },
  ],
}
