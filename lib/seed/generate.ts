import { estimateDriveMinutes, estimateMiles, isQualified, MAX_BETWEEN_MILES, MAX_HOME_MILES } from '../rules.ts'
import { addDays, localToInstant, weekdayOf } from '../time.ts'
import type { Requirement, Role, VisitStatus, VisitType } from '../types.ts'
import { COUNTIES, type SeedCounty } from './counties.ts'
import { FIRST_NAMES, LAST_NAMES } from './names.ts'

/** Wednesday, January 13, 2027 at 1 PM Eastern. */
export const DEMO_NOW = new Date('2027-01-13T18:00:00Z')

const FIRST_DAY = '2027-01-11'

/** Share of visits that already have a caregiver when the demo opens. */
const DAYS: { date: string; filled: number }[] = [
  { date: '2027-01-11', filled: 1 },
  { date: '2027-01-12', filled: 1 },
  { date: '2027-01-13', filled: 1 },
  { date: '2027-01-14', filled: 0.82 },
  { date: '2027-01-15', filled: 0.64 },
  { date: '2027-01-18', filled: 0.41 },
  { date: '2027-01-19', filled: 0.22 },
  { date: '2027-01-20', filled: 0.08 },
]

const DURATION: Record<VisitType, number> = { intake: 90, followup: 60, weekly: 45 }
const STAFF_PER_COUNTY: [Role, number][] = [['rn', 7], ['lpn', 5], ['aide', 13]]
const WEEKLY_PATIENTS_PER_COUNTY = 20
const PENDING_MS = 36 * 3_600_000

type Person = {
  id: number; name: string; phone: string; county_id: string; town: string; lat: number; lng: number
}
export type SeedCaregiver = Person & { role: Role }
export type SeedPatient = Person & {
  care_level: 'aide' | 'nurse'
  start_of_care: string
  weekly_day: number | null
  regular_caregiver_id: number | null
}
export type SeedVisit = {
  id: number; patient_id: number; type: VisitType; requires: Requirement; visit_date: string
  window_start: Date; window_end: Date; duration_min: number; status: VisitStatus
  caregiver_id: number | null; planned_start: Date | null; arrived_at: Date | null; departed_at: Date | null
}
type Hours = { caregiver_id: number; weekday: number; start_min: number; end_min: number }

