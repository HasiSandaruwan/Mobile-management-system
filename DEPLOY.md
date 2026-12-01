# Putting the app on Cloudflare

This puts the app on the internet with a real web address, so you can use it
from any phone or computer. **Everything here you run yourself** — the commands
are below, in order.

## Before you start — read this

- Your data (staff schedules, venues, patient numbers) will be stored **on
  Cloudflare's servers**, not only on your PC. If your department has rules
  about where data may be kept, check first.
- The app is protected by **one password**. Anyone you give it to can see and
  change everything. Choose a long password and do not share it in a group chat.
- Cost: **free**. This app is far inside Cloudflare's free limits.

## Step 1 — Make a Cloudflare account

Go to https://dash.cloudflare.com/sign-up and sign up. It is free.

## Step 2 — Connect your computer

```bash
npx wrangler login
```

A browser window opens. Press **Allow**. This is the only time you log in.

## Step 3 — Make the internet database

```bash
npx wrangler d1 create mobile_management
```

It prints something like:

```
[[d1_databases]]
binding = "DB"
database_name = "mobile_management"
database_id = "a1b2c3d4-...."      <-- copy this long id
```

## Step 4 — Put that id in the config

Open `wrangler.toml` and replace the placeholder:

```toml
database_id = "local-dev-placeholder"     # <- old
database_id = "a1b2c3d4-...."             # <- paste yours here
```

> **After Step 4, your PC app looks empty.** That is expected and nothing is
> lost. Wrangler keeps a separate local database per `database_id`, so the new
> id starts an empty one. Run `npm run db:init` to fill it with the starting
> data again. The old local database stays in `.wrangler/state/` untouched.

## Step 5 — Create the tables on the internet database

```bash
npx wrangler d1 execute mobile_management --remote --file=./db/schema.sql
npx wrangler d1 execute mobile_management --remote --file=./db/add-lab-tests.sql
```

`--remote` means the internet one. Without it you change only your PC.

## Step 6 — (Optional) copy the data already on your PC

**Skip this** if you have not added anything beyond the starting examples —
Step 5 already put that same data on the internet database, and running this
as well would duplicate it.

Also note `--local` exports whatever local database matches the **current**
`database_id`. After changing that id in Step 4, that is the new empty one,
not the database you were using before.

```bash
npx wrangler d1 export mobile_management --local --no-schema --output=my-data.sql
npx wrangler d1 execute mobile_management --remote --file=./my-data.sql
```

If it complains about rows that already exist, skip Step 5's seed data by
emptying the tables first:

```bash
npx wrangler d1 execute mobile_management --remote --command="DELETE FROM records; DELETE FROM lab_tests;"
```

then run the import again.

## Step 7 — Put the app online

```bash
npx wrangler pages deploy
```

The first time it asks to create the project — accept the name
`mobile-management-system`. At the end it prints your address, like:

```
https://mobile-management-system.pages.dev
```

**Do not open it yet** — it has no password set, so it will show an error.
That is Step 8.

## Step 8 — Set the password

```bash
npx wrangler pages secret put APP_PASSWORD
```

It asks you to type the password. Type a **long** one and press Enter.
Nothing appears on screen while you type — that is normal.

Then deploy once more so the password is live:

```bash
npx wrangler pages deploy
```

## Step 9 — Open it

Go to your `https://....pages.dev` address. The login page appears.
Type your password. Done.

**Now the WhatsApp button works properly on your phone** — real https, no
certificate warning, and it works anywhere, not only on your home WiFi.
You no longer need `npm run cert` or `npm run dev:phone`.

---

## Afterwards

**To update the app after changing something:**

```bash
npx wrangler pages deploy
```

**To change the password:**

```bash
npx wrangler pages secret put APP_PASSWORD
npx wrangler pages deploy
```

Everyone is signed out automatically when the password changes.

**Your own domain name** (optional): in the Cloudflare dashboard open
Workers & Pages → your project → Custom domains.

## Keep in mind

- Your PC and the internet version have **separate databases**. Entering data
  on one does not change the other.
- `npm run dev` still runs the PC version with the PC database.
- `.dev.vars` is the password for the PC version only. The internet version
  uses the secret from Step 8.
- Never commit `.dev.vars`, `certs/`, or `my-data.sql` — the first two are
  already ignored by git.
