# Thesis Defense Analysis

Project analyzed from source code in `D:\invitation` on 2026-08-17.

## 1. System Purpose

This project is a multi-client graduation event management system for:

- creating university events
- registering participants
- generating invitations with QR tokens
- assigning seating
- scanning attendees at the gate
- producing admin dashboard metrics and event reports

The actual architecture in code is:

```text
Web Admin (React/Vite)
        |
        | HTTP JSON REST
        v
Node.js + Express backend
        |
        | SQL via pg
        v
PostgreSQL

Mobile App (Expo React Native)
        |
        | HTTP JSON REST
        v
Node.js + Express backend
        |
        | SQL via pg
        v
PostgreSQL
```

## 2. Major Folders

- `frontend/`: web frontend
- `app/`: mobile application
- `backend/`: backend API server
- `logo/`: branding assets
- root `db_setup.sql`: older database bootstrap SQL

## 3. Which Part Is Which

- Web frontend: `frontend/`
- Mobile app: `app/`
- Backend/server: `backend/`
- Main database connection: `backend/src/config/database.js`
- Main backend startup: `backend/src/server.js`
- Express app configuration: `backend/src/app.js`
- Main route mount: `backend/src/routes/v1/index.js`

## 4. Ports, URLs, Environment Variables

### Backend

From `backend/.env.example`:

- `PORT=5000`
- `HOST=0.0.0.0`
- `DATABASE_URL` or `POSTGRES_URL`
- fallback DB fields: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- JWT fields: `JWT_SECRET`, `JWT_EXPIRES_IN`
- CORS: `CORS_ORIGIN`
- SMTP/email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`
- upload size: `UPLOAD_MAX_BYTES`

### Web frontend

From `frontend/.env.example`:

- `VITE_API_BASE_URL=https://api.digitalinvitationmanagementsystem.it.com/api/v1`

From `frontend/src/services/apiConfig.js`:

- on production hostnames, the app uses relative `/api/v1`
- otherwise it uses `VITE_API_BASE_URL`

### Mobile app

From `app/.env.example`:

- `EXPO_PUBLIC_API_BASE_URL=https://api.digitalinvitationmanagementsystem.it.com`

From `app/services/admin-api.ts`:

- mobile app builds paths like `https://.../api/v1/...`

## 5. Technology Stack Actually Found

### Web

- React 19: `frontend/package.json`
- Vite: `frontend/package.json`, `frontend/vite.config.js`
- React Router DOM: `frontend/package.json`, `frontend/src/App.jsx`
- Axios: `frontend/package.json`, `frontend/src/services/api.js`
- Recharts: `frontend/package.json`, `frontend/src/pages/AdminDashboard.jsx`
- Tailwind CSS: `frontend/package.json`, `frontend/tailwind.config.js`

Why used:

- React renders the web interface
- React Router handles page routing
- Axios sends REST API requests
- Recharts draws dashboard charts
- Tailwind handles styling

### Mobile

- Expo: `app/package.json`
- React Native: `app/package.json`
- Expo Router: `app/package.json`, `app/app/_layout.tsx`
- Expo Camera: `app/package.json`, `app/app/qr-scanner.tsx`
- AsyncStorage: `app/package.json`, `app/services/auth-session.ts`

Why used:

- Expo simplifies mobile app packaging
- React Native builds Android/iOS UI
- Expo Router handles screen navigation
- Expo Camera scans QR codes
- AsyncStorage stores JWT session locally

### Backend

- Node.js runtime
- Express 5: `backend/package.json`
- pg: `backend/package.json`, `backend/src/config/database.js`
- jsonwebtoken: `backend/package.json`, auth files
- bcryptjs and bcrypt: `backend/package.json`, `backend/src/services/authService.js`
- multer: `backend/package.json`, `backend/src/routes/v1/peopleRoutes.js`
- qrcode: `backend/package.json`, `backend/src/services/qrcodeService.js`
- nodemailer: `backend/package.json`, email services
- xlsx and csv-parser: import flows

Why used:

- Express exposes the REST API
- pg runs SQL directly against PostgreSQL
- JWT handles authentication
- bcrypt compares hashed passwords
- multer handles uploaded participant spreadsheets
- qrcode renders invitation QR images
- nodemailer sends invitations by email

