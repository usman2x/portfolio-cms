import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { siteFontClasses } from '../fonts'
import './account.css'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'CMS account',
  icons: { icon: '/favicon.svg' },
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={siteFontClasses}>
      <body>
        <main className="account">{children}</main>
      </body>
    </html>
  )
}
