# Home Care Visit Scheduler: Demo Plan

Status: approved. Step 1 is in progress.

- Local folder: `scheduling-demo`
- Public GitHub repo: `scheduling-tool`

## 1. The problem

A home care company in 9 states has about 500 caregivers and about 100 home visits a day. Scheduling is done by hand in Excel and takes too much time.

The demo should show managers a system that:

1. Offers open visits to caregivers by text and fills most of them without a person involved.
2. Shows the manager exactly which visits still need a caregiver.
3. Tracks whether each visit happened.
4. Reacts right away when a caregiver cancels.

**Target:** 75-80% of visits filled without manager action.

## 2. Decisions made

| Topic | Decision |
|---|---|
| Filling visits | Open shifts: text eligible caregivers, first eligible yes wins |
| Who gets the text | Closest caregivers first, in waves |
| Offer format | One text lists up to 3 nearby visits, with a yes or no to each |
| Timing | Offers go out several days ahead, with a reminder the day before |
| Workforce | Nurses and aides, matched by visit type and state license |
| Cancellations | Alert the manager and re-offer the visit automatically |
| Attendance | Caregiver texts on arrival and departure; the visit stays pending for 36 hours |
| Distance | Actual driving miles from free open map data |
| Appointment times | Exact time for intake; two-hour window for weekly and 60-day visits |
| Texting | Simulated phone on screen, no real texts |
| Excel | Import and export, using a made-up sample file |
| Audience | The company's own managers |
| Coverage | 9 states and 20 counties |

## 3. Scheduling rules

### Travel limits

- Home to first visit: at most 50 driving miles.
- Between one visit and the next: at most 30 driving miles.
- Last visit to home: at most 50 driving miles.

Every yes is checked against the caregiver's whole day, not just the new visit.

**Partial replies.** A caregiver may accept visits 1 and 3 but decline 2. That could leave a gap of more than 30 miles. To avoid this, the system only lists visits together when every pair is within 30 miles and each one is within 50 miles of home. Any combination of yes and no then still works. A manager assigning by hand only has to meet the basic limits above.

### Who can take a visit

A caregiver is eligible when all of these are true:

- They have the right qualification for the visit type.
- They hold a license for the patient's state, where one is needed.
- They are available that day and have not cancelled this visit.
- The visit fits the travel limits.
- They can finish the previous visit and drive over in time.

### Visit types

| Type | How often | Length | Time | Who |
|---|---|---|---|---|
| Intake | Once, for a new patient | 90 min | Exact | Registered nurse |
| 60-day follow-up | Every 60 days | 60 min | Two-hour window | Registered nurse |
| Weekly visit | Once a week | 45 min | Two-hour window | Aide or nurse, by patient need |

The lengths and qualifications are assumptions. See section 11.

## 4. How a visit gets filled

1. **Create.** Weekly and 60-day visits are generated ahead of time. Intakes are added by a manager or imported.
2. **Offer.** Up to 7 days ahead, the system texts the 5 closest eligible caregivers.
3. **Reply.** The caregiver answers each visit, for example `1 yes, 2 no, 3 yes`.
4. **Confirm.** The first eligible yes gets the visit. Later replies are told it has been filled.
5. **Widen.** If nobody accepts in time, the next 10 closest are texted, then everyone else eligible.
6. **Hand off.** Visits still open go to the manager with a ranked list of people to call.
7. **Remind.** At 1 p.m. local time the day before, each caregiver gets their list and can still cancel.

| Time until the visit | Wait before the next wave |
|---|---|
| More than 2 days | 4 hours |
| 1 to 2 days | 1 hour |
| Same day | 10 minutes |

- Texts are only sent between 8 a.m. and 8 p.m. in the caregiver's time zone.
- Any visit still open at 1 p.m. the day before goes to the manager, while offers continue.
- A caregiver never has more than one unanswered offer list at a time.
- An unclear reply gets one follow-up question, then goes to the manager.

Fixed rules make every assignment, so each one can be explained. The demo does not need AI. It could be added later to read free-form replies, but it should never decide who gets a visit.

## 5. Attendance and the 36-hour window

1. The caregiver texts `HERE` on arrival and `DONE` when leaving.
2. The visit becomes **Pending**, not complete.
3. It stays pending for 36 hours after `DONE`, in case the patient calls to say nobody came.
4. If the patient calls, the manager marks the visit **Disputed**. It stays open until the manager resolves it.
5. If nobody disputes it within 36 hours, it closes as **Completed**.

- If `HERE` has not arrived 15 minutes after the exact time or the end of the window, the manager is alerted.
- A visit with no `HERE` or no `DONE` never completes by itself. A manager must resolve it.

**Limitation:** a text proves that someone sent a message, not where they were. Medicaid-funded home care generally requires electronic visit verification that includes the location. Check this with compliance before real use.

## 6. Cancellations

A caregiver can text `CANCEL` and choose the visit. The system then:

