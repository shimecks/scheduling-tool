import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import { estimateMiles, isQualified } from '../lib/rules.ts'
import { DEMO_NOW, generate } from '../lib/seed/generate.ts'
import { localToInstant, weekdayOf } from '../lib/time.ts'

const data = generate()
const caregivers = new Map(data.caregivers.map((c) => [c.id, c]))
const patients = new Map(data.patients.map((p) => [p.id, p]))
const counties = new Map(data.counties.map((c) => [c.id, c]))

test('has the planned size', () => {
  assert.equal(new Set(data.counties.map((c) => c.state)).size, 9)
  assert.equal(data.counties.length, 20)
  assert.equal(data.caregivers.length, 500)
  const perDay = Map.groupBy(data.visits, (v) => v.visit_date)
  for (const [date, visits] of perDay) {
    assert.ok(visits.length >= 90 && visits.length <= 110, `${date} has ${visits.length} visits`)
    assert.ok(weekdayOf(date) <= 5, `${date} is a weekend`)
  }
})

test('is the same after every reset', () => {
  assert.deepEqual(generate(), data)
})

test('uses only unique, fictional phone numbers', () => {
  const phones = [...data.caregivers, ...data.patients].map((p) => p.phone)
  for (const phone of phones) assert.match(phone, /^\(\d{3}\) 555-01\d\d$/)
  assert.equal(new Set(phones).size, phones.length)
})

test('places everyone on land in their own county', () => {
  const atlas = createRequire(import.meta.url)('us-atlas/counties-10m.json')
  const shapes = new Map(
    (feature(atlas, atlas.objects.counties) as any).features.map((f: any) => [f.id, f]),
  )
  const outside = [...data.caregivers, ...data.patients].filter(
    (p) => !geoContains(shapes.get(p.county_id) as any, [p.lng, p.lat]),
  )
  assert.deepEqual(outside.map((p) => `${p.town}, ${counties.get(p.county_id)!.name}`), [])
})

test('every filled visit follows the scheduling rules', () => {
  const routes = new Map<string, typeof data.visits>()
  for (const visit of data.visits) {
    if (!visit.caregiver_id) continue
    const caregiver = caregivers.get(visit.caregiver_id)!
    const patient = patients.get(visit.patient_id)!
    const county = counties.get(patient.county_id)!
    assert.ok(isQualified(caregiver.role, visit.requires))
    assert.ok(data.licenses.some((l) => l.caregiver_id === caregiver.id && l.state === county.state))
    assert.ok(visit.planned_start! >= visit.window_start && visit.planned_start! <= visit.window_end)
    const shift = data.availability.find(
      (a) => a.caregiver_id === caregiver.id && a.weekday === weekdayOf(visit.visit_date),
    )!
    const midnight = localToInstant(visit.visit_date, 0, county.tz).getTime()
    const start = (visit.planned_start!.getTime() - midnight) / 60_000
    assert.ok(start >= shift.start_min && start + visit.duration_min <= shift.end_min)
    const key = `${caregiver.id}:${visit.visit_date}`
    routes.set(key, [...(routes.get(key) ?? []), visit])
  }
  for (const route of routes.values()) {
    route.sort((a, b) => a.planned_start!.getTime() - b.planned_start!.getTime())
    const home = caregivers.get(route[0].caregiver_id!)!
    const stops = route.map((v) => patients.get(v.patient_id)!)
    assert.ok(estimateMiles(home, stops[0]) <= 50)
    assert.ok(estimateMiles(stops.at(-1)!, home) <= 50)
    for (let i = 1; i < stops.length; i++) {
      assert.ok(estimateMiles(stops[i - 1], stops[i]) <= 30)
      const previousEnd = route[i - 1].planned_start!.getTime() + route[i - 1].duration_min * 60_000
      assert.ok(previousEnd < route[i].planned_start!.getTime())
    }
  }
})

test('follow-ups land exactly on a 60-day mark', () => {
  for (const visit of data.visits.filter((v) => v.type === 'followup')) {
    const days = (Date.parse(visit.visit_date) - Date.parse(patients.get(visit.patient_id)!.start_of_care)) / 86_400_000
    assert.ok(days > 0 && days % 60 === 0)
  }
})

test('nothing in the past is still open', () => {
  assert.deepEqual(data.visits.filter((v) => v.window_start < DEMO_NOW && v.status === 'open'), [])
})
