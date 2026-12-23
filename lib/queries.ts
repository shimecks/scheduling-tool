import { sql } from './db.ts'
import { type BookedStop, estimateMiles, firstOpenStart, fitsWithStops, isQualified } from './rules.ts'
import { weekdayOf } from './time.ts'
import type { Point, Requirement, Role, VisitStatus, VisitType } from './types.ts'

export const PAGE_SIZE = 50

export async function getClock() {
  const [row] = await sql<{ today: string; label: string }[]>`
    select to_char(now at time zone 'America/New_York', 'YYYY-MM-DD') as today,
           to_char(now at time zone 'America/New_York', 'FMDy, FMMon FMDD, FMHH12:MI AM') as label
    from demo_clock`
  return row
}

export async function getStates() {
  return sql<{ state: string; name: string }[]>`
    select state, state_name as name from counties group by 1, 2 order by min(position)`
}

export type Day = { date: string; total: number; open: number }

export async function getDays(state: string | null) {
  return sql<Day[]>`
    select to_char(v.visit_date, 'YYYY-MM-DD') as date,
           count(*)::int as total,
           (count(*) filter (where v.caregiver_id is null))::int as open
    from visits v join patients p on p.id = v.patient_id join counties c on c.id = p.county_id
    where v.status <> 'cancelled' and (${state}::text is null or c.state = ${state})
    group by v.visit_date order by v.visit_date`
}

export type BoardVisit = {
  id: number
  county_id: string
  type: VisitType
  requires: Requirement
  status: VisitStatus
  start: number
  end: number
  duration: number
  patient: string
  caregiver: string | null
}
export type BoardCounty = {
  id: string; name: string; state: string; total: number; covered: number; visits: BoardVisit[]
}

export async function getBoard(date: string, state: string | null): Promise<BoardCounty[]> {
  const [counties, visits] = await Promise.all([
    sql<Pick<BoardCounty, 'id' | 'name' | 'state'>[]>`
      select id, name, state from counties
      where ${state}::text is null or state = ${state} order by position`,
    sql<BoardVisit[]>`
      select v.id, p.county_id, v.type, v.requires, v.status, v.duration_min as duration,
             (extract(epoch from (v.window_start at time zone c.tz)::time) / 60)::int as start,
             (extract(epoch from (v.window_end at time zone c.tz)::time) / 60)::int as end,
             p.name as patient, g.name as caregiver
      from visits v
      join patients p on p.id = v.patient_id
      join counties c on c.id = p.county_id
      left join caregivers g on g.id = v.caregiver_id
      where v.visit_date = ${date} and v.status <> 'cancelled'
      order by v.window_start, v.id`,
  ])
  const byCounty = Map.groupBy(visits, (v) => v.county_id)
  return counties.map((county) => {
    const own = byCounty.get(county.id) ?? []
    return { ...county, visits: own, total: own.length, covered: own.filter((v) => v.caregiver).length }
  })
}

type Option = { id: number; name: string; role: Role; phone: string; town: string; miles: number; booked: number }

export async function getVisit(id: number) {
  const [visit] = await sql<
    (Point & {
      id: number; type: VisitType; requires: Requirement; status: VisitStatus; date: string; state: string
      start: number; end: number; duration: number; planned: number | null
      arrived: number | null; departed: number | null
      patient: string; patient_phone: string; town: string; county: string
      caregiver_id: number | null; caregiver: string | null; caregiver_phone: string | null
      caregiver_role: Role | null; caregiver_lat: number | null; caregiver_lng: number | null
    })[]
  >`
    select v.id, v.type, v.requires, v.status, v.duration_min as duration, c.state, c.name as county,
           to_char(v.visit_date, 'YYYY-MM-DD') as date,
           (extract(epoch from (v.window_start at time zone c.tz)::time) / 60)::int as start,
           (extract(epoch from (v.window_end at time zone c.tz)::time) / 60)::int as end,
           (extract(epoch from (v.planned_start at time zone c.tz)::time) / 60)::int as planned,
           (extract(epoch from (v.arrived_at at time zone c.tz)::time) / 60)::int as arrived,
           (extract(epoch from (v.departed_at at time zone c.tz)::time) / 60)::int as departed,
           p.name as patient, p.phone as patient_phone, p.town, p.lat, p.lng,
           g.id as caregiver_id, g.name as caregiver, g.phone as caregiver_phone, g.role as caregiver_role,
           g.lat as caregiver_lat, g.lng as caregiver_lng
    from visits v
    join patients p on p.id = v.patient_id
    join counties c on c.id = p.county_id
    left join caregivers g on g.id = v.caregiver_id
    where v.id = ${id}`
  if (!visit) return null

  const miles =
    visit.caregiver_lat === null
      ? null
      : estimateMiles({ lat: visit.caregiver_lat, lng: visit.caregiver_lng! }, visit)
  return { ...visit, miles, options: visit.caregiver_id ? [] : await getOptions(visit) }
}

