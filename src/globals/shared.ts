import type { Field } from 'payload'
import { isStaff, publicAccess, publicRead, totpPublicRead } from '@/access/isAdmin'
import { triggerGlobalUiDeploy } from '@/hooks/uiDeploy'

export const publicGlobalHooks = { afterChange: [triggerGlobalUiDeploy] }

// Website copy: anyone reads it, admins and editors change it.
export const publicGlobalAccess = {
  read: publicAccess(publicRead),
  update: isStaff,
}

export const publicGlobalCustom = totpPublicRead

export const seoFields = (): Field[] => [
  { name: 'seoTitle', type: 'text', required: true },
  { name: 'seoDescription', type: 'textarea', required: true },
]

export const stringList = (name: string, label: string): Field => ({
  name,
  type: 'array',
  label,
  fields: [{ name: 'text', type: 'text', required: true }],
})