1. Reopens the visit and records who cancelled and when.
2. Alerts the manager immediately.
3. Offers the visit to other eligible caregivers, using the shorter waits in section 4.
4. Lets the manager take over at any time, which stops further offers.
5. Rechecks the caregiver's remaining visits and flags any that now break a travel limit.

## 7. Visit statuses

`Open` -> `Offered` -> `Filled` -> `Arrived` -> `Pending (36 hours)` -> `Completed`

Exceptions: `Needs manager`, `Late arrival`, `Disputed`, `Missed`, `Cancelled by patient`

## 8. Screens

1. **Daily board:** filled, waiting and unfilled visits by state and county, plus the share filled automatically.
2. **Needs attention:** unfilled visits, cancellations, late arrivals and disputes, most urgent first.
3. **Visit details:** map, ranked eligible caregivers with driving miles, manual assignment, and full history.
4. **Caregiver phone:** simulated text conversation for any caregiver.
5. **Import and export:** upload the sample spreadsheet, see row-by-row errors, and download the schedule.
6. **Demo controls:** move the clock forward, trigger a cancellation or no-show, and reset the data.

The clock control matters because the demo covers several days plus a 36-hour wait.

## 9. Architecture

| Part | Choice | Why |
|---|---|---|
| Web app | Next.js with TypeScript | Screens and server code in one project |
| Database | PostgreSQL | Locking ensures two people cannot win the same visit |
| Background worker | Separate TypeScript process | Runs waves, reminders, late alerts and the 36-hour timer |
| Scheduling rules | Standalone TypeScript module | Easy to test without the web app |
| Texting | Replaceable message module | Simulated now, real provider later |
| Driving miles | OSRM with OpenStreetMap data | Free, real road distances |
| Excel | ExcelJS | Reads and writes `.xlsx` files |
| Running it | Docker Compose | Avoids this computer's blocks on some native programs |

**Driving miles.** OSRM runs once during development to calculate the distances between demo caregivers and patients. The results are saved with the project, so the demo does not need a map server. OSRM reports the distance of the *fastest* route, which is not always the shortest. The app must credit OpenStreetMap.

New locations have no saved distance. The demo will use an estimate for them and label it clearly.

**Main records:** caregivers, licenses, availability, patients, visits, offers, replies, assignments, messages, alerts, saved distances, and an event log that is only ever added to.

## 10. Demo data

- 500 fake caregivers, about 400 fake patients, and about 100 visits per weekday.
- Daily mix: roughly 80 weekly visits, 10 follow-ups and 10 intakes.
- Fictional names and reserved `555-01xx` phone numbers.

| State | Counties |
|---|---|
| New York | Kings, Queens, Nassau |
| New Jersey | Bergen, Essex, Middlesex |
| Pennsylvania | Philadelphia, Montgomery |
| Florida | Miami-Dade, Broward |
| Georgia | Fulton, DeKalb |
| Illinois | Cook, DuPage |
| Texas | Harris, Fort Bend |
| Arizona | Maricopa, Pinal |
| California | Los Angeles, Orange |

**The repo is public.** It must never contain real patients, caregivers, spreadsheets, passwords or keys.

Simulated caregivers reply according to acceptance rates we choose. The demo can therefore show how the process works, but **it cannot prove the 75-80% target**. That needs real reply data from a small pilot.

## 11. Assumptions to confirm

1. 500 caregivers for 100 visits a day is right, with many working part-time.
2. The visit lengths and required qualifications in section 3 are right.
3. Seeing the same caregiver is a tie-breaker, not a requirement.
4. The 36 hours start at the `DONE` text.
5. No weekend visits in the demo.

## 12. Build steps

| Step | What gets built | Done when |
|---|---|---|
| 1 | Project setup, database and fake data | One command starts the app with all demo data |
| 2 | Driving distances | Every nearby caregiver-patient and patient-patient pair has saved miles |
| 3 | Scheduling rules | Tests cover travel limits, licenses, timing and partial replies |
| 4 | Offers, replies and waves | Two caregivers accepting at once produces exactly one winner |
| 5 | Manager screens | A manager can find and fill an open visit by hand |
| 6 | Attendance and cancellations | Late alerts, disputes, re-offers and the 36-hour close all work |
| 7 | Excel import and export | The sample file imports, and bad rows are explained |
| 8 | Demo controls and walkthrough | The full story below runs from a clean reset |

## 13. Demo story

1. Import the week's visits from Excel.
2. Send offers and watch visits fill.
3. Answer as a caregiver: yes, no, yes.
4. Move to the day before and fill a remaining visit by hand.
5. Cancel a visit and watch the alert and re-offer.
6. Skip an arrival text and see the late alert.
7. Dispute a finished visit within 36 hours, and let another close normally.
8. Export the final schedule.

## 14. Not in the demo

- Real texts, real patient data, payroll, billing and medical records.
- Logins and permissions.

Before real use, the company would need a HIPAA review, secure logins, caregiver consent to texts, texting-carrier registration, and a visit-verification review. Real texts should show only a general area and a secure link, never a patient's name or address.
