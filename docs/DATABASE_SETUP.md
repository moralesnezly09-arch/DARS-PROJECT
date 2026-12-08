# DARS CICS — Database Setup & Configuration Guide

DARS uses **MongoDB Atlas** (via **Mongoose 8.5.0**) as its primary database, storing user accounts, research paper metadata, binary PDF manuscripts and approval sheets, user avatars, colloquium events, chat conversations, notifications, editable system pages, academic settings, OTP challenges, and security audit logs.

---

## 1. Connection Setup

In `backend/config/db.js`, Mongoose connects using `process.env.MONGO_URI`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/dars?retryWrites=true&w=majority
```

Ensure MongoDB Atlas Network Access allows connections from:
- Your local developer IP (for local runs and seeding), and
- `0.0.0.0/0` (for Render free-tier dynamic outbound IPs).

---

## 2. Collections & Mongoose Models (`backend/models/`)

| Model File | Collection | Purpose |
|---|---|---|
| `User.js` | `users` | Student, Faculty, and Admin accounts, passwords (`bcryptjs`), `isAuthorizedReviewer`, `avatarData` (`Buffer`), `bookmarks`, `searchHistory`, `recentlyViewed` |
| `Paper.js` | `papers` | Approved, pending, declined, and archived BSIT/BSIS papers; stores `fileData` (`Buffer`) & `approvalSheetData` (`Buffer`) directly in MongoDB for cloud persistence |
| `Colloquium.js` | `colloquiums` | Research Congress events, venue/modality, panelists, presentation `entries`, `attendees` (RSVP), `updates`, and `questions` (Q&A) |
| `AuditLog.js` | `auditlogs` | Immutable security & activity log (`actor`, `action`, `category`, `severity`, `targetLabel`, `ipAddress`, timestamps) |
| `Conversation.js` | `conversations` | Student-to-Admin support threads with read states |
| `Notification.js` | `notifications` | In-app alerts for paper reviews, colloquium updates, bookmarks, and messages |
| `Content.js` | `contents` | Admin-editable `help` and `about` markdown/text pages (auto-seeded from `backend/routes/contentRoutes.js` defaults on first read if absent) |
| `AcademicConfig.js` | `academicconfigs` | Active academic year, semester list, and CICS programs metadata |
| `SignupVerification.js` | `signupverifications` | Hashed 6-digit OTP registration challenges with expiration & attempt counters |
| `LoginVerification.js` | `loginverifications` | Password reset OTP verification records |

---

## 3. Initial Admin Seeding (`backend/createAdmin.js` & `backend/services/adminService.js`)

Before first login, create the initial Administrator account using either option:

1. **Direct Script (`backend/createAdmin.js`):**
   - Review and update `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` inside `backend/createAdmin.js` locally, then run:
   ```bash
   cd backend
   node createAdmin.js
   ```
2. **Environment-Driven Service (`backend/services/adminService.js`):**
   - Set `ADMIN_STUDENT_ID`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env` and invoke `createAdminAccount()`.
   - Internally, `createAdminAccount` checks for an existing admin by `email` or `studentId`, rejects if the identity belongs to a non-admin role, and otherwise creates the admin user with a salted `bcryptjs` hash (`cost = 10`).

---

## 4. Schema Migration & Cloud Persistence Notes

- **Cloud Binary File Storage (Commit `6915204` & `f7f662f`):** Render free-tier containers use ephemeral disks that wipe `/uploads` on redeploy. Papers (`fileData`, `approvalSheetData`) and avatars (`avatarData`) were migrated into MongoDB `Buffer` fields (`<= 12 MB` paper PDF limit, `<= 5 MB` avatar limit in `backend/middleware/upload.js`) served via `GET /api/papers/:id/file`, `GET /api/papers/:id/approval-sheet`, and `GET /api/users/:id/avatar`.
- **Automatic Default Content Creation:** Opening `/help` or `/about` automatically creates the `"help"` and `"about"` documents in `contents` if missing (`backend/routes/contentRoutes.js`).
- **Backup / Export Command (Optional MongoDB Tools):**
  ```bash
  mongodump --uri="$MONGO_URI" --out=./backup-dars
  ```
