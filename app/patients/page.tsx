import type { Metadata } from 'next'
import { Choices, Pager } from '../../components/filters.tsx'
import { VISIT_TYPE, WEEKDAYS } from '../../lib/labels.ts'
import { href, one, pageNumber, type Search } from '../../lib/params.ts'
import { getPatients, getStates, PAGE_SIZE } from '../../lib/queries.ts'
import { formatDate } from '../../lib/time.ts'

export const metadata: Metadata = { title: 'Patients' }

export default async function PatientsPage({ searchParams }: { searchParams: Search }) {
  const search = await searchParams
  const states = await getStates()
  const state = states.find((s) => s.state === one(search.state))?.state ?? null
  const page = pageNumber(search.page)
  const rows = await getPatients({ state, page })
  const total = rows[0]?.total ?? 0
  const link = (change: Record<string, string | number | null>) => href('/patients', { state, ...change })

  return (
    <>
      <div className="summary">
        <h1>{total} {total === 1 ? 'patient' : 'patients'}</h1>
      </div>
      <div className="toolbar">
        <Choices
          label="State"
          items={[
            { text: 'All states', to: link({ state: null }), on: !state },
            ...states.map((s) => ({ text: s.state, title: s.name, to: link({ state: s.state }), on: s.state === state })),
          ]}
        />
      </div>
      {rows.length ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Patients">
          <table>
            <thead>
              <tr><th>Name</th><th>Home</th><th>Weekly care</th><th>Usual caregiver</th><th>Next visit</th><th>Phone</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td>{p.town}, {p.county}, {p.state}</td>
                  <td>{p.weekly_day ? `${WEEKDAYS[p.weekly_day - 1]}, ${p.care_level === 'nurse' ? 'nurse' : 'aide'}` : 'Set after intake'}</td>
                  <td>{p.regular ?? 'None yet'}</td>
                  <td>
                    {p.next_date ? (
                      <>
                        {VISIT_TYPE[p.next_type!]}, {formatDate(p.next_date, { month: 'short', day: 'numeric' })}
                        {!p.next_covered && <span className="flag">Needs a caregiver</span>}
                      </>
                    ) : 'None scheduled'}
                  </td>
                  <td className="nowrap">{p.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No patients match. Choose another state.</p>
      )}
      <Pager page={page} size={PAGE_SIZE} total={total} to={(p) => link({ page: p })} />
    </>
  )
}
