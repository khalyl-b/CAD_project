# Production architecture

```text
Owner browser                         Shared visitor browser
React + TypeScript                    React + TypeScript
        |                                      |
        | signed HTTPS requests                | secret read-only token
        v                                      v
                 FastAPI application
                         |
          +--------------+---------------+
          |                              |
          v                              v
      PostgreSQL                  Local or S3-compatible model storage
          |
          +-- users
          +-- projects and units
          +-- model files
          +-- spatial issues
          +-- hashed share links
          +-- editable design documents
```

## Owner access

The signed-in owner uses a bearer login token. Every project, model, issue and share-link management route verifies that the resource belongs to that user. A request for another user’s record returns a not-found response rather than revealing that the private record exists.


## Design Mode

The signed-in owner can open `/projects/{project_id}/design`. The browser stores the current editable design as a graph of primitive and boolean nodes. Manifold runs as WebAssembly in the browser to generate reliable solid joins and cuts. Three.js displays the generated geometry and exports the final visible solids to GLB.

```text
Editable JSON design
       |
       +--> PostgreSQL save/reload
       |
       +--> Manifold WASM --> Three.js geometry --> Design viewport
                                           |
                                           +--> GLTFExporter --> GLB
                                                                  |
                                                                  +--> download
                                                                  +--> Review Mode
```

A saved design uses optimistic revision checking. If two browser tabs start from the same revision, the first save succeeds and increments the revision; the second receives a conflict instead of overwriting the first save.

## Read-only access

1. The owner asks FastAPI to create a share link.
2. FastAPI generates a cryptographically random secret token.
3. The raw token is returned once and placed in the public URL.
4. Only a SHA-256 hash is stored in PostgreSQL.
5. A visitor sends the secret token when opening `/shared/{token}`.
6. FastAPI hashes the supplied token and compares the hash with the stored value.
7. Expired or revoked links return the same safe unavailable response as invalid links.
8. The public response contains the project, model metadata and issue data needed for review, but excludes owner email, password data, internal file paths, storage names and issue author IDs.

## Public viewer permissions

The shared viewer allows:

- rotate, pan and zoom,
- component selection and properties,
- component-tree navigation,
- hide, show and isolate,
- issue viewing and filtering,
- camera focus on existing issues,
- distance measurement,
- grid, wireframe and fullscreen controls.

It does not render controls for:

- model uploads,
- issue creation,
- issue editing or deletion,
- project deletion,
- unit changes,
- creating more share links.

The backend still protects all edit routes. Hiding buttons is not treated as a security boundary.

## Share-token storage

```text
raw token in URL
      |
      | SHA-256
      v
64-character token_hash in PostgreSQL
```

The raw token cannot be recovered from the database. Listing existing links therefore returns status and expiry information but never reconstructs the full URL.

## Model delivery

Private owners use `/api/models/{model_id}/file`. Shared visitors use `/api/shared/{token}/model`. Both routes validate access before reading the file, read from the selected storage service and return `Cache-Control: private, no-store`. Local storage also restricts paths to the configured upload directory.

## Error handling

Resource and security errors use this shape:

```json
{
  "detail": {
    "code": "PROJECT_NOT_FOUND",
    "message": "The requested project does not exist."
  }
}
```

The stable code supports interface decisions while the message remains understandable to users. Normal request-validation errors continue to use FastAPI’s field-level validation response.

## Viewer performance safeguards

- Model blobs are fetched only after access is accepted.
- Temporary browser object URLs are revoked when the viewer closes or loads another model.
- Component trees and path maps are memoised from the loaded scene.
- React state is not updated continuously during pointer movement.
- Device pixel ratio is limited to `[1, 2]`.
- Expensive live shadow configuration is kept simple.


## Delivery and automation

GitHub Actions runs backend tests against PostgreSQL, frontend tests, the frontend production build and a production container build. When repository deployment is enabled, a successful push to `main` connects to the Oracle server, updates the checked-out files and runs the verified deployment script.

## Storage boundary

`ModelStorage` separates the API from the storage location. `LocalModelStorage` uses the Oracle Docker volume. `S3ModelStorage` supports an S3-compatible bucket without changing the project, issue or sharing routes.
