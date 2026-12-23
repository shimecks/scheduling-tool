import Link from 'next/link'
import { Board } from '../components/board.tsx'
import { Choices } from '../components/filters.tsx'
import { VisitPanel } from '../components/visit-panel.tsx'
import { href, one, type Search } from '../lib/params.ts'
import { getBoard, getClock, getDays, getStates, getVisit } from '../lib/queries.ts'
import { formatDate } from '../lib/time.ts'

export default async function SchedulePage({ searchParams }: { searchParams: Search }) {
  const search = await searchParams
  const [clock, states] = await Promise.all([getClock(), getStates()])
  const state = states.find((s) => s.state === one(search.state)) ?? null
  const days = await getDays(state?.state ?? null)

  // Managers plan the next day, so open on tomorrow.
  const day =
    days.find((d) => d.date === one(search.date)) ?? days.find((d) => d.date > clock.today) ?? days.at(-1)
  if (!day) return <p className="empty">There are no visits for this state. Choose another state.</p>

  const visitId = Number(one(search.visit))
  const [counties, found] = await Promise.all([
    getBoard(day.date, state?.state ?? null),
    Number.isInteger(visitId) && visitId > 0 && visitId < 1e9 ? getVisit(visitId) : null,
  ])
  const visit = found?.date === day.date ? found : null
  const openOnly = one(search.show) === 'open'
  const shown = openOnly
    ? counties
        .map((c) => ({ ...c, visits: c.visits.filter((v) => !v.caregiver) }))
        .filter((c) => c.visits.length)
    : counties

  const link = (change: Record<string, string | number | null>) =>
    href('/', { date: day.date, state: state?.state, show: openOnly ? 'open' : null, visit: visit?.id, ...change })

  return (
    <>
      <div className="summary">
        <p className="day-name">
          {formatDate(day.date, { weekday: 'long', month: 'long', day: 'numeric' })}
          {state && ` in ${state.name}`}
        </p>
        <h1>
          {day.open
            ? `${day.open} of ${day.total} visits still ${day.open === 1 ? 'needs' : 'need'} a caregiver`
            : `All ${day.total} visits are covered`}
        </h1>
        <nav className="days" aria-label="Choose a day">
          {days.map((d) => {
            const covered = Math.round(((d.total - d.open) / d.total) * 100)
            return (
              <Link
                key={d.date}
                href={link({ date: d.date, visit: null })}
                scroll={false}
                aria-current={d.date === day.date ? 'date' : undefined}
              >
                <span>{d.date === clock.today ? 'Today' : formatDate(d.date, { weekday: 'short' })}</span>
                <strong>{formatDate(d.date, { month: 'short', day: 'numeric' })}</strong>
                <span className="meter" aria-hidden="true"><i style={{ width: `${covered}%` }} /></span>
                <small>{d.open ? `${d.open} open` : 'Covered'}</small>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="toolbar">
        <Choices
          label="State"
          items={[
            { text: 'All states', to: link({ state: null, visit: null }), on: !state },
            ...states.map((s) => ({
              text: s.state, title: s.name, to: link({ state: s.state, visit: null }), on: s === state,
            })),
          ]}
        />
        <Choices
          label="Visits shown"
          items={[
            { text: 'All visits', to: link({ show: null }), on: !openOnly },
            { text: 'Open only', to: link({ show: 'open' }), on: openOnly },
          ]}
        />
      </div>

      <div className="workspace" data-panel={visit ? true : undefined}>
        <div>
          {shown.length ? (
            <Board counties={shown} selected={visit?.id ?? null} linkTo={(id) => link({ visit: id })} />
          ) : (
            <p className="empty">Every visit is covered. Choose another day or show all visits.</p>
          )}
          <ul className="legend">
            <li><i data-tone="open" />Needs a caregiver</li>
            <li><i data-tone="covered" />Covered</li>
            <li><i data-tone="active" />In progress</li>
            <li><i data-tone="done" />Visit finished</li>
            <li><i data-exact />Exact start time</li>
            <li>Times are local to each patient. Longer bars show the arrival window.</li>
          </ul>
        </div>
        {visit && <VisitPanel visit={visit} closeTo={link({ visit: null })} />}
      </div>
    </>
  )
}
