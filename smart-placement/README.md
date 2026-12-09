# Smart Placement & Career Management System

Local web application for the MCA dissertation. Students keep a career profile, placement officers run drives and analytics, and recruiters publish openings and update recruitment stages. A weighted match score explains eligibility, skill coverage, academic fit, certifications, and project evidence.

## Stack

- React, TypeScript, Vite, Tailwind CSS
- Node.js, TypeScript, Express
- PostgreSQL 16

## Run with Docker

```bash
docker compose up -d
```

Copy `.env.example` to `.env` and set:

```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/placement
```

Then, from this folder, with Node.js 20:

```bash
npm install
npm run seed
npm run dev
```

Open http://localhost:5173

## Run without Docker

Leave `DATABASE_URL` unset. `npm run dev` and `npm run seed` start a PostgreSQL 16 instance on port 5433 and use the schema in `server/src/sql/schema.sql`. Do not run seed and the API at the same time: both use that database directory. Seed first, then start the app.

```bash
npm install
npm run seed
npm run dev
```

## Demonstration accounts

| Role | Email | Password |
| --- | --- | --- |
| Officer | officer@spcms.test | Officer@123 |
| Student | aisha@spcms.test | Student@123 |
| Recruiter | rina@novatech.test | Recruiter@123 |

The same student password is used by rahul, meera, imran, and neha at `@spcms.test`. The second recruiter is `arjun@helix.test` / `Recruiter@123`.

## Tests

```bash
npm test
```

The API tests start their own PostgreSQL 16 instance. `npm run report` writes `server/test-results/seed-matches.json` after the database has been seeded. The server must be stopped before the report command if it is using the built-in database, because the report opens that same data directory.
