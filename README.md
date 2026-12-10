# CKPCET Smart AI Campus Management System (GTU Code: 009)

A full-stack **Smart AI College Campus Management System** built for **C.K. Pithawala College of Engineering & Technology (CKPCET, Surat)** with role-based portals for **Students**, **Faculty**, and **Administrators**, powered by a polyglot **XBase Multi-Model Database Layer** (**PostgreSQL**, **MongoDB**, and **BaseX XML**).

## Key Features

- **Student Portal:** Attendance tracking, semester results (SPI/CPI), assignment downloads & submissions, fee ledger & receipts, timetable, notices, and an AI Campus Assistant.
- **Faculty Portal:** Attendance marking, assignment publishing & submission grading drawer, study material uploads, teaching timetable, and AI teaching copilot (GTU question paper & lesson plan helpers).
- **Admin Portal:** Department & course management, student & faculty directory, centralized fee ledger & reconciliation, notices, and institutional analytics.
- **Polyglot Database Architecture (`XBase`):**
  - **PostgreSQL:** Relational schema (`users`, `students`, `faculty`, `departments`, `courses`, `course_enrollments`, `attendance_records`, `exam_results`, `fee_accounts`, `fee_transactions`) with automated fee reconciliation trigger.
  - **MongoDB:** Document collections (`notices`, `assignments`, `studymaterials`, `inquiries`, `aiconversations`).
  - **BaseX XML:** Native XML question bank & XQuery support (`database/gtu_question_bank.xml`).

## Tech Stack

- **Frontend:** React 19, Vite, Bootstrap 5, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express.js, JWT Authentication, Nodemailer (2FA OTP), Multer
- **Databases:** PostgreSQL, MongoDB (Mongoose), BaseX (XML/XQuery)

## Project Structure

```text
CKPCET-Smart-AI-Campus/
├── client/          # React + Vite frontend application
├── server/          # Express REST API, controllers, routes & XBase engine
├── database/        # XML academic question bank
├── docs/            # ER diagrams (Chen & Crow's Foot SVGs/viewer) & report assets
├── screenshots/     # High-resolution diagram exports
├── scripts/         # Diagram generation utilities
└── package.json     # Root workspace scripts
```

## Getting Started

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL running locally (`ckpcet_campus` database)
- MongoDB running locally (`mongodb://localhost:27017/ckpcet_campus`)

### 2. Environment Configuration
Copy `server/.env.example` to `server/.env` and configure your local environment variables (JWT secret, database URIs, and optional SMTP credentials).

### 3. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 4. Seed & Run
```bash
# Seed database (optional)
node server/db/seedDatabase.js

# Start backend (port 5000)
npm run server

# Start frontend (port 5173)
npm run client
```