Important note:

- There is no ORM like Sequelize or Prisma in current active code.
- Database access is raw SQL through `pg`.

## 6. Backend Startup and Request Lifecycle

### Startup

1. `backend/src/server.js` loads `app`
2. tests DB with `SELECT NOW()`
3. runs auto-migrations via `runMigrations()` from `backend/src/scripts/autoMigrate.js`
4. starts invitation background worker via `InvitationService.startWorker()`
5. listens on `HOST:PORT`

### Express configuration

In `backend/src/app.js`:

- disables `x-powered-by`
- applies security headers
- configures CORS
- parses JSON
- sanitizes request data
- applies API rate limiting
- exposes `GET /health`
- mounts `/api` and `/api/v1`
- applies global error handler

### Request lifecycle

Typical flow:

```text
Frontend/mobile request
-> Express route
-> authMiddleware
-> roleMiddleware
-> optional eventAssignmentMiddleware
-> controller
-> service/model SQL query
-> PostgreSQL
-> JSON response
```

## 7. Authentication and Authorization

### Login flow

Files:

- route: `backend/src/routes/v1/authRoutes.js`
- controller: `backend/src/controllers/authController.js`
- service: `backend/src/services/authService.js`
- middleware: `backend/src/middleware/authMiddleware.js`

How it works:

1. client posts username and password to `POST /api/v1/auth/login`
2. `AuthService.login()` looks up user by username
3. it checks `is_active`
4. it validates password using bcrypt hash or fallback plain/generated password logic
5. it creates JWT with user `id` and normalized `role`
6. client stores token in `localStorage` (web) or `AsyncStorage` (mobile)
7. later requests send `Authorization: Bearer <token>`

### Roles found in code

- Admin
- Graduate
- Guest
- Special Guest
- Attendance Staff
- Event Staff
- VIP Guest
- Finance Staff
- Exam Staff

### Protection

- frontend hides routes using `ProtectedRoute`
- backend independently enforces auth and roles through middleware

Important mismatch:

- web route `/vip` allows `Special Guest`
- some DB seed data also uses `VIP Guest`
- role normalization matters here

## 8. QR Code Functionality

### Generation

Files:

- `backend/src/services/qrcodeService.js`
- `backend/src/controllers/invitationController.js`
- `backend/src/services/invitationService.js`
- `backend/src/models/invitationModel.js` (used by controller/service)

Actual implementation:

- each invitation gets a random hex `qr_token`
- token is generated with `crypto.randomBytes(32).toString('hex')`
- the QR image itself is created by `qrcode` library
- QR code usually encodes the token directly
- participant portals return QR as data URL image

### Validation and attendance

Gate flow:

1. mobile/web scanner reads QR
2. extracted token is sent to `/api/v1/attendance/scan/confirm`
3. `AttendanceService.findInvitationForScan()` looks up invitation by `i.qr_token`
4. it verifies:
   - invitation exists
   - event matches selected event
   - participant not already attended
   - invitation status is `ACTIVE`
   - participant status is `eligible`
   - event is not past/finished
5. `AttendanceService.confirmAttendance()` inserts into `attendance_records`
6. unique checks prevent duplicate attendance

### Duplicate prevention

- unique per `invitation_id`
- unique per `(event_id, participant_id)`
- extra `WHERE NOT EXISTS` check before insert

### Security observations

Strengths:

- long random QR token
- duplicate-scan prevention
- JWT-protected attendance endpoints

Weaknesses:

- old password fallback accepts plain/generated passwords
- there is also a public `/api/v1/invitations/verify`
- QR token appears to be a bearer secret; if copied, another person could present it first

## 9. Attendance Logic

Main files:

- route: `backend/src/routes/v1/attendanceRoutes.js`
- controller: `backend/src/controllers/attendanceController.js`
- service: `backend/src/services/attendanceService.js`
- mobile scanner: `app/app/qr-scanner.tsx`
- web scanner/dashboard: `frontend/src/pages/AttendancePortal.jsx`

Attendance table:

- `attendance_records`

Recorded columns:

- `participant_id`
- `invitation_id`
- `event_id`
- `scanned_by`
- `scanned_at`
- `attendance_status`

Who can record attendance:

- Admin
- Attendance Staff
- Event Staff

