# Day 6 verification record

## Completed scope

- Share-link database table and migration
- Cryptographically random share tokens
- SHA-256 token hashing
- Optional future expiry time
- Link listing and revocation
- Public project and model routes
- Public response privacy filtering
- Read-only React route
- Read-only 3D model viewing
- Existing issue viewing and filtering
- Component selection, isolation and measurement in shared mode
- Owner sharing window with copy and revoke controls
- Structured API error codes and messages
- MIME checks in addition to filename-extension checks
- No-cache headers on protected model responses
- Session-expiry message on the login page

## Backend tests

Command:

```bash
cd backend
python -m pytest -q
```

Result:

```text
59 passed
```

The tests cover authentication, project ownership, model upload and retrieval, issue ownership, share-token hashing, public responses, private-field exclusion, shared model retrieval, revoked links, expired links, malformed links and rejection of share tokens as login tokens.

## Database migration

A clean SQLite verification database was upgraded through the complete migration chain:

```text
20260806_0001
20260806_0002
20260806_0003
20260806_0004
20260806_0005
```

Result:

```text
20260806_0005 (head)
```

Migration `0004` now uses Alembic batch operations so the complete chain can also be exercised on SQLite during verification. Production remains PostgreSQL.

## Python checks

Command:

```bash
python -m compileall -q backend/app
```

Result: passed.

## Frontend source check

All TypeScript and TSX source files were parsed with TypeScript 5.8.3.

Result:

```text
49 TypeScript/TSX files passed syntax checking
```

The source includes additional tests for read-only issue details, removal of issue-creation controls in shared mode and public share-URL construction.

## Frontend package limitation in this workspace

A full `npm install`, Vitest run and Vite production build could not be completed here because the workspace package mirror returned `404 Not Found` for `@react-three/drei`. No new frontend package was added for Day 6, and the Oracle server will install the same existing Day 5 dependency set during `./scripts/deploy.sh`.

The exact live deployment and browser acceptance steps are recorded in `docs/day-6-update-steps.md`.
