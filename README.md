# AquaSentinel (AquaSync) — Water Loss Reporting & Response Platform

> "Turn community water-loss reports into trackable repairs."

AquaSentinel is a location-aware public water-loss reporting and field-response management platform built with **Java Spring Boot** and **React (Vite)**. Residents can report leaking public taps, damaged pipelines, and overflowing tanks; coordinators triage reports, screen authenticity signals, link duplicates, and dispatch technicians; and field technicians update repair progress and submit completion evidence.

---

## Tech Stack

- **Backend (`AquaSync/`)**: Java 17, Spring Boot 4.2.0, Spring Web MVC, Spring Security (stateless JWT via `jjwt 0.12.6`), Spring Data JPA, Hibernate, MySQL, `metadata-extractor` (EXIF metadata reading), Lombok
- **Frontend (`AquaSync/frontend/`)**: React 18, JavaScript, Vite 6, React Router 6, Axios, Bootstrap 5, Recharts, React Leaflet + OpenStreetMap, Lucide React

---

## Application Screenshots

### Landing Page
<p align="center">
  <img src="screenshots/landing-page.png.png" alt="AquaSentinel Landing Page" width="820" />
</p>
Public civic-tech entry page presenting the AquaSentinel tagline, water-loss problem statement, three-role workflow overview, platform capabilities, UN SDG 6 and SDG 11 alignment, and calls to action for reporting and login.

### Login Page
<p align="center">
  <img src="screenshots/login-page.png.png" alt="AquaSentinel Login Page" width="820" />
</p>
JWT-based authentication screen for residents, coordinators, field technicians, and administrators, redirecting each authenticated user to their role-specific dashboard. Staff accounts (`@aquasync.com`) are provisioned by an administrator.

### Reporter Dashboard
<p align="center">
  <img src="screenshots/reporter-dashboard.png.png" alt="AquaSentinel Reporter Dashboard" width="820" />
</p>
Resident workspace summarizing total submitted reports, pending reviews, issues under inspection or repair, resolved issues, a status distribution chart, recent activity, report history, and quick access to submit new geo-tagged leakage reports and post-resolution feedback.

### Coordinator Dashboard
<p align="center">
  <img src="screenshots/coordinator-dashboard.png.png" alt="AquaSentinel Coordinator Dashboard" width="820" />
</p>
Operational control panel displaying live KPIs (total, pending, critical/high, resolved reports, active work orders, technician availability, average response/resolution times, and estimated active daily water loss) alongside Recharts visualizations and links to issue management, duplicate linking, authenticity screening, and dispatch.

### Technician Dashboard
<p align="center">
  <img src="screenshots/technician-dashboard.png.png" alt="AquaSentinel Technician Dashboard" width="820" />
</p>
Field technician workspace showing only work orders assigned to the signed-in technician, organized by status (`Accepted`, `Inspecting`, `In Progress`, `Resolved`) with priority badges, target completion dates, and access to inspection notes, site directions, and completion evidence submission.

### Admin Dashboard
<p align="center">
  <img src="screenshots/admin-dashboard.png.png" alt="AquaSentinel Admin Dashboard" width="820" />
</p>
Administrator user management portal for viewing all registered accounts, provisioning Coordinator and Field Technician staff accounts (`@aquasync.com`), and removing accounts when needed.

---

## Project Structure

```text
AquaSync/                           # Git repository root
├── screenshots/                    # Application screenshots used in this README
├── README.md                       # Main repository README
└── AquaSync/                       # Full-stack Spring Boot + React application
    ├── pom.xml                     # Maven configuration (Java 17, Spring Boot 4.2.0)
    ├── mvnw / mvnw.cmd             # Maven wrapper
    ├── src/main/java/com/aquasync/ # Controllers, services, entities, repositories, JWT security
    ├── src/main/resources/
    │   └── application-example.properties
    ├── BACKEND_AUDIT.md            # Backend capability audit and changelog
    ├── README.md                   # Subfolder technical reference
    └── frontend/                   # React + Vite application
        ├── .env.example
        ├── package.json
        ├── vite.config.js
        └── src/
            ├── api/                # Axios client, JWT interceptors, and API service modules
            ├── components/         # Layout, Map, Timeline, Badges, Intelligence, Screening
            ├── context/            # AuthContext and ToastContext
            ├── pages/              # Landing, Auth, Reporter, Coordinator, Technician, Admin
            └── utils/              # Enum labels, formatters, and color helpers
```

---

