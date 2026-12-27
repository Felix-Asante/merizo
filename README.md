# Merizo

**Split bills with anyone.** Trips, dinners, gifts or rent: add what was paid, and see who owes what. Free.

![A dinner bill torn into four equal shares](src/app/opengraph-image.png)

---

## Features

- **Groups** — Create groups, invite people by link or email, and approve who joins. Friends without an account can be added by name, and take over their place later
- **Expenses** — Split equally, or by exact amounts, percentages or shares, with categories
- **Currencies** — Add an expense in any of 11 currencies. Balances stay in the group's own currency
- **Repeating expenses** — Weekly, monthly or yearly, added on their own
- **Settle up** — See the payments that settle everything, and record them. The person who got the money confirms it arrived. Merizo never moves money itself
- **Months** — Admins can close a month, so its expenses can't change anymore
- **Activity and history** — What was added, changed or deleted, and by whom
- **Spending** — Totals per month and category, and an Excel export
- **Emails** — Payment reminders and a weekly summary, which people can turn off
- **Installable** — Add it to a phone's home screen or a computer, and it opens like an app. It needs an internet connection
- **Accounts** — Email and password login with confirmed emails, password reset and account deletion, with [Better Auth](https://www.better-auth.com/)

---

## Tech Stack

| Layer        | Choice |
|-------------|--------|
| Framework   | [Next.js 16](https://nextjs.org/) (App Router) |
| UI          | [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/) / [shadcn/ui](https://ui.shadcn.com/) |
| Data        | [Drizzle ORM](https://orm.drizzle.team/) + [PostgreSQL](https://www.postgresql.org/) |
| Auth        | [Better Auth](https://www.better-auth.com/) (Drizzle adapter, organization plugin) |
| State / API | [TanStack Query](https://tanstack.com/query/latest), Server Actions |
| Forms       | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| Emails      | [Resend](https://resend.com/) |
| Animations  | [Framer Motion](https://www.framer.com/motion/) |

---

## Prerequisites

- **Node.js** 20.9+ (or [Bun](https://bun.sh/) — project uses `bun.lock`)
- **PostgreSQL** 14+

---

## Getting Started

### 1. Clone and install

```bash
git clone <repo-url>
cd merizo
bun install
```

### 2. Environment variables

Copy the example file and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Signs sessions. Generate one with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | The URL the app runs on, e.g. `http://localhost:3000` |
| `RESEND_API_KEY` | Production only. API key from [Resend](https://resend.com/) |
| `EMAIL_FROM` | Production only. Sender, e.g. `Merizo <hello@your-domain.com>`. The domain must be verified in Resend |
| `CONTACT_EMAIL` | Optional. Shown publicly on the contact page, privacy policy and terms. Read when building |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional. Sends errors to [Sentry](https://sentry.io/), without names, emails, titles, amounts or links. Read when building |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Optional. Used when building, so error reports show the original code |
| `CRON_SECRET` | Optional. Protects the daily job, which doesn't run without it, see [Deployment](#deployment) |

The server won't start if one that isn't optional is missing.

In development, emails aren't sent. They're written to `temp/emails.log`, including the links.

### 3. Database

Create an empty database, then apply the migrations and (optionally) open Drizzle Studio:

```bash
bun run db:migrate
bun run db:studio   # optional: browse data at https://local.drizzle.studio
```

### 4. Run the app

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up, create a group, and add expenses.

---

## Scripts

| Command        | Description |
|----------------|-------------|
| `bun run dev`  | Start Next.js dev server |
| `bun run build`| Production build |
| `bun run start`| Start production server |
| `bun run lint` | Run ESLint |
| `bun run test` | Run unit tests |
| `bun run db:push`    | Push the schema without migration files. Never use it on production |
| `bun run db:generate`| Generate migrations from schema |
| `bun run db:migrate` | Run migrations |
| `bun run db:studio`  | Open Drizzle Studio |

GitHub runs the lint, tests, migrations and build on every pull request and every push to `dev` (`.github/workflows/checks.yml`).

---

## Project Structure

```
src/
├── app/                    # Next.js App Router. page.tsx is the public page, at /
│   ├── (private)/          # Signed-in pages: /home, expenses, settle up, group...
│   ├── (public)/           # Login, sign up, forgot password
│   ├── (legal)/            # Privacy, terms, contact
│   ├── join/               # Invite links
│   └── api/                # Auth, daily job, health check
├── config/                 # App name, currencies, categories, environment checks
├── hooks/                  # React hooks
├── lib/                    # Core infra
│   ├── auth/               # Better Auth server + client
│   ├── db/pg/              # Drizzle client, schemas and repositories
│   ├── email/              # Email templates and sending
│   └── settlement-engine.ts  # Works out balances and suggested payments
├── services/               # Server actions & business logic
│   ├── activity/           # Activity feed and history
│   ├── auth/               # Account actions and rate limits
│   ├── dashboard/          # Home page data
│   ├── expenses/           # Expenses, repeating expenses, payments, export
│   ├── groups/             # Groups, members, invites, join requests
│   └── notifications/      # Reminders and weekly summary
├── ui/                     # UI layer
│   ├── base/               # Primitives (Button, Input, etc.)
│   ├── shared/             # Nav, avatars, receipts, modals
│   └── sections/           # One folder per screen
├── types/                  # Shared TypeScript types
├── utils/                  # Helpers for money, dates, splits and errors
└── validation/             # Zod schemas
drizzle/                    # Database migrations
```

---

## Deployment

- **Database** — Use a managed PostgreSQL instance (e.g. Vercel Postgres, Neon, Supabase, RDS).
- **Migrations** — Back up the database, then run `bun run db:migrate` before the new version goes live. The new code can fail on the old structure. On Neon, use the URL without `-pooler` for this.
- **App** — Build with `bun run build` and run `bun run start`, or deploy to [Vercel](https://vercel.com/) (recommended for Next.js).
- **Env** — Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (your production URL), `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL`, `CRON_SECRET` and `NEXT_PUBLIC_SENTRY_DSN`.
- **Daily job** — `.github/workflows/daily-job.yml` calls `GET /api/cron/daily` on the live site every morning, whatever the host. In the GitHub repository settings (Secrets and variables → Actions), add the variable `APP_URL` (your production URL) and the secret `CRON_SECRET` (the same value as on the host). It runs from the `main` branch only, and GitHub pauses it after 60 days without activity in a public repository. It erases groups, expenses and payments 30 days after they were deleted, as the privacy policy promises, adds repeating expenses in groups nobody opens, and sends the weekly summary. Without it, nothing is erased and no summaries go out.
- **Health check** — `GET /api/health` answers 200 when the app can reach its database, and 503 when it can't. Point an uptime monitor at it.
- **Link previews** — `BETTER_AUTH_URL` must also be set while building, or shared links show no picture.
- **Contact email** — Set `CONTACT_EMAIL` before building. The contact page, privacy policy and terms show it.

### Staging

Try changes on a separate database, never on the real one.

1. Create an empty database for staging. Don't copy production: it holds real emails, and a test could email real people.
2. Run the migrations on it: `DATABASE_URL="<staging URL>" bun run db:migrate`. On Neon, use the URL without `-pooler` for this.
3. On the host, set `DATABASE_URL` for test deployments (Preview on Vercel) to the staging URL. Give them their own `BETTER_AUTH_SECRET`, and a `BETTER_AUTH_URL` that matches their address, or logging in won't work.

For every new migration, run it on staging first, then on production.

---

## License

Private. All rights reserved.