## 10. Seating Logic

Main files:

- routes: `backend/src/routes/v1/seatRoutes.js`
- controller: `backend/src/controllers/seatController.js`
- service: `backend/src/services/seatingService.js`
- model: `backend/src/models/seatModel.js`
- web UI: `frontend/src/pages/ManageSeats.jsx`, `frontend/src/pages/SeatAssignment.jsx`

Tables involved:

- `seats`
- `seat_groups`
- `seat_assignments`

Implementation observations:

- seat groups classify ceremony zones
- assignments link event participants to seat groups
- invitation generation may also reserve physical `seats`
- GPA-based group assignment exists in seat assignment controller/model path
- `SeatingService.assignSeatsInBatch()` sorts graduates by degree then GPA, but this service is not obviously wired as the main path for current web/mobile UIs

## 11. Dashboard and Reports

### Dashboard

Files:

- backend: `backend/src/services/dashboardService.js`
- web page: `frontend/src/pages/AdminDashboard.jsx`
- mobile screen: `app/app/admin-dashboard.tsx`

Metrics actually calculated:

- graduates
- guests
- vip_guests
- total_participants
- total_events
- active_events
- finished_events
- total_invitations_sent
- total_attended
- pending_invitation_requests
- attendance_rate

Charts:

- participant type distribution
- invitations per event
- attendance per event
- invitation request trends
- daily checkins
- event invitation stats

### Reports

Files:

- route: `backend/src/routes/v1/reportRoutes.js`
- controller: `backend/src/controllers/reportController.js`
- service: `backend/src/services/reportService.js`
- frontend: `frontend/src/pages/EventReports.jsx`

Per-event report contains:

- summary counts
- attended vs absent
- invitation analysis
- participant breakdown
- seat-group distribution
- check-in timeline
- detailed participant/invitation/attendance lists

## 12. Mobile App Analysis

### Why it exists

The mobile app supports:

- participant self-service portals for graduates/guests/VIP
- admin data viewing
- attendance QR scanning for gate staff

### Main screens

From `app/app/_layout.tsx`:

- `index`
- `login`
- `graduate-portal`
- `guest-portal`
- `vip-portal`
- `admin-dashboard`
- `qr-scanner`

### Scanner flow

Files:

- `app/app/qr-scanner.tsx`
- `app/services/admin-api.ts`
- `backend/src/routes/v1/attendanceRoutes.js`
- `backend/src/services/attendanceService.js`

Exact flow:

```text
Staff opens QR scanner
-> app loads available attendance events from GET /api/v1/attendance/events
-> staff selects an event
-> Expo Camera requests permission
-> CameraView reads QR
-> app extracts qr_token from raw text / JSON / URL
-> app POSTs to /api/v1/attendance/scan/confirm
-> backend validates invitation token and event
-> backend inserts attendance_records row
-> backend returns success
-> app refreshes attendance list from GET /api/v1/attendance/events/:eventId/list
-> screen shows updated counts and recent records
```

Important implementation note:

- the mobile scanner auto-confirms attendance immediately after scanning
- it does not call `/scan/validate` first in the active path

## 13. Web Frontend Analysis

### Entry and routing

- entry: `frontend/src/main.jsx`
- app routes: `frontend/src/App.jsx`
- route guard: `frontend/src/components/ProtectedRoute.jsx`
- API layer: `frontend/src/services/api.js`

### Main pages

- `AdminDashboard.jsx`
- `EventManagement.jsx`
- `ManageSeats.jsx`
- `SeatAssignment.jsx`
- `AssignedSeatGroups.jsx`
- `ParticipantLists.jsx`
- `ParticipantDirectory.jsx`
- `SentInvitations.jsx`
- `InvitationRequests.jsx`
- `AttendancePortal.jsx`
- `EventReports.jsx`
- `UserManagement.jsx`
- `SystemLogs.jsx`
- `FinancePortal.jsx`
- `ExamPortal.jsx`
- `GraduateDashboard.jsx`
- `GuestDashboard.jsx`

### Example: Create event flow

```text
User clicks Create Event on EventManagement page
-> frontend calls eventModelService.create()
-> POST /api/v1/events
-> EventController.create()
-> EventService.createEvent()
-> EventModel.create()
-> INSERT into events
-> response returns created event
-> page refreshes event list
```

