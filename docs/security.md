# Security decisions

## Accounts

Passwords are never stored directly. The backend stores an Argon2 password hash and checks submitted passwords against that hash.

Login tokens expire after the configured time. The current demonstration stores the token in browser local storage. A commercial version should move login sessions to secure HTTP-only cookies.

## Private projects

Every private project, model, issue and share-link action checks the signed-in user's ID. A user cannot access another user's project by guessing its ID.


## Editable designs

Design documents are ownership-protected like projects. The server validates node count, IDs, dimensions, transforms, boolean references, graph cycles and total JSON size before saving. Each save includes the revision it was based on so a stale browser tab cannot silently overwrite a newer design.

Design Mode runs solid operations in the browser; the server stores the editable instructions rather than trusting a client-generated mesh as the only source of truth.

## Uploaded models

The backend:

- accepts only `.glb` and `.gltf`,
- checks the supplied file type,
- limits uploads to 50 MB by default,
- removes path information from the original filename,
- creates a random storage filename,
- prevents local-file paths from escaping the upload folder,
- removes partial files after failed uploads.

## Read-only links

The complete share token appears only in the link returned at creation. PostgreSQL stores a SHA-256 hash rather than the raw token. Links may expire or be revoked.

Anyone with an active link can read that shared project, so links should be treated as private information.

## Model storage

The Oracle deployment uses a persistent Docker volume by default. The code also supports an S3-compatible bucket through `STORAGE_BACKEND=s3`.

Database records contain a storage location, but API responses do not reveal it.

## Production settings

The following files must never be committed:

```text
.env
.env.production
private SSH keys
backups containing real user data
```
