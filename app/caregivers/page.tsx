import type { Metadata } from 'next'
import { Choices, Pager } from '../../components/filters.tsx'
import { ROLE, WEEKDAYS } from '../../lib/labels.ts'
import { href, one, pageNumber, type Search } from '../../lib/params.ts'
import { getCaregivers, getStates, PAGE_SIZE } from '../../lib/queries.ts'
import type { Role } from '../../lib/types.ts'

export const metadata: Metadata = { title: 'Caregivers' }

export default async function CaregiversPage({ searchParams }: { searchParams: Search }) {
  const search = await searchParams
  const states = await getStates()
  const state = states.find((s) => s.state === one(search.state))?.state ?? null
  const role = (Object.keys(ROLE) as Role[]).find((r) => r === one(search.role)) ?? null
  const page = pageNumber(search.page)
  const rows = await getCaregivers({ state, role, page })
  const total = rows[0]?.total ?? 0
  const link = (change: Record<string, string | number | null>) => href('/caregivers', { state, role, ...change })

  return (
    <>
      <div className="summary">
        <h1>{total} {total === 1 ? 'caregiver' : 'caregivers'}</h1>
      </div>
      <div className="toolbar">
        <Choices
          label="State"
          items={[
            { text: 'All states', to: link({ state: null }), on: !state },
            ...states.map((s) => ({ text: s.state, title: s.name, to: link({ state: s.state }), on: s.state === state })),
          ]}
        />
        <Choices
          label="Role"
          items={[
            { text: 'All roles', to: link({ role: null }), on: !role },
            { text: 'Aides', to: link({ role: 'aide' }), on: role === 'aide' },
            { text: 'Practical nurses', to: link({ role: 'lpn' }), on: role === 'lpn' },
            { text: 'Registered nurses', to: link({ role: 'rn' }), on: role === 'rn' },
          ]}
        />
      </div>
      {rows.length ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Caregivers">
          <table>
            <thead>
              <tr><th>Name</th><th>Role</th><th>Home</th><th>Licensed in</th><th>Works</th><th>Phone</th><th className="num">Upcoming visits</th></tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{c.name}</th>
                  <td>{ROLE[c.role]}</td>
                  <td>{c.town}, {c.county}, {c.state}</td>
                  <td>{c.licenses.join(', ')}</td>
                  <td>
                    <span className="week" role="img" aria-label={c.days.map((d) => WEEKDAYS[d - 1]).join(', ')}>
                      {WEEKDAYS.map((name, i) => (
                        <i key={name} data-on={c.days.includes(i + 1) || undefined}>{name.slice(0, i === 1 || i === 3 ? 2 : 1)}</i>
                      ))}
                    </span>
                  </td>
                  <td className="nowrap">{c.phone}</td>
                  <td className="num">{c.upcoming}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No caregivers match. Choose another state or role.</p>
      )}
      <Pager page={page} size={PAGE_SIZE} total={total} to={(p) => link({ page: p })} />
    </>
  )
}
