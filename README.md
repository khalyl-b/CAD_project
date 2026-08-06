# CollabCAD

**CollabCAD: A Collaborative 3D Engineering Design Review Platform**

The project now includes the Day 1 account system and the complete Day 2 project and model-upload workflow.

## Current features

- Register, log in and log out
- Create and list private projects
- Open a project page
- Update and delete projects through the API
- Upload one `.glb` or `.gltf` file per project
- Reject unsupported, empty and oversized uploads
- Store uploads under random server-side filenames
- Download model files only when logged in as the project owner
- Display model details on the project page
- Use the included original demo enclosure model
- Persist users, projects and model records in PostgreSQL
- Run database changes automatically during deployment

The interactive 3D viewer is scheduled for Day 3.

## Project structure

```text
backend/                     FastAPI application, database models and tests
frontend/                    React website
frontend/public/demo-models  Original GLB demonstration model
docs/                        Architecture, database and verification notes
scripts/                     Oracle deployment, status and backup commands
```

## Local setup

### 1. Create the environment file

From the repository root:

```bash
cp .env.example .env
```

Replace `JWT_SECRET` with a random value:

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

Linux or macOS:

```bash
source .venv/bin/activate
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Then:

```bash
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

The backend runs at `http://localhost:8000`. Its API page is at `http://localhost:8000/docs`.

### 4. Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Tests

Backend:

```bash
cd backend
pytest
```

Frontend:

```bash
cd frontend
npm run test:run
npm run build
```

## API endpoints

```text
Authentication
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

Projects
GET    /api/projects
POST   /api/projects
GET    /api/projects/{project_id}
PATCH  /api/projects/{project_id}
DELETE /api/projects/{project_id}

Models
POST   /api/projects/{project_id}/models
GET    /api/models/{model_id}
GET    /api/models/{model_id}/file
DELETE /api/models/{model_id}
```

All project and model endpoints require the logged-in user's bearer token. A user cannot view or modify another user's project by guessing its ID.

## Upload rules

- Supported extensions: `.glb` and `.gltf`
- Maximum size: 50 MB by default
- One active model per project during the first release
- Uploaded files are stored under random UUID filenames
- The original filename is kept only as display information
- The upload folder is not exposed as a public directory

## Demo model

`frontend/public/demo-models/collabcad-enclosure.glb` is an original low-poly engineering enclosure assembled from eight named parts:

- Enclosure base
- Front panel
- Rear panel
- Main PCB
- USB connector
- Power connector
- Battery
- Enclosure lid

The model was created specifically for this repository and is released under the same MIT terms stated in its accompanying `LICENSE.txt`.

## Oracle deployment

The production deployment remains compatible with the Oracle setup already created. The backend container runs `alembic upgrade head` before starting, so the Day 2 tables are added automatically when the updated version is deployed.

After pushing the updated files to GitHub, run on the Oracle server:

```bash
cd ~/CAD_project
git pull
./scripts/deploy.sh
```

Then check:

```bash
./scripts/status.sh
```

## Security note

The demonstration stores the access token in browser local storage. A later production hardening stage should move sessions into secure HTTP-only cookies. File inspection is currently based on extension and upload size; deeper file-content checks belong to the planned security-hardening stage.
