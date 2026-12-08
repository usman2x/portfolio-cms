import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import './account.css'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'CMS account',
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="account">{children}</main>
      </body>
    </html>
  )
}
