# DARS CICS — Milestone 4 Presentation Slides & 30-Minute Defense Script

**Team Size:** 6 Members  
**Total Presentation Duration:** 30 Minutes Max (Strictly aligned with Section 4 Suggested Flow)  
**Submission Deadline:** December 11, 2026, 11:59 PM  

---

## Time & Speaker Allocation (30 Minutes Total)

| Segment | Time | Duration | Presenter | Role |
|---|---|---|---|---|
| 1. Project Context & Requirements | 0:00 – 3:00 | **3 min** | **Nicole Joven** | System Analyst |
| 2. Architecture & Design | 3:00 – 8:00 | **5 min** | **Aaron Nathaniel Dela Cruz** | Documentation |
| 3. Implementation & Collaboration | 8:00 – 13:00 | **5 min** | **Nezly Morales** | Programmer |
| 4. Testing & Deployment | 13:00 – 18:00 | **5 min** | **Krizya Kiah Añora** | Quality Assurance |
| 5. Live System Demonstration | 18:00 – 25:00 | **7 min** | **Lynwel Cadiz** | UI/UX Design |
| 6. Technical Defense & Retrospective | 25:00 – 30:00 | **5 min** | **Lea Rojas** *(+ All Members Q&A)* | Documentation |

---

## Slide-by-Slide Deck Outline & Speaker Notes

### Slide 1 — Title & Project Charter *(0:00 – 1:00 | Nicole Joven)*
- **Slide Content:**
  - Title: **DARS — Digital Archiving and Retrieval System (ZPPSU CICS)**
  - Course Outcomes: **CO3 & CO4** | Scope: **BSIT & BSIS Research Archive**
  - All 6 Proponents & Roles
  - Stakeholders: CICS Students, Faculty/Reviewers, CICS Administrator
- **Script Cue:** Introduce team, project title, why ZPPSU CICS needed a centralized web + mobile archive instead of scattered print/local copies, and what is in/out of scope.

### Slide 2 — SRS, Core User Stories & Traceability *(1:00 – 3:00 | Nicole Joven)*
- **Slide Content:**
  - Key User Stories (`US-01` Registration+OTP, `US-03` Similarity Check, `US-04` Review Queue, `US-05` Colloquium RSVP/Q&A, `US-08` Audit Trail)
  - Core Requirements: `FR-01`..`FR-10`, `NFR-01`..`NFR-04`
  - Sample Traceability Row: `FR-04` → `similarityService.js` → `e38c3cc` → `TC-SIM-01..06`
- **Script Cue:** Highlight acceptance criteria (e.g., only BSIT/BSIS allowed, password >= 8 chars, duplicate detection >= 84% title similarity, `reviewerOrAdmin` guard).

---

### Slide 3 — System Architecture & Deployment View *(3:00 – 5:30 | Aaron Nathaniel Dela Cruz)*
- **Slide Content:**
  - **3-Tier Client–Server Layered REST Architecture**
  - **Deployment Diagram:** Vercel (React Web) + Expo EAS Android APK → Render (Node/Express) → MongoDB Atlas + Google Apps Script HTTPS Mail Relay
  - **Component Diagram:** Auth/Upload middleware, Services (`similarityService`), Routes, Models
- **Script Cue:** Justify why React + Node/Express + MongoDB Atlas was chosen for rapid cross-platform delivery (Web + React Native sharing identical JSON REST endpoints).

### Slide 4 — Data Design, UML Views & Trade-offs *(5:30 – 8:00 | Aaron Nathaniel Dela Cruz)*
- **Slide Content:**
  - **Class Diagram:** `User`, `Paper`, `Colloquium`, `AuditLog`, `Conversation`
  - **Sequence Diagram:** Submission → Similarity Check → Review Queue Approval → Notification + Audit Log
  - **Key Architectural Trade-off:** Storing PDFs (`<= 12 MB`) and avatars (`<= 5 MB`) as MongoDB `Buffer` fields vs ephemeral Render local disk (`6915204`, `f7f662f`)
