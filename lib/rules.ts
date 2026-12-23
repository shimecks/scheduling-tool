import type { Point, Requirement, Role } from './types.ts'

export const MAX_HOME_MILES = 50
export const MAX_BETWEEN_MILES = 30

const LEVEL: Record<Role, number> = { aide: 1, lpn: 2, rn: 3 }
const NEEDED: Record<Requirement, number> = { aide: 1, nurse: 2, rn: 3 }

export function isQualified(role: Role, requires: Requirement) {
  return LEVEL[role] >= NEEDED[requires]
}

/** Straight-line miles plus 30% for roads. Step 2 replaces this with real driving miles. */
export function estimateMiles(a: Point, b: Point) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h)) * 1.3
}

export function estimateDriveMinutes(miles: number) {
  return Math.ceil(5 + (miles / 28) * 60)
}

/** True when a visit works alongside every other stop, in any order. */
export function fitsWithStops(home: Point, visit: Point, stops: Point[]) {
  return (
    estimateMiles(home, visit) <= MAX_HOME_MILES &&
    stops.every((stop) => estimateMiles(stop, visit) <= MAX_BETWEEN_MILES)
  )
}

export type BookedStop = Point & { start: number; end: number }

/** Finds the first start time in the window that leaves time to drive to and from other stops. */
export function firstOpenStart(
  visit: Point & { start: number; end: number; duration: number },
  stops: BookedStop[],
  shiftEnd: number,
) {
  for (let start = visit.start; start <= visit.end && start + visit.duration <= shiftEnd; start += 5) {
    const free = stops.every((stop) => {
      const drive = estimateDriveMinutes(estimateMiles(stop, visit))
      return start + visit.duration + drive <= stop.start || stop.end + drive <= start
    })
    if (free) return start
  }
  return null
}
