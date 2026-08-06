# Day 1 architecture

```text
React + TypeScript frontend
        |
        | JSON over HTTP, Bearer JWT
        v
FastAPI authentication routes
        |
        | SQLAlchemy 2 ORM
        v
PostgreSQL 17
```

## Authentication flow

1. The user registers with an email address, display name and password.
2. The backend normalises the email address and hashes the password with Argon2.
3. Login verifies the Argon2 password hash and issues a signed, expiring JWT.
4. The frontend stores the demonstration access token and safe user object in a Zustand store persisted to local storage.
5. Axios attaches the token to authenticated API calls.
6. `/api/auth/me` decodes the token, retrieves the user and returns a safe response schema.
7. The protected route redirects unauthenticated navigation to `/login`.

## Deliberate Day 1 boundary

No project, model, issue or sharing tables are included yet. Those belong to subsequent days in the agreed plan.