- **Script Cue:** Explain how migrating binary uploads to MongoDB solved free-tier file loss during cloud redeploys.

---

### Slide 5 — Implementation & Git Evidence *(8:00 – 11:00 | Nezly Morales)*
- **Slide Content:**
  - Design-to-Code Mapping Table (`routes/`, `services/similarityService.js`, `middleware/auth.js`, `utils/auditLogger.js`, `frontend/src/pages/`, `mobile/src/screens/`)
  - Code Highlight: Hybrid TF-IDF Cosine + Bigram Dice similarity scoring (`similarityService.js`) + `recordAudit` (`auditLogger.js`)
- **Script Cue:** Walk through real repository paths and commit IDs (`b5e3f76` Audit Trail, `d2bba6a` Colloquium RSVP/Q&A, `644f8a7` Chat viewport, `5bba8ae` APK v4).

### Slide 6 — Collaboration, Code Quality & CI Evidence *(11:00 – 13:00 | Nezly Morales)*
- **Slide Content:**
  - `32+` incremental commits on `main`; example rollback discipline (`7b3bd92` reverted via `89f0b49` when large batch caused layout regression)
  - Shared frontend utilities (`useChatViewport.js`, `AuthGuideButton.jsx`) and GitHub Actions CI (`.github/workflows/ci.yml`)
- **Script Cue:** Show how reverting a large problematic commit and switching to small focused commits kept Vercel and Render builds stable.

---

### Slide 7 — Automated Testing & Coverage Report *(13:00 – 15:30 | Krizya Kiah Añora)*
- **Slide Content:**
  - Runner: `node --test --experimental-test-coverage` (`npm --prefix backend run test:coverage`)
  - **Results:** **29 / 29 Tests Passed (`0 failed`, `0 skipped`)** in `~4.7s`
  - **Measured Coverage:** **84.41% Line | 80.45% Branch | 93.22% Functions** (exceeding 70% target!)
  - Per-file highlights: `academic.js` (100%), `auth.js` (100%), `adminService.js` (100%), `similarityService.js` (100% lines), `auditLogger.js` (100%), `upload.js` (90.43%), `bookmarkController.js` (60.73% lines / 80% funcs)
- **Script Cue:** Explain expected vs actual results across normal and failure/boundary tests (e.g., `TC-AUTH-05`, `TC-SIM-04`, `TC-UPL-01`, `TC-BMK-05`).

### Slide 8 — Build, Environment Config & CI/CD *(15:30 – 18:00 | Krizya Kiah Añora)*
- **Slide Content:**
  - `.env` separation across `backend/`, `frontend/`, `mobile/`
  - GitHub Actions CI checks: Backend coverage threshold (`>= 70%`) + Vite production bundle (`138 modules`) + Expo Android bundle export (`720 modules`, APK `versionCode: 4`)
- **Script Cue:** Point to `render.yaml`, `frontend/vercel.json`, `mobile/eas.json`, and `docs/DATABASE_SETUP.md`.

---

### Slide 9 — Live System Demonstration Plan *(18:00 – 25:00 | Lynwel Cadiz — 7 Minutes)*
**Run live in browser (`https://dars-project-oqpe.vercel.app`) + Android APK (`versionCode: 4`):**
1. **[0:00–1:15] Public Auth & Boundary Check:** Show `Sign in to DARS`, click `? How to Register & Log In` modal, show error boundary (`wrong password` -> 401 alert), log in as **Student**.
2. **[1:15–2:45] Student Home, Search, PDF & Citations:** Show `3x2` Student Home, search/filter BSIT/BSIS papers, open Paper Detail (PDF preview, APA/MLA citation copy, Bookmark toggle).
3. **[2:45–4:15] Submission + Similarity Duplicate Guard:** Open **Submit Paper**, enter an existing paper title to demonstrate the **100% Duplicate Conflict warning**, then show invalid non-PDF rejection boundary (`upload.js`).
4. **[4:15–5:30] Faculty / Admin Review Queue & Colloquium:** Log in as **Admin**, approve/inspect Review Queue & Audit Trail (`b5e3f76`), open **Colloquium** (`Attending` RSVP + Session Q&A).
5. **[5:30–7:00] Support Messages & Mobile Parity:** Open Student–Admin chat (opens directly at bottom message, keyboard-pinned composer) and show Android APK running the same live backend.

