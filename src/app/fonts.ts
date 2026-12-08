import { IBM_Plex_Mono, Inter, Newsreader } from 'next/font/google'

// The public site's three faces, self-hosted at build time by next/font. Exposed as CSS variables
// under their own names; the admin theme maps Payload's font roles onto them in custom.scss.
const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--site-font-serif',
  display: 'swap',
})

const sans = Inter({
  subsets: ['latin'],
  variable: '--site-font-sans',
  display: 'swap',
})

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--site-font-mono',
  display: 'swap',
})

export const siteFontClasses = `${serif.variable} ${sans.variable} ${mono.variable}`
