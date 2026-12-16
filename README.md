# A2 Technologies Intern Management System

React + Vite frontend and an Express API backed by **Neon PostgreSQL** through **Prisma ORM**.
Both apps live in one repository and start with one command.

```
A2-Technologies-Intern-Management/
├── frontend/                 React 19 + TypeScript + Vite + Redux Toolkit + Tailwind/DaisyUI
├── backend/                  Express 5 API (CommonJS)
│   └── src/
│       ├── config/           prisma.js, database.js, cloudinary.js
│       ├── models/           Prisma includes + serializers (rebuild the old Mongoose JSON shape)
│       ├── routes/           user, profile, admin, attendance, course, dashboard, mockInterview,
│       │                     progressReport, project, task
│       ├── middleware/       auth (JWT cookie), adminAuth, upload (multer)
│       ├── utils/            attendanceCron, ids
│       └── generated/prisma/ generated Prisma client (git-ignored)
├── api/index.js              Vercel entry point: runs the Express API under /api
├── prisma/
│   ├── schema.prisma         database schema
│   └── migrations/           SQL migrations (applied with `npm run db:migrate:deploy`)
├── scripts/                  MongoDB backup, migration, verification, inspection
├── vercel.json               Vercel build, routes, region and daily attendance job
├── prisma.config.js          Prisma CLI config (reads backend/.env)
├── package.json              root scripts (dev, build, start, db:*)
└── .env.example
```

## Technology

| Part | Used |
|---|---|
| Frontend | React 19, TypeScript 7, Vite 8, React Router 7, Redux Toolkit 2 + React Redux, Axios |
| Design | Tailwind CSS 4, DaisyUI 5, Lucide icons, React Hot Toast; fonts Bricolage Grotesque, Inter, IBM Plex Mono |
| Backend | Node.js 20.19+, Express 5, Prisma 7 (`@prisma/adapter-pg`), Multer, node-cron, cors, cookie-parser, validator, dotenv |
| Database | Neon PostgreSQL (19 tables). MongoDB is only the old source, kept for rollback |
| Sign-in | Google Identity Services + google-auth-library, bcrypt password login, JWT in an HTTP-only cookie |
| Files | Cloudinary (profile pictures and learning files) |
| Hosting | Vercel (website, API and daily job) |
| Development | nodemon, concurrently, oxlint |

## Requirements

- Node.js 20.19+ (tested with Node 24)
- A Neon PostgreSQL database

## Setup

```bash
npm run setup          # installs root, frontend and backend packages + generates the Prisma client
```

Create `backend/.env` from [.env.example](.env.example) and fill in `DATABASE_URL`, `DIRECT_URL`,
`GOOGLE_CLIENT_ID`, `JWT_SECRET_KEY` and the Cloudinary keys.

## Run

