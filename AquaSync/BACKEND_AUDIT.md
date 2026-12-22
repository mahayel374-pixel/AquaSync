# AquaSentinel (AquaSync) — Backend Capability Audit & Changes

## 1. Existing Architecture Overview
- **Framework**: Java 17, Spring Boot `4.2.0`, Spring Web MVC, Spring Security (Stateless JWT via `jjwt 0.12.6`), Spring Data JPA, Hibernate, MySQL (`aquasentinel_db`).
- **Roles** (`com.aquasync.entity.Role`): `REPORTER`, `COORDINATOR`, `TECHNICIAN`, `ADMIN`.
- **Bootstrap Account** (`DataSeeder.java`): `admin@aquasync.com` (`ADMIN`). Staff emails (`@aquasync.com`) cannot self-register; Admins create Coordinators & Technicians via `/api/admin/users`.
- **Entities**: `User`, `WaterIssue`, `WorkOrder`, `Resolution`, `IssueEvent`, `IssueMedia`, `Feedback`, **+ new `Notification`**.
- **Enums**: `IssueCategory`, `IssueStatus`, `Priority`, `EstimatedSeverity`, `AffectedZone`, `Role`.
- **EXIF Utility**: `com.aquasync.reporter.util.ExifUtils` extracts GPS and capture timestamp from uploaded photos.

## 2. Existing & Usable APIs (Before Audit)
- Auth: `POST /api/auth/register`, `POST /api/auth/login`
- Admin: `GET/POST/DELETE /api/admin/users`
- Reporter: `POST /api/reporter/issues`, `POST /api/reporter/issues/{id}/upload-photo`, `GET /api/reporter/issues(/my)`, `GET /api/reporter/issues/{id}`, `POST /api/reporter/issues/{id}/feedback`
- Coordinator: `GET /api/coordinator/issues`, `GET /api/coordinator/technicians`, `GET /api/coordinator/issues/{id}/potential-duplicates`, `POST /api/coordinator/issues/{id}/priority`, `POST /api/coordinator/issues/{id}/assign`, `POST /api/coordinator/issues/{id}/verify`, `POST /api/coordinator/issues/{id}/duplicate`
- Technician: `GET /api/technician/work-orders`, `GET /api/technician/work-orders/{id}`, `PATCH /api/technician/work-orders/{id}/status`, `POST /api/technician/work-orders/{id}/resolve`
- Water Issues / Map / Intelligence / Screening: `GET /api/issues/map`, `GET /api/issues/nearby`, `GET /api/issues/{id}/intelligence`, `GET /api/issues/{id}/authenticity`, `GET /api/issues/technicians/{id}/stats`, `GET /api/issues/coordinator/technicians`, `GET /api/issues/coordinator/all`, `GET /api/issues/coordinator/filter`, `PUT /api/issues/{id}/duplicate/{origId}`, `PUT /api/issues/{id}/mark-fake`, `GET /api/issues/reporter/{id}`, `POST /api/issues`

