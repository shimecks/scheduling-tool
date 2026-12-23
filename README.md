# Scheduling Tool

A demo that schedules home care visits. It will offer open visits to nearby caregivers by simulated text, confirm the first eligible yes, and show managers what still needs a person.

**Every caregiver, patient, phone number and visit here is made up.** Never add real data to this repo.

## Run it

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```
docker compose up --build
```

Open http://localhost:3000. The first start loads 500 caregivers, 477 patients and 802 visits.

| Task | Command |
|---|---|
| Reset the demo data | `docker compose exec app npm run db:reset` |
| Stop the app | `docker compose down` |
| Run the tests | `docker compose run --rm --no-deps app npm test` |

## What works now

This is step 1 of 8 in [plan.md](plan.md).

- A day board showing every visit by county and time, with covered and open visits.
- Visit details with the closest eligible caregivers.
- Caregiver and patient lists.

The demo opens at 1 PM Eastern on Wednesday, January 13, 2027. The visits already covered at that point are part of the sample data, not a measured result. Miles are estimates until step 2 adds real driving distances.

Offers, replies, manual assignment, cancellations, attendance and Excel come in later steps.
