# Architecture after Day 2

```text
React + TypeScript website
        |
        | JSON and file uploads over HTTPS
        v
FastAPI application
        |
        | SQLAlchemy
        v
PostgreSQL

FastAPI application
        |
        | private file access
        v
Local upload volume
```

## Main flow

1. The user registers or logs in.
2. The website adds the signed login token to private requests.
3. The user creates a project.
4. FastAPI saves the project with the current user's ID.
5. The user uploads one GLB or glTF file.
6. The backend checks ownership, extension, emptiness and size.
7. The file is written under a random filename.
8. PostgreSQL stores safe model details and the private file location.
9. Project responses contain model details but never expose the server path.
10. Model downloads are served only after another ownership check.

## Ownership boundary

Every project lookup includes both:

```text
project ID
current user ID
```

A project owned by another account is returned as not found. Model requests join the model to its project and repeat the same check.

## Day 2 boundary

The model is uploaded and displayed as file information only. Rendering, mesh selection and camera controls begin on Day 3.
