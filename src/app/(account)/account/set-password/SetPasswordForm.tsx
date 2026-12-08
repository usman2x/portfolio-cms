'use client'

import { type FormEvent, useRef, useState } from 'react'

type Status = { kind: 'error' | 'info' | 'ok'; text: string } | null

// Step 1 emails a code (at most two a day per account); step 2 uses it to set a password. Used
// both by invited users and after a lost password.
export function SetPasswordForm() {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)

  const post = async (path: string, body: Record<string, string>) => {
    const response = await fetch(`/api/users/${path}`, {
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    })
    const data = (await response.json().catch(() => ({}))) as { message?: string }
    return { message: data.message || 'Something went wrong. Please try again.', ok: response.ok }
  }

  const show = (next: Status) => {
    setStatus(next)
    requestAnimationFrame(() => statusRef.current?.focus())
  }

  const requestCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    try {
      const result = await post('code', { email })
      show({ kind: result.ok ? 'info' : 'error', text: result.message })
      if (result.ok) setStep('code')
    } finally {
      setBusy(false)
    }
  }

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    if (password !== String(form.get('confirm') || '')) {
      show({ kind: 'error', text: 'The two passwords do not match.' })
      return
    }
    setBusy(true)
    try {
      const result = await post('code/confirm', { code: String(form.get('code') || ''), email, password })
      show({ kind: result.ok ? 'ok' : 'error', text: result.message })
      if (result.ok) setStep('done')
    } finally {
      setBusy(false)
    }
  }

  const statusLine = status && (
    <p
      ref={statusRef}
      tabIndex={-1}
      role={status.kind === 'error' ? 'alert' : 'status'}
      className={`status ${status.kind === 'info' ? '' : status.kind}`}
    >
      {status.text}
    </p>
  )

  if (step === 'done') {
    return (
      <>
        <h1>Password set</h1>
        {statusLine}
        <p className="footer">
          <a href="/admin/login">Go to sign in</a>
        </p>
      </>
    )
  }

  if (step === 'code') {
    return (
      <>
        <h1>Enter your code</h1>
        <p className="lead">We sent a 6-digit code to {email}. It expires in 10 minutes.</p>
        <form key="code" onSubmit={confirm}>
          {statusLine}
          <label>
            Code
            <input name="code" className="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required />
          </label>
          <label>
            New password <span className="hint">At least 12 characters.</span>
            <input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
          </label>
          <label>
            Repeat the password
            <input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
          </label>
          <button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Set password'}
          </button>
          <button
            type="button"
            className="link"
            onClick={() => {
              setStep('email')
              setStatus(null)
            }}
          >
            Use a different email or request a new code
          </button>
        </form>
      </>
    )
  }

  return (
    <>
      <h1>Set your password</h1>
      <p className="lead">For new invitations and forgotten passwords. We email you a 6-digit code; each account can receive two a day.</p>
      <form key="email" onSubmit={requestCode}>
        {statusLine}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value.trim())} />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Email me a code'}
        </button>
      </form>
      <p className="footer">
        <a href="/admin/login">Back to sign in</a>
      </p>
    </>
  )
}
