# Sentinel Premium Upgrade — v3.0

## What changed
1. `frontend/src/styles/premium.css` (new) — full premium design system:
   graphite + sentinel-teal palette, Space Grotesk / Inter / JetBrains Mono
   typography, elevation + motion tokens, glass/console primitives.
   Imported globally in `frontend/src/index.js`, so every existing screen
   (login, dashboards, exam, admin) is re-skinned automatically.
2. `frontend/src/proctoring.js` — upgraded engine:
   - Adaptive speech detection (noise-floor calibration, 300–3400 Hz voice band,
     zero-crossing check, sustain + cooldown) → far fewer false positives.
   - `detectObjects()` returns all suspicious objects with confidence + bounding
     boxes; per-class confidence floors; temporal voting (2 hits) before a
     violation fires.
   - `analyzeFace()` adds head yaw/roll, gaze offset, distance checks.
   - Violation metadata + severity, trust-score helpers, anti-cheat guards,
     virtual-camera and multi-screen detection.
3. `frontend/src/components/Student/MonitorHUD.jsx` + `.module.css` (new) —
   premium dark monitoring console: scanline camera frame, corner brackets,
   live audio level meter, object threat chips, status pills, threat glow.
4. `frontend/src/components/Common/ScoreRing.jsx` (new) — animated SVG
   integrity/trust ring (drop it into dashboards/results).
5. `frontend/src/components/Student/FaceDetection.jsx` — now renders the HUD and
   streams live speech level + detected objects into it.

## Install / run
No new npm packages are required — the upgrade uses your existing
`lucide-react`, TensorFlow.js and CSS only.

```bash
cd backend  && npm install && npm start
cd frontend && npm install && npm start
```

Fonts load from Google Fonts (needs internet). To self-host, replace the
`@import url(...)` line at the top of `frontend/src/styles/premium.css`.

## Tuning
- Speech sensitivity: `startSpeechDetection(stream, cb, { marginDb: 12, sustainMs: 700 })`
  — raise `marginDb` in noisy rooms, lower it for stricter exams.
- Object strictness: `OBJECT_MIN_CONF` in `proctoring.js`.
- Detection cadence: the `*_INTERVAL_MS` constants at the top of `FaceDetection.jsx`.
