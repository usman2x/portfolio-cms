import type { Access, CollectionConfig, FieldAccess } from 'payload'

import { isAdmin, isAdminUser, isStaff } from '@/access/isAdmin'
import { userEndpoints } from '@/endpoints/users'
import {
  deleteAuthCodes,
  disableResetLinks,
  enforceActiveLogin,
  firstUserIsAdmin,
  preventDeletingLastAdmin,
} from '@/hooks/users'
import { preventDeletingAuthorInUse } from '@/hooks/posts'

// Admins edit anyone; everyone else edits only their own account (name and password).
const adminOrSelf: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  return req.user ? { id: { equals: req.user.id } } : false
}

// Admins change other people's role and activation, never their own, so the last admin can't
// lock everyone out by accident.
const adminOnOthers: FieldAccess = ({ id, req }) => isAdminUser(req.user) && String(id) !== String(req.user?.id)

// Sign-in is password plus an authenticator app (payload-totp, forced setup). Accounts are
// invite-only, and email codes are used only to set a password.
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'status', 'isActive'],
    components: {
      beforeListTable: ['/components/InviteUser#InviteUser'],
    },
  },
  auth: {
    cookies: {
      sameSite: 'Lax',
      secure: (process.env.NEXT_PUBLIC_SERVER_URL || '').startsWith('https://'),
    },
    lockTime: 15 * 60 * 1000,
    maxLoginAttempts: 5,
  },
  access: {
    admin: isStaff,
    // New users only arrive through POST /api/users/invite (and Payload's create-first-user).
    create: () => false,
    delete: ({ id, req }) => isAdmin({ req }) && String(id) !== String(req.user?.id),
    // Staff see the team (post authors); the TOTP secret is never readable.
    read: isStaff,
    unlock: isAdmin,
    update: adminOrSelf,
  },
  endpoints: userEndpoints,
  hooks: {
    beforeOperation: [disableResetLinks],
    beforeValidate: [firstUserIsAdmin],
    beforeDelete: [preventDeletingLastAdmin, preventDeletingAuthorInUse, deleteAuthCodes],
    beforeLogin: [enforceActiveLogin],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Admin: content, users, leads and settings', value: 'admin' },
        { label: 'Editor: website content only', value: 'editor' },
      ],
      access: { update: adminOnOthers },
      admin: { position: 'sidebar' },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      required: true,
      access: { update: adminOnOthers },
      admin: { position: 'sidebar', description: 'Deactivated accounts cannot sign in.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Invited: has not set a password yet', value: 'invited' },
        { label: 'Active', value: 'active' },
      ],
      access: { update: () => false },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'resetAuthenticator',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/ResetAuthenticator#ResetAuthenticator' },
      },
    },
  ],
}
