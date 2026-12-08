# DARS — Digital Archiving and Retrieval System (ZPPSU CICS)

The **Digital Archiving and Retrieval System (DARS)** is a cross-platform research repository built for the **College of Information and Computing Sciences (CICS)** at **Zamboanga Peninsula Polytechnic State University (ZPPSU)**, supporting **BSIT** and **BSIS** thesis and capstone archiving, similarity checking, faculty review workflows, CICS Colloquium scheduling/RSVP/Q&A, student support messaging, analytics, and security audit logging.

---

## Proponents

| Name | Role | Focus Area |
|---|---|---|
| **Nezly Morales** | Programmer | Backend REST API, Similarity Engine, Audit Trail & Deployment |
| **Nicole Joven** | System Analyst | Project Charter, SRS, Acceptance Criteria & Traceability Matrix |
| **Lynwel Cadiz** | UI/UX Design | Web & Mobile Responsive Interfaces, Live System Walkthrough |
| **Krizya Kiah Añora** | Quality Assurance | Automated Test Suite, ≥70% Coverage Verification & CI Pipeline |
| **Lea Rojas** | Documentation | Engineering Retrospective, Submission Package & User Guides |
| **Aaron Nathaniel Dela Cruz** | Documentation | Architecture Design Document (ADD), UML Views & Data Modeling |

---

## Live Deployments

- **Web Frontend (Vercel):** `https://dars-project-oqpe.vercel.app`
- **Backend API (Render):** `https://dars-cics-backend.onrender.com` (`GET /api/health`)
- **Mobile App (Android `.apk` / Expo EAS):** `mobile/` (`versionCode: 4`)

---

## Repository Structure

```text
dars-project/
├── backend/                 # Express REST API, Mongoose models, similarity engine, tests
│   ├── config/db.js         # MongoDB connection setup
│   ├── constants/           # CICS program validation helpers (BSIT, BSIS)
│   ├── controllers/         # Bookmarks, messages, and notifications controllers
│   ├── middleware/          # JWT auth guards (protect, adminOnly, reviewerOrAdmin) & Multer
│   ├── models/              # Mongoose schemas (User, Paper, Colloquium, AuditLog, etc.)
│   ├── routes/              # Modular REST endpoints (/api/auth, /api/papers, /api/colloquium, etc.)
│   ├── services/            # TF-IDF/Dice similarity & duplicate detector, admin seeding
│   ├── tests/               # Node test runner suite & coverage checks
│   ├── utils/               # Audit logger, email/Apps Script mail relay
│   └── server.js            # Express application bootstrap
├── frontend/                # React 18 + Vite web portal (Vercel-ready)
├── mobile/                  # React Native / Expo Android application (EAS-ready)
├── docs/                    # Milestone 4 documentation, DB setup, slides & demo script
├── .github/workflows/ci.yml # GitHub Actions CI (backend test coverage + frontend build)
└── render.yaml              # Render blueprint for backend deployment
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `>= 20` (tested on `v24.19.0`; Node 22+ recommended for CI coverage flags)
- **npm** `>= 10`
- **MongoDB Atlas** URI (or local MongoDB instance)

### 1. Configure & Run Backend (`http://localhost:5000`)

```bash
cd backend
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, ADMIN_* and mail settings
npm install
# Optional: edit backend/createAdmin.js email/password locally, then run:
node createAdmin.js   # Or use createAdminAccount() in backend/services/adminService.js via env vars
npm run dev           # Or: npm start
```

Verify health: `GET http://localhost:5000/api/health` → `{"ok":true,"service":"dars-backend"}`.

### 2. Configure & Run Web Frontend (`http://localhost:5173`)

```bash
cd frontend
cp .env.example .env
# For local backend testing, set VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

Build production bundle:
```bash
npm --prefix frontend run build
```

### 3. Run Mobile App (`mobile/`)

```bash
cd mobile
cp .env.example .env
# Set EXPO_PUBLIC_API_URL=https://dars-cics-backend.onrender.com (or http://<LAN-IP>:5000)
npm install
npm start
```

---

## Automated Testing & Coverage

The backend includes a dependency-free automated test suite using Node's built-in test runner (`node:test`) with mocked Mongoose boundaries:

```bash
# Run all automated tests
npm --prefix backend test

# Run tests with coverage report and enforce 70% minimum line coverage
npm --prefix backend run test:coverage
```

---

## Environment Variables

- **Backend (`backend/.env.example`):** `MONGO_URI`, `JWT_SECRET`, `PORT`, `ADMIN_STUDENT_ID`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `EMAIL_USER`, `EMAIL_APP_PASSWORD`, `EMAIL_WEBHOOK_URL`, `EMAIL_WEBHOOK_SECRET`
- **Frontend (`frontend/.env.example`):** `VITE_API_URL`
- **Mobile (`mobile/.env.example`):** `EXPO_PUBLIC_API_URL`

---

## Milestone 4 Documentation

- [Milestone 4 Engineering Documentation (Charter, SRS, ADD, UML, Tests, Traceability & Retrospective)](docs/MILESTONE_4_DOCUMENTATION.md)
- [Database Setup, Seeding & Migration Guide](docs/DATABASE_SETUP.md)
- [30-Minute Presentation Slides & Live Demo Script](docs/PRESENTATION_SLIDES_AND_SCRIPT.md)
