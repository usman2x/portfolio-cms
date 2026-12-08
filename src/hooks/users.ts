import type {
  CollectionBeforeDeleteHook,
  CollectionBeforeLoginHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
} from 'payload'
import { APIError } from 'payload'

export const enforceActiveLogin: CollectionBeforeLoginHook = ({ user }) => {
  const typedUser = user as { isActive?: boolean }

  if (typedUser.isActive === false) {
    throw new Error('This account has been deactivated.')
  }

  return user
}

// Payload's emailed reset link is replaced by the code flow at /account/set-password, capped at
// two codes a day.
export const disableResetLinks: CollectionBeforeOperationHook = ({ operation }) => {
  if (operation === 'forgotPassword' || operation === 'resetPassword') {
    throw new APIError('Password resets use an emailed code at /account/set-password.', 403)
  }
}

// The very first account (Payload's create-first-user) is an active admin. Everyone else arrives
// through POST /api/users/invite.
export const firstUserIsAdmin: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || !data) return data

  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0 ? { ...data, isActive: true, role: 'admin', status: 'active' } : data
}

export const preventDeletingLastAdmin: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!id) return

  const admins = await req.payload.find({
    collection: 'users',
    depth: 0,
    limit: 2,
    where: {
      role: {
        equals: 'admin',
      },
    },
  })

  if (admins.totalDocs <= 1 && admins.docs.some((admin) => String(admin.id) === String(id))) {
    throw new APIError('Cannot delete the last admin user.', 400, undefined, true)
  }
}

// Codes reference the user, so they go before it.
export const deleteAuthCodes: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({ collection: 'auth-codes', overrideAccess: true, req, where: { user: { equals: id } } })
}
