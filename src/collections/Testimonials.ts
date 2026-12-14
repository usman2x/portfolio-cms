import type { CollectionConfig } from 'payload'

import { isStaff, isStaffOrPublished, publicAccess, totpPublicRead } from '@/access/isAdmin'
import { triggerCollectionUiDeploy } from '@/hooks/uiDeploy'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'relationship', 'featured', 'sortOrder', 'status'],
  },
  custom: totpPublicRead,
  access: {
    create: isStaff,
    delete: isStaff,
    read: publicAccess(isStaffOrPublished),
    update: isStaff,
  },
  hooks: { afterChange: [triggerCollectionUiDeploy] },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'role', type: 'text', required: true },
    { name: 'company', type: 'text' },
    {
      name: 'relationship',
      type: 'select',
      required: true,
      options: [
        { label: 'Managed Muhammad', value: 'manager' },
        { label: 'Worked on the same team', value: 'colleague' },
        { label: 'Client', value: 'client' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'quote',
      type: 'textarea',
      required: true,
      admin: { description: 'Use the source wording exactly. Short excerpts work best on the site.' },
    },
    { name: 'recommendationDate', type: 'date' },
    { name: 'sourceLabel', type: 'text', defaultValue: 'LinkedIn recommendation' },
    {
      name: 'sourceUrl',
      type: 'text',
      validate: (value: string | string[] | null | undefined) => {
        const normalized = Array.isArray(value) ? value[0] : value
        if (!normalized) return true
        try {
          const parsed = new URL(normalized)
          return parsed.protocol === 'https:' ? true : 'Source URL must use HTTPS.'
        } catch {
          return 'Source URL must be valid.'
        }
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Shown on the home page. The home page shows only the first featured ones by sort order (1 by default; the limit is in Home page settings).',
      },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 100,
      min: 0,
      index: true,
      admin: { description: 'Lower numbers come first, on the home page and the testimonials page.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
    },
  ],
}
