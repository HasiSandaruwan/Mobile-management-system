# Mobile Management System

A local web app that replaces the Google Sheet for tracking daily field work,
hospital duty and leave — with a modern dashboard and calendar-based data entry.

Built on **Cloudflare Pages Functions + D1 (SQLite)**. Everything runs **locally**
on your machine; it never contacts any Cloudflare account and needs no login.

## What it does

- **Calendar** for the month — each day is colored by status, with a dot for the officer.
  Click any day to add or edit its entry.
- **Summary cards + bar charts** that match the sheet's summary panel
  (Mobile total, Kalpani / Mathungan / both mobile days, hospital days, leave days).
- **Entries table** for the month with inline edit / delete.
- One entry per day (saving a day again updates it), exactly like the sheet.

## Data model (one row per day)

| Field   | Values |
|---------|--------|
| status  | Mobile · Hospital · Leave · Duty Leave · Short Leave |
| officer | Kalpani · Mathungan · Kalpani/Mathu |
| place   | free text (e.g. PMCU Kadawala Katana) |
| area    | short area note |

## Run it locally

```bash
npm install          # first time only
npm run db:init      # create + seed the local database (November data)
npm run dev          # start the app
```

Then open **http://localhost:8788**.

- `npm run db:init` is only needed once (or again to reset to the seed data).
- The local database lives in `.wrangler/` (git-ignored). Your real entries persist there.

## Project layout

```
public/            frontend (dashboard + calendar + entry drawer)
  index.html
  styles.css
  app.js
functions/api/     backend API (Pages Functions)
  records.js       GET list / POST upsert
  records/[id].js  PUT update / DELETE
  summary.js       GET monthly summary
  _shared.js       validation + helpers
db/schema.sql      database schema + seed data
wrangler.toml      local config (D1 binding)
```

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET  | `/api/records?month=YYYY-MM` | list a month's entries |
| POST | `/api/records` | create/update a day (upsert by date) |
| PUT  | `/api/records/:id` | update an entry |
| DELETE | `/api/records/:id` | delete an entry |
| GET  | `/api/summary?month=YYYY-MM` | monthly summary metrics |
