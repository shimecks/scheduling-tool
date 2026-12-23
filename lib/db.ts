import postgres from 'postgres'

const store = globalThis as unknown as { sql?: postgres.Sql }

/** One shared pool, kept across hot reloads in development. */
export const sql = (store.sql ??= postgres(process.env.DATABASE_URL ?? '', { onnotice: () => {} }))
