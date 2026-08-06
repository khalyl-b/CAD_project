# Day 1 verification record

## Implemented acceptance criteria

- PostgreSQL 17 service defined through Docker Compose.
- SQLAlchemy 2 database engine, session factory and declarative base implemented.
- `users` table and unique email index defined through Alembic.
- Registration rejects duplicate email addresses case-insensitively.
- Passwords are hashed with the recommended `pwdlib` Argon2 configuration.
- Login returns a signed, expiring bearer JWT.
- `/api/auth/me` rejects absent, malformed and invalid credentials.
- React registration and login pages call the backend API.
- Axios attaches bearer tokens to protected requests.
- Zustand persists the demonstration session in local storage.
- `/projects` is guarded by a protected route.
- Logout clears local state and redirects to login.

## Automated verification completed in the build workspace

```text
Backend Python compilation: passed
Backend Pytest suite: 11 passed
Alembic clean-database upgrade: passed
Alembic current revision: 20260806_0001 (head)
Docker Compose YAML parsing: passed
Frontend TypeScript/TSX syntax parse: passed
```

## Checks requiring the target development machine

The build workspace does not provide a Docker daemon or external npm registry access. Run these commands after extracting the repository:

```bash
cp .env.example .env
docker compose up -d database

cd backend
python -m venv .venv
# Activate the environment before continuing.
pip install -r requirements.txt
alembic upgrade head
pytest

cd ../frontend
npm install
npm run test:run
npm run build
```

These checks confirm the actual PostgreSQL driver path, installed frontend dependency graph and production Vite bundle.
