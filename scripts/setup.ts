import postgres from 'postgres'
import { DEMO_NOW, generate } from '../lib/seed/generate.ts'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set. Start the demo with: docker compose up --build')

const sql = postgres(url, { onnotice: () => {} })
const reset = process.argv.includes('--reset')

const [{ ready }] = await sql`select to_regclass('public.demo_clock') is not null as ready`

if (ready && !reset) {
  console.log('Demo data is already loaded.')
} else {
  const data = generate()
  await sql.begin(async (tx) => {
    await tx`drop schema public cascade`
    await tx`create schema public`
    await tx.file(new URL('../lib/schema.sql', import.meta.url))
    await tx`insert into counties ${tx(
      data.counties.map((c, position) => ({
        id: c.id, name: c.name, state: c.state, state_name: c.stateName, tz: c.tz, position,
      })),
    )}`
    await tx`insert into caregivers ${tx(data.caregivers)}`
    await tx`insert into licenses ${tx(data.licenses)}`
    await tx`insert into availability ${tx(data.availability)}`
    await tx`insert into patients ${tx(data.patients)}`
    await tx`insert into visits ${tx(data.visits)}`
    await tx`insert into demo_clock (now) values (${DEMO_NOW})`
  })
  console.log(
    `Loaded ${data.caregivers.length} caregivers, ${data.patients.length} patients and ${data.visits.length} visits.`,
  )
}

await sql.end()
