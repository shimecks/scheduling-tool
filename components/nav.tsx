'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  ['/', 'Schedule'],
  ['/caregivers', 'Caregivers'],
  ['/patients', 'Patients'],
]

export function Nav() {
  const path = usePathname()
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.map(([to, label]) => (
        <Link key={to} href={to} aria-current={path === to ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  )
}
