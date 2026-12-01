# Verity exam integrity platform

Verity provides secure online exams with continuous monitoring, dual-camera coverage, live teacher oversight, fair technical issue handling, and reviewable evidence.

## Local setup

1. Create the database with `mysql -u root -p < database/schema.sql`.
2. Copy `backend/.env.example` to `backend/.env` and set the database credentials, a long `JWT_SECRET`, and the question-generation provider key if needed.
3. Copy `frontend/.env.example` to `frontend/.env` if the frontend settings are not already present.
4. In `backend`, run `npm install` and then `npm run dev`.
5. In `frontend`, run `npm install` and then `npm run dev`.
6. Open `http://localhost:3000`.

The browser application uses the backend proxy for API calls during local development. Evidence files are served only through authenticated, ownership-checked routes.

## Phone camera with ngrok Triangle Sandbox

The QR code on the pre-exam screen can use a public HTTPS frontend origin so a phone on another network can open the mobile camera page.

1. Start the frontend and backend locally.
2. In the ngrok Triangle Sandbox, expose the frontend origin and note the HTTPS URL.
3. Set `REACT_APP_CAMERA_PUBLIC_URL` in `frontend/.env` to that HTTPS URL, for example `https://your-sandbox.ngrok.app`.
4. Set `REACT_APP_API_URL` and `REACT_APP_SOCKET_URL` to the public API/socket origin when the sandbox routes those services separately. If the frontend tunnel proxies `/api` and Socket.IO to the backend, keep `REACT_APP_API_URL=/api` and leave `REACT_APP_SOCKET_URL` empty.
5. Add the public frontend origin to the comma-separated `CLIENT_ORIGIN` value in `backend/.env`.
6. Restart the frontend after changing environment variables, then generate a fresh QR code from the exam screen.

Camera access requires HTTPS on the phone. The public URL is only used to build the QR destination; exam answers, violation logging, biometric events, and camera socket events continue through the existing application flow.

## Project layout

- `frontend/` browser application, public landing page, exam experience, teacher workspace, live monitoring, and reports.
- `backend/` authentication, exam APIs, reports, evidence handling, and real-time events.
- `database/` database schema and indexes.

## Account roles

New accounts can be created as either a student or a teacher. Administrator access is reserved for accounts provisioned outside the public registration flow.