| Command | What it does |
|---|---|
| `npm run dev` | Frontend (Vite, http://localhost:5173) **and** backend (nodemon, http://localhost:7777) in one terminal. Logs are prefixed `[FRONTEND]` / `[BACKEND]`. Ctrl+C stops both. |
| `npm run dev:frontend` / `npm run dev:backend` | Run only one side. |
| `npm run build` | Production build of the frontend (`frontend/dist`). |
| `npm run start` | Start the backend in production mode (`node src/app.js`). |
| `npm run start:frontend` | Preview the built frontend. |

If a process fails, the error is shown under its prefix and the other process is stopped
(`--kill-others-on-fail`), so a crash is never hidden.

## Deploy to Vercel

The website and the API run in **one** Vercel project on the same address (the API is under `/api`).
`vercel.json` already holds the build settings.

1. In Vercel choose **Add New > Project** and import this repository. Keep **Root Directory** as the
   repository root, and do not change the build settings.
2. Vercel publishes the `main` branch. Merge your branch into `main`, or change the production branch in
   the project settings.
3. Add these under **Environment Variables**, with the same values as `backend/.env`:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon **pooled** address (host contains `-pooler`) |
   | `GOOGLE_CLIENT_ID` | Google sign-in client ID |
   | `JWT_SECRET_KEY` | Secret that signs the login cookie |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary keys |
   | `CRON_SECRET` | A new long random text. Protects the daily attendance job |

   Not needed on Vercel: `DIRECT_URL`, `CONNECTION_STRING`, `PORT`, `FRONTEND_ORIGIN`, `NODE_ENV`.
4. Click **Deploy**.
5. In Google Cloud Console > **Credentials** > the OAuth client, add the Vercel address (for example
   `https://your-project.vercel.app`) to **Authorized JavaScript origins**. Google sign-in does not work
   without this. Add your own domain there too if you use one.

After changing an environment variable, deploy again. When `prisma/schema.prisma` changes, run
`npm run db:migrate:deploy` from your computer; a deploy never changes the database tables.

What is different on Vercel:

- The 9 AM attendance job is started by Vercel (`crons` in `vercel.json`), only on the production deployment.
- Requests above 4.5 MB are refused, so learning files go from the browser straight to Cloudinary, and
  profile pictures above 4 MB are made smaller in the browser first.

## Database

| Command | What it does |
|---|---|
| `npm run prisma:generate` | Regenerate the Prisma client after editing `prisma/schema.prisma`. |
| `npm run db:migrate:status` | Show which migrations are applied. |
| `npm run db:migrate:deploy` | Apply pending migrations. Creates tables only; never resets data. |
| `npm run db:inspect:postgres` | Read-only: list tables and row counts in the target database. |

Do **not** run `prisma migrate reset` or `prisma db push --force-reset` against Neon. They delete data.

### Schema notes

- Every primary key is a 24-character hex string. Migrated rows keep their original MongoDB
  ObjectId, so existing `_id`s, URLs and references keep working. New rows get ObjectId-shaped ids
  generated by PostgreSQL.
- The API still returns `_id` and the same nested shapes (`personalDetails`, `skills`, `tasks[]`,
  `submissionHistory[]`, …), so the frontend did not need changes.
- Embedded arrays became tables, with a `position` column so their order is preserved:
  `user_documents`, `learning_tasks`, `learning_task_resources`, `learning_submissions`,
  `learning_submission_attempts`, `project_tasks`, `project_task_submissions`, and the membership
  tables `learning_assignment_interns` and `project_interns`.
- Status/role values are stored as text and constrained by CHECK constraints that mirror the old
  Mongoose `enum`/`min`/`max` validators.
- Deleting a user keeps their history (attendance, submissions, project tasks) and sets the
  reference to NULL, as MongoDB effectively did. Only the user's membership links and documents are
  removed with them.
- Fields from MongoDB documents that the Mongoose schema did not define are kept in each row's
  `legacy` JSON column.

## Weekly progress reports

Admin menu **Progress Reports**: choose the week (ending Saturday), open an intern, fill in the fields on the right, **Save**, then **Print / Save as PDF**. Attendance, learning, projects and mock interviews come from the portal; a saved report only changes with **Update from Portal**. Interns see their saved reports under **My Report**.

Reports are made for full time interns only.

Demo interns (4, 15 and 45 days types; tagged `legacy = {"dummy": true}`): `node scripts/dummy-interns.js add` / `remove`. Remove them before real use.

## Authentication

Unchanged from the MongoDB version:

1. The frontend gets a Google ID token and sends it to `POST /google-login`.
2. The backend verifies it with `google-auth-library` (`verifyIdToken`, audience `GOOGLE_CLIENT_ID`)
   and requires `email_verified`.
3. It looks up the **already registered** user by the verified email. Unknown emails are rejected
   (no automatic sign-up), and inactive accounts (`isActive = false`) are rejected.
4. It signs a JWT (`{ email }`, `JWT_SECRET_KEY`, 7 days) and sets the HTTP-only `token` cookie.

`POST /login` (email + password) compares against the stored bcrypt hash, which is copied verbatim
and never re-hashed. `POST /logout` clears the cookie. Role checks (`admin` / `hr` / `intern`) are
unchanged.

## MongoDB → PostgreSQL migration (one time)

All scripts only **read** MongoDB. The migration only **inserts** into PostgreSQL: it never
updates, deletes, drops or truncates.

```bash
npm run db:backup:mongo                  # 1. verified Extended-JSON backup -> backups/ (git-ignored)
npm run db:inspect:postgres              # 2. confirm the Neon database is empty / has no conflicts
npm run db:migrate:deploy                # 3. create the tables
npm run db:migrate:data:dry-run          # 4. convert + validate every document, write nothing
npm run db:migrate:data -- --confirm     # 5. insert (one transaction per MongoDB document)
npm run db:verify                        # 6. compare every row/field with MongoDB
```

- **Idempotent and resumable.** Re-running skips documents whose id already exists (they are reported
  as "already present") and retries ones that failed. Existing rows are never overwritten.
- **Nothing is skipped silently.** Each failure is reported with its MongoDB `_id` and the reason.
  Collections that exist in MongoDB but have no mapping are reported too.
- **Orphaned references.** A reference to a user that no longer exists is stored as NULL, and the
  original ObjectId is kept in `legacy.orphanedRefs`.
- **Reports.** JSON and Markdown reports are written to `migration-reports/` (git-ignored). They
  contain ObjectIds and counts only.
- **Do not start the app against Neon until step 6 reports `VERIFIED`.** On startup the attendance
  cron creates today's rows, which could collide with migrated rows for the same day.
- **Rollback.** Keep MongoDB and the `backups/` folder until the new system has been verified in use.
  To roll back, check out the previous commit; the MongoDB data is untouched.

## Environment variables

See [.env.example](.env.example). Real values belong only in `backend/.env`, which is git-ignored.
Scripts redact credentials before printing connection strings.
