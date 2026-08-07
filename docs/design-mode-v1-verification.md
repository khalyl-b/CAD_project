# Design Mode V1 verification

## Completed in this build

- Editable project design table and migration
- Ownership-protected design read/save API
- Save revision conflict protection
- Strict design graph validation
- Box, cylinder and sphere creation
- Exact size, position, rotation and scale editing
- Rename, colour, visibility, duplicate and delete controls
- Undo and redo state history
- Boolean join and cut graph operations
- Manifold WebAssembly integration code
- Three.js geometry conversion
- GLB export using `GLTFExporter`
- Direct publishing into Review Mode
- Existing review-model replacement flow
- Design Mode route and Project → Design Mode entry point
- Desktop and smaller-screen layout

## Automated verification performed

Backend:

```text
70 tests passed
```

Test groups:

```text
authentication:        11
design documents:       7
issues:                 11
projects and models:    25
demo seeding:            2
sharing:                14
```

Database migration chain:

```text
20260807_0006 (head)
```

Python source compilation passed.

All frontend TypeScript and TSX source files were passed through the TypeScript parser/transpiler successfully.

## Environment limitation

The complete frontend dependency installation could not be executed in this workspace because its internal npm mirror does not contain the existing `@react-three/drei` dependency. The production Oracle build uses the normal npm registry and is the required full browser/build verification step.
