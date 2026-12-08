'use client'

import { Button, toast, useAuth, useDocumentInfo } from '@payloadcms/ui'
import { useState } from 'react'

// On another user's page, for admins: clears a lost authenticator so the user sets up a new one
// at their next sign-in.
export const ResetAuthenticator = () => {
  const { user } = useAuth<{ id: number | string; role?: string }>()
  const { id } = useDocumentInfo()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  if (user?.role !== 'admin' || !id || String(id) === String(user.id)) return null

  const reset = async () => {
    setBusy(true)
    try {
      const response = await fetch(`/api/users/${id}/reset-totp`, { credentials: 'include', method: 'POST' })
      const body = (await response.json().catch(() => ({}))) as { message?: string }
      if (response.ok) toast.success(body.message || 'Authenticator reset.')
      else toast.error(body.message || 'The authenticator could not be reset.')
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{ fontWeight: 600, margin: '0 0 4px' }}>Authenticator app</p>
      <p style={{ color: 'var(--theme-elevation-600)', margin: '0 0 8px' }}>
        For a lost phone. They set up a new one at their next sign-in.
      </p>
      {confirming ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <Button buttonStyle="error" disabled={busy} margin={false} onClick={reset} size="small">
            Yes, reset
          </Button>
          <Button buttonStyle="secondary" disabled={busy} margin={false} onClick={() => setConfirming(false)} size="small">
            Cancel
          </Button>
        </div>
      ) : (
        <Button buttonStyle="secondary" margin={false} onClick={() => setConfirming(true)} size="small">
          Reset authenticator
        </Button>
      )}
    </div>
  )
}
