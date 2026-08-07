# CollabCAD

**A browser-based 3D engineering design and review platform**

CollabCAD lets engineers create simple solid models in the browser, export them as GLB, inspect individual parts, attach issues to exact points, measure distances and share a read-only review.

**Release:** `v1.1.0`  
**Live deployment:** `https://cad-project.duckdns.org`

![CollabCAD architecture](docs/architecture.svg)

## What the application does

```text
Register
→ Create a project
→ Build a model in Design Mode or upload GLB/glTF
→ Save the editable design
→ Publish or download a GLB
→ Inspect and select parts
→ Add an issue to an exact point
→ Refresh and recover the same marker
→ Hide or isolate parts
→ Measure between two points
→ Create a read-only link
```

## Main features

### Browser Design Mode

- Add boxes, cylinders and spheres
- Enter exact dimensions in the project unit
- Move, rotate and scale solids using exact values
- Rename, recolour, duplicate, hide and delete parts
- Join two solids or cut one solid from another using Manifold
- Preserve source parts in an editable operation graph
- Undo and redo editing changes
- Save and reload the editable design from PostgreSQL
- Download the current design as a GLB
- Publish the generated GLB directly into Review Mode

### 3D review

- Rotate, move and zoom models
- Automatically centre and fit different model sizes
- Select and highlight individual parts
- View part name, path, position, rotation, scale and geometry counts
- Toggle the grid and wireframe view
- Hide, show and isolate parts

### Spatial issues

- Click a model surface to place an issue
- Store the exact point and surface direction
- Link the issue to a stable part path
- Store the camera position used during creation
- Search and filter by status and priority
- Resolve, reopen, edit and delete issues

### Measurement

- Select two surface points
- Draw a line and show the distance
- Use millimetres, centimetres, metres or inches
- Fit the camera to a selected part

### Sharing

- Create read-only links
- Add an optional expiry time
- Revoke links
- Let visitors inspect models, issues, parts and measurements without logging in
- Keep upload and editing controls unavailable in the shared view

## Architecture

```text
React + TypeScript  →  Caddy HTTPS  →  FastAPI  →  PostgreSQL
                                              └→  Model storage
```

The Oracle deployment stores model files in a persistent Docker volume. The backend also includes an S3-compatible storage option for services such as AWS S3 or Cloudflare R2.

More detail: [architecture](docs/architecture.md) and [database design](docs/database.md).

## How spatial issues work

1. A pointer click returns a point on the model surface.
2. CollabCAD records that point in the displayed model's 3D space.
3. The selected part is recorded using a repeatable scene path rather than a temporary browser ID.
4. The surface direction and camera view are stored with the issue.
5. The model is centred in the same way whenever it loads.
6. Saved markers are rebuilt from the stored coordinates.

For a local point \(\mathbf{p}_{local}\), the displayed world point is:

\[
\mathbf{p}_{world}=\mathbf{M}_{world}\mathbf{p}_{local}
\]

The two-point measurement uses:

\[
d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}
\]

Measurements depend on the scale used when the model was exported.

## Technology

### Website

- React
- TypeScript
- Vite
- Three.js
- Manifold solid modelling (WebAssembly)
- React Three Fiber
- Drei
- React Router
- TanStack Query
- Zustand

### Server

- Python 3.12
- FastAPI
- SQLAlchemy 2
- Alembic
- PostgreSQL 17
- Argon2 password hashing
- Pytest

### Hosting and delivery

- Docker and Docker Compose
- Caddy HTTPS
- Oracle Cloud server
- GitHub Actions
- Optional S3-compatible model storage

## Database

The application stores:

- users,
- projects and measurement units,
- model information,
- spatial issues,
- hashed read-only links,
- editable design documents and save revisions.

The essential issue coordinates use separate number columns. Secondary camera data uses JSONB in PostgreSQL.

## Security decisions

- Passwords are stored as Argon2 hashes.
- Every private action checks project ownership on the server.
- Raw read-only tokens are not stored in PostgreSQL.
- Uploads have extension, supplied file type and size checks.
- Stored model names are random.
- Local model paths are kept inside the configured upload folder.
- Public responses do not expose account emails, password data or storage paths.

More detail: [security decisions](docs/security.md).

## Local installation

### Requirements

- Python 3.12 or newer
- Node.js 22
- Docker Desktop

### 1. Create local settings

```bash
cp .env.example .env
```

Replace `JWT_SECRET` with a strong value:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### 2. Start PostgreSQL

```bash
docker compose up -d database
```

### 3. Start the server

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

API documentation: `http://localhost:8000/docs`

### 4. Start the website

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

Complete local release check:

```bash
./scripts/release-check.sh
```

The Design Mode V1 package contains **70 backend tests** covering accounts, ownership, projects, uploads, editable designs, model replacement, issues, sharing and demo seeding.

## Design Mode V1 limitations

Design Mode V1 is a solid-shape editor, not a full replacement for SolidWorks or Fusion. It intentionally does not yet provide 2D sketches, dimensional constraints, fillets, chamfers, revolve/extrude sketch workflows, STEP import/export, assembly mates or simultaneous multi-user editing. These are later-stage features.

The editable source is stored as structured design data. GLB is generated as an output for Review Mode rather than used as the only editable source.

## Production deployment

The production stack is defined in `docker-compose.prod.yml`.

On the Oracle server:

```bash
cd ~/CAD_project
./scripts/deploy.sh
./scripts/verify-release.sh
```

To create the portfolio demonstration data:

```bash
./scripts/seed-demo.sh
```

Automatic deployment instructions: [GitHub to Oracle](docs/automatic-deployment.md).

## API routes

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

Issues
GET    /api/projects/{project_id}/issues
POST   /api/projects/{project_id}/issues
GET    /api/issues/{issue_id}
PATCH  /api/issues/{issue_id}
DELETE /api/issues/{issue_id}

Sharing
POST   /api/projects/{project_id}/share-links
GET    /api/projects/{project_id}/share-links
DELETE /api/share-links/{share_link_id}
GET    /api/shared/{token}
GET    /api/shared/{token}/model
```

## Known limitations

- Only GLB and glTF are supported.
- A glTF file that needs separate texture or binary files is not uploaded as one complete package.
- Measurements depend on the model's exported scale.
- CollabCAD reviews models but does not edit CAD geometry.
- Part matching depends on stable names and scene order.
- Very large models may need compression or simpler geometry.
- Real-time multi-user updates are not included.
- Login tokens use browser local storage in this demonstration.

## Portfolio material

Use these files after the live deployment is updated:

- [screenshot instructions](docs/screenshots/README.md)
- [demonstration video script](docs/demo-video-script.md)
- [release checklist](docs/release-checklist.md)

## Model attribution

The included enclosure model was created specifically for CollabCAD. Its attribution and use terms are stored in `frontend/public/demo-models/LICENSE.txt`.
