import Link from 'next/link'
import { NEEDS, STATUS, VISIT_TYPE } from '../lib/labels.ts'
import type { BoardCounty, BoardVisit } from '../lib/queries.ts'
import { formatMinutes } from '../lib/time.ts'

const OPENS = 8 * 60
const CLOSES = 18 * 60
const HOURS = Array.from({ length: 10 }, (_, i) => 8 + i)

const percent = (minutes: number) => `${((minutes - OPENS) / (CLOSES - OPENS)) * 100}%`

/** An exact-time visit is drawn at its length; a flexible one across its arrival window. */
function spanOf(visit: BoardVisit) {
  return [visit.start, visit.type === 'intake' ? visit.start + visit.duration : visit.end]
}

/** Stacks overlapping visits into as few lanes as possible. */
function toLanes(visits: BoardVisit[]) {
  const lanes: BoardVisit[][] = []
  for (const visit of visits) {
    const lane = lanes.find((l) => spanOf(l.at(-1)!)[1] <= visit.start)
    if (lane) lane.push(visit)
    else lanes.push([visit])
  }
  return lanes
}

function tone(visit: BoardVisit) {
  if (!visit.caregiver) return 'open'
  if (visit.status === 'arrived') return 'active'
  if (visit.status === 'pending' || visit.status === 'completed') return 'done'
  return 'covered'
}

export function Board({ counties, selected, linkTo }: {
  counties: BoardCounty[]
  selected: number | null
  linkTo: (visit: number) => string
}) {
  return (
    <div className="board" tabIndex={0} role="region" aria-label="Visits by county and time">
      <div className="board-inner">
        <div className="board-head" aria-hidden="true">
          <span>County</span>
          <div className="hours">
            {HOURS.map((hour) => (
              <span key={hour} style={{ left: percent(hour * 60) }}>{formatMinutes(hour * 60)}</span>
            ))}
          </div>
        </div>
        {counties.map((county, i) => {
          const newState = county.state !== counties[i - 1]?.state
          return (
            <section key={county.id} className="county" data-new-state={newState || undefined}>
              <h2>
                <span>{county.name}, {county.state}</span>
                <small data-short={county.covered < county.total || undefined}>
                  {county.total ? `${county.covered} of ${county.total} covered` : 'No visits'}
                </small>
              </h2>
              <div className="lanes">
                {toLanes(county.visits).map((lane, n) => (
                  <div className="lane" key={n}>
                    {lane.map((visit) => {
                      const [from, to] = spanOf(visit)
                      return (
                        <Link
                          key={visit.id}
                          href={linkTo(visit.id)}
                          scroll={false}
                          className="visit"
                          data-tone={tone(visit)}
                          data-exact={visit.type === 'intake' || undefined}
                          aria-current={visit.id === selected ? 'true' : undefined}
                          aria-label={`${VISIT_TYPE[visit.type]} for ${visit.patient}, ${formatMinutes(visit.start)}. ${STATUS[visit.status]}${visit.caregiver ? `, ${visit.caregiver}` : ''}`}
                          style={{ left: percent(from), width: `calc(${((to - from) / (CLOSES - OPENS)) * 100}% - 3px)` }}
                        >
                          {visit.caregiver ?? NEEDS[visit.requires]}
                        </Link>
                      )
                    })}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