Files:

- `frontend/src/pages/EventManagement.jsx`
- `frontend/src/services/api.js`
- `backend/src/routes/v1/eventRoutes.js`
- `backend/src/controllers/eventController.js`
- `backend/src/services/eventService.js`
- `backend/src/models/eventModel.js`

## 14. Exact API Endpoint Inventory

Total endpoints found in route files: **86**

### Authentication

- `POST /api/v1/auth/login`

### Events

- `GET /api/v1/events`
- `GET /api/v1/events/:id`
- `GET /api/v1/events/:id/participants`
- `POST /api/v1/events`
- `PUT /api/v1/events/:id`
- `PATCH /api/v1/events/:id/capacity`
- `DELETE /api/v1/events/:id`
- `GET /api/v1/events/:id/staff`
- `POST /api/v1/events/:id/staff`
- `DELETE /api/v1/events/:id/staff/:userId`

### Graduates

- `POST /api/v1/graduates/register`
- `GET /api/v1/graduates`

### Invitations

- `GET /api/v1/invitations/batches/:eventId`
- `POST /api/v1/invitations/batches`
- `POST /api/v1/invitations/validate-batch`
- `POST /api/v1/invitations/generate-batch`
- `GET /api/v1/invitations/management/events`
- `GET /api/v1/invitations/management/events/:eventId/sent-participants`
- `GET /api/v1/invitations/management/events/:eventId/participant-summary`
- `POST /api/v1/invitations/management/events/:eventId/participants/:eventParticipantId/resend`
- `GET /api/v1/invitations/management/events/:eventId/requests`
- `GET /api/v1/invitations/management/events/:eventId/request-report`
- `GET /api/v1/invitations/management/requests/:requestId`
- `POST /api/v1/invitations/management/requests/:requestId/approve`
- `POST /api/v1/invitations/management/requests/:requestId/reject`
- `GET /api/v1/invitations/my-events`
- `GET /api/v1/invitations/my-events/:eventId/invitation`
- `GET /api/v1/invitations/my-invitations`
- `GET /api/v1/invitations/my-invitations/:invitationId`
- `POST /api/v1/invitations/requests`
- `POST /api/v1/invitations/seats`
- `POST /api/v1/invitations/verify`

### People

- `GET /api/v1/people/types`
- `GET /api/v1/people/lookup/:tableName`
- `GET /api/v1/people/departments/by-faculty/:facultyId`
- `GET /api/v1/people/columns/:tableName`
- `GET /api/v1/people/schema/:tableName`
- `GET /api/v1/people/preview`
- `POST /api/v1/people/upload-preview`
- `POST /api/v1/people/import`
- `POST /api/v1/people/manual-register`
- `POST /api/v1/people/process-participation`
- `PATCH /api/v1/people/participation`
- `GET /api/v1/people/transfer/available/:excludeEventId`
- `PATCH /api/v1/people/transfer`

### Participant directories

- `GET /api/v1/participant-directories/types/:typeSlug/events`
- `GET /api/v1/participant-directories/types/:typeSlug/events/:eventId/participants`
- `GET /api/v1/participant-directories/types/:typeSlug/events/:eventId/participants/:eventParticipantId`
- `PATCH /api/v1/participant-directories/types/:typeSlug/events/:eventId/participants/:eventParticipantId`
- `GET /api/v1/participant-directories/types/:typeSlug/events/:eventId/participants/:eventParticipantId/credential`
- `POST /api/v1/participant-directories/types/:typeSlug/events/:eventId/participants/:eventParticipantId/password`

### Participant lists

- `GET /api/v1/participant-lists/events`
- `GET /api/v1/participant-lists/events/:eventId`
- `GET /api/v1/participant-lists/events/:eventId/participants/:eventParticipantId`

### Attendance

- `GET /api/v1/attendance/events`
- `POST /api/v1/attendance/scan/validate`
- `POST /api/v1/attendance/scan/confirm`
- `GET /api/v1/attendance/events/:eventId/list`
- `GET /api/v1/attendance/events/:eventId/dashboard`

### Dashboard

- `GET /api/v1/dashboard/overview`

### Reports

- `GET /api/v1/reports/events`
- `GET /api/v1/reports/events/:eventId`

