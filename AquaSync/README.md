# AquaSentinel (AquaSync) — Water Loss Reporting & Response Platform

> "Turn community water-loss reports into trackable repairs."

Full-stack civic-tech application combining the existing **Java Spring Boot** backend with a complete **React (Vite)** frontend integrated against live REST APIs, JWT authentication, OpenStreetMap (`react-leaflet`), Recharts analytics, and Bootstrap 5.

## Screenshots

### Landing Page
Overview of the AquaSentinel (AquaSync) platform and entry points for residents and staff.

![Landing Page](../screenshots/landing-page.png.png)

### Login Page
Authentication page for residents, coordinators, technicians, and administrators.

![Login Page](../screenshots/login-page.png.png)

### Reporter Dashboard
Resident workspace for submitting water-loss reports and tracking repair progress.

![Reporter Dashboard](../screenshots/reporter-dashboard.png.png)

### Coordinator Dashboard
Operations workspace for triaging reports, reviewing potential duplicates, assigning technicians, and monitoring service performance.

![Coordinator Dashboard](../screenshots/coordinator-dashboard.png.png)

### Technician Dashboard
Field-response workspace for managing assigned work orders, updating status, uploading evidence, and resolving issues.

![Technician Dashboard](../screenshots/technician-dashboard.png.png)

### Admin Dashboard
Administration workspace for managing platform users and staff accounts.

![Admin Dashboard](../screenshots/admin-dashboard.png.png)

## Project Structure

```
AquaSync/
├── src/main/java/com/aquasync/      # Spring Boot backend (controllers, services, entities, repos, security)
├── src/main/resources/
│   ├── application.properties       # Local DB config (do not commit secrets)
│   └── application-example.properties
├── frontend/                        # React + Vite frontend
│   ├── .env.example
│   ├── vite.config.js
│   └── src/
│       ├── api/                     # Axios client, interceptors & endpoint services
│       ├── components/              # Layout, Map, Timeline, Badges, Intelligence, Screening
│       ├── context/                 # AuthContext & ToastContext
│       ├── pages/                   # Landing, Auth, Reporter, Coordinator, Technician, Admin
│       └── utils/                   # Formatters & domain enums
├── BACKEND_AUDIT.md                 # Full backend audit & changelog
└── README.md
```

## Database Notes
- Uses MySQL (`aquasentinel_db`, auto-created via `createDatabaseIfNotExist=true` and `spring.jpa.hibernate.ddl-auto=update`).
- A new `notifications` table is created automatically on startup by Hibernate.
- Bootstrap admin account is configured via environment variables (no hardcoded credentials are stored in source or documentation):
  - `APP_ADMIN_SEED_ENABLED`: Enables or disables bootstrap admin seeding on startup.
  - `APP_ADMIN_SEED_EMAIL`: Sets the email address for the bootstrap admin account.
  - `APP_ADMIN_SEED_PASSWORD`: Sets the password for the bootstrap admin account (if unset or blank, seeding is skipped; existing admin accounts are preserved and never overwritten).
  - Create Coordinator and Technician accounts (`@aquasync.com`) from the **Admin Dashboard** (`/admin/users`).
  - Residents self-register from `/register` using personal emails.

## Running the Backend (Spring Boot)

1. Ensure MySQL is running on `localhost:3306`.
2. Set the required environment variables (see [application-example.properties](src/main/resources/application-example.properties) — never commit real credentials or JWT secrets):
   ```powershell
   $env:DB_URL = "jdbc:mysql://localhost:3306/aquasentinel_db?createDatabaseIfNotExist=true"
   $env:DB_USERNAME = "YOUR_DB_USERNAME"
   $env:DB_PASSWORD = "YOUR_DB_PASSWORD"
   $env:APP_JWT_SECRET = "REPLACE_WITH_SECURE_RANDOM_SECRET_AT_LEAST_32_CHARS"
   # Optional (only needed when bootstrapping a brand-new empty DB without an admin user):
   # $env:APP_ADMIN_SEED_ENABLED = "true"
   # $env:APP_ADMIN_SEED_PASSWORD = "REPLACE_WITH_STRONG_ADMIN_PASSWORD"
   ```
   > Startup will safely fail fast if `APP_JWT_SECRET` is missing or shorter than 32 UTF-8 bytes.
3. From the project root:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   Backend starts on `http://localhost:8080`.

## Running the Frontend (React + Vite)

