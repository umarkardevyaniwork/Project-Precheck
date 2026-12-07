
# Project Precheck 🚀

A project management platform designed to help students plan, evaluate, and manage their academic projects with faculty guidance.

## ✨ Features
- Student and Faculty Login
- Project Submission
- Project Feasibility Evaluation
- Faculty Review and Suggestions
- Project Management Dashboard
- Project Progress Tracking

## 🛠️ Technologies Used
- HTML, CSS, JavaScript
- Node.js
- Express.js
- Database: Refer to project configuration

## 📌 My Contribution
- Contributed to frontend development.
- Worked on project documentation and research.
- Collaborated on project planning and implementation.

## 👩‍💻 Author
Devyani Umarkar

# ProjectPrecheck

An AI-assisted **Project Readiness Analyzer** for final year CSE students. Submit
your project brief (name, description, domain, tech stack, timeline, team size,
and an optional proposal/PPT), and get back a readiness score, a per-dimension
breakdown, risks to watch, and concrete recommendations — plus a downloadable
PDF report.

## Features

- Email/password authentication with hashed passwords (bcrypt) and sessions
- Rule-based readiness scoring across four dimensions: Scope, Technical plan,
  Documentation, Delivery
- Project history per user, stored permanently in a local SQLite database
- One-click PDF export of any report
- Editable profile (name, phone, date of birth, profile photo)
- Zero external services required — no MySQL, no API keys, runs fully offline

## Tech stack

- **Backend:** Node.js, Express 5, express-session
- **Database:** SQLite via Node's built-in `node:sqlite` module (no native
  dependencies to compile — just works)
- **Auth:** bcrypt password hashing
- **Uploads:** Multer (project documents + avatar images)
- **PDF export:** PDFKit
- **Frontend:** Plain HTML/CSS/JS + Chart.js (no framework, no build step)

## Requirements

- **Node.js 22.5 or newer** (needed for the built-in `node:sqlite` module).
  Check your version with `node -v`. If you're on an older Node, install the
  latest LTS from [nodejs.org](https://nodejs.org).

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment file (defaults work fine for local use)
cp .env.example .env

# 3. (Optional) create a demo account for quick login
npm run seed
# → creates demo@projectprecheck.com / demo1234

# 4. Start the server
npm start
```

Then open **http://localhost:3000** and log in (or register a new account).

For development with auto-restart on file changes:

```bash
npm run dev
```

## Project structure

```
├── server.js              # App entry point — middleware, sessions, routing
├── db.js                   # SQLite connection + schema (users, reports)
├── routes/
│   ├── auth.js             # Register / login / logout
│   └── project.js          # Dashboard, reports API, PDF export, profile API
├── middleware/auth.js       # requirePage / requireApi session guards
├── services/
│   ├── scoreService.js      # Core scoring formula
│   └── reportBuilder.js     # Combines scoring + dimensions/risks/recommendations
├── views/                  # login.html, register.html, dashboard.html, profile.html
├── public/                 # CSS + client-side JS (dashboard.js, profile.js)
├── scripts/seedDemoUser.js  # Creates a demo login for quick testing
└── data/                   # SQLite database file lives here (auto-created)
```

## Notes for your project report / viva

- **Scoring logic** lives in `services/scoreService.js` and
  `services/reportBuilder.js` — this is the "AI" part of the pitch. It's
  currently deterministic/rule-based, which is easy to explain and defend in
  a viva. If you want to say you used a real LLM, you can extend
  `reportBuilder.js` to call the Gemini API (or any other LLM) for the
  `recommendations` field specifically, while keeping the numeric scoring
  rule-based for consistency.
- **Why SQLite instead of MySQL:** no separate database server to install or
  configure — the whole app runs from a single `npm install && npm start`,
  which is ideal for a demo on someone else's laptop or a lab PC.
- Uploaded files are stored in `uploads/projects/` (documents) and
  `uploads/avatars/` (profile photos) — both are git-ignored so your repo
  stays small.