---

### Slide 10 — Engineering Retrospective & Next Actions *(25:00 – 30:00 | Lea Rojas + All Members)*
- **Slide Content:**
  - **Observable Metrics:** 32 commits, ~18–29s Vite build, ~6.7 min EAS APK cloud build, 84.41% core test coverage.
  - **What Worked:** Small focused commits, pure service isolation for 100% testability, live mobile-first iterations.
  - **What Failed & Fixes:** Render Free SMTP block → Apps Script HTTPS relay (`0064200`); ephemeral `/uploads` → MongoDB `Buffer` storage (`6915204`); large UI batch reverted (`89f0b49`); late CI added via `.github/workflows/ci.yml`.
  - **Action Owners & Deadlines:** PR gates (`Nezly`, Dec 10), CI maintenance (`Krizya`, Dec 10), expanded route tests (`Aaron`, Dec 11), RTM sync (`Nicole`, Dec 11), Demo UAT (`Lynwel`, Dec 10), Final Drive Submission (`Lea`, Dec 11).

---

## Individual Defense Q&A Cheat Sheet (For All 6 Members)
- **Nicole (System Analyst):** *"How do you prove `FR-04` and `FR-06` are actually implemented?"* → Cite `FR-04` → `backend/services/similarityService.js` (`detectDuplicatePaper`, `TC-SIM-04`), and `FR-06` → `backend/middleware/auth.js` (`reviewerOrAdmin`, `TC-AUTH-05`).
- **Aaron (Docu / Architecture):** *"Why store PDFs in MongoDB instead of disk or S3?"* → Free Render containers have ephemeral filesystems that wipe local `uploads/` on redeploy (`6915204`); MongoDB `Buffer` fields (`<= 12 MB` enforced in `upload.js`) keep everything self-contained under MongoDB Atlas free tier.
- **Nezly (Programmer):** *"How does your duplicate detector avoid false flags when editing an existing paper?"* → `detectDuplicatePaper` takes `excludeId` and skips `candidate._id === excludeId` (proven by `TC-SIM-05`), and combines normalized exact match, Dice bigram similarity, and TF-IDF abstract cosine.
- **Krizya (QA):** *"How do your tests run in CI without a live MongoDB server?"* → Unit tests in `backend/tests/*.test.js` stub Mongoose model methods (`User.findById`, `AuditLog.create`, `Paper.findOne`) with `t.after()` restoration, achieving `84.41%` line coverage in `~4.7s` under `--test-coverage-lines=70`.
- **Lynwel (UI/UX):** *"How did you solve the mobile chat scrolling and keyboard overlap?"* → Used `useChatViewport` (`visualViewport` resize + `useLayoutEffect` instant bottom snap) + `interactive-widget=resizes-content` on Web, and `FlatList inverted` + `softwareKeyboardLayoutMode: "resize"` + dynamic Android `Keyboard` listener in React Native (`SharedScreens.js`).
- **Lea (Docu / Retro):** *"What was your biggest failure in this sprint and concrete fix?"* → Large unreviewed UI commit `7b3bd92` broke layout consistency and had to be reverted (`89f0b49`), plus SMTP/disk cloud limits; fixed via small single-screen commits, MongoDB buffer persistence, HTTPS mail relay, and `.github/workflows/ci.yml`.