### Logs

- `GET /api/v1/logs`

### Finance

- `GET /api/v1/finance/events`
- `GET /api/v1/finance/events/:eventId/graduates`
- `POST /api/v1/finance/events/:eventId/graduates/:studentId/clear`

### Exam

- `GET /api/v1/exam/events`
- `GET /api/v1/exam/events/:eventId/graduates`
- `POST /api/v1/exam/events/:eventId/graduates/:studentId/clear`

### Seats

- `POST /api/v1/seats/seat-groups`
- `GET /api/v1/seats/seat-groups/:eventId`
- `PUT /api/v1/seats/seat-groups/:id`
- `DELETE /api/v1/seats/seat-groups/:id`
- `GET /api/v1/seats/events/:eventId/student-groups`
- `GET /api/v1/seats/events/:eventId/guests`
- `POST /api/v1/seats/seat-assignments`
- `GET /api/v1/seats/seat-assignments/:eventId`
- `PUT /api/v1/seats/seat-assignments/:id`
- `DELETE /api/v1/seats/seat-assignments/:id`
- `GET /api/v1/seats/seat-groups/:eventId/with-assignments`
- `GET /api/v1/seats/seat-groups/:eventId/:groupId/participants`
- `POST /api/v1/seats/initialize`

### Users

- `GET /api/v1/users/roles`
- `GET /api/v1/users`
- `GET /api/v1/users/:id/assignments`
- `POST /api/v1/users`
- `PATCH /api/v1/users/:id`
- `DELETE /api/v1/users/:id`
- `POST /api/v1/users/:id/change-password`

## 15. Database Analysis

The live schema is best determined from:

- `backend/src/scripts/autoMigrate.js`
- `backend/migrations/*.sql`

The current active schema used by the running backend contains **24 tables**:

1. `users`
2. `faculties`
3. `departments`
4. `students`
5. `student_status`
6. `graduates`
7. `guests`
8. `people_types`
9. `events`
10. `event_participants`
11. `seats`
12. `seat_groups`
13. `seat_assignments`
14. `qrcodes`
15. `invitation_templates`
16. `invitation_batches`
17. `invitations`
18. `invitation_deliveries`
19. `invitation_requests`
20. `invitation_scans`
21. `attendance_records`
22. `system_roles`
23. `system_activity_logs`
24. `event_staff_assignments`

Important caution:

- `db_setup.sql` is older and inconsistent with current runtime schema.
- It also contains legacy objects like `roles` and `parents_guests`, and duplicate old versions of `faculties` / `departments`.
- For defense, describe the active runtime schema from `autoMigrate.js` plus migration files, not only `db_setup.sql`.

### Core relationships

```text
events 1:N event_participants
people_types 1:N event_participants
events 1:N seats
events 1:N seat_groups
seat_groups 1:N seat_assignments
event_participants 1:N seat_assignments
events 1:N invitations
event_participants 1:N invitations
invitations 1:N invitation_scans
invitations 1:1 attendance_records (enforced unique)
events 1:N attendance_records
users 1:N event_staff_assignments
events 1:N event_staff_assignments
users 1:N system_activity_logs
```

## 16. Implemented vs Incomplete vs Legacy

### Implemented and connected

- JWT login
- role-protected admin/staff/participant routes
- event CRUD
- participant directory APIs
- invitation generation
- participant invitation portals
- QR attendance scanning
- attendance dashboard/reporting
- user management
- finance/exam clearance endpoints

### Present but suspicious / partially mismatched

- old `db_setup.sql` schema does not fully match live runtime schema
- background invitation worker path and direct batch generation path both exist
- some seating logic is duplicated between seat model/service and invitation initialization paths
- mobile scanner defines validation UI state, but active flow jumps straight to confirm

### Likely incomplete or broken connections

- `frontend/src/services/api.js` posts to `/invitations/batch`, but backend route is `/invitations/batches`
- `app/app/admin-dashboard.tsx` calls `POST /api/v1/users/:id/reset-password`, but backend exposes `POST /api/v1/users/:id/change-password`
- `backend/src/models/index.js` is effectively empty
- duplicate files like `userModel.js`, `user.model.js`, `authService.js`, `auth.service.js`, `userService.js`, `user.service.js` suggest legacy overlap

