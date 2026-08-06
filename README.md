# CollabCAD

**CollabCAD: A Collaborative 3D Engineering Design Review Platform**

Day 1 implements the project foundation, PostgreSQL configuration, Alembic migration, JWT authentication, protected frontend routing and automated authentication tests.

## Day 1 status

- [x] React + TypeScript + Vite frontend structure
- [x] FastAPI backend structure
- [x] PostgreSQL Docker Compose service
- [x] SQLAlchemy 2 user model
- [x] Alembic users-table migration
- [x] Registration, login and current-user endpoints
- [x] Argon2 password hashing and signed JWT access tokens
- [x] Zustand-backed frontend session state
- [x] Protected `/projects` route
- [x] Backend authentication tests
- [x] Frontend authentication-state and route tests

## Prerequisites

- Docker Desktop or Docker Engine with Docker Compose
- Python 3.12+
- Node.js 22+

## Local setup

### 1. Environment file

From the repository root:

```bash
cp .env.example .env
```

Replace `JWT_SECRET` with a strong random value. For example:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### 2. Start PostgreSQL

```bash
docker compose up -d database
```

### 3. Start the backend

```bash
cd backend
python -m venv .venv
```

Linux/macOS:

```bash
source .venv/bin/activate
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies and run the migration:

```bash
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

The API is available at `http://localhost:8000`. OpenAPI documentation is available at `http://localhost:8000/docs`.

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend is available at `http://localhost:5173`.

## Tests

Backend:

```bash
cd backend
pytest
```

Frontend:

```bash
cd frontend
npm test -- --run
npm run build
```

## Authentication endpoints

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

Registration and login accept JSON bodies. Authenticated routes require:

```text
Authorization: Bearer <access-token>
```

## Security note

The one-week demonstration stores the access token in browser local storage. A production release should move authentication to secure, HTTP-only, same-site cookies and add refresh-token rotation or short-lived sessions.
