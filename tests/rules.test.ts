import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estimateMiles, firstOpenStart, fitsWithStops, isQualified } from '../lib/rules.ts'

const home = { lat: 40, lng: -75 }
const milesNorth = (miles: number) => ({ lat: 40 + miles / 1.3 / 69.09, lng: -75 })

test('estimates miles with an allowance for roads', () => {
  assert.ok(Math.abs(estimateMiles(home, milesNorth(30)) - 30) < 0.1)
})

test('nurses can cover aide visits, but not the reverse', () => {
  assert.ok(isQualified('rn', 'aide'))
  assert.ok(isQualified('lpn', 'nurse'))
  assert.ok(!isQualified('lpn', 'rn'))
  assert.ok(!isQualified('aide', 'nurse'))
})

test('applies the 50-mile and 30-mile limits', () => {
  assert.ok(fitsWithStops(home, milesNorth(49), []))
  assert.ok(!fitsWithStops(home, milesNorth(51), []))
  assert.ok(fitsWithStops(home, milesNorth(29), [home]))
  assert.ok(!fitsWithStops(home, milesNorth(31), [home]))
})

test('finds a start time around other visits', () => {
  const visit = { ...home, start: 480, end: 600, duration: 45 }
  const stop = (start: number, end: number) => ({ ...home, start, end })
  assert.equal(firstOpenStart(visit, [], 1080), 480)
  assert.equal(firstOpenStart(visit, [stop(480, 525)], 1080), 530) // 5 minutes between nearby stops
  assert.equal(firstOpenStart(visit, [stop(480, 660)], 1080), null)
  assert.equal(firstOpenStart(visit, [stop(480, 525)], 560), null) // shift ends too soon
})
