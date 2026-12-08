'use client'

import { Button, toast, useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'

const field = { display: 'grid', gap: 4, minWidth: 200 } as const

// Above the Users list: the only way to add an account. The invitee gets a code by email, sets
// their own password and must set up an authenticator app at their first sign-in.
export const InviteUser = () => {
  const { user } = useAuth<{ role?: string }>()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  if (user?.role !== 'admin') return null

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    try {
      const response = await fetch('/api/users/invite', {
        body: JSON.stringify(data),
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const body = (await response.json().catch(() => ({}))) as { emailSent?: boolean; message?: string }
      if (!response.ok) {
        toast.error(body.message || 'The invitation could not be sent.')
        return
      }
      if (body.emailSent) toast.success(body.message || 'Invitation sent.')
      else toast.warning(body.message || 'User added, but the email was not sent.')
      form.reset()
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 8, marginBottom: 24, padding: 16 }}
    >
      <h3 style={{ margin: '0 0 4px' }}>Invite a user</h3>
      <p style={{ color: 'var(--theme-elevation-600)', margin: '0 0 12px' }}>
        They receive a code by email (at most two a day), set their own password and set up an authenticator app.
      </p>
      <div style={{ alignItems: 'end', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <label style={field}>
          Email
          <input name="email" required type="email" autoComplete="off" style={{ padding: 8 }} />
        </label>
        <label style={field}>
          Name
          <input name="name" type="text" maxLength={120} style={{ padding: 8 }} />
        </label>
        <label style={field}>
          Role
          <select name="role" defaultValue="editor" style={{ padding: 8 }}>
            <option value="editor">Editor: website content only</option>
            <option value="admin">Admin: content, users, leads and settings</option>
          </select>
        </label>
        <Button buttonStyle="primary" disabled={busy} margin={false} type="submit">
          {busy ? 'Sending…' : 'Send invitation'}
        </Button>
      </div>
    </form>
  )
}