/** The closest caregivers who are qualified, licensed, free at that time and within the travel limits. */
async function getOptions(
  visit: Point & { date: string; state: string; requires: Requirement; start: number; end: number; duration: number },
): Promise<Option[]> {
  const rows = await sql<(Point & Omit<Option, 'miles' | 'booked'> & { shift_end: number; stops: BookedStop[] })[]>`
    select g.id, g.name, g.role, g.phone, g.town, g.lat, g.lng, a.end_min as shift_end,
           coalesce((
             select json_agg(json_build_object(
               'lat', p.lat, 'lng', p.lng, 'start', s.start, 'end', s.start + v.duration_min))
             from visits v
             join patients p on p.id = v.patient_id
             join counties c on c.id = p.county_id
             cross join lateral (
               select (extract(epoch from (v.planned_start at time zone c.tz)::time) / 60)::int as start
             ) s
             where v.caregiver_id = g.id and v.visit_date = ${visit.date} and v.status <> 'cancelled'
           ), '[]') as stops
    from caregivers g
    join licenses l on l.caregiver_id = g.id and l.state = ${visit.state}
    join availability a on a.caregiver_id = g.id and a.weekday = ${weekdayOf(visit.date)}
    where a.start_min <= ${visit.start} and a.end_min >= ${visit.start + visit.duration}`
  return rows
    .map(({ stops, ...g }) => ({ ...g, stops, booked: stops.length, miles: estimateMiles(g, visit) }))
    .filter(
      (g) =>
        isQualified(g.role, visit.requires) &&
        fitsWithStops(g, visit, g.stops) &&
        firstOpenStart(visit, g.stops, g.shift_end) !== null,
    )
    .sort((a, b) => a.miles - b.miles)
    .slice(0, 6)
    .map(({ id, name, role, phone, town, miles, booked }) => ({ id, name, role, phone, town, miles, booked }))
}

export type CaregiverRow = {
  id: number; name: string; role: Role; phone: string; town: string; county: string; state: string
  licenses: string[]; days: number[]; upcoming: number; total: number
}

export async function getCaregivers(filter: { state: string | null; role: Role | null; page: number }) {
  return sql<CaregiverRow[]>`
    select g.id, g.name, g.role, g.phone, g.town, c.name as county, c.state,
           (select array_agg(l.state order by l.state) from licenses l where l.caregiver_id = g.id) as licenses,
           (select array_agg(a.weekday order by a.weekday) from availability a where a.caregiver_id = g.id) as days,
           (select count(*)::int from visits v where v.caregiver_id = g.id and v.status = 'filled') as upcoming,
           (count(*) over ())::int as total
    from caregivers g join counties c on c.id = g.county_id
    where (${filter.state}::text is null or c.state = ${filter.state})
      and (${filter.role}::text is null or g.role = ${filter.role})
    order by g.name, g.id limit ${PAGE_SIZE} offset ${(filter.page - 1) * PAGE_SIZE}`
}

export type PatientRow = {
  id: number; name: string; phone: string; town: string; county: string; state: string
  care_level: 'aide' | 'nurse'; weekly_day: number | null; regular: string | null
  next_date: string | null; next_type: VisitType | null; next_covered: boolean | null; total: number
}

export async function getPatients(filter: { state: string | null; page: number }) {
  return sql<PatientRow[]>`
    select p.id, p.name, p.phone, p.town, c.name as county, c.state, p.care_level, p.weekly_day,
           g.name as regular, n.date as next_date, n.type as next_type, n.covered as next_covered,
           (count(*) over ())::int as total
    from patients p
    join counties c on c.id = p.county_id
    left join caregivers g on g.id = p.regular_caregiver_id
    left join lateral (
      select to_char(v.visit_date, 'YYYY-MM-DD') as date, v.type, v.caregiver_id is not null as covered
      from visits v where v.patient_id = p.id and v.status in ('open', 'offered', 'needs_manager', 'filled')
      order by v.window_start limit 1
    ) n on true
    where ${filter.state}::text is null or c.state = ${filter.state}
    order by p.name, p.id limit ${PAGE_SIZE} offset ${(filter.page - 1) * PAGE_SIZE}`
}
