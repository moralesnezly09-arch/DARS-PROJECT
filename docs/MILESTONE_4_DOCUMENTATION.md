# ZPPSU CICS Digital Archiving and Retrieval System (DARS)
## Milestone 4: Working Code Prototype & Engineering Documentation Package

**Assessment:** Milestone 4 — Working Code Prototype & Presentation (Week 18, December 9–11, 2026)  
**Course Outcomes:** CO3 (System Architecture Design & Justification) & CO4 (Design-to-Code Implementation)  
**Live Web URL:** `https://dars-project-oqpe.vercel.app`  
**Live Backend API:** `https://dars-cics-backend.onrender.com`  
**Repository Branch:** `main`  

---

## 1. Project Charter (Stage 1)

### 1.1 Project Identification
- **Project Title:** Digital Archiving and Retrieval System (DARS) for ZPPSU College of Information and Computing Sciences (CICS)
- **Institution / Unit:** Zamboanga Peninsula Polytechnic State University (ZPPSU) — College of Information and Computing Sciences (CICS)
- **Programs Covered:** Bachelor of Science in Information Technology (**BSIT**) and Bachelor of Science in Information Systems (**BSIS**)

### 1.2 Proponents & Module Ownership
| Proponent Name | Primary Role | Milestone 4 Ownership & Defense Area |
|---|---|---|
| **Nezly Morales** | Programmer | Backend REST API (`backend/routes/`, `similarityService.js`, `auditLogger.js`), Git history & Render deployment |
| **Nicole Joven** | System Analyst | Project Charter, Updated SRS, Acceptance Criteria & Requirements Traceability Matrix |
| **Lynwel Cadiz** | UI/UX Design | Web (`frontend/src/`) & Mobile (`mobile/src/`) responsive interfaces, Live System Demo |
| **Krizya Kiah Añora** | Quality Assurance | Automated Test Suite (`backend/tests/`), ≥70% Coverage Report & GitHub CI Pipeline |
| **Lea Rojas** | Documentation | Engineering Retrospective, Root `README.md` & Submission Package Assembly |
| **Aaron Nathaniel Dela Cruz** | Documentation | Architecture Design Document (ADD), UML Views, Mongoose Data Models & Trade-off Analysis |

### 1.3 Project Context & Problem Statement
Prior to DARS, student thesis and capstone manuscripts in ZPPSU CICS were primarily managed through physical bound copies or scattered local files. This created four operational problems:
1. **Slow Reference Retrieval:** Students lacked a centralized, searchable database by keyword, author, year, semester, or CICS program.
2. **Duplicate Topic Risk:** Proponents and advisers had no automated check to detect overlapping titles or abstracts against previously approved CICS studies.
3. **Manual Review & Colloquium Coordination:** Tracking paper proposals, final defended manuscripts, approval sheets, colloquium schedules, panelist assignments, and attendance was fragmented.
4. **Lack of Security Accountability:** Administrators lacked an immutable activity trail recording approvals, account promotions, deletions, and failed login attempts.

### 1.4 Project Purpose & Objectives
- Provide a **24/7 accessible Web and Android Mobile research archive** tailored exclusively to ZPPSU CICS (**BSIT** & **BSIS**).
- Enforce a structured **Student → Similarity Check → Authorized Faculty / Admin Review Queue** publishing pipeline.
- Centralize **CICS Colloquium & Research Congress** management (schedules, venues, panel reviewers, RSVP attendance, live updates, and session Q&A).
- Ensure cloud reliability by persisting manuscripts, approval sheets, and user avatars inside **MongoDB Atlas** alongside JWT authentication, OTP verification, and audit logging.

### 1.5 Project Scope
**In Scope:**
- Student self-registration with 6-digit email OTP verification and password reset recovery.
- Faculty self-registration & Admin faculty/reviewer provisioning (`isAuthorizedReviewer` toggle).
- Paper browsing, multi-criteria filtering, PDF preview/download, APA & MLA citation generation, bookmarks/collections, search history, and recently viewed tracking.
- Research submission (Proposal / Final) with PDF upload, approval sheet upload, and TF-IDF + bigram Dice similarity/duplicate detection.
- Colloquium event management, presenter entries, RSVP (`Attending`), live status updates, and Q&A threads.
- Direct Student-to-Admin support messaging, real-time notifications, analytics dashboard, dynamic academic settings, and Admin Audit Trail.

