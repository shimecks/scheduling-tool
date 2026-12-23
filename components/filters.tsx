import Link from 'next/link'

export function Choices({ label, items }: { label: string; items: { text: string; title?: string; to: string; on: boolean }[] }) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {items.map((item) => (
        <Link key={item.text} href={item.to} title={item.title} aria-current={item.on ? 'true' : undefined} scroll={false}>
          {item.text}
        </Link>
      ))}
    </div>
  )
}

export function Pager({ page, size, total, to }: { page: number; size: number; total: number; to: (page: number) => string }) {
  const last = Math.max(1, Math.ceil(total / size))
  if (last === 1) return null
  return (
    <nav className="pager" aria-label="Pages">
      <span>
        {(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}
      </span>
      {page > 1 && <Link href={to(page - 1)}>Previous</Link>}
      {page < last && <Link href={to(page + 1)}>Next</Link>}
    </nav>
  )
}
