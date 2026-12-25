# Tech Stack

Project: **Quản lý nhà hàng tiệc cưới** (wedding restaurant management).

> Items marked **(new)** were added in the latest pass and need your confirmation.
> Items marked **(?)** are unclear or conflicting.

## Overview

| Layer | Choice |
| --- | --- |
| Web frontend | ReactJS + TypeScript |
| Web backend | NodeJS + TypeScript (Next.js), Python for reports |
| Mobile app | Kotlin, Android, Jetpack Compose |
| Database | PostgreSQL (shared by web and app) |
| API | REST + OpenAPI, shared by web and app |
| Package manager | pnpm |

## Web

### Frontend

- ReactJS + TypeScript
- Package manager: pnpm
- Bun: runtime / test runner / bundler
- Build tool: Vite
- Routing: React Router
- Server state: TanStack Query
- UI: Tailwind CSS + shadcn/ui
- Forms and validation: React Hook Form + Zod
- Tables and charts: TanStack Table, Recharts **(new)**
- Calendar / scheduling view for hall bookings: FullCalendar **(new)**
- Internationalization: i18next, Vietnamese default and English **(new)**
- Date handling: date-fns, timezone `Asia/Ho_Chi_Minh` **(new)**
- Accessibility: keyboard navigation, labeled forms, WCAG AA contrast **(new)**

### Backend

- NodeJS + TypeScript, pnpm
- Framework: NextJS
- Python: reports, statistics and data export (revenue, Excel/PDF invoices)
- ORM / migrations: Prisma
- API: REST, documented with OpenAPI/Swagger, shared by the web and the mobile app
- Auth: JWT (access + refresh token), role-based access control
- Roles: Admin, Manager, Reception, Accountant
- Validation: Zod schemas shared with the frontend **(new)**
- Background jobs: BullMQ + Redis, for reminders and report generation **(new)**
- Email: Resend or SMTP, for booking confirmations **(new)**
- SMS / Zalo notifications for customer reminders **(new)**
- Payment gateway: VNPay and MoMo for deposits **(new)**
- File storage: S3-compatible bucket (contracts, menu images) **(new)**
- Realtime: Server-Sent Events or WebSocket, to avoid double booking **(new)**
- Logging: pino, structured JSON **(new)**

### Database

- PostgreSQL (one database shared by web and app)
- Migrations: Prisma Migrate, versioned in git **(new)**
- Double-booking guard: exclusion constraint on hall + time range **(new)**
- Money stored as integer VND (no floats) **(new)**
- Soft delete and audit log (who changed what, when) **(new)**
- Backups: nightly `pg_dump`, tested restore **(new)**
- Seed data for local development **(new)**

## App

- Kotlin, Android, with Jetpack Compose
- Frontend/Backend: Kotlin + Integration, meaning the app consumes the same REST API as the web. Alternatives: Ktor as a Kotlin backend, or Kotlin Multiplatform
- Networking: Retrofit + OkHttp, kotlinx.serialization
- Database: PostgreSQL (through the backend API; the app does not connect to it directly)
- Local cache: Room
- Dependency injection: Hilt **(new)**
- Architecture: MVVM + Kotlin Flow, single-activity navigation **(new)**
- Secure token storage: EncryptedSharedPreferences / Keystore **(new)**
- Push notifications: Firebase Cloud Messaging **(new)**
- Target users: staff on the floor (check booking, update table status) **(new)**

## Core modules

| Module | Examples |
| --- | --- |
| Hall (sảnh) | hall list, capacity, price per table, availability |
| Booking (đặt tiệc) | customer, date and shift, number of tables, deposit |
| Menu and services | dishes, set menus, extras (decor, MC, band) |
| Payment and invoice | deposit, final payment, invoice printing |
| Reports | monthly revenue, hall utilization rate |
| Users and roles | staff accounts, permissions |
| Customers **(new)** | contact info, booking history, notes |
| Staff and shifts **(new)** | schedule per event, assignment |
| Inventory **(new)** | ingredients, drinks, stock per event |
| Notifications **(new)** | confirmation, deposit due date, event reminder |

## Security

- Passwords hashed with argon2 or bcrypt **(new)**
- HTTPS everywhere, secure and HttpOnly cookies for the web refresh token **(new)**
- Role checks on the server for every endpoint, never only in the UI **(new)**
- Rate limiting on login and public endpoints **(new)**
- Secrets in environment variables, never committed; `.env.example` only **(new)**
- Dependency scanning: Dependabot **(new)**

## Tooling

- Git + GitHub, branch `main`, feature branches and pull requests
- Lint / format: ESLint + Prettier (web/backend), ktlint (Kotlin), Ruff (Python)
- Tests: Vitest (web/backend), JUnit (Kotlin), pytest (Python)
- End-to-end tests: Playwright **(new)**
- Local environment: Docker Compose (PostgreSQL + backend)
- CI: GitHub Actions (lint, test, build)
- Git hooks: Husky + lint-staged **(new)**
- Commit style: Conventional Commits **(new)**
- API client generation from the OpenAPI spec for web and Kotlin **(new)**

## Deployment and operations

- Web + backend: Vercel, or a VPS with Docker **(new)**
- Database: managed PostgreSQL (Neon, Supabase or RDS) **(new)**
- Environments: `local`, `staging`, `production` **(new)**
- Android: signed APK/AAB through GitHub Releases or Play Store **(new)**
- Monitoring and errors: Sentry **(new)**
- Health check endpoint and uptime monitor **(new)**

## Documentation

- `STACK.md`: tech choices (this file)
- `STRUCTURE.md`: structure of web, app and database
- `docs/`: ERD, API spec, user flows, report (if this is a course project) **(new)**
- README: setup steps and run commands **(new)**

## Suggested repository layout

```text
QuanLyNhaHangTiecCuoi/
├── web/        # React + TypeScript
├── server/     # Node backend (+ python/ for reports)
├── app/        # Kotlin Android app
├── docs/       # design, ERD, API docs
├── docker-compose.yml
├── STACK.md
└── STRUCTURE.md
```

## Open questions

1. **(?)** Next.js is itself a React framework with routing and server code. Together with Vite + React Router it overlaps. Choose one: Next.js for both web and backend, or Vite + React Router for the frontend with a separate Node API.
2. **(?)** Does "Bun" replace Node at runtime, or is it only the test runner?
3. Is the app Android only, or also iOS (Kotlin Multiplatform)?
4. Which payment gateways and notification channels do you really need (VNPay, MoMo, SMS, Zalo, email)?
5. Is this a course project (needs a report and demo) or a real deployment (needs hosting and backups)?