## 17. Technical Problems and Risks

1. Password security fallback
   - `backend/src/services/authService.js` accepts plain stored password or `generated_password`
   - this weakens security compared with strict bcrypt-only authentication

2. Exposed secret-like values in example env
   - `backend/.env.example` includes payment API credentials-looking values
   - even if test values, that is poor security hygiene

3. Frontend/backend endpoint mismatches
   - `/invitations/batch` vs `/invitations/batches`
   - `/users/:id/reset-password` vs `/users/:id/change-password`

4. Legacy schema confusion
   - `db_setup.sql` and runtime migration schema disagree
   - this can cause deployment confusion and defense confusion

5. CORS is partly hard-coded
   - `backend/src/app.js` hard-codes production domains in addition to env values

6. QR code can be reused by copier before first scan
   - token is strong, but if someone screenshots/shares it, the first presenter may gain entry

7. Route duplication style
   - app mounts both `routes` and `v1Routes` under `/api`
   - because `routes` already mounts `/v1`, the final paths still work, but the structure is redundant and easy to misread

8. Upload directory is relative
   - `backend/src/routes/v1/peopleRoutes.js` writes to `uploads/`
   - behavior depends on working directory

## 18. Files You Must Understand Before Defense

Top files:

1. `backend/src/server.js`
2. `backend/src/app.js`
3. `backend/src/config/database.js`
4. `backend/src/scripts/autoMigrate.js`
5. `backend/src/routes/v1/index.js`
6. `backend/src/routes/v1/authRoutes.js`
7. `backend/src/routes/v1/eventRoutes.js`
8. `backend/src/routes/v1/invitationRoutes.js`
9. `backend/src/routes/v1/attendanceRoutes.js`
10. `backend/src/routes/v1/seatRoutes.js`
11. `backend/src/controllers/authController.js`
12. `backend/src/services/authService.js`
13. `backend/src/services/attendanceService.js`
14. `backend/src/services/invitationService.js`
15. `backend/src/services/dashboardService.js`
16. `backend/src/services/reportService.js`
17. `frontend/src/App.jsx`
18. `frontend/src/services/api.js`
19. `frontend/src/pages/EventManagement.jsx`
20. `frontend/src/pages/AttendancePortal.jsx`
21. `frontend/src/pages/AdminDashboard.jsx`
22. `frontend/src/pages/ParticipantDirectory.jsx`
23. `app/app/login.tsx`
24. `app/app/qr-scanner.tsx`
25. `app/services/admin-api.ts`
26. `app/services/portal-api.ts`

## 19. Short Defense Scenarios

### Scenario A: Admin creates event

Web/mobile admin form -> `POST /api/v1/events` -> validation in `EventService.createEvent()` -> insert into `events` -> activity log written -> dashboard refresh later includes event

### Scenario B: Graduate receives invitation

Participant is assigned to event -> admin runs batch generation -> backend inserts `invitations` with unique `qr_token` -> optional email/WhatsApp send path -> graduate portal loads `/my-events` and `/my-events/:eventId/invitation` -> QR image displayed

### Scenario C: Guest/VIP invitation

Guest/VIP participant record exists in event participants -> invitation generation creates invitation rows -> guest portal fetches invitation through same participant-facing invitation APIs

### Scenario D: Graduate arrives

Gate staff selects event -> scanner reads QR -> app sends token to attendance confirm endpoint -> backend validates invitation and participant status -> inserts attendance record -> UI refreshes attendance list

### Scenario E: Admin opens dashboard

Dashboard page calls `GET /api/v1/dashboard/overview` -> backend aggregates metrics from events, invitations, event_participants, attendance_records, invitation_requests, system_activity_logs -> charts render with Recharts

## 20. Viva / Defense Questions

