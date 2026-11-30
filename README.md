# Travellers Vault

An internal tool for travel-booking ops teams. Capture a client's ID documents once, keep the checked details in a shared vault, and reuse them on every later booking instead of retyping them.

> **Status:** early development. Nothing here is production-ready yet.

## The problem

Ops staff retype the same traveller details (name, date of birth, passport and PAN numbers, expiry dates) for every booking. That is slow, and typos in names or numbers cause booking corrections. Families make it worse: one trip can mean four to eight people.

## What it does

1. **Capture.** Paste, upload or screenshot a document (passport, PAN) into the extension's side panel.
2. **Read.** A document reader proposes the fields.
3. **Review.** A person checks the fields against the image. Nothing is saved unchecked.
4. **Store.** Details go to the vault, attached to a traveller and to a trip.
5. **Find.** Search by name, destination or month. Each result shows a photo, name, destination, month and year.
6. **Reuse.** Open a trip and copy a booking sheet, or auto-fill a booking site from it.

### Core ideas

- **Traveller** is one real person with their own documents, stored once.
- **Trip** is a destination and a travel date holding one or more travellers, so a family is one trip.
- **Family group** is an optional saved party that can start new trips.
- **Search words** are built by the server for each trip, so any name, destination or month finds it in any order.
- **Booking sheet** is the ordered list of fields (adults, then children, then infants) that copy and auto-fill both use.
- **Auto-fill** uses one small config per booking site that maps the site's fields to the booking sheet.

## Planned stack

| Part | Choice |
| --- | --- |
| Language | TypeScript everywhere |
| API | NestJS, hosted on Google Cloud Run |
| Database | MongoDB |
| Images | Private Google Cloud Storage bucket |
| Sign-in | Clerk, invite-only |
| Extension | Chrome side panel, React and Vite |

Browser local storage holds only interface settings and the capture in progress. The vault itself lives on the server.

## Planned layout

```
apps/
  api/          NestJS API
  extension/    Chrome extension (side panel, capture, auto-fill)
packages/
  shared/       Types and rules used by both (traveller, trip, booking sheet)
docs/           Notes and decisions
```

## Roadmap

| Phase | Focus |
| --- | --- |
| 0 | Decisions, baseline timing, test the document reader on real samples |
| 1 | Foundation: login, data model, API, staging, extension shell |
| 2 | Capture: paste, upload, read, review, match |
| 3 | Trips, families, search, booking sheet |
| 4 | Pilot with the ops team, hardening, rollout |
| Later | Auto-fill for more sites, expiry reminders, more document types, typo-tolerant search |

## Working agreements

- **No real documents or secrets in this repo.** Test data is synthetic. Keys and passwords live in environment settings and Secret Manager.
- ID numbers are masked on screen and in logs. Revealing one is an audited action.
- Dates are calendar dates with no time zone.
- Every change to a document is recorded in an audit log.

## Getting started

Needs Node 22.12 or newer.

```bash
npm install          # installs all three packages
npm test             # builds shared, then runs every test
npm run typecheck    # type checks every package
npm run build        # builds shared, API and extension
```

Run the API locally (listens on `PORT`, default 8080). Optionally copy `apps/api/.env.example` to `apps/api/.env` first; it is git-ignored:

```bash
npm run build
npm run start -w @vault/api
curl localhost:8080/health
```

Build the extension, then load `apps/extension/.output/chrome-mv3` as an unpacked extension in Chrome:

```bash
npm run build -w @vault/extension
```

### What works today

- `packages/shared`: dates and age bands, search words, the booking sheet (adults first, with warnings). Fully tested.
- `apps/extension`: side panel shell, and the auto-fill engine with tests against a demo form. See [docs/auto-fill.md](docs/auto-fill.md). No real booking site is configured yet.
- `apps/api`: health endpoint only. Login, database and search come next.

Test data in this repo is synthetic. Never commit real documents, passwords or keys.
