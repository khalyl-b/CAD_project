# Changelog

## 1.1.0 - 2026-08-07 - Design Mode V1

- Added browser-based solid modelling with boxes, cylinders and spheres.
- Added exact size, position, rotation and scale editing.
- Added reliable join and cut operations powered by Manifold WebAssembly.
- Added editable design persistence with revision-conflict protection.
- Added undo, redo, duplicate, delete, visibility and colour controls.
- Added client-side GLB export and direct publishing into Review Mode.
- Added safe review-model replacement that removes issue markers tied to superseded geometry.
- Added design API tests and model replacement tests.

## 1.0.0 - 2026-08-06

### Added

- Browser-based GLB and glTF review
- Accounts, private projects and PostgreSQL storage
- Part selection, highlighting, hide, show and isolate controls
- Persistent issues attached to exact model points
- Issue status, priority, filtering and camera focus
- Two-point distance measurement with selectable units
- Revocable read-only sharing links
- Local and optional S3-compatible model storage
- Demo-project seeding command
- GitHub Actions tests, production build checks and optional Oracle deployment
- Oracle deployment, backup and release-verification scripts
- Architecture, database, security and release documentation

### Security

- Passwords are stored as Argon2 hashes
- Project ownership is checked by the backend
- Share tokens are stored only as SHA-256 hashes
- Model filenames are replaced with random storage names
- Upload size, extension and supplied file type are checked