1. Why did you separate web, mobile, and backend?
2. Why did you use a REST API instead of direct database access from the frontend?
3. Why is PostgreSQL a good fit for this project?
4. Why are JWT tokens used here?
5. What is the purpose of `authMiddleware`?
6. What is the purpose of `roleMiddleware`?
7. How does the system know whether a user is an admin or staff member?
8. Where is the database connection configured?
9. How does the backend start?
10. Why is `autoMigrate.js` important?
11. Why is raw SQL used instead of Sequelize or Prisma?
12. How does the web app know which backend URL to use?
13. How does the mobile app know which backend URL to use?
14. What happens when a user logs in?
15. Where is the JWT stored in the web app?
16. Where is the JWT stored in the mobile app?
17. How are passwords checked?
18. Why is bcrypt better than plain-text passwords?
19. What is a primary key?
20. What is a foreign key?
21. Why does `event_participants` exist?
22. Why are `people_types` needed?
23. What is the relationship between `events` and `invitations`?
24. What is the relationship between `events` and `attendance_records`?
25. Why does each invitation need a unique QR token?
26. Which code creates the QR image?
27. What exactly is stored inside the QR?
28. How is a duplicate QR scan prevented?
29. What happens if someone scans a QR for the wrong event?
30. What happens if someone scans after the event is finished?
31. Which mobile library reads QR codes?
32. How does the mobile scanner extract the token from different QR formats?
33. Why is attendance recording done on the backend, not only on the phone?
34. What dashboard metrics are calculated?
35. How is attendance rate computed?
36. Which tables are involved in event reports?
37. How are invitation requests for extra guests handled?
38. What is the purpose of `invitation_requests`?
39. What is the purpose of `event_staff_assignments`?
40. How does seating work in your implementation?
41. Is seat assignment manual, automatic, or both?
42. Is GPA used anywhere in seating logic?
43. What is the difference between `seat_groups` and `seats`?
44. How does the system send invitations?
45. What is the role of `nodemailer`?
46. What happens if the backend is down while scanning?
47. What security weaknesses still exist in the current code?
48. What are some legacy or incomplete parts of the project?
49. If you improved the system, what would you fix first?
50. How would you scale the system for many simultaneous events?

### Strong short answers you can say

- Architecture: "I separated clients from the backend so both web and mobile could reuse the same business rules and database."
- JWT: "JWT lets the server authenticate stateless API requests from both web and mobile."
- QR: "The QR contains a unique invitation token, and the backend verifies that token before attendance is recorded."
- Duplicate attendance: "The backend prevents duplicates with validation plus unique constraints on attendance records."
- Database choice: "PostgreSQL fits because the system is highly relational: users, events, invitations, attendance, and seating all depend on strong relationships."

## 21. Final Cheat Sheet

- Purpose: manage graduation invitations, seating, QR check-in, and reporting
- Users: Admin, Graduate, Guest, Special Guest/VIP, Attendance Staff, Event Staff, Finance Staff, Exam Staff
- Web tech: React + Vite + React Router + Axios + Recharts
- Mobile tech: Expo + React Native + Expo Router + Expo Camera
- Backend tech: Node.js + Express + pg + JWT + bcrypt + multer + qrcode + nodemailer
- Database: PostgreSQL
- Current active table count: 24
- API endpoint count: 86
- Main auth method: JWT bearer token
- QR mechanism: random `qr_token` stored in `invitations`, rendered as QR image, validated by backend
- Web API base: `VITE_API_BASE_URL` or `/api/v1`
- Mobile API base: `EXPO_PUBLIC_API_BASE_URL` + `/api/v1/...`
- Core tables: `users`, `events`, `event_participants`, `invitations`, `attendance_records`, `seat_groups`, `seat_assignments`
- Most important backend files: `server.js`, `app.js`, `autoMigrate.js`, `authService.js`, `attendanceService.js`, `invitationService.js`, `dashboardService.js`
- Most important frontend files: `App.jsx`, `services/api.js`, `AdminDashboard.jsx`, `EventManagement.jsx`, `AttendancePortal.jsx`
- Most important mobile files: `login.tsx`, `qr-scanner.tsx`, `admin-api.ts`, `portal-api.ts`

## 22. Best Way to Explain the System in One Minute

"The system has a React web admin panel, an Expo React Native mobile app, and a Node/Express backend connected to PostgreSQL. Admins create graduation events, register participants, assign seating, and generate invitation records with unique QR tokens. Graduates and guests can view their invitations through the portal, while attendance staff use the mobile scanner to scan the QR at the gate. The backend validates the token, checks that the participant is eligible and has not already attended, then records attendance in the database. Dashboard and report pages aggregate data from events, invitations, participants, and attendance tables so administrators can monitor the ceremony in real time."