/** Small repeatable random generator, so every reset gives the same data. */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generate() {
  const random = createRandom(2027)
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const pick = <T>(items: T[]) => items[int(0, items.length - 1)]
  const shuffle = <T>(items: T[]) => {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }

  const names = shuffle(FIRST_NAMES.flatMap((first) => LAST_NAMES.map((last) => `${first} ${last}`)))
  const phonesUsed = new Map<string, number>()

  function person(id: number, county: SeedCounty): Person {
    const [town, lat, lng] = pick(county.towns)
    // 555-0100 to 555-0199 are reserved for fiction.
    const line = phonesUsed.get(county.id) ?? 0
    phonesUsed.set(county.id, line + 1)
    if (line > 99) throw new Error(`Out of fictional phone numbers in ${county.name}`)
    return {
      id,
      name: names.pop()!,
      phone: `(${county.areaCode}) 555-01${String(line).padStart(2, '0')}`,
      county_id: county.id,
      town,
      lat: Number((lat + (random() - 0.5) * 0.024).toFixed(5)),
      lng: Number((lng + (random() - 0.5) * 0.024).toFixed(5)),
    }
  }

  const caregivers: SeedCaregiver[] = []
  const licenses: { caregiver_id: number; state: string }[] = []
  const availability: Hours[] = []
  const nearby: Record<string, string> = { NY: 'NJ', NJ: 'NY' }

  for (const county of COUNTIES) {
    for (const [role, count] of STAFF_PER_COUNTY) {
      for (let i = 0; i < count; i++) {
        const caregiver = { ...person(caregivers.length + 1, county), role }
        caregivers.push(caregiver)
        licenses.push({ caregiver_id: caregiver.id, state: county.state })
        if (nearby[county.state] && random() < 0.2) {
          licenses.push({ caregiver_id: caregiver.id, state: nearby[county.state] })
        }
        const fullTime = random() < 0.35
        const days = fullTime ? [1, 2, 3, 4, 5] : shuffle([1, 2, 3, 4, 5]).slice(0, int(2, 4)).sort()
        const [start_min, end_min] = fullTime ? [480, 1110] : pick([[480, 840], [720, 1110], [480, 1110]])
        for (const weekday of days) availability.push({ caregiver_id: caregiver.id, weekday, start_min, end_min })
      }
    }
  }

  const licensed = new Set(licenses.map((l) => `${l.caregiver_id}:${l.state}`))
  const hours = new Map(availability.map((a) => [`${a.caregiver_id}:${a.weekday}`, a]))
  const countyById = new Map(COUNTIES.map((c) => [c.id, c]))

  function eligible(patient: Person, requires: Requirement, weekday: number, startMin: number, endMin: number) {
    const state = countyById.get(patient.county_id)!.state
    return caregivers
      .filter((c) => {
        const h = hours.get(`${c.id}:${weekday}`)
        return (
          h && h.start_min <= startMin && h.end_min >= endMin &&
          isQualified(c.role, requires) && licensed.has(`${c.id}:${state}`)
        )
      })
      .map((c) => ({ caregiver: c, miles: estimateMiles(c, patient) }))
      .filter((c) => c.miles <= MAX_HOME_MILES)
      .sort((a, b) => a.miles - b.miles)
  }

  const patients: SeedPatient[] = []
  const windowStart = new Map<number, number>()

  for (const county of COUNTIES) {
    for (let i = 0; i < WEEKLY_PATIENTS_PER_COUNTY; i++) {
      const base = person(patients.length + 1, county)
      const care_level = random() < 0.65 ? 'aide' : 'nurse'
      const weekly_day = (i % 5) + 1
      const start = int(8, 16) * 60
      windowStart.set(base.id, start)
      const closest = eligible(base, care_level, weekly_day, start, start + 120).slice(0, 3)
      patients.push({
        ...base,
        care_level,
        weekly_day,
        // 1 to 50 days into a 60-day cycle, so no follow-up falls in the demo dates.
        start_of_care: addDays(FIRST_DAY, -int(1, 50) - 60 * int(0, 5)),
        regular_caregiver_id: closest.length ? pick(closest).caregiver.id : null,
      })
    }
  }

  const weeklyPatients = [...patients]
  const dueForFollowup = shuffle(weeklyPatients)
  const visits: SeedVisit[] = []

  function addVisit(patient: SeedPatient, type: VisitType, date: string, startMin: number) {
    const { tz } = countyById.get(patient.county_id)!
    visits.push({
      id: visits.length + 1,
      patient_id: patient.id,
      type,
      requires: type === 'weekly' ? patient.care_level : 'rn',
      visit_date: date,
      window_start: localToInstant(date, startMin, tz),
      window_end: localToInstant(date, startMin + (type === 'intake' ? 0 : 120), tz),
      duration_min: DURATION[type],
      status: 'open',
      caregiver_id: null, planned_start: null, arrived_at: null, departed_at: null,
    })
  }

  for (const { date } of DAYS) {
    const weekday = weekdayOf(date)
    for (const patient of weeklyPatients) {
      if (patient.weekly_day === weekday) addVisit(patient, 'weekly', date, windowStart.get(patient.id)!)
    }
    for (let i = int(8, 12); i > 0; i--) {
      const index = dueForFollowup.findIndex((p) => p.weekly_day !== weekday)
      const [patient] = dueForFollowup.splice(index, 1)
      patient.start_of_care = addDays(date, -60 * int(1, 6))
      addVisit(patient, 'followup', date, int(8, 16) * 60)
    }
    for (let i = int(8, 12); i > 0; i--) {
      const patient: SeedPatient = {
        ...person(patients.length + 1, pick(COUNTIES)),
        care_level: random() < 0.65 ? 'aide' : 'nurse',
        start_of_care: date,
        weekly_day: null,
        regular_caregiver_id: null,
      }
      patients.push(patient)
      addVisit(patient, 'intake', date, int(18, 31) * 30)
    }
  }

  const patientById = new Map(patients.map((p) => [p.id, p]))

  for (const { date, filled } of DAYS) {
    const weekday = weekdayOf(date)
    const today = visits.filter((v) => v.visit_date === date)
    const toFill = shuffle(today)
      .slice(0, Math.round(today.length * filled))
      .sort((a, b) => a.window_start.getTime() - b.window_start.getTime())
    const routes = new Map<number, SeedVisit[]>()

    for (const visit of toFill) {
      const patient = patientById.get(visit.patient_id)!
      const { tz } = countyById.get(patient.county_id)!
      const midnight = localToInstant(date, 0, tz).getTime()
      const windowStartMin = (visit.window_start.getTime() - midnight) / 60_000
      const windowEndMin = (visit.window_end.getTime() - midnight) / 60_000

      const options = eligible(patient, visit.requires, weekday, windowStartMin, windowStartMin + visit.duration_min)
      const regular = options.findIndex((o) => o.caregiver.id === patient.regular_caregiver_id)
      if (regular > 0) options.unshift(...options.splice(regular, 1))

      for (const { caregiver } of options) {
        const route = routes.get(caregiver.id) ?? []
        const last = route.at(-1)
        let start = windowStartMin
        if (last) {
          const miles = estimateMiles(patientById.get(last.patient_id)!, patient)
          if (miles > MAX_BETWEEN_MILES) continue
          const free = (last.planned_start!.getTime() - midnight) / 60_000 + last.duration_min + estimateDriveMinutes(miles)
          start = Math.max(start, Math.ceil(free / 5) * 5)
        }
        const shift = hours.get(`${caregiver.id}:${weekday}`)!
        if (start > windowEndMin || start + visit.duration_min > shift.end_min) continue

        visit.caregiver_id = caregiver.id
        visit.planned_start = localToInstant(date, start, tz)
        visit.status = 'filled'
        routes.set(caregiver.id, [...route, visit])
        break
      }
    }
  }

  // Visits that already happened on the demo clock get arrival and departure times.
  for (const visit of visits) {
    if (!visit.planned_start) continue
    const arrived = new Date(visit.planned_start.getTime() + int(-4, 6) * 60_000)
    if (arrived > DEMO_NOW) continue
    const departed = new Date(arrived.getTime() + (visit.duration_min + int(-3, 8)) * 60_000)
    visit.arrived_at = arrived
    visit.status = 'arrived'
    if (departed > DEMO_NOW) continue
    visit.departed_at = departed
    visit.status = departed.getTime() + PENDING_MS <= DEMO_NOW.getTime() ? 'completed' : 'pending'
  }

  return { counties: COUNTIES, caregivers, licenses, availability, patients, visits }
}