## 3. Gaps, Bugs & Security Issues Identified
1. **Security & Authorization Gaps**:
   - `WaterIssueController` (`/api/issues/**`) lacked `@PreAuthorize` checks — reporters could access coordinator actions (`/mark-fake`, `/duplicate`, `/coordinator/all`, other reporters' history).
   - `ReporterController` and `TechnicianController` lacked role-level `@PreAuthorize` annotations.
   - Missing JSON `authenticationEntryPoint` (401) and `accessDeniedHandler` (403) in `SecurityConfig`.
   - Hardcoded MySQL password in `src/main/resources/application.properties` (safe placeholder template added as `src/main/resources/application-example.properties`).
2. **Missing Global Exception Handling**:
   - No `@RestControllerAdvice` existed; errors returned generic 500 HTML/Whitelabel payloads instead of structured `{ error, message, fieldErrors }` JSON with proper status codes (400/401/403/404/409).
3. **Incomplete Business Logic**:
   - `ReporterServiceImpl.createIssue()` ignored `estimatedSeverity`, `affectedZone`, `nearCriticalFacility`, `criticalFacilityType`, and `declarationAccepted`, and trusted client-supplied `priority` instead of computing server-side.
   - `ReporterServiceImpl.submitFeedback()` did not check that the issue was `RESOLVED` or enforce one-feedback-per-issue (`existsByIssueIdAndReporterId`).
   - `CoordinatorService.assignTechnician()` lacked `dueAt`, technician role check, busy-technician check, duplicate work-order guard, `IssueEvent` logging, and returned a raw entity with lazy proxies.
   - `TechnicianServiceImpl.updateWorkOrderStatus()` did not validate the required flow (`ACCEPTED -> INSPECTING -> IN_PROGRESS -> RESOLVED`) and allowed skipping resolution evidence.
   - `TechnicianServiceImpl.submitResolution()` did not validate `repairNotes` / `evidenceUrl` or guard against double resolution.
   - No multipart file upload endpoint existed for technicians to upload after-repair evidence photos.
   - `IssueResponse` and `TechnicianWorkOrderResponse` omitted photos, resolution, severity/zone, and authenticity fields.
   - Lazy-loaded Hibernate entities (`WorkOrder`, `IssueEvent`, `IssueMedia`, `Resolution`, `Feedback`) lacked `@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})`.
4. **Missing Endpoints**:
   - `GET /api/auth/me` (session validation)
   - `GET /api/issues` (search, filter, sort, pagination)
   - `GET /api/issues/{id}` and `GET /api/issues/{id}/events` (full authorized detail + timeline)
   - `PATCH /api/coordinator/issues/{id}/triage`
   - `POST /api/technician/work-orders/{id}/upload-evidence`
   - `GET /api/reports/service-performance` (analytics dashboard)
   - `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all`

## 4. Summary of Backend Changes Made (Preserving Existing Architecture)
### New Files Added
- `src/main/java/com/aquasync/entity/Notification.java`
- `src/main/java/com/aquasync/repository/NotificationRepository.java`
- `src/main/java/com/aquasync/service/NotificationService.java`
- `src/main/java/com/aquasync/controller/NotificationController.java`
- `src/main/java/com/aquasync/controller/AnalyticsController.java`
- `src/main/java/com/aquasync/exception/GlobalExceptionHandler.java`
- `src/main/java/com/aquasync/dto/TriageRequest.java`
- `src/main/java/com/aquasync/dto/IssueDetailResponse.java`
- `src/main/java/com/aquasync/dto/PageResponse.java`
- `src/main/resources/application-example.properties`

### Existing Files Enhanced
- `config/SecurityConfig.java` — JSON 401/403 handlers, `/api/reports/**` protection, `127.0.0.1:5173` CORS origin.
- `entity/WorkOrder.java`, `IssueEvent.java`, `IssueMedia.java`, `Resolution.java`, `Feedback.java` — `@JsonIgnoreProperties` on lazy relations.
- `repository/WaterIssueRepository.java` — added dynamic paginated `searchIssues(...)` query.
- `repository/WorkOrderRepository.java` — added `existsByIssueId` and `countByStatusIn`.
- `dto/AssignTechnicianRequest.java` — added `dueAt`.
- `reporter/dto/CreateIssueRequest.java`, `IssueResponse.java` — added severity/zone/critical-facility/declaration/media/feedback fields.
- `reporter/controller/ReporterController.java`, `reporter/service/impl/ReporterServiceImpl.java` — server-side priority scoring, relative `/uploads/...` URLs, EXIF timestamp saving, resolved+unique feedback validation, audit events & notifications.
- `controller/AuthController.java` — added `GET /api/auth/me`.
- `controller/CoordinatorController.java`, `service/CoordinatorService.java` — added `PATCH /triage`, enforced technician availability & duplicate guards, saved `dueAt`, enriched technician DTOs, audit events & notifications.
- `controller/WaterIssueController.java`, `service/WaterIssueService.java` — role-based `@PreAuthorize` protection, paginated search, full `IssueDetailResponse`, analytics (`getServicePerformance`), consistent duplicate linking & rule-based authenticity screening (never auto-freezing reporters).
- `technician/dto/TechnicianWorkOrderResponse.java`, `technician/controller/TechnicianController.java`, `technician/service/TechnicianService.java`, `technician/service/impl/TechnicianServiceImpl.java` — strict status transition validation, `upload-evidence` multipart endpoint, required resolution validation, duplicate status syncing, audit events & notifications.
