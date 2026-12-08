import type { CollectionConfig } from 'payload'

// One-time email codes for setting a password (invitation) or resetting it. Only the server
// reads and writes these, through the local API with access overridden; nobody gets REST or
// admin access. The code itself is never stored, only an HMAC of it.
export const AuthCodes: CollectionConfig = {
  slug: 'auth-codes',
  access: {
    create: () => false,
    delete: () => false,
    read: () => false,
    update: () => false,
  },
  admin: { hidden: true },
  graphQL: false,
  lockDocuments: false,
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'purpose',
      type: 'select',
      required: true,
      options: [
        { label: 'Invitation', value: 'invite' },
        { label: 'Password reset', value: 'reset' },
      ],
    },
    { name: 'codeHash', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'attempts', type: 'number', defaultValue: 0, required: true },
    { name: 'usedAt', type: 'date' },
  ],
}
