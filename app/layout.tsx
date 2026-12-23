import type { Metadata } from 'next'
import { Instrument_Sans } from 'next/font/google'
import Link from 'next/link'
import { connection } from 'next/server'
import type { ReactNode } from 'react'
import { Nav } from '../components/nav.tsx'
import { getClock } from '../lib/queries.ts'
import './globals.css'

const sans = Instrument_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: { default: 'Schedule | Visit Scheduler', template: '%s | Visit Scheduler' },
  description: 'Home care visit scheduling demo. All people shown are made up.',
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection()
  const clock = await getClock()
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link href="/" className="brand">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <rect x="1" y="3" width="13" height="5" rx="2.5" fill="#7c9bd1" />
              <rect x="7" y="9.5" width="16" height="5" rx="2.5" fill="#24468a" />
              <rect x="3" y="16" width="10" height="5" rx="2.5" fill="#9b2743" />
            </svg>
            Visit Scheduler
          </Link>
          <Nav />
          <p className="clock">Demo time <strong>{clock.label} ET</strong></p>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  )
}
