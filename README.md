# OpsFlow

OpsFlow is Gustavo Gebhardt's personal demonstration project: a multi-tenant operations SaaS for small retailers and distributors. It covers inventory, customers, orders, a dashboard computed from stored data, and plan limits with sandbox billing.

This is not a commercial product. Demo companies, people, documents and catalog items are fictional.

## The idea

One square is one order. The Today screen shows the last 30 days, one column a day: ink squares have shipped, orange ones are waiting for someone, hollow ones still need confirmation. Pick a square, ship it, and the next order is already selected. The same square measures stock against its minimum, plan usage and what each role can do. The rules are in [DESIGN.md](frontend/DESIGN.md).

![Today](docs/screenshots/dashboard.png)

## Screenshots

| Home, with a grid anyone can try before signing in | Order |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Order](docs/screenshots/order.png) |

| Orders | Inventory |
| --- | --- |
| ![Orders](docs/screenshots/orders.png) | ![Inventory](docs/screenshots/inventory.png) |

| Plans | Team |
| --- | --- |
| ![Plans](docs/screenshots/billing.png) | ![Team](docs/screenshots/users.png) |

| Login | Today on a phone |
| --- | --- |
| ![Login](docs/screenshots/login.png) | <img src="docs/screenshots/dashboard-mobile.png" alt="Today on a phone" width="300"> |

## What it does

- Sign up a company, log in, and work inside that tenant only
- Roles: owner/admin, operator, viewer
- Today screen: every recent order as a square, the shipping queue, products below minimum and a 14-day revenue trend
- Command menu (Cmd+K) for products, customers, orders and screens
- Portuguese and English, desktop and phone, keyboard and screen reader
- Inventory with stock movements, low-stock alerts and CSV export
- Customers and orders with search, filters and pagination
- Plan tiers (Starter, Growth, Scale) with usage limits
- Sandbox checkout by card or Pix through a payment-provider interface
- Team management inside the tenant
- Optional S3-compatible file storage

## Architecture

```mermaid
flowchart LR
  Browser[Next.js UI] --> API[Spring Boot API]
  API --> PG[(PostgreSQL)]
  API --> Pay{PaymentProvider}
  Pay --> Sim[Simulated sandbox]
  Pay --> Stripe[Stripe adapter]
  API --> Files{FileStorage}
  Files --> Local[Local disk]
  Files --> S3[S3 / LocalStack]
```

The backend is a modular monolith. Spring Modulith verifies the boundaries:

- `identity` — signup, login, JWT, users
- `inventory` — products and stock movements
- `customers` — customer records
- `orders` — drafts, confirmation, fulfillment, cancellation
- `billing` — plans, checkout, signed idempotent webhooks
- `dashboard` — KPIs from stored orders, stock and customers
- `files` — local or S3 storage
- `shared` — tenant context, errors, pagination

Tenant isolation is enforced on the server from the JWT. The client never chooses the tenant id.

## Stack

- Java 25, Spring Boot 4.1.4, Spring Modulith 2.1.3
- Next.js 16.5.3, React 19, TypeScript strict
- PostgreSQL 16 and Flyway
- Docker Compose, LocalStack for S3

## Run locally with Docker

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). PostgreSQL stays on the Compose network and is not published on the host.

Demo login for the fictional company Casa Norte Distribuidora:

| Role | Email | Password |
| --- | --- | --- |
| Owner | `ana.souza@casanorte.demo` | `Demo@OpsFlow1` |
| Admin | `diego.alves@casanorte.demo` | `Demo@OpsFlow1` |
| Operator | `bruno.lima@casanorte.demo` | `Demo@OpsFlow1` |
| Viewer | `clara.mendes@casanorte.demo` | `Demo@OpsFlow1` |

A second tenant exists to show isolation: `marina.costa@ateliehorizonte.demo` / `Demo@OpsFlow1`.

## Run without Compose

Start PostgreSQL, then:

```bash
cd backend
SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run
```

```bash
cd frontend
npm install
npm run dev
```

Copy `.env.example` if you want to override defaults. Do not commit a real `.env`.

## Tests

```bash
cd backend && ./mvnw test
cd frontend && npm test
```

End-to-end smoke, with the stack already running:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

Backend integration tests use Testcontainers and PostgreSQL. They cover signup, tenant isolation, role authorization, order stock movements, concurrent confirmations, plan limits, file rules, and signed idempotent webhooks.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | empty | Use `demo` for the seeded local demo |
| `OPSFLOW_JWT_SECRET` | local demo secret | HMAC key for session tokens. Outside `demo`/`test`, the default value is rejected at startup |
| `OPSFLOW_PAYMENT_PROVIDER` | `simulated` | `simulated` or `stripe` |
| `OPSFLOW_WEBHOOK_SECRET` | local demo secret | HMAC for simulated webhooks. Outside `demo`/`test`, the default value is rejected at startup |
| `STRIPE_SECRET_KEY` | empty | Required for the Stripe adapter |
| `STRIPE_WEBHOOK_SECRET` | empty | Stripe webhook signing secret |
| `OPSFLOW_STORAGE_PROVIDER` | `local` | `local` or `s3` |
| `OPSFLOW_S3_ENDPOINT` | empty | Set to LocalStack or another S3-compatible endpoint |
| `OPSFLOW_DEMO_SEED` | `false` | Load fictional demo data on boot. The `demo` profile turns this on |

Simulated payments need no account. Pix in this mode returns a fake copy-and-paste payload and a confirm button.

To use live Stripe later, set `OPSFLOW_PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, and point Stripe webhooks at `/api/billing/webhooks/stripe`. Pix on Stripe also depends on the Stripe account supporting Pix.

To use real S3, set `OPSFLOW_STORAGE_PROVIDER=s3`, bucket, region and credentials, and leave `OPSFLOW_S3_ENDPOINT` empty.

## Deploy a demo online

This repository is meant to be run as containers. A single VPS or an AWS host with Docker is enough:

1. Provision a machine with Docker and Compose.
2. Clone the repository and copy `.env.example` to `.env`.
3. Replace `OPSFLOW_JWT_SECRET` and `OPSFLOW_WEBHOOK_SECRET`.
4. Set `OPSFLOW_PUBLIC_URL` and `OPSFLOW_CORS_ORIGINS` to the public frontend URL.
5. Set `NEXT_PUBLIC_API_URL` to the public API URL and rebuild the frontend image.
6. Put Caddy, nginx or an AWS load balancer in front for HTTPS.
7. Keep PostgreSQL on a private network and back up the volume.

Do not start a public host with the `demo` profile or the default JWT/webhook secrets. The API refuses to boot outside `demo` and `test` when those defaults are still in place. Live card or Pix collection requires the Stripe variables above. Keep PostgreSQL unpublished.

## License

Personal demonstration project. No warranty is provided.
