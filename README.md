# Mobile Management System

A local web app that replaces the Google Sheets for (1) tracking daily field work,
hospital duty and leave, and (2) producing the monthly Mobile Medical Laboratory
Service report. Modern dashboard, calendar data entry, printable report.

Built on **Cloudflare Pages Functions + D1 (SQLite)**. Everything runs **locally**
on your machine; it never contacts any Cloudflare account and needs no login.

## Two sections

Switch with the tabs at the top right.

**1. Daily Tracker** — field work, hospital and leave, day by day.
**2. Lab Report** (`/#lab`) — the monthly Day Vice Summary, downloadable as PDF.

## What it does

**Daily Tracker:**

- **Calendar** for the month — each day is colored by status, with a dot for the officer.
  Click any day to add or edit its entry.
- **Summary cards + bar charts** that match the sheet's summary panel
  (Mobile total, Kalpani / Mathungan / both mobile days, hospital days, leave days).
- **Entries table** for the month with inline edit / delete.
- One entry per day (saving a day again updates it), exactly like the sheet.
- **Place** is a search field that suggests places you used before and
  auto-fills the matching area note.

**Lab Report:**

- **Linked to the tracker.** Every day marked *Mobile* with a place appears under
  "From daily tracker — waiting for test numbers", with the date and venue already
  filled. Press **Add numbers** and only type the test counts.
  Once saved it leaves that list; delete the row and it comes back.
- `Total Tested /day` = **FBS + S.CHO. + SCr** (patients are listed but are not part
  of the test total). Totals and the TOTAL TEST figure calculate themselves.
- One row can cover several days (type `18,19,20`).
- The on-screen view is a normal, readable app view. The **spreadsheet layout is the
  PDF**, not the web page.
- **Download PDF** — A4 **landscape**, laid out like the official sheet
  (heading, year/month tags, TOTAL TEST box, blue header, green total row).
- **WhatsApp** — on a **phone** it shares the PDF file straight into WhatsApp
  (see "Use it from your phone" below). On a **desktop** this is impossible:
  a web page cannot attach a file to WhatsApp, and the Web Share API is not
  supported on Linux desktop Chrome. There the PDF is saved and the chat opens
  with the summary text ready, and you attach the saved file by hand.

## Data model (one row per day)

| Field   | Values |
|---------|--------|
| status  | Mobile · Hospital · Leave · Duty Leave · Short Leave |
| officer | Kalpani · Mathungan · Kalpani/Mathu |
| place   | free text (e.g. PMCU Kadawala Katana) |
| area    | short area note |

## Login

The whole app sits behind one password. Nothing — not a page, not an API call —
is reachable without signing in first.

- **On your PC**, the password lives in `.dev.vars` (git-ignored):
  `APP_PASSWORD=yourpassword`. Edit that file to change it, then restart.
- **On Cloudflare**, it is a secret: `npx wrangler pages secret put APP_PASSWORD`.
- The session is a signed, HttpOnly cookie valid for 30 days. Changing the
  password signs everyone out, because the signing key is derived from it.
- Sign out with the button at the top right.

If `APP_PASSWORD` is not set, the app refuses to serve anything and says so,
rather than quietly letting everyone in.

## Run it locally

```bash
npm install          # first time only
npm run db:init      # create + seed the local database
npm run dev          # start the app
```

Then open **http://localhost:8788**.

- `npm run db:init` is only needed once. **Running it again wipes your entries**
  back to the seed data — do not run it once you have real data.
- `npm run db:upgrade` only ADDS the lab table. It is safe on an existing database
  and never deletes anything.
- The local database lives in `.wrangler/` (git-ignored). Your real entries persist there.

## Use it from your phone (to share the PDF on WhatsApp)

Phone browsers only allow "share a file" on a **secure (https)** page, so the app
has to be served over https on your WiFi. One-time setup:

```bash
npm run cert        # makes a certificate for this PC's WiFi IP
```

Then, instead of `npm run dev`:

```bash
npm run dev:phone   # serves https on your whole WiFi network
```

On the phone (same WiFi as the PC) open **https://<your-pc-ip>:8788** — `npm run cert`
prints the exact address. The browser warns that the certificate is not trusted,
because you made it yourself rather than buying one: tap **Advanced → Proceed**.
That warning is expected and the traffic never leaves your WiFi.

Now **WhatsApp** on the Lab Report opens the normal share sheet and sends the PDF.

Notes:
- While `dev:phone` is running, the PC address is **https**://localhost:8788 too.
- If your PC's IP changes (new router/WiFi), run `npm run cert` again.
- `certs/` holds a private key and is git-ignored — never commit or share it.

## Putting it on the internet

See **[DEPLOY.md](DEPLOY.md)** for the full step-by-step. In short: a free
Cloudflare account, `wrangler login`, create a D1 database, set `APP_PASSWORD`
as a secret, then `wrangler pages deploy`.

Once deployed you get real https, so the WhatsApp PDF share works from any
phone anywhere — `npm run cert` / `npm run dev:phone` are then unnecessary.

## Project layout

```
public/            frontend (dashboard + calendar + report)
  index.html
  styles.css
  app.js
  vendor/          jsPDF + autoTable, served locally so PDFs work offline
functions/
  _middleware.js   password gate in front of every request
  _auth.js         session signing / cookie helpers
  api/             backend API (Pages Functions)
    login.js       sign in / sign out
  records.js       GET list / POST upsert
  records/[id].js  PUT update / DELETE
  summary.js       GET monthly summary
  places.js        GET saved places for the search field
  lab.js           GET report rows + totals / POST row
  lab/[id].js      PUT update / DELETE row
  _shared.js       validation + helpers
db/schema.sql      daily-tracker schema + seed data
db/add-lab-tests.sql  lab report table + September seed (safe to re-run)
scripts/make-cert.sh  creates the https certificate for phone access
wrangler.toml      local config (D1 binding)
```

## API

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/login` | sign in |
| DELETE | `/api/login` | sign out |
| GET  | `/api/records?month=YYYY-MM` | list a month's entries |
| POST | `/api/records` | create/update a day (upsert by date) |
| PUT  | `/api/records/:id` | update an entry |
| DELETE | `/api/records/:id` | delete an entry |
| GET  | `/api/summary?month=YYYY-MM` | monthly summary metrics |
| GET  | `/api/places` | saved places, most-used first |
| GET  | `/api/lab?month=YYYY-MM` | report rows + calculated totals |
| POST | `/api/lab` | add a report row |
| PUT  | `/api/lab/:id` | update a report row |
| DELETE | `/api/lab/:id` | delete a report row |

`/api/lab` also returns `pending`: the tracker's Mobile days for that month whose
day number no stored report row covers yet.