**Out of Scope:**
- Non-CICS colleges/departments outside BSIT and BSIS.
- E-commerce payments, plagiarism checking against external web journals outside the CICS archive, or registrar ERP/grade synchronization.

### 1.6 Stakeholders
- **CICS Students (BSIT / BSIS):** Search references, bookmark studies, submit proposals/final manuscripts, RSVP to colloquiums, and message admin support.
- **CICS Faculty & Authorized Reviewers:** Review pending research submissions (if authorized by Admin), evaluate colloquium entries, and answer student Q&A.
- **CICS Administrator:** Manage papers, approve/revoke faculty reviewer permissions, manage student accounts, post colloquium events, monitor analytics, and audit security logs.
- **Course Instructor / Capstone Evaluators:** Review architectural compliance (CO3) and working implementation/testing evidence (CO4).

---

## 2. Software Requirements Specification & Traceability Matrix (Stage 2)

### 2.1 Core User Stories
- **US-01:** As a CICS student, I want to register with my Student ID, BSIT/BSIS program, and email OTP so that only verified CICS students gain archive access.
- **US-02:** As a researcher, I want to search and filter approved BSIT and BSIS papers by keyword, author, year, and semester and copy APA/MLA citations so I can cite references accurately.
- **US-03:** As a student/faculty author, I want the system to check my proposed title and abstract for duplicates and related studies before submission so I can avoid redundant capstone topics.
- **US-04:** As an authorized faculty reviewer or admin, I want to inspect pending submissions and their approval sheets and approve or decline them with remarks.
- **US-05:** As a student or faculty member, I want to view CICS Colloquium schedules, RSVP my attendance, and ask questions in Session Q&A.
- **US-06:** As a student, I want to message the DARS administrator in a responsive mobile/web chat view and get notifications on paper updates.
- **US-07:** As a CICS administrator, I want to view archive analytics (counts by program, year, semester, monthly registrations) and manage faculty/student accounts.
- **US-08:** As a CICS administrator, I want an immutable Audit Trail logging authentication, paper lifecycle changes, role updates, and system configuration edits.

### 2.2 Functional & Non-Functional Requirements
| Req ID | Type | Specification | Acceptance Criteria |
|---|---|---|---|
| **FR-01** | Functional | Student Registration, Login & OTP Verification (`authRoutes.js`) | Rejects missing fields or passwords `< 8` chars; issues 6-digit HMAC-hashed OTP expiring in 10 mins (max 5 attempts); issues 7-day JWT upon login. |
| **FR-02** | Functional | Program Scope Enforcement (`constants/academic.js`, routes) | Restricts archive papers and student programs to CICS (`BSIT`, `BSIS`). |
| **FR-03** | Functional | Archive Search, Filtering, PDF Viewing & Citations (`paperRoutes.js`, `PaperDetail.jsx`) | Filters approved papers by query/program/year/semester; streams PDF from MongoDB `fileData`; formats APA & MLA citations. |
| **FR-04** | Functional | Duplicate & Related-Study Similarity Engine (`similarityService.js`) | `POST /api/papers/check-similarity` flags exact title matches at `100%` (`isDuplicate: true`), near-duplicates (`>=84%` title sim or combined threshold), excludes `excludeId`, and ranks top 5 related studies (`>=12%`). |
| **FR-05** | Functional | Research Submission & File Validation (`upload.js`, `paperRoutes.js`) | Rejects non-PDF manuscripts (`Research paper must be a PDF file`) and invalid approval sheets; enforces 12 MB PDF / 5 MB avatar limits. |
| **FR-06** | Functional | Review Queue & Role Authorization (`auth.js`, `paperRoutes.js`) | `reviewerOrAdmin` blocks students and unauthorized faculty (`403`); permits authorized reviewers & admins to approve/decline with remarks and trigger notifications. |
| **FR-07** | Functional | Colloquium Congress, RSVP & Q&A (`colloquiumRoutes.js`) | Lists events; allows Admin create/update/delete; lets students/faculty toggle `Attending` RSVP, view attendees/updates, and submit Session Q&A questions & replies. |
| **FR-08** | Functional | Bookmarks, Collections & Activity History (`bookmarkController.js`) | Toggles per-paper bookmarks (`isBookmarked`), creates named collections (`<= 40` chars, prevents `409` duplicate names), and notifies admins on student bookmark. |
| **FR-09** | Functional | Support Chat & Notifications (`messageController.js`, `notificationController.js`) | Maintains Student–Admin threads opening at newest message with keyboard-aware layout across web and native mobile. |
| **FR-10** | Functional | Analytics Dashboard & Account Governance (`analyticsRoutes.js`, `userRoutes.js`, `adminService.js`) | Computes totals by program, year, semester, and 6-month trend; supports faculty creation, reviewer authorization toggle, role demotion, and admin seeding. |
| **NFR-01** | Non-Functional (Security) | Password Hashing, JWT Auth & Immutable Audit Trail (`auth.js`, `auditLogger.js`) | Passwords hashed with `bcryptjs`; protected endpoints require `Bearer` JWT (`401` if invalid/missing); `recordAudit` logs normalized action, severity, actor snapshot, IP, and User-Agent without throwing on failure. |
| **NFR-02** | Non-Functional (Reliability) | Cloud File & Mail Persistence (`Paper.js`, `User.js`, `mailer.js`) | Stores PDFs/approval sheets/avatars in MongoDB `Buffer` fields to survive ephemeral container restarts; uses HTTPS Google Apps Script relay when SMTP ports are blocked. |
| **NFR-03** | Non-Functional (Usability) | Mobile-First Cross-Platform Responsiveness (`index.css`, `mobile/`) | Adapts tables to structured mobile cards (`FacultyManagement`), compact `2x2` KPI & `3x2` action grids, balanced `2x2` Colloquium tabs, and keyboard-safe chat across mobile web and Android APK. |
| **NFR-04** | Non-Functional (Testability) | Automated Verification & CI Gate (`backend/tests/`, `.github/workflows/ci.yml`) | Automated test suite executes without network dependency and passes `>= 70%` line coverage (`84.41%` observed). |

