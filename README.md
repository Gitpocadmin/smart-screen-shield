# SmartScreenShield – Adaptive Continuous Identity Verification System

A full-stack prototype that continuously verifies the authenticated user using face recognition, typing behavior, mouse movement, and presence detection. It maintains a dynamic trust score and locks or terminates the session when the score drops below thresholds.

## Tech Stack

- **Frontend:** React (Vite), WebRTC (camera), face-api.js, keyboard/mouse event capture
- **Backend:** Java 17, Spring Boot 3.2, Spring Security, JWT, Spring Data MongoDB
- **Database:** MongoDB (sessions, users, behavior profiles)

## Project Structure

```
SmartScreenShield/
├── frontend/                 # React app
│   ├── src/
│   │   ├── components/       # Login, Dashboard
│   │   ├── services/         # API, auth, camera, behavior-monitor
│   │   └── ...
│   └── package.json
├── backend/                  # Spring Boot API
│   └── src/main/java/com/trustsense/
│       ├── controllers/     # Auth, Session, Verification
│       ├── services/        # Auth, Session, TrustScore
│       ├── models/          # User, Session, DTOs
│       ├── security/        # JWT filter, SecurityConfig
│       └── ...
└── README.md
```

## Prerequisites

- **Node.js** 18+
- **Java** 17+
- **Maven** 3.8+
- **MongoDB** 4.4+ running locally (default: `mongodb://localhost:27017`)

### Setting Java 17 path (Windows)

1. Find where Java 17 is installed (e.g. `C:\Program Files\Java\jdk-17` or `C:\Program Files\Eclipse Adoptium\jdk-17*`).
2. Set **JAVA_HOME** (system or user variable):
   - **JAVA_HOME** = `C:\Program Files\Java\jdk-17` (use your actual path).
3. Add Java to **PATH** (if not already):
   - Add `%JAVA_HOME%\bin` to your **Path** environment variable.
4. In a **new** PowerShell or Command Prompt, check:
   ```powershell
   java -version
   ```
   You should see version 17.x.

## Quick Start

### 1. MongoDB

Start MongoDB (e.g. with default port 27017). Create database `smartscreenshield` (or let the app use it automatically).

### 2. Backend

```bash
cd backend
mvn spring-boot:run
```

API base: `http://localhost:8080/api`

- **POST** `/api/auth/login` – login (body: `username`, `password`)
- **POST** `/api/auth/register` – register (body: `username`, `password`)
- **GET** `/api/session/me` – current session (Bearer token)
- **POST** `/api/session/face/register` – register face descriptor (Bearer token)
- **POST** `/api/session/behavior` – send behavior snapshot (Bearer token)
- **POST** `/api/verify` – send verification payload, get trust score (Bearer token)
- **POST** `/api/session/unlock` – unlock session after re-auth (Bearer token)

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The dev server proxies `/api` to the backend.

**Demo login:** `demo` / `demo123` (created on first backend run).

## Flow

1. **Login** – User signs in; backend creates a session and returns JWT.
2. **Face registration** – On the dashboard, user clicks “Register my face”; frontend captures a frame, runs face-api.js, sends the descriptor to the backend for the current session.
3. **Continuous monitoring (every 3 s)**  
   - Capture frame from webcam.  
   - Detect face(s); compare with stored descriptor; detect multiple faces.  
   - Collect typing rhythm and mouse movement from the behavior monitor.  
   - Send verification payload to backend.
4. **Trust score (0–100)**  
   - Face match +40, typing match +20, mouse match +20, presence +20.  
   - No face −40, face mismatch −60, typing/mouse mismatch −20.  
   - Score is smoothed (e.g. averaged with previous).
5. **Actions**  
   - Score &lt; 50: session **locked**, re-authenticate to unlock.  
   - Score &lt; 30: session **terminated**, user must log in again.

## Face-api.js models

The frontend loads face-api.js models from a CDN by default. If you need to use local weights (e.g. no CDN), download the [face-api.js weights](https://github.com/justadudewhohacks/face-api.js/tree/master/weights) and place them under `frontend/public/models/`, then in `frontend/src/services/camera/faceService.js` set:

```js
const MODEL_URL = '/models';
```

## Configuration (backend)

- **application.yml**  
  - MongoDB: `spring.data.mongodb.uri`  
  - JWT: `jwt.secret`, `jwt.expiration-ms`  
  - Thresholds: `smartscreenshield.lock-threshold` (default 50), `smartscreenshield.terminate-threshold` (default 30)

## AI-based enhancements

- **Liveness detection (blink)**  
  Eye Aspect Ratio (EAR) is computed from face-api.js 68-point landmarks. A blink (EAR drop then recovery) is detected and sent as `livenessDetected`. Backend adds a small trust bonus when liveness is confirmed (reduces photo-spoof risk). Dashboard shows **Liveness: Live (blink)** or **No blink yet**.

- **Face quality score**  
  A 0–1 score is derived from face size and position in the frame (larger, centered face = higher). Low quality (< 0.4) applies a penalty and can trigger an alert; high quality (≥ 0.7) gets a small bonus.

- **Adaptive verification frequency**  
  Verification interval depends on trust score:  
  - Score &lt; 50: every 2 s  
  - Score &lt; 70: every 2.5 s  
  - Score ≥ 90: every 5 s  
  - Otherwise: every 3 s  

- **Behavioral anomaly detection**  
  Once the session has enough typing/mouse samples (≥ 5), the backend applies stricter checks: if typing or mouse velocity deviates from the baseline by more than 100%, it applies an extra penalty and can set alerts like “Typing pattern anomaly detected” or “Mouse movement anomaly detected”.

## Optional improvements (mentioned in spec)

- **Multi-face:** Already implemented – multiple faces in frame are sent and contribute to alerts and scoring.
- **Blink / liveness:** Can be added with face-api.js landmarks (e.g. eye aspect ratio) and sent in the verification payload.
- **Adaptive frequency:** Monitoring interval can be changed based on sensitivity (e.g. shorter interval when score is low or when user performs sensitive actions).

## License

Prototype for demonstration only.