## Getting Started (Local Setup)

### Prerequisites
- **Java 17+** (or compatible JDK)
- **Node.js 18+** and **npm**
- **MySQL 8.0+** running locally on `localhost:3306`

### 1. Clone the Repository
```powershell
git clone https://github.com/mahayel374-pixel/AquaSync.git
cd AquaSync\AquaSync
```

### 2. Configure the Backend (Spring Boot)
`src/main/resources/application.properties` is intentionally excluded from Git to prevent committing credentials.

1. Copy the template file:
   ```powershell
   copy src\main\resources\application-example.properties src\main\resources\application.properties
   ```
2. Set the required environment variables before starting the backend (never commit real passwords or JWT secrets):

   **PowerShell (Windows):**
   ```powershell
   $env:DB_URL = "jdbc:mysql://localhost:3306/aquasentinel_db?createDatabaseIfNotExist=true"
   $env:DB_USERNAME = "YOUR_DB_USERNAME"
   $env:DB_PASSWORD = "YOUR_DB_PASSWORD"
   $env:APP_JWT_SECRET = "REPLACE_WITH_SECURE_RANDOM_SECRET_AT_LEAST_32_CHARS"

   # Optional — only needed when bootstrapping an empty DB with no admin account yet:
   $env:APP_ADMIN_SEED_ENABLED = "true"
   $env:APP_ADMIN_SEED_EMAIL = "admin@aquasync.com"
   $env:APP_ADMIN_SEED_PASSWORD = "REPLACE_WITH_STRONG_ADMIN_PASSWORD"
   ```

   **Bash (macOS / Linux):**
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/aquasentinel_db?createDatabaseIfNotExist=true"
   export DB_USERNAME="YOUR_DB_USERNAME"
   export DB_PASSWORD="YOUR_DB_PASSWORD"
   export APP_JWT_SECRET="REPLACE_WITH_SECURE_RANDOM_SECRET_AT_LEAST_32_CHARS"

   # Optional — only needed when bootstrapping an empty DB with no admin account yet:
   export APP_ADMIN_SEED_ENABLED="true"
   export APP_ADMIN_SEED_EMAIL="admin@aquasync.com"
   export APP_ADMIN_SEED_PASSWORD="REPLACE_WITH_STRONG_ADMIN_PASSWORD"
   ```

   > **Important:**
   > - `JwtService` fails fast on startup if `APP_JWT_SECRET` is missing or shorter than `32` UTF-8 bytes.
   > - `DataSeeder` has no hardcoded default admin password — if the admin account does not already exist and `APP_ADMIN_SEED_PASSWORD` is blank, seeding is safely skipped.
   > - Hibernate (`ddl-auto=update`) automatically creates/updates required tables (including `notifications`) in `aquasentinel_db`.

3. Run the Spring Boot backend:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   The API starts on **`http://localhost:8080`**.

### 3. Configure and Run the Frontend (React + Vite)
Open a second terminal:
```powershell
cd AquaSync\frontend
copy .env.example .env
npm install
npm run dev
```
By default, `frontend/.env.example` sets `VITE_API_BASE_URL=http://localhost:8080`. Open **`http://localhost:5173`**.

To build the production bundle:
```powershell
npm run build
```

---

## Roles & Account Provisioning
- **Admin (`ADMIN`)**: Bootstrapped once via `APP_ADMIN_SEED_ENABLED=true` and `APP_ADMIN_SEED_PASSWORD`; provisions Coordinator and Technician accounts (`@aquasync.com`) from `/admin/users`.
- **Coordinator (`COORDINATOR`)**: Reviews, prioritizes, triages, screens authenticity, links duplicates, assigns available technicians with due dates, and monitors service performance analytics.
- **Technician (`TECHNICIAN`)**: Views only assigned work orders, follows the validated workflow (`ACCEPTED -> INSPECTING -> IN_PROGRESS -> RESOLVED`), uploads completion evidence photos, and submits repair notes.
- **Reporter (`REPORTER`)**: Self-registers at `/register` using a personal email (`@aquasync.com` is blocked from self-registration), submits water-loss reports with map location and optional photo, tracks status timelines and notifications, and submits feedback after resolution.

---

## API Endpoint Reference