1. Open a second terminal and navigate to the backend project root (`AquaSync/`).
2. Move into `frontend/`, configure the environment file, install dependencies, and start the dev server:
   ```powershell
   cd frontend
   copy .env.example .env
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173`.

## API Endpoint Reference

| Domain | Method | Route | Access |
|---|---|---|---|
| Auth | `POST` | `/api/auth/register` | Public (REPORTER only, blocks `@aquasync.com`) |
| Auth | `POST` | `/api/auth/login` | Public |
| Auth | `GET` | `/api/auth/me` | Authenticated |
| Admin | `GET/POST/DELETE` | `/api/admin/users` | ADMIN |
| Reporter | `POST` | `/api/reporter/issues` | REPORTER |
| Reporter | `POST` | `/api/reporter/issues/{id}/upload-photo` | REPORTER (owner) |
| Reporter | `GET` | `/api/reporter/issues/my` | REPORTER |
| Reporter | `POST` | `/api/reporter/issues/{id}/feedback` | REPORTER (owner, RESOLVED, once) |
| Issues | `GET` | `/api/issues` (search, filter, sort, page) | COORDINATOR, ADMIN |
| Issues | `GET` | `/api/issues/{id}` | Owner, assigned TECH, COORD, ADMIN |
| Issues | `GET` | `/api/issues/{id}/events` | Owner, assigned TECH, COORD, ADMIN |
| Issues | `GET` | `/api/issues/map` | Authenticated |
| Issues | `GET` | `/api/issues/nearby` | Authenticated |
| Issues | `GET` | `/api/issues/{id}/intelligence` | Authorized viewer |
| Issues | `GET` | `/api/issues/{id}/authenticity` | COORDINATOR, ADMIN |
| Issues | `PUT` | `/api/issues/{id}/mark-fake` | COORDINATOR, ADMIN |
| Issues | `PUT` | `/api/issues/{id}/duplicate/{origId}` | COORDINATOR, ADMIN |
| Coordinator | `GET` | `/api/coordinator/issues` | COORDINATOR, TECHNICIAN, ADMIN |
| Coordinator | `GET` | `/api/coordinator/technicians` | COORDINATOR, ADMIN |
| Coordinator | `GET` | `/api/coordinator/issues/{id}/potential-duplicates` | COORDINATOR, ADMIN |
| Coordinator | `PATCH` | `/api/coordinator/issues/{id}/triage` | COORDINATOR, ADMIN |
| Coordinator | `POST` | `/api/coordinator/issues/{id}/priority` | COORDINATOR, ADMIN |
| Coordinator | `POST` | `/api/coordinator/issues/{id}/assign` | COORDINATOR, ADMIN |
| Coordinator | `POST` | `/api/coordinator/issues/{id}/verify` | COORDINATOR, ADMIN |
| Coordinator | `POST` | `/api/coordinator/issues/{id}/duplicate` | COORDINATOR, ADMIN |
| Technician | `GET` | `/api/technician/work-orders` | TECHNICIAN |
| Technician | `GET` | `/api/technician/work-orders/{id}` | TECHNICIAN (owner) |
| Technician | `PATCH` | `/api/technician/work-orders/{id}/status` | TECHNICIAN (owner) |
| Technician | `POST` | `/api/technician/work-orders/{id}/upload-evidence` | TECHNICIAN (owner) |
| Technician | `POST` | `/api/technician/work-orders/{id}/resolve` | TECHNICIAN (owner) |
| Analytics | `GET` | `/api/reports/service-performance` | COORDINATOR, ADMIN |
| Notifications | `GET` | `/api/notifications` | Authenticated |
| Notifications | `GET` | `/api/notifications/unread-count` | Authenticated |
| Notifications | `PATCH` | `/api/notifications/{id}/read` | Authenticated (owner) |
| Notifications | `PATCH` | `/api/notifications/read-all` | Authenticated |

## Key Notes & Disclaimers
- **Smart Water Intelligence**: All liters/hour and daily water-loss metrics are **rule-based estimates**, never measured water flow or claimed actual water saved.
- **Authenticity Screening**: Uses transparent rule-based signals for human coordinator review only (not machine learning). Nearby reports from different residents are never treated as fake evidence, and no account is auto-frozen.
- **GeoTrack Map**: GPS identifies the reported location only; continuous technician tracking is not implemented.
- **Secrets**: Never commit real database passwords or JWT secrets. Provide `app.jwt.secret` and datasource credentials via environment variables in production.
