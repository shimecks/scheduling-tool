import Link from 'next/link'
import { REQUIRES, ROLE, STATUS, VISIT_TYPE } from '../lib/labels.ts'
import type { getVisit } from '../lib/queries.ts'
import { formatDate, formatMinutes } from '../lib/time.ts'

type Visit = NonNullable<Awaited<ReturnType<typeof getVisit>>>

export function VisitPanel({ visit, closeTo }: { visit: Visit; closeTo: string }) {
  const when =
    visit.type === 'intake'
      ? `${formatMinutes(visit.start)} exactly`
      : `Arrive ${formatMinutes(visit.start)} to ${formatMinutes(visit.end)}`
  return (
    <aside className="panel" aria-label="Visit details">
      <header>
        <p className="status" data-open={!visit.caregiver || undefined}>{STATUS[visit.status]}</p>
        <Link href={closeTo} scroll={false} className="close" aria-label="Close visit details">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </Link>
      </header>
      <h2>{visit.patient}</h2>
      <p className="muted">{visit.town}, {visit.county} County, {visit.state}</p>

      <dl>
        <div><dt>Visit</dt><dd>{VISIT_TYPE[visit.type]}, {visit.duration} min</dd></div>
        <div><dt>Date</dt><dd>{formatDate(visit.date, { weekday: 'long', month: 'long', day: 'numeric' })}</dd></div>
        <div><dt>Time</dt><dd>{when}</dd></div>
        <div><dt>Requires</dt><dd>{REQUIRES[visit.requires]}</dd></div>
        <div><dt>Patient phone</dt><dd>{visit.patient_phone}</dd></div>
      </dl>

      {visit.caregiver ? (
        <section>
          <h3>Caregiver</h3>
          <p className="person"><strong>{visit.caregiver}</strong><span>{Math.round(visit.miles!)} mi</span></p>
          <p className="muted">{ROLE[visit.caregiver_role!]}, {visit.caregiver_phone}</p>
          <dl>
            {visit.planned !== null && <div><dt>Planned</dt><dd>{formatMinutes(visit.planned)}</dd></div>}
            {visit.arrived !== null && <div><dt>Arrived</dt><dd>{formatMinutes(visit.arrived)}</dd></div>}
            {visit.departed !== null && <div><dt>Left</dt><dd>{formatMinutes(visit.departed)}</dd></div>}
          </dl>
        </section>
      ) : (
        <section>
          <h3>Closest eligible caregivers</h3>
          {visit.options.length ? (
            <ol className="options">
              {visit.options.map((option) => (
                <li key={option.id}>
                  <p className="person"><strong>{option.name}</strong><span>{Math.max(1, Math.round(option.miles))} mi</span></p>
                  <p className="muted">{ROLE[option.role]}, {option.phone}</p>
                  {option.booked > 0 && (
                    <p className="muted">Already has {option.booked} {option.booked === 1 ? 'visit' : 'visits'} that day</p>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted">Nobody qualified is working within 50 miles at this time.</p>
          )}
        </section>
      )}
      <p className="note">Miles from home are estimates for now.</p>
    </aside>
  )
}