| Domain | Method | Route | Access |
|---|---|---|---|
| Auth | `POST` | `/api/auth/register` | Public (`REPORTER` only; blocks `@aquasync.com`) |
| Auth | `POST` | `/api/auth/login` | Public |
| Auth | `GET` | `/api/auth/me` | Authenticated |
| Admin | `GET/POST/DELETE` | `/api/admin/users` | `ADMIN` |
| Reporter | `POST` | `/api/reporter/issues` | `REPORTER` |
| Reporter | `POST` | `/api/reporter/issues/{id}/upload-photo` | `REPORTER` (owner) |
| Reporter | `GET` | `/api/reporter/issues` / `/my` | `REPORTER` |
| Reporter | `GET` | `/api/reporter/issues/{id}` | Authorized viewer |
| Reporter | `POST` | `/api/reporter/issues/{id}/feedback` | `REPORTER` (owner, `RESOLVED`, once) |
| Issues | `GET` | `/api/issues` (search, filter, sort, page) | `COORDINATOR`, `ADMIN` |
| Issues | `GET` | `/api/issues/{issueId}` | Owner, assigned `TECHNICIAN`, `COORDINATOR`, `ADMIN` |
| Issues | `GET` | `/api/issues/{issueId}/events` | Owner, assigned `TECHNICIAN`, `COORDINATOR`, `ADMIN` |
| Issues | `GET` | `/api/issues/map` | Authenticated |
| Issues | `GET` | `/api/issues/nearby` | Authenticated |
| Issues | `GET` | `/api/issues/{issueId}/intelligence` | Authorized viewer |
| Issues | `GET` | `/api/issues/{issueId}/authenticity` | `COORDINATOR`, `ADMIN` |
| Issues | `PUT` | `/api/issues/{issueId}/mark-fake` | `COORDINATOR`, `ADMIN` |
| Issues | `PUT` | `/api/issues/{issueId}/duplicate/{originalIssueId}` | `COORDINATOR`, `ADMIN` |
| Coordinator | `GET` | `/api/coordinator/issues` | `COORDINATOR`, `TECHNICIAN`, `ADMIN` |
| Coordinator | `GET` | `/api/coordinator/technicians` | `COORDINATOR`, `ADMIN` |
| Coordinator | `GET` | `/api/coordinator/issues/{issueId}/potential-duplicates` | `COORDINATOR`, `ADMIN` |
| Coordinator | `PATCH` | `/api/coordinator/issues/{issueId}/triage` | `COORDINATOR`, `ADMIN` |
| Coordinator | `POST` | `/api/coordinator/issues/{issueId}/priority` | `COORDINATOR`, `ADMIN` |
| Coordinator | `POST` | `/api/coordinator/issues/{issueId}/assign` | `COORDINATOR`, `ADMIN` |
| Coordinator | `POST` | `/api/coordinator/issues/{issueId}/verify` | `COORDINATOR`, `ADMIN` |
| Coordinator | `POST` | `/api/coordinator/issues/{issueId}/duplicate` | `COORDINATOR`, `ADMIN` |
| Technician | `GET` | `/api/technician/work-orders` | `TECHNICIAN` |
| Technician | `GET` | `/api/technician/work-orders/{id}` | `TECHNICIAN` (owner) |
| Technician | `PATCH` | `/api/technician/work-orders/{id}/status` | `TECHNICIAN` (owner) |
| Technician | `POST` | `/api/technician/work-orders/{id}/upload-evidence` | `TECHNICIAN` (owner) |
| Technician | `POST` | `/api/technician/work-orders/{id}/resolve` | `TECHNICIAN` (owner) |
| Analytics | `GET` | `/api/reports/service-performance` | `COORDINATOR`, `ADMIN` |
| Notifications | `GET` | `/api/notifications` | Authenticated |
| Notifications | `GET` | `/api/notifications/unread-count` | Authenticated |
| Notifications | `PATCH` | `/api/notifications/{id}/read` | Authenticated (owner) |
| Notifications | `PATCH` | `/api/notifications/read-all` | Authenticated |

---

## Key Disclaimers & Security Notes
- **Smart Water Intelligence**: Liters/hour and daily water-loss metrics are **rule-based estimates**, not measured water flow or claimed actual water saved.
- **Authenticity Screening**: Uses transparent rule-based signals to assist manual coordinator review (not a trained machine learning model). Nearby reports from different residents are never treated as fake evidence, and accounts are not automatically frozen.
- **GeoTrack Map**: GPS coordinates identify the reported issue location only; continuous technician tracking is not implemented.
- **Secrets**: Never commit `.env`, `application.properties`, real database passwords, or JWT secrets. In production, configure CORS allowed origins for your deployed domain and use persistent object storage for uploaded images.
