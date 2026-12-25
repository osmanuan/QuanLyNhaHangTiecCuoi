# WEB

Folders are grouped by feature, so the layout stays valid whether you finish with Next.js or Vite + a separate Node API (see the open question in `STACK.md`).

## Folders

```text
web/
├── src/
│   ├── app/                # routes, layouts, providers
│   ├── features/           # one folder per module
│   │   ├── auth/
│   │   ├── halls/
│   │   ├── bookings/
│   │   ├── menu/           # dishes, set menus
│   │   ├── services/
│   │   ├── payments/
│   │   ├── customers/
│   │   ├── reports/
│   │   └── users/
│   ├── components/         # shared UI (shadcn/ui wrappers, tables, dialogs)
│   ├── lib/                # api client, formatters (VND, date), zod schemas
│   ├── hooks/
│   ├── i18n/               # vi.json, en.json
│   └── styles/
├── public/
└── tests/                  # Vitest + Playwright
server/
├── src/
│   ├── modules/            # auth, halls, bookings, menu, payments, ...
│   │   └── <module>/       # controller, service, schema (Zod), repository
│   ├── jobs/               # reminders, report generation
│   ├── middleware/         # auth, role guard, rate limit, error handler
│   └── lib/                # prisma client, logger, mailer, payment gateways
├── prisma/                 # schema.prisma, migrations/, seed.ts
├── python/                 # reports, Excel/PDF export
└── tests/
```

## Screens and routes

| Route | Screen | Roles |
| --- | --- | --- |
| `/login` | Sign in | all |
| `/` | Dashboard: today's events, pending deposits, revenue this month | all staff |
| `/bookings` | Booking list with filters (date, hall, status) | Reception, Manager, Admin |
| `/bookings/new` | Create booking: customer, hall, shift, tables, menu, services | Reception, Manager |
| `/bookings/:id` | Detail: menu, services, payments, status timeline, print contract | Reception, Manager, Accountant |
| `/calendar` | Hall x shift calendar showing free and booked slots | all staff |
| `/halls` | Manage halls and prices | Manager, Admin |
| `/menu` | Dishes, set menus, service catalog | Manager, Admin |
| `/customers` | Customer list and booking history | Reception, Manager |
| `/payments` | Deposits, final payments, refunds, invoices | Accountant, Manager |
| `/reports` | Revenue, hall utilization, popular dishes, export Excel/PDF | Manager, Accountant, Admin |
| `/users` | Staff accounts and roles | Admin |
| `/settings` | Shifts, penalty rules, language, notification templates | Admin |

## Shared UI behavior

- Money always shown as `1.250.000 ₫` (VND, integer, no decimals).
- Booking status colors: Pending, Deposited, Confirmed, Completed, Cancelled.
- Booking form blocks a hall + shift + date that is already taken, and shows who holds it.
- Every table supports search, sorting, pagination and CSV/Excel export.
- Destructive actions (cancel booking, delete dish) need a confirmation dialog.
- Print views for contract, invoice and event order (A4).
- Responsive: usable on a tablet at reception; full layout on desktop.

# APP

Android, Kotlin, Jetpack Compose. Used by floor staff and managers, not by customers.

## Folders

```text
app/
└── src/main/java/.../
    ├── data/
    │   ├── remote/         # Retrofit API interfaces, DTOs
    │   ├── local/          # Room entities, DAOs
    │   └── repository/     # single source of truth per feature
    ├── domain/             # models, use cases
    ├── ui/
    │   ├── navigation/
    │   ├── theme/
    │   ├── components/     # shared composables
    │   └── screens/
    │       ├── login/
    │       ├── home/
    │       ├── bookings/
    │       ├── halls/
    │       ├── payments/
    │       └── profile/
    ├── di/                 # Hilt modules
    └── util/               # VND and date formatters, token store
```

## Screens

| Screen | Purpose |
| --- | --- |
| Login | Sign in with email and password, token kept in Keystore |
| Home | Today's events and upcoming bookings |
| Booking list | Filter by date, hall, status; pull to refresh |
| Booking detail | Menu, services, payments, update status, call customer |
| Hall calendar | Check availability by hall and shift |
| Payment entry | Record a cash deposit or final payment, show receipt |
| Notifications | Reminders pushed through FCM |
| Profile | Language, sign out |

## Behavior

- Read-only access works offline from the Room cache; changes need a connection.
- All data comes from the shared REST API, with no direct database access.
- A 401 response triggers one refresh-token attempt, then returns to Login.
- Same role rules as the web: the server decides, the app only hides buttons.

