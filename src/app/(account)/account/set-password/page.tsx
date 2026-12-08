import type { Metadata } from 'next'

import { SetPasswordForm } from './SetPasswordForm'

export const metadata: Metadata = { title: 'Set your password · CMS' }

export default function SetPasswordPage() {
  return (
    <div className="card">
      <p className="brand">Portfolio CMS</p>
      <SetPasswordForm />
    </div>
  )
}
