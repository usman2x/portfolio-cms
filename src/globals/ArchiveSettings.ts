import type { GlobalConfig } from 'payload'
import { publicGlobalAccess, publicGlobalCustom, publicGlobalHooks } from './shared'

export const ArchiveSettings: GlobalConfig = {
  slug: 'archive-settings',
  label: 'Archive Settings',
  access: publicGlobalAccess,
  custom: publicGlobalCustom,
  hooks: publicGlobalHooks,
  fields: [
    { name: 'writingsTitle', label: 'Articles title', type: 'text', required: true },
    { name: 'writingsDescription', label: 'Articles description', type: 'textarea', required: true },
    { name: 'writingsSeoDescription', label: 'Articles SEO description', type: 'textarea', required: true },
    { name: 'filterTitle', type: 'text', required: true },
    { name: 'filterDescription', type: 'textarea', required: true },
    { name: 'postsPerPage', type: 'number', min: 1, max: 50, defaultValue: 6 },
    { name: 'writingCtaLabel', type: 'text', required: true },
    { name: 'readArticleLabel', type: 'text', required: true },
    { name: 'projectsTitle', type: 'text', required: true },
    { name: 'projectsDescription', type: 'textarea', required: true },
    { name: 'projectsSeoDescription', type: 'textarea', required: true },
  ],
}