# DATABASE

PostgreSQL, one schema, managed with Prisma Migrate.

## Entity relationships

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    CUSTOMERS ||--o{ BOOKINGS : places
    HALLS ||--o{ BOOKINGS : hosts
    SHIFTS ||--o{ BOOKINGS : "time slot"
    BOOKINGS ||--o{ BOOKING_DISHES : includes
    DISHES ||--o{ BOOKING_DISHES : "ordered in"
    BOOKINGS ||--o{ BOOKING_SERVICES : includes
    SERVICES ||--o{ BOOKING_SERVICES : "used in"
    BOOKINGS ||--o{ PAYMENTS : "paid by"
    BOOKINGS ||--o| INVOICES : "billed by"
    BOOKINGS ||--o{ STAFF_ASSIGNMENTS : staffed
    USERS ||--o{ STAFF_ASSIGNMENTS : works
    USERS ||--o{ AUDIT_LOGS : performs
    BOOKINGS ||--o{ NOTIFICATIONS : triggers
```

## Tables

| Table | Key columns |
| --- | --- |
| `users` | id, email (unique), password_hash, full_name, role, is_active |
| `customers` | id, full_name, phone, email, address, note |
| `halls` | id, name, floor, max_tables, min_price_per_table, status |
| `shifts` | id, name (Trưa, Tối), start_time, end_time |
| `bookings` | id, code (unique), customer_id, hall_id, shift_id, event_date, groom_name, bride_name, table_count, spare_tables, table_price, deposit_amount, status, note, created_by |
| `dishes` | id, name, category, unit_price, is_active |
| `booking_dishes` | booking_id, dish_id, quantity, unit_price (snapshot) |
| `services` | id, name, unit, unit_price, is_active |
| `booking_services` | booking_id, service_id, quantity, unit_price (snapshot) |
| `payments` | id, booking_id, type (deposit, final, refund), amount, method (cash, transfer, vnpay, momo), gateway_ref, status, paid_at |
| `invoices` | id, booking_id, number (unique), subtotal, penalty, total, issued_at |
| `staff_assignments` | booking_id, user_id, duty |
| `notifications` | id, booking_id, channel (email, sms, zalo, push), template, status, sent_at |
| `audit_logs` | id, user_id, entity, entity_id, action, before, after, created_at |

Inventory (phase 2): `inventory_items`, `inventory_movements`.

## Rules and constraints

- Every table has `id`, `created_at`, `updated_at`; `deleted_at` for soft delete where history matters.
- Money columns are `integer` in VND, never float.
- `booking_dishes` and `booking_services` copy the price at booking time, so later price changes do not alter old bookings.
- No double booking: unique partial index on `(hall_id, shift_id, event_date)` where `status <> 'cancelled'`.
- `table_count + spare_tables <= halls.max_tables`.
- `bookings.status` flow: `pending` → `deposited` → `confirmed` → `completed`, or `cancelled` at any step before `completed`.
- `payments.amount > 0`; total of non-refund payments cannot exceed the invoice total.
- Indexes: `bookings(event_date)`, `bookings(customer_id)`, `payments(booking_id)`, `customers(phone)`.
- Status and role values stored as Postgres enums (or checked text) and mirrored in Zod.

## Seed data (local development)

- 1 admin, 1 manager, 1 reception, 1 accountant account.
- 3 halls, 2 shifts (Trưa 10:30-14:00, Tối 17:30-21:30).
- About 20 dishes across starter, main, dessert, drinks; 5 services.
- 10 sample customers and 15 bookings across all statuses.

# API (shared by web and app)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| Halls | `GET /halls`, `GET /halls/availability?date=`, `POST /halls`, `PATCH /halls/:id` |
| Bookings | `GET /bookings`, `POST /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id`, `POST /bookings/:id/cancel` |
| Menu | `GET /dishes`, `POST /dishes`, `PATCH /dishes/:id`, same for `/services` |
| Payments | `POST /bookings/:id/payments`, `GET /payments`, `POST /payments/vnpay/callback` |
| Invoices | `POST /bookings/:id/invoice`, `GET /invoices/:id/pdf` |
| Customers | `GET /customers`, `POST /customers`, `GET /customers/:id` |
| Reports | `GET /reports/revenue?from=&to=`, `GET /reports/hall-utilization`, `GET /reports/export` |
| Users | `GET /users`, `POST /users`, `PATCH /users/:id` (Admin only) |

Conventions: JSON, `camelCase` fields, ISO 8601 dates, pagination with `?page=&pageSize=`, errors as `{ code, message, details }`.
