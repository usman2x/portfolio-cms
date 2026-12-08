import type { Metadata } from 'next'

import { SetPasswordForm } from './SetPasswordForm'

export const metadata: Metadata = { title: 'Set your password · CMS' }

export default function SetPasswordPage() {
  return (
    <div className="card">
      <p className="brand">Muhammad Usman · CMS</p>
      <SetPasswordForm />
    </div>
  )
}
