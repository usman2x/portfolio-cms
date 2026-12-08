import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

import type { Payload } from 'payload'

import { renderEmail, sendEmail } from '@/lib/email'
import { cmsUrl } from '@/lib/publicForm'

// Email codes are only for setting a password: when invited, or after losing it. Signing in
// always needs the password and the authenticator app; there is no email sign-in fallback.
export const CODE_TTL_MINUTES = 10
export const MAX_CODES_PER_DAY = 2
export const MAX_ATTEMPTS_PER_CODE = 5
export const MIN_PASSWORD_LENGTH = 12
export const MAX_PASSWORD_LENGTH = 128

export type CodePurpose = 'invite' | 'reset'

const DAY_MS = 24 * 60 * 60 * 1000

export const normalizeEmail = (value: unknown): string => (typeof value === 'string' ? value.trim().toLowerCase() : '')

const hashCode = (secret: string, userId: number | string, code: string) =>
  createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex')

const sameHash = (a: string, b: string) => {
  const left = Buffer.from(a, 'hex')
  const right = Buffer.from(b, 'hex')
  return left.length === right.length && timingSafeEqual(left, right)
}

export const setPasswordUrl = (): string => cmsUrl('/account/set-password')

export const findUserByEmail = async (payload: Payload, email: string) =>
  email
    ? (
        await payload.find({
          collection: 'users',
          depth: 0,
          limit: 1,
          overrideAccess: true,
          where: { email: { equals: email } },
        })
      ).docs[0]
    : undefined

const codeEmail = (code: string, purpose: CodePurpose) => {
  const invite = purpose === 'invite'
  const { html, text } = renderEmail([
    { kind: 'heading', text: invite ? 'You have been invited to the CMS' : 'Reset your CMS password' },
    {
      kind: 'paragraph',
      text: invite ? 'Use this code to set your password:' : 'Use this code to set a new password:',
    },
    { kind: 'heading', text: code },
    { kind: 'button', label: 'Set your password', href: setPasswordUrl() },
    {
      kind: 'paragraph',
      text: `The code expires in ${CODE_TTL_MINUTES} minutes. ${
        invite
          ? 'After setting your password you will set up an authenticator app, which you need every time you sign in.'
          : 'Your authenticator app stays as it is.'
      }`,
    },
    { kind: 'small', text: 'If you did not expect this email, you can ignore it. Nobody can sign in with this code alone.' },
  ])
  return { html, subject: invite ? 'Your CMS invitation code' : 'Your CMS password reset code', text }
}

export type IssueResult = 'sent' | 'capped' | 'failed'

// Creates a code and emails it, unless the account already had MAX_CODES_PER_DAY codes in the
// last 24 hours. Earlier unused codes stop working, so only the newest email is valid.
export const issueCode = async (
  payload: Payload,
  user: { email: string; id: number | string },
  purpose: CodePurpose,
): Promise<IssueResult> => {
  const recent = await payload.count({
    collection: 'auth-codes',
    overrideAccess: true,
    where: {
      and: [
        { user: { equals: user.id } },
        { createdAt: { greater_than: new Date(Date.now() - DAY_MS).toISOString() } },
      ],
    },
  })
  if (recent.totalDocs >= MAX_CODES_PER_DAY) return 'capped'

  await retireCodes(payload, user.id)

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  await payload.create({
    collection: 'auth-codes',
    data: {
      attempts: 0,
      codeHash: hashCode(payload.secret, user.id, code),
      expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
      purpose,
      user: user.id as string,
    },
    overrideAccess: true,
  })

  const sent = await sendEmail(payload, { to: user.email, ...codeEmail(code, purpose) }, `${purpose} code`)
  return sent ? 'sent' : 'failed'
}

const retireCodes = (payload: Payload, userId: number | string) =>
  payload.update({
    collection: 'auth-codes',
    data: { usedAt: new Date().toISOString() },
    overrideAccess: true,
    where: { and: [{ user: { equals: userId } }, { usedAt: { exists: false } }] },
  })

export type ConsumeResult = { ok: true; purpose: CodePurpose } | { ok: false }

// Checks a code against the user's newest unused, unexpired code. The attempt is counted before
// the comparison, so parallel guesses stay within MAX_ATTEMPTS_PER_CODE. A correct code retires
// every open code of the user.
export const consumeCode = async (payload: Payload, userId: number | string, code: string): Promise<ConsumeResult> => {
  if (!/^\d{6}$/.test(code)) return { ok: false }

  const { docs } = await payload.find({
    collection: 'auth-codes',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    sort: '-createdAt',
    where: {
      and: [
        { user: { equals: userId } },
        { usedAt: { exists: false } },
        { expiresAt: { greater_than: new Date().toISOString() } },
      ],
    },
  })
  const stored = docs[0]
  if (!stored || (stored.attempts ?? 0) >= MAX_ATTEMPTS_PER_CODE) return { ok: false }

  await payload.update({
    id: stored.id,
    collection: 'auth-codes',
    data: { attempts: (stored.attempts ?? 0) + 1 },
    overrideAccess: true,
  })

  if (!sameHash(stored.codeHash, hashCode(payload.secret, userId, code))) return { ok: false }

  await retireCodes(payload, userId)
  return { ok: true, purpose: stored.purpose }
}

export const validatePassword = (password: unknown): string | null => {
  if (typeof password !== 'string') return 'Enter a password.'
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.length > MAX_PASSWORD_LENGTH) return `Use at most ${MAX_PASSWORD_LENGTH} characters.`
  return null
}
