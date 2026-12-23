export type Search = Promise<Record<string, string | string[] | undefined>>

/** Builds a link, leaving out empty values. */
export function href(path: string, params: Record<string, string | number | null | undefined>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') query.set(key, String(value))
  }
  return query.size ? `${path}?${query}` : path
}

export function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null
}

export function pageNumber(value: string | string[] | undefined) {
  const page = Number(one(value))
  return Number.isInteger(page) && page > 0 && page < 10_000 ? page : 1
}
