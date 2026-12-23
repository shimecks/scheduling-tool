/** Milliseconds a time zone is ahead of UTC at a given instant. */
function offsetMs(utcMs: number, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(utcMs)
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value)
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - utcMs
}

/** Converts a local date and minutes after midnight to an instant. */
export function localToInstant(date: string, minutes: number, tz: string) {
  const asUtc = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000
  return new Date(asUtc - offsetMs(asUtc - offsetMs(asUtc, tz), tz))
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

/** 1 = Monday to 7 = Sunday. */
export function weekdayOf(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay() || 7
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(`${date}T00:00:00Z`))
}

/** 810 becomes "1:30 PM". */
export function formatMinutes(minutes: number) {
  const hour = Math.floor(minutes / 60) % 24
  const minute = minutes % 60
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour < 12 ? 'AM' : 'PM'}`
}