### 2.3 Requirements Traceability Matrix (RTM)
| SRS ID | Module / Code Path | Primary Commit(s) | Test Case ID(s) | Verification Status |
|---|---|---|---|---|
| **FR-01** | `backend/routes/authRoutes.js`, `frontend/src/pages/Login.jsx`, `Register.jsx`, `mobile/src/screens/AuthScreens.js` | `0064200`, `7a44c77`, `45e0f21` | `TC-AUTH-01`, `TC-AUTH-02` | Verified (Live + CI) |
| **FR-02** | `backend/constants/academic.js`, `backend/models/Paper.js`, `backend/models/User.js` | `e38c3cc` | `TC-ACD-01` .. `TC-ACD-03` | Passed (100% cov) |
| **FR-03** | `backend/routes/paperRoutes.js`, `frontend/src/pages/ResearchPapers.jsx`, `PaperDetail.jsx` | `6915204`, `d9c3f27` | Manual Live Demo + Build | Verified (Live Web/APK) |
| **FR-04** | `backend/services/similarityService.js`, `backend/routes/paperRoutes.js` (`POST /check-similarity`) | `e38c3cc` | `TC-SIM-01` .. `TC-SIM-06` | Passed (100% line cov) |
| **FR-05** | `backend/middleware/upload.js`, `backend/routes/paperRoutes.js` (`POST /submit`) | `6915204`, `f7f662f` | `TC-UPL-01` .. `TC-UPL-03` | Passed (90.43% line cov) |
| **FR-06** | `backend/middleware/auth.js` (`reviewerOrAdmin`), `frontend/src/pages/ReviewQueue.jsx`, `mobile/src/screens/ReviewQueueScreen.js` | `e38c3cc` | `TC-AUTH-03` .. `TC-AUTH-05` | Passed (100% cov) |
| **FR-07** | `backend/routes/colloquiumRoutes.js`, `backend/models/Colloquium.js`, `frontend/src/pages/Colloquium.jsx`, `mobile/src/screens/ColloquiumScreen.js` | `d2bba6a`, `f38736f`, `f030e48` | Live Demo + Web/Mobile Build | Verified (Live Web/APK) |
| **FR-08** | `backend/controllers/bookmarkController.js`, `frontend/src/pages/Bookmarks.jsx` | `bb3c319`, `e38c3cc` | `TC-BMK-01` .. `TC-BMK-05` | Passed (60.73% lines / 80% funcs) |
| **FR-09** | `backend/controllers/messageController.js`, `frontend/src/pages/StudentChat.jsx`, `MessageChat.jsx`, `useChatViewport.js`, `mobile/src/screens/SharedScreens.js` | `644f8a7`, `f92de55` | Web Build + Mobile Bundle | Verified (Live Web/APK) |
| **FR-10** | `backend/routes/analyticsRoutes.js`, `backend/services/adminService.js`, `frontend/src/pages/AdminHome.jsx`, `Analytics.jsx`, `mobile/src/screens/AdminScreens.js` | `4530c9d`, `50b68af`, `afc3c7c` | `TC-ADM-01` .. `TC-ADM-03` | Passed (100% service cov) |
| **NFR-01** | `backend/middleware/auth.js`, `backend/utils/auditLogger.js`, `backend/routes/auditRoutes.js`, `frontend/src/pages/AuditLogs.jsx` | `b5e3f76` | `TC-AUTH-01..05`, `TC-AUD-01..04` | Passed (100% cov) |
| **NFR-02** | `backend/models/Paper.js`, `backend/models/User.js`, `backend/utils/mailer.js`, `google-apps-script-mail-relay.gs` | `0064200`, `f7f662f`, `6915204` | Live Health + Upload/Email Checks | Verified on Render |
| **NFR-03** | `frontend/src/index.css`, `frontend/src/pages/Profile.jsx`, `Home.jsx`, `FacultyManagement.jsx`, `mobile/App.js` | `fd42fa8`, `d066492`, `5bba8ae` | Vite Build + Expo Export + APK v4 | Verified on Vercel/EAS |
| **NFR-04** | `backend/package.json`, `backend/tests/*.test.js`, `.github/workflows/ci.yml` | Milestone 4 CI Commit | All 29 `TC-*` Tests | Passed (`84.41%` line cov) |

