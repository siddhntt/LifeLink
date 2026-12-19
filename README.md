# LifeLink – Smart Blood Donation & Emergency Response Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://lifelink-1-n7oy.onrender.com/)
[![API Status](https://img.shields.io/badge/API-Live-success?style=for-the-badge&logo=fastapi&logoColor=white)](https://lifelink-70bj.onrender.com/api/docs)

LifeLink is a full-stack blood donation coordination platform focused on **real-time emergency donor matching**. It connects verified hospitals with eligible, available donors using intelligent filtering, weighted prioritization, automatic radius expansion, live Socket.IO tracking, OSRM road routing, and Firebase Cloud Messaging (FCM) push notifications.

> **🌐 Live Deployment Links:**
> - **Web Application:** [https://lifelink-1-n7oy.onrender.com/](https://lifelink-1-n7oy.onrender.com/)
> - **API Service:** [https://lifelink-70bj.onrender.com/api](https://lifelink-70bj.onrender.com/api)
> - **Swagger API Documentation:** [https://lifelink-70bj.onrender.com/api/docs](https://lifelink-70bj.onrender.com/api/docs)

## Problem Statement

During medical emergencies, hospitals need compatible blood quickly. Traditional systems rely on manual phone calls and lack real-time donor coordination, fresh location tracking, intelligent matching, and automated search expansion when nearby donors don't respond. LifeLink solves this by providing an automated, real-time emergency response pipeline.

## Key Differentiators

| Feature | Description |
|---------|-------------|
| 🎯 **Intelligent Eligible-Donor Filtering** | Filters by blood compatibility, donation cooldown, age, weight, active emergency lock, and availability |
| 📊 **Smart Donor Prioritization** | 4-factor weighted scoring: distance (40%), eligibility (25%), availability (20%), response history (15%) |
| 📍 **Auto GPS Sync & Live Tracking** | Automatically syncs donor GPS on app visits (`PATCH /api/donors/location`) and streams live transit coordinates via Socket.IO |
| 🗺 **OSRM Road Routing** | Renders real driving routes between donors and hospitals using OSRM with straight-line fallback |
| 🔔 **Emergency Push Notifications** | FCM-powered real-time alerts to the highest-ranked eligible donors (plus in-app notifications) |
| 📡 **Automatic Radius Expansion** | Configurable stages (5 → 10 → 20 → 50 km) with timed auto-expansion |
| ⚡ **Real-Time Donor Response Tracking** | Socket.IO live updates as donors accept, travel, arrive, and complete donations |
| 🕐 **Donor Availability Management** | Donors control when they are available for emergency requests |
| 🛡 **Emergency Request Verification** | Duplicate detection flags suspicious requests within 1 hour for admin review |

## Features

- **Email & Password Authentication** with `bcryptjs` password hashing, JWT sessions, and role-based onboarding (`DONOR`, `HOSPITAL`, `BLOOD_BANK`, `CAMP_ORGANIZER`, `ADMIN`)
- **Role-based dashboards** for Donors, Hospitals, Blood Banks, NGOs / Camp Organizers, and Admins
- **Configurable eligibility engine** (age 18–65, minimum weight 45 kg, 90-day donation interval; informational screening only)
- **Emergency blood requests** with smart donor filtering, weighted ranking, and duplicate-request flagging
- **Automatic radius expansion** with configurable stages stored in the database
- **Automatic donor location sync** on app visits (`useLocationSync` throttled to 5 minutes) with freshness indicators
- **Live donor transit radar & OSRM driving routes** on interactive Leaflet maps for accepted emergency responses
- **FCM push notifications** for emergencies, appointments, and camp reminders (optional without Firebase config)
- **Real-time tracking** via Socket.IO with user, hospital, and emergency request rooms (5-second GPS update throttle)
- **Blood inventory management** (`WHOLE_BLOOD`, `PLATELETS`, `PLASMA`) with transactional reserve/release
- **Appointment booking** with slot capacity control and overbooking prevention
- **Donation camps** with registration, QR check-in, and capacity tracking
- **Admin console** with verification queues (hospitals, blood banks, NGOs, camps), role-tabbed user management, and flagged emergency review
- **Blood availability search** & **nearby locator map** (blood banks, hospitals, and camps)
- **Audit logging** for critical operations
- **Scheduled cron jobs** (`node-cron`) for emergency expiry, blood inventory expiry, appointment reminders, and stale FCM token cleanup

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router 7, Axios, Lucide Icons, Leaflet, React-Leaflet 5, OSRM, Socket.IO Client 4, Firebase 12 (FCM) |
| Backend | Node.js, Express 5, Socket.IO 4, Zod, node-cron, Helmet, Express Rate Limit, Morgan, Swagger (`swagger-jsdoc`, `swagger-ui-express`), Firebase Admin SDK (FCM) |
| Database | PostgreSQL (Supabase) + Prisma 7 (`@prisma/adapter-pg`, 23 models) |
| Auth | Email & Password (`bcryptjs` + JWT sessions); legacy `/api/auth/verify` Firebase token endpoint retained on backend |
| Notifications | Firebase Cloud Messaging (FCM) + Socket.IO + in-app database notifications |
| Testing | Jest, Supertest |
| Deployment | Render (`render.yaml` for backend Web Service & frontend Static Site) + Supabase |

## Project Structure

```
LifeLink/
├── render.yaml                    # Render deployment configuration (backend + frontend static SPA)
├── frontend/                      # React 19 + Vite SPA
│   ├── public/                    # Static assets & firebase-messaging-sw.js
│   └── src/
│       ├── components/            # MapView, ProtectedRoute, StatusBadge, LoadingSpinner
│       ├── context/               # AuthContext (JWT), SocketContext, ToastContext
│       ├── hooks/                 # useFCM, useLocationSync
│       ├── layouts/               # DashboardLayout with role-based navigation
│       ├── pages/                 # Public & role-specific pages
│       │   ├── admin/             # AdminDashboard, AdminUsers, AdminVerification, AdminFlaggedEmergencies
│       │   ├── blood-bank/        # Dashboard, Register, Profile, Inventory, Appointments, Donations
│       │   ├── camps/             # CampsList, CampDetail, CampManage, NGORegister
│       │   ├── donor/             # Dashboard, Profile, History, Appointments, Notifications, EmergencyResponsePage, CampCheckIn
│       │   └── hospital/          # Dashboard, Register, Profile, Requests, BloodRequests, CreateEmergencyRequest, EmergencyRequestDetail
│       ├── services/              # api.js (Axios), endpoints.js, firebase.js (FCM)
│       └── utils/                 # constants.js, routing.js (OSRM driving routes)
├── backend/
│   ├── prisma.config.ts           # Prisma 7 CLI datasource configuration
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema (23 models)
│   │   └── seed.js                # Chhattisgarh demo data seeder
│   ├── src/
│   │   ├── config/                # database.js, firebase.js, index.js, swagger.js
│   │   ├── controllers/           # 9 controllers (admin, auth, bloodBank, bloodRequest, camp, donor, hospital, location, notification)
│   │   ├── middleware/            # auth.js, errorHandler.js, validate.js
│   │   ├── routes/                # 11 Express route files
│   │   ├── services/              # appointment, donorFilter, eligibility, emergency, inventory, notification, scoring
│   │   ├── sockets/               # Socket.IO server & live GPS tracking rooms
│   │   ├── utils/                 # bloodCompatibility, constants, distance, helpers, scheduler (node-cron)
│   │   ├── validators/            # Zod validation schemas
│   │   ├── app.js                 # Express app & API route mounting
│   │   └── server.js              # HTTP server, Socket.IO, Firebase & cron startup
│   └── tests/                     # Jest test suites (auth, emergency, inventory, services)
├── docs/                          # Design & technical documentation
└── README.md
```

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or Supabase PostgreSQL)
- Optional: Firebase project with Cloud Messaging (FCM) enabled for web push notifications

## Setup

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

DATABASE_URL="postgresql://user:password@localhost:5432/lifelink"
DIRECT_URL="postgresql://user:password@localhost:5432/lifelink"

JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN=7d

# Optional: Firebase Admin SDK (for FCM push notifications)
FIREBASE_PROJECT_ID=""
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000

# Optional: Firebase Web Config (for FCM web push notifications)
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_VAPID_KEY=""
```

### 3. Database setup

```bash
cd backend
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database (or npm run db:migrate)
npm run db:seed        # Seed demo data
```

### 4. Run development servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

### Local Endpoints:
- **Frontend:** http://localhost:5173
- **API:** http://localhost:5000/api
- **Health Check:** http://localhost:5000/api/health
- **Swagger docs:** http://localhost:5000/api/docs

### Production Endpoints:
- **Frontend App:** https://lifelink-1-n7oy.onrender.com/
- **API Base:** https://lifelink-70bj.onrender.com/api
- **Swagger Docs:** https://lifelink-70bj.onrender.com/api/docs

## Demo Data

The seed script (`backend/prisma/seed.js`) creates ready-to-use email/password demo accounts across the Chhattisgarh region:

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@lifelink.in` | `admin123` |
| Hospital (Sadbhavna Hospital) | `admin@sadbhavnahospital.in` | `hospital123` |
| Hospital (BALCO Medical Centre) | `admin@balcomedicalcentre.in` | `hospital123` |
| Hospital (AIIMS Raipur) | `admin@aiimsraipur.in` | `hospital123` |
| Blood Bank (State Blood Bank Raipur) | `admin@statebloodbankraipur.in` | `bloodbank123` |
| NGO / Camp Organizer (CG Blood Seva) | `admin@cgbloodseva.org` | `ngo123` |
| Donor (Aarav Sahu) | `aarav@lifelink.in` | `donor123` |

Seeded data also includes:
- 21 donor profiles (covering eligible, cooldown, underweight, active emergency, unavailable, overage/suspended edge cases)
- 6 hospitals (5 verified, 1 pending verification)
- 2 blood banks with 16 inventory entries across all 8 blood groups and 6 appointment slots
- 2 NGOs and 2 donation camps (1 upcoming approved, 1 completed)
- 2 blood requests, 2 emergency requests (1 active `SEARCHING`, 1 `FULFILLED`), 4 donation records, notifications, and audit logs
- Default eligibility rules, donor scoring weights, and emergency radius expansion configs

## Testing

```bash
cd backend
npm test
```

Tests cover:
- **Auth middleware (`auth.test.js`):** JWT generation/verification, expiration/invalid tokens, `authenticate` and `authorize` role guards
- **Emergency workflow (`emergency.test.js`):** Hospital verification enforcement, donor filtering, radius stage expansion, status transitions, duplicate detection, response time calculation
- **Inventory & slots (`inventory.test.js`):** Reserve/release bounds, expiry flagging, unit totals, appointment slot capacity guards
- **Core services (`services.test.js`):** Blood group compatibility matrix, Haversine distance calculations, default eligibility rules, pure donor scoring functions

## Emergency Workflow

```
Hospital creates request → Duplicate check → Donor filtering → Weighted scoring → FCM + Socket.IO notifications
→ Donor responds (accept/reject) → Live GPS transit + OSRM routing → Hospital marks arrived/completed
→ If insufficient responses → Auto-expands radius (5 → 10 → 20 → 50 km) → Repeats filtering → Fulfilled
```

See [docs/emergency-workflow.md](docs/emergency-workflow.md) for the step-by-step workflow overview.

## API Endpoints

| Resource | Endpoints / Operations | Auth Required |
|----------|------------------------|---------------|
| `/api/health` | `GET /` API health check | Public |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `PATCH /me`, `POST /logout` (plus legacy `POST /verify`) | Public / Auth |
| `/api/donors` | `GET /dashboard`, `GET /profile`, `PATCH /profile`, `PATCH /availability`, `GET /history`, `PATCH /location` | `DONOR` |
| `/api/hospitals` | `POST /register`, `GET /profile`, `PATCH /profile`, `GET /dashboard` | `HOSPITAL` |
| `/api/emergency-requests` | Create, list, detail, cancel, donor respond, update donor status, donor live location | `HOSPITAL`, `DONOR`, `ADMIN` |
| `/api/blood-requests` | Create, list, detail, update, cancel normal blood requests | `HOSPITAL` |
| `/api/blood-banks` | Register, list, detail, blood search, profile, dashboard, inventory CRUD, slots, record donations | Public / `BLOOD_BANK` |
| `/api/camps` | List, detail, register, create camp, NGO register, QR check-in | Public / `DONOR`, `BLOOD_BANK`, `CAMP_ORGANIZER` |
| `/api/appointments` | Book appointment, list appointments, update status | `DONOR`, `BLOOD_BANK` |
| `/api/notifications` | List notifications, mark read, register/remove FCM device token, get/update preferences | Auth |
| `/api/locations` | `GET /nearby` (blood banks, hospitals, camps by coordinates) | Optional |
| `/api/admin` | Dashboard stats, user management, hospital/blood-bank/NGO verification, camp approval, flagged emergencies | `ADMIN` |

Interactive endpoint schemas are available at `/api/docs` (Swagger UI).

## Documentation

- [System Documentation](docs/SYSTEM_DOCUMENTATION.md) — Detailed feature & engine specification
- [Architecture](docs/architecture.md) — System design and data flow
- [API Overview](docs/api.md) — API reference *(note: reflects initial design prior to email/password auth and `/api/emergency-requests` route naming)*
- [Database Schema](docs/database.md) — Core entities, relationships, and enums
- [Emergency Workflow](docs/emergency-workflow.md) — Step-by-step emergency process

## Security & Privacy

- Passwords are hashed using `bcryptjs` (12 salt rounds) and sessions use signed JWTs with configurable expiry
- Patient reference fields (`patientRef`) are stripped from emergency details when viewed by donors
- Donor phone numbers are only shared with hospitals for accepted emergency donors
- Exact donor coordinates are never exposed on public endpoints
- Security headers enforced with `helmet`, strict origin allowlisting via CORS, and rate limiting on `/api/`
- Request validation via Zod schemas across API endpoints

## Medical Disclaimer

LifeLink provides **informational eligibility screening** only. Final donation eligibility must always be determined by qualified medical personnel at a blood bank or hospital according to applicable guidelines. This platform does not make medical diagnoses.

## License

MIT
