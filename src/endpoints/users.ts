import { randomBytes } from 'node:crypto'

import { after } from 'next/server'
import type { Endpoint, PayloadRequest } from 'payload'

import { isVerifiedAdmin, ROLES, type Role } from '@/access/isAdmin'
import { consumeCode, findUserByEmail, issueCode, normalizeEmail, validatePassword } from '@/lib/authCodes'

const readJSON = async (req: PayloadRequest): Promise<Record<string, unknown>> => {
  try {
    const data = req.json ? await req.json() : {}
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status })

// Runs a task after the response is sent (Next's after()), or straight away outside a request.
const inBackground = (task: () => Promise<unknown>) => {
  try {
    after(task)
  } catch {
    void task()
  }
}

// POST /api/users/invite { email, name?, role? }: an admin adds a user. The account gets a
// random password nobody knows; the emailed code lets them set their own, then they must enroll
// an authenticator app at their first sign-in.
const invite: Endpoint = {
  method: 'post',
  path: '/invite',
  handler: async (req) => {
    if (!(await isVerifiedAdmin(req))) return json({ message: 'Only admins can invite users.' }, 403)

    const body = await readJSON(req)
    const email = normalizeEmail(body.email)
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const role: Role = ROLES.includes(body.role as Role) ? (body.role as Role) : 'editor'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ message: 'Enter a valid email address.' }, 400)

    if (await findUserByEmail(req.payload, email)) {
      return json({ message: 'A user with this email already exists.' }, 409)
    }

    const user = await req.payload.create({
      collection: 'users',
      data: {
        email,
        isActive: true,
        name: name || email.split('@')[0],
        password: randomBytes(32).toString('base64url'),
        role,
        status: 'invited',
      },
      overrideAccess: true,
    })

    const result = await issueCode(req.payload, { email, id: user.id }, 'invite')
    return json({
      emailSent: result === 'sent',
      message:
        result === 'sent'
          ? `Invitation sent to ${email}.`
          : `${email} was added, but the invitation email could not be sent. They can request a code on the set-password page.`,
      ok: true,
    })
  },
}

const GENERIC = 'If an account exists for that email, a code is on its way. Codes are limited to two a day.'

// POST /api/users/code { email }: emails a code for setting a password. The reply is the same
// whether or not the account exists, and the email is sent in the background so the response
// time doesn't reveal it either. Deactivated accounts get nothing.
const requestCode: Endpoint = {
  method: 'post',
  path: '/code',
  handler: async (req) => {
    const email = normalizeEmail((await readJSON(req)).email)
    const user = await findUserByEmail(req.payload, email)

    if (user && user.isActive !== false) {
      const purpose = user.status === 'invited' ? 'invite' : 'reset'
      inBackground(() =>
        issueCode(req.payload, { email: user.email, id: user.id }, purpose).catch((error: unknown) =>
          req.payload.logger.error({ err: error, msg: 'Could not issue a password code.' }),
        ),
      )
    }

    return json({ message: GENERIC, ok: true })
  },
}

// POST /api/users/code/confirm { email, code, password }: sets the password. The authenticator
// app stays as it was; losing it needs an admin.
const confirmCode: Endpoint = {
  method: 'post',
  path: '/code/confirm',
  handler: async (req) => {
    const body = await readJSON(req)
    const passwordError = validatePassword(body.password)
    if (passwordError) return json({ message: passwordError }, 400)

    const invalid = json({ message: 'That code is not valid or has expired. Request a new one.' }, 400)
    const user = await findUserByEmail(req.payload, normalizeEmail(body.email))
    if (!user || user.isActive === false) return invalid

    const result = await consumeCode(req.payload, user.id, String(body.code ?? '').trim())
    if (!result.ok) return invalid

    await req.payload.update({
      id: user.id,
      collection: 'users',
      data: { loginAttempts: 0, lockUntil: null, password: String(body.password), status: 'active' },
      overrideAccess: true,
    })

    return json({ message: 'Your password is set. Sign in, then set up your authenticator app if asked.', ok: true })
  },
}

// POST /api/users/:id/reset-totp: an admin clears another user's authenticator, for a lost
// phone. The user enrolls again at their next sign-in.
const resetTotp: Endpoint = {
  method: 'post',
  path: '/:id/reset-totp',
  handler: async (req) => {
    if (!(await isVerifiedAdmin(req))) return json({ message: 'Only admins can reset an authenticator.' }, 403)

    const id = req.routeParams?.id
    if (!id || String(id) === String(req.user?.id)) {
      return json({ message: 'You cannot reset your own authenticator.' }, 400)
    }

    await req.payload.update({ id: id as string, collection: 'users', data: { totpSecret: null }, overrideAccess: true })
    return json({ message: 'Authenticator reset. They will set up a new one at their next sign-in.', ok: true })
  },
}

export const userEndpoints: Endpoint[] = [invite, requestCode, confirmCode, resetTotp]