---

## 3. Architecture Design Document (ADD) & UML Views (Stage 3)

### 3.1 Selected Architecture Style
DARS uses a **3-Tier Client–Server Layered REST Architecture**:
1. **Presentation Clients:**
   - **Web SPA (`frontend/`):** React 18 + React Router v6 + Axios, statically built via Vite and hosted on **Vercel** (`vercel.json` SPA rewrites).
   - **Mobile Native Client (`mobile/`):** React Native + Expo SDK 58 Android APK built via **Expo EAS**, sharing the exact same REST contracts.
2. **Application & API Layer (`backend/`):**
   - **Express.js (`server.js`):** Modular routing (`routes/`), role-based middleware (`middleware/auth.js`), Multer in-memory upload guards (`middleware/upload.js`), pure domain services (`services/similarityService.js`, `services/adminService.js`), controllers, and audit logging (`utils/auditLogger.js`). Hosted on **Render**.
3. **Persistence & External Integration Layer:**
   - **MongoDB Atlas (Mongoose 8.5):** Document + binary `Buffer` storage across 10 collections.
   - **Google Apps Script Mail Relay:** HTTPS webhook (`EMAIL_WEBHOOK_URL`) delivering OTP emails cleanly from Render Free where outbound SMTP is blocked.

### 3.2 Quality Drivers, Trade-offs & Decisions
| Quality Driver | Architectural Decision | Trade-off Accepted |
|---|---|---|
| **Cloud Durability (NFR-02)** | Persist uploaded PDFs, approval sheets, and avatars in MongoDB `Buffer` fields (`fileData`, `approvalSheetData`, `avatarData`) instead of local disk `/uploads`. | Higher MongoDB document size (capped at 12 MB/PDF & 5 MB/avatar via Multer vs MongoDB's 16 MB BSON limit) in exchange for zero file loss across free Render redeploys. |
| **Zero-Dependency AI Similarity (FR-04)** | Implement TF-IDF cosine + character bigram Dice + token Jaccard similarity natively in Node (`similarityService.js`). | Avoids external paid LLM API latency/keys and runs offline deterministically in CI tests, while focusing strictly on textual similarity within the CICS corpus. |
| **Security Accountability (NFR-01)** | Append-only `AuditLog` middleware/helper (`recordAudit`) with no delete/update routes and safe error catching. | Slight extra DB write per critical action, guaranteeing an audit trail that never crashes user workflows if logging fails. |
| **Free-Tier Email Delivery** | Support HTTPS Apps Script webhook (`EMAIL_WEBHOOK_URL`) alongside Nodemailer SMTP (`mailer.js`). | Requires deploying a lightweight Google Apps Script relay once, bypassing Render Free's blocked SMTP ports 465/587. |
| **Cross-Platform Parity (NFR-03)** | Separate purpose-built Web CSS (`index.css`) and React Native UI (`mobile/src/`) calling identical `/api/*` JSON endpoints. | UI refinements are synced across two client codebases, delivering native Android keyboard/gestures (`FlatList inverted`) alongside responsive mobile-web UX. |

### 3.3 UML Deployment Diagram
```mermaid
flowchart LR
    WebClient["Student / Faculty / Admin Browser\nReact + Vite SPA\n(dars-project-oqpe.vercel.app)"]
    MobileClient["Android Mobile App\nReact Native / Expo APK v4\n(Expo EAS Preview)"]
    Vercel["Vercel Edge CDN\nStatic Assets + SPA Rewrites"]
    Render["Render Web Service\nNode.js + Express REST API\n(dars-cics-backend.onrender.com)"]
    MongoDB["MongoDB Atlas\nCollections + Binary PDF/Avatar Buffers"]
    MailRelay["Google Apps Script Web App\nHTTPS OTP Mail Relay"]

    WebClient -->|HTTPS Static Load| Vercel
    WebClient -->|HTTPS JSON /api/* + Bearer JWT| Render
    MobileClient -->|HTTPS JSON /api/* + Bearer JWT| Render
    Render -->|Mongoose TLS| MongoDB
    Render -->|HTTPS POST Webhook| MailRelay
```

### 3.4 UML Component Diagram
```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Web & Mobile)"]
        AuthUI["Auth UI (Login, Register, OTP, Guide Modal)"]
        ArchiveUI["Archive & Reader UI (Search, PDF, Citations, Bookmarks)"]
        SubmitUI["Submission & Review UI (Similarity Check, Review Queue)"]
        ColloqUI["Colloquium UI (Events, RSVP, Q&A)"]
        AdminUI["Admin UI (KPI Dashboard, Analytics, Audit Trail, Chat)"]
    end

    subgraph APILayer ["Backend Express API (backend/)"]
        AuthMW["Auth Middleware\n(protect, adminOnly, reviewerOrAdmin, facultyOrAdmin)"]
        UploadMW["Upload Middleware\n(Multer memoryStorage, MIME & size checks)"]
        Routes["Express Routes & Controllers\n(auth, papers, colloquium, bookmarks, messages, analytics, audit, users, content, settings)"]
        SimEngine["Similarity Service\n(TF-IDF Cosine + Bigram Dice + Duplicate Detector)"]
        AuditUtil["Audit Logger\n(Immutable Security Trail)"]
    end

    subgraph DataLayer ["MongoDB Atlas"]
        Collections[("Users, Papers, Colloquiums,\nAuditLogs, Conversations, Notifications,\nContents, AcademicConfigs, Verifications")]
    end

    AuthUI --> Routes
    ArchiveUI --> Routes
    SubmitUI --> Routes
    ColloqUI --> Routes
    AdminUI --> Routes

    Routes --> AuthMW
    Routes --> UploadMW
    Routes --> SimEngine
    Routes --> AuditUtil
    Routes --> Collections
    AuditUtil --> Collections
```

### 3.5 UML Domain Class Diagram (Core Mongoose Models)
```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String studentId
        +String name
        +String email
        +String password
        +String role
        +String program
        +String year
        +String academicRank
        +Boolean isAuthorizedReviewer
        +Buffer avatarData
        +ObjectId[] bookmarks
        +String[] searchHistory
    }

    class Paper {
        +ObjectId _id
        +String title
        +String author
        +Number year
        +String course
        +String semester
        +String abstract
        +String[] keywords
        +String submissionType
        +String status
        +Buffer fileData
        +Buffer approvalSheetData
        +ObjectId uploadedBy
        +ObjectId reviewedBy
    }

    class Colloquium {
        +ObjectId _id
        +String title
        +String theme
        +Date eventDate
        +String modality
        +String status
        +ObjectId[] reviewers
        +Entry[] entries
        +Attendee[] attendees
        +Question[] questions
    }

    class AuditLog {
        +ObjectId _id
        +ObjectId actor
        +String actorName
        +String actorRole
        +String action
        +String category
        +String severity
        +String targetLabel
        +String ipAddress
        +Date createdAt
    }

    class Conversation {
        +ObjectId _id
        +ObjectId student
        +String subject
        +Message[] messages
        +Date lastMessageAt
    }

    User "1" --> "0..*" Paper : submits / reviews
    User "0..*" --> "0..*" Paper : bookmarks
    User "1" --> "0..*" AuditLog : triggers
    User "1" --> "0..*" Conversation : initiates
    Colloquium "0..*" --> "0..*" Paper : features entries
    Colloquium "0..*" --> "0..*" User : panelists & RSVPs
```

### 3.6 UML Sequence Diagram (Submission, Similarity Check & Review Approval)
```mermaid
sequenceDiagram
    actor S as CICS Student
    participant UI as Web / Mobile UI
    participant API as Express PaperRoutes
    participant SIM as SimilarityService
    participant AUTH as reviewerOrAdmin MW
    participant DB as MongoDB Atlas
    participant AUD as AuditLogger
    actor R as Authorized Reviewer

    S->>UI: Enter Title, Abstract, Keywords & Attach PDF
    UI->>API: POST /api/papers/check-similarity (JWT)
    API->>DB: Fetch approved BSIT/BSIS papers
    API->>SIM: detectDuplicatePaper() + findRelatedStudies()
    SIM-->>API: duplicateCheck + top 5 relatedStudies
    API-->>UI: Return similarity score & related links
    S->>UI: Submit study
    UI->>API: POST /api/papers/submit (multipart PDF + approvalSheet)
    API->>DB: Save Paper (status="pending", fileData Buffer)
    API->>AUD: recordAudit(PAPER_SUBMITTED)
    R->>UI: Open Review Queue & Approve Study
    UI->>API: PATCH /api/papers/:id/review (JWT)
    API->>AUTH: Verify role === admin or isAuthorizedReviewer
    AUTH-->>API: Authorized
    API->>DB: Update status="approved" & create Notification
    API->>AUD: recordAudit(PAPER_APPROVED)
    API-->>UI: Return updated paper
```

---

## 4. Implemented Features & Evidence Trail (Stage 4)

### 4.1 Key Commit History (Real Git Evidence)
| Commit ID | Date | Summary | Feature / Evidence Covered |
|---|---|---|---|
| `bb3c319` | 2026-12 | Initial commit — DARS project | Baseline Express + React + MongoDB repository |
| `e38c3cc` | 2026-12 | Prepare DARS CICS web, backend, and mobile app for deployment | CICS (BSIT/BSIS) branding, `render.yaml`, API origin resolution, Expo EAS config |
| `0064200` | 2026-12 | Replace Gmail SMTP with Resend API / HTTP relay | Reliable cloud OTP mail delivery (`utils/mailer.js`, Apps Script relay) |
| `f7f662f` | 2026-12 | Store user avatars in MongoDB and add avatar fallback | Cloud-persistent `avatarData` Buffer + `GET /api/users/:id/avatar` |
| `6915204` | 2026-12 | Store research PDFs and approval sheets in MongoDB | `fileData` & `approvalSheetData` cloud persistence + mobile PDF opening |
| `b5e3f76` | 2026-12 | Add Admin Audit Trail and Security Activity Log | `AuditLog` model, `auditLogger.js`, `auditRoutes.js`, Web/Mobile Audit UI |
| `d2bba6a` | 2026-12 | Add Colloquium RSVP, attendee list, live alerts & session Q&A | Interactive Research Congress workflows (`colloquiumRoutes.js`) |
| `fd42fa8` | 2026-12 | Restore 3x2 horizontal Student Home layout across web and mobile | Consistent mobile-first Student home (`Home.jsx`, `StudentScreens.js`) |
| `644f8a7` / `f92de55` | 2026-12 | Pin chat compose bar, keyboard resize & inverted/instant bottom scroll | Messenger-style chat (`useChatViewport.js`, `FlatList inverted`) |
| `afc3c7c` / `50b68af` | 2026-12 | Polish Admin & Faculty dashboards with equal 2x2 KPI boxes | Clean mobile KPI parity (`AdminHome.jsx`, `AdminScreens.js`, `FacultyDashboard.jsx`) |
| `45e0f21` | 2026-12 | Show Register & Log In guide inside clickable modal | Pre-login guidance accessible via `? How to Register & Log In` modal |
| `5bba8ae` | 2026-12 | Bump Android `versionCode` to `4` for mobile APK release | Signed EAS preview `.apk` build (`49d030d4-88c7-4d1a-85d8-6c0bea7ce08b`) |

---

## 5. Automated Testing & Coverage Report (Stage 5)

### 5.1 Test Command & Environment
- **Runner:** Node.js built-in test runner (`node:test` + `node:assert/strict`) on Node `v24.19.0`
- **Command:** `npm --prefix backend run test:coverage`
- **Threshold Configured:** `--test-coverage-lines=70`

### 5.2 Test Suites & Case Catalog (29 Automated Tests)
| Test File | Test IDs | Scope Verified |
|---|---|---|
| `backend/tests/academic.test.js` | `TC-ACD-01` .. `TC-ACD-03` | Frozen `["BSIT", "BSIS"]` constants, case/whitespace normalization, invalid program rejection |
| `backend/tests/adminService.test.js` | `TC-ADM-01` .. `TC-ADM-03` | Env validation, non-admin collision error, idempotent lookup, bcrypt hashing on creation |
| `backend/tests/auditLogger.test.js` | `TC-AUD-01` .. `TC-AUD-04` | Missing field guards, `x-forwarded-for` IP parsing, DB/fallback actor resolution, fail-safe error handling |
| `backend/tests/authMiddleware.test.js` | `TC-AUTH-01` .. `TC-AUTH-05` | `401` missing/bad JWT, `adminOnly`, `facultyOrAdmin`, `reviewerOrAdmin` authorized vs pending faculty & DB errors |
| `backend/tests/bookmarkController.test.js` | `TC-BMK-01` .. `TC-BMK-05` | Bookmark add/remove toggle, admin notification creation, `404`/`400` guards, collection duplicate `409` & validation |
| `backend/tests/similarityService.test.js` | `TC-SIM-01` .. `TC-SIM-06` | Punctuation normalization, TF-IDF cosine + bigram Dice ranking, self-exclusion, exact/near duplicate detection |
| `backend/tests/uploadMiddleware.test.js` | `TC-UPL-01` .. `TC-UPL-03` | PDF-only paper filter, approval sheet MIME checks, avatar MIME checks, temp file cleanup safety |

### 5.3 Observed Execution & Coverage Results
```text
tests 29 | pass 29 | fail 0 | skipped 0 | duration_ms 4703.55

File                   | Line % | Branch % | Funcs %
---------------------------------------------------
constants/academic.js  | 100.00 |   100.00 |  100.00
controllers/bookmarkController.js |  60.73 |    68.75 |   80.00
middleware/auth.js     | 100.00 |   100.00 |  100.00
middleware/upload.js   |  90.43 |    84.21 |   87.50
services/adminService.js | 100.00 |   100.00 |  100.00
services/similarityService.js | 100.00 |    78.41 |   96.77
utils/auditLogger.js   | 100.00 |    78.00 |  100.00
---------------------------------------------------
all files (core tested)|  84.41 |    80.45 |   93.22
```
> **Result:** Exceeded the **70%** target with **84.41% line coverage**, **80.45% branch coverage**, and **93.22% function coverage** across core tested modules (`29/29` passing).

---

## 6. Deployment & Live Demonstration Guide (Stage 6)

### 6.1 Cloud Environment Configuration Summary
- **Render (`render.yaml`):** Node runtime, `rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`. Required env vars: `MONGO_URI`, `JWT_SECRET`, `EMAIL_WEBHOOK_URL`, `EMAIL_WEBHOOK_SECRET`, `ADMIN_*`.
- **Vercel (`frontend/vercel.json`):** Vite static build (`npm run build`), SPA fallback rewrite `/(.*) -> /index.html`, env var `VITE_API_URL=https://dars-cics-backend.onrender.com/api`.
- **Expo EAS (`mobile/eas.json`):** Android `preview` `.apk` profile injects `EXPO_PUBLIC_API_URL=https://dars-cics-backend.onrender.com`.

### 6.2 Live Demo Boundary & Error Scenarios Checklist
1. **Unauthenticated Access:** Opening protected endpoints returns `401 Unauthorized`; Student attempting Admin route is blocked (`403 Admin access only`).
2. **File Validation Boundary:** Uploading a non-PDF file on paper submit is rejected cleanly by Multer (`Research paper must be a PDF file`).
3. **Duplicate Submission Guard:** Running Similarity Check with an existing study title flags `100%` duplicate conflict warning.
4. **Role Authorization Boundary:** Unapproved Faculty account cannot approve papers in Review Queue until Admin clicks **Authorize** in **Faculty & Reviewers**.
5. **Responsive & Keyboard Behavior:** Opening Messages jumps immediately to the newest message with input pinned above mobile keyboard.

---

## 7. Engineering Retrospective

### 7.1 Observable Metrics Collected
- **Total Git Commits Delivered:** `32` commits on `main` (prior to Milestone 4 docs/CI commit).
- **Frontend Production Build Time:** Consistently `15s – 30s` (`npm --prefix frontend run build`, `138` transformed modules, `~126 kB` gzipped JS).
- **Mobile Android Bundle Export Time:** `~20s – 57s` (`720` Metro modules), EAS Cloud APK (`versionCode: 4`) built in **6m 45s** (`3:36:11 PM` → `3:42:56 PM`).
- **Observed Failure Causes During Development:**
  1. **Mail Delivery Failure on Cloud:** Render Free blocks outbound SMTP ports 465/587 (fixed via Google Apps Script HTTPS relay, commit `0064200`).
  2. **Ephemeral Disk File Loss:** Local `backend/uploads/` wiped on Render redeploys (fixed by migrating files to MongoDB `Buffer` fields, commits `f7f662f` & `6915204`).
  3. **UI Regression from Large Batch Commit:** Multi-file UI overhaul (`7b3bd92`) introduced contrast/layout clutter and required full `git revert` (`89f0b49`).
  4. **Missing Mobile CSS Parity & CI:** Unstyled `.mobile-data-card-*` classes (`FacultyManagement`) and late test/CI automation caught during Milestone 4 review.

### 7.2 What Worked
- Breaking UI fixes into **small, single-screen commits** (`admin` duplicate quick actions, `faculty` cards, `colloquium` 2x2 tabs, `chat` viewport) eliminated visual regressions and made rollbacks trivial.
- Keeping pure business logic (`similarityService.js`, `academic.js`) decoupled from Express/Mongoose allowed immediate **100% line coverage** in automated tests.
- Live deployment verification on Vercel + Render + EAS APK caught real mobile browser/keyboard issues early.

### 7.3 What Failed
- Bundling broad cosmetic changes into one large commit (`7b3bd92`) led to immediate reversion (`89f0b49`).
- Delaying automated unit tests and GitHub Actions CI until Milestone 4 meant earlier UI/route edits relied on manual builds (`vite build` / `expo export`) instead of automated regression gates.
- Pushing directly to `main` without feature branches/PR reviews reduced formal review turnaround visibility.

### 7.4 Improvement Action Plan (Owners & Deadlines)
| Improvement Action | Action Owner | Target Deadline | Verification Measure |
|---|---|---|---|
| Track PR reviews, README & DB documentation checks before merging to `main` | **Lea Rojas** | Dec 10, 2026 | Branch protection / PR & docs history on GitHub |
| Keep GitHub Actions CI (`ci.yml`) green with `>= 70%` backend coverage on every push | **Krizya Kiah Añora** | Dec 10, 2026 | Passing green checks on `.github/workflows/ci.yml` |
| Expand integration tests to cover `paperRoutes` & `colloquiumRoutes` edge cases | **Aaron Nathaniel Dela Cruz** | Dec 11, 2026 | Coverage >= 85% across all core engines |
| Maintain single-source Requirements Traceability Matrix synced to release tags | **Nicole Joven** | Dec 11, 2026 | Updated RTM table verified before submission |
| Finalize mobile/web UAT sign-off checklist (Auth, Similarity, Review, Chat, Colloquium) | **Lynwel Cadiz** | Dec 10, 2026 | Zero UI blockers in 30-min demo recording |
| Package & submit final PDF, README, DB guide, slides & ≤30-min video in shared Drive folder | **Nezly Morales** | Dec 11, 2026 (6:00 PM) | All 5 required Drive items submitted before 11:59 PM |
