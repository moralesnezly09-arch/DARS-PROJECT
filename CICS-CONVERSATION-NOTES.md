# DARS – CICS Conversion Notes

## Project identity

- System name: Digital Archiving and Retrieval System (DARS)
- Intended unit: College of Information and Computing Sciences (CICS)
- Initial academic programs: Bachelor of Science in Information Technology (BSIT) and Bachelor of Science in Information Systems (BSIS)
- Archive scope: student research papers belonging to the included CICS programs.

## Scope boundaries

This initial conversion is limited to the CICS research archive and the BSIT and BSIS programs. It does not introduce AI-based related-study matching, student research submissions or approval sheets, similarity checking, faculty reviewer accounts, colloquium features, or research congress features.

## Frontend and configuration batch

The files in this batch update the visible archive branding while preserving the existing login, OTP verification, navigation, theme, notification, and profile behavior. The existing logo file path (`/logo.jpg`) is intentionally retained; replace that asset only if the project has an approved CICS-specific logo.

`backend/.env.example` documents the environment variables referenced by the current backend source: `PORT`, `MONGO_URI`, `JWT_SECRET`, `EMAIL_USER`, and `EMAIL_APP_PASSWORD`. Copy it to `backend/.env` and enter your own local values. Do not commit `.env` or share it publicly.

## Important implementation notes

- This batch does not perform a database migration or automatically classify existing archived papers as BSIT or BSIS.
- Existing records should be reviewed and assigned the correct program before relying on program-based filters or reports.
- Program restrictions must also be enforced in the backend models, validation, paper routes/controllers, and analytics. Changing branding alone does not secure or fully convert the archive.
- The current `backend/createAdmin.js` contains hard-coded administrator setup values. Review and replace those values locally before running that script. They are not represented as environment variables in this example because the current script does not read administrator details from `process.env`.
- Confirm the institution's official naming, logo, and program labels before deployment.