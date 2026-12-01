# Verity — Online Exam Integrity Platform

Verity supports secure online exams with continuous monitoring, dual-camera coverage, live teacher oversight, fair handling of technical issues, and reviewable evidence.

## Features

- Online exams with continuous monitoring
- Dual-camera coverage, including a phone camera
- Live teacher oversight
- Technical issue handling
- Reviewable exam evidence

## Local Setup

### Prerequisites

- Node.js and npm
- MySQL

### Steps

1. Initialize a local MySQL database using `database/schema.sql`.
2. Copy `backend/.env.example` to `backend/.env` and fill in the settings required for your local database and development environment.
3. If needed, copy `frontend/.env.example` to `frontend/.env` and configure the local frontend settings.
4. In a terminal, install dependencies and start the backend:

   ```bash
   cd backend
   npm install
   npm run dev
   ```

5. In a second terminal, install dependencies and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000).

Keep `.env` files and secret values private. Do not commit them to the repository.

The frontend uses the backend for API requests during local development.

## Optional: Phone Camera Testing

To open the phone camera page on a device outside your local network:

1. Start the frontend and backend locally.
2. Use a trusted development tunnel to provide a public HTTPS address for the app.
3. Configure the app’s local settings with the public address and allow the frontend origin in the backend settings.
4. Make sure the tunnel supports the API and real-time connections the app needs.
5. Restart the frontend after changing its settings, then generate a new QR code from the exam screen.

Phone camera access requires HTTPS and permission from the device’s browser. Use test accounts and non-production data when exposing a development instance.

## Project Layout

- `frontend/` — Browser app, exam experience, teacher workspace, monitoring, and reports.
- `backend/` — Authentication, exam APIs, reports, evidence handling, and real-time events.
- `database/` — Database schema and indexes.

## Account Roles

Public registration is available for student and teacher accounts. Administrative access is restricted.
