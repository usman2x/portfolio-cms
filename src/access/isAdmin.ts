import type { Access, PayloadRequest } from 'payload'
import { totpAccess } from 'payload-totp'

// Two roles: admins run everything (users, leads, subscribers, sends, private files); editors
// manage the website content only. Deactivated accounts have no rights at all.
export type Role = 'admin' | 'editor'

export const ROLES: Role[] = ['admin', 'editor']

type MinimalReq = {
  req: PayloadRequest
}

const hasRole = (user: unknown, roles: Role[]): boolean => {
  const typed = user as { role?: string; isActive?: boolean } | null | undefined
  return Boolean(typed && roles.includes(typed.role as Role) && typed.isActive !== false)
}

export const isAdminUser = (user: unknown): boolean => hasRole(user, ['admin'])

export const isStaffUser = (user: unknown): boolean => hasRole(user, ['admin', 'editor'])

export const isAdmin = ({ req }: MinimalReq): boolean => isAdminUser(req.user)

export const isStaff = ({ req }: MinimalReq): boolean => isStaffUser(req.user)

export const isStaffOrPublished: Access = ({ req }) => {
  if (isStaff({ req })) {
    return true
  }

  return {
    status: {
      equals: 'published',
    },
  }
}

export const publicRead: Access = () => true

// For admin.hidden: keeps admin-only collections and globals out of an editor's navigation.
// Access rules, not this, are what protect the data.
export const hiddenFromEditors = ({ user }: { user: unknown }): boolean => !isAdminUser(user)

// payload-totp wraps every access function so that only a session that has passed the
// authenticator check gets through. That would shut anonymous visitors (the website build) out
// of public reads, so public collections and globals opt out of the wrapper with `totpPublicRead`
// and wrap their read in `publicAccess` instead: anonymous requests get the public rule, and
// signed-in requests still need the code check.
export const totpPublicRead = { totp: { disableAccessWrapper: { read: true } } }

export const publicAccess =
  (inner: Access): Access =>
  (args) =>
    args.req.user ? totpAccess(inner)(args) : inner(args)

// Custom endpoints are not wrapped by the plugin: these are true only for a signed-in user of
// that role whose session passed the authenticator check.
export const isVerifiedAdmin = async (req: PayloadRequest): Promise<boolean> =>
  (await totpAccess(({ req: { user } }) => isAdminUser(user))({ req } as never)) === true

export const isVerifiedStaff = async (req: PayloadRequest): Promise<boolean> =>
  (await totpAccess(({ req: { user } }) => isStaffUser(user))({ req } as never)) === true
