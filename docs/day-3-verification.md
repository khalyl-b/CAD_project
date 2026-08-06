# Day 3 verification

## Implemented checks

- Private model files are downloaded as browser blobs through the existing signed-in API client.
- Temporary browser model addresses are removed when the viewer closes or changes model.
- GLB and glTF data is loaded through React Three Fiber and Drei.
- The model is cloned before display so viewer highlighting does not alter the cached source scene.
- Each displayed material is cloned and restored after selection changes.
- The model bounding box and sphere are calculated after loading.
- The model centre is shifted to the scene origin using one consistent root transformation.
- The camera distance scales with model radius, field of view and browser shape.
- Component paths use model names and child positions rather than Three.js runtime UUIDs.
- Empty-space clicks clear the selected component.
- Loading, download failure and model-parsing failure states are present.
- Fit view, reset camera, grid, wireframe, show-all and fullscreen actions are present.

## Automated results

- All 30 backend tests pass.
- The complete Alembic chain reaches `20260806_0002 (head)` on a clean database.
- All 33 TypeScript and TSX source files pass isolated TypeScript syntax transpilation.
- New frontend tests cover deterministic component paths, selected-mesh information, vector formatting, camera scaling and toolbar actions.

## Build limitation in this preparation workspace

The preparation environment could not download scoped packages from its restricted npm mirror, so the complete Vite build and frontend test run could not be executed here. The Oracle Docker build uses normal `npm install` and will perform `npm run build` while deploying. The exact package versions required by the source are recorded in `frontend/package.json`.

## Required manual viewer test

1. Upload the included eight-part GLB.
2. Confirm it appears centred.
3. Rotate, pan and zoom.
4. Select at least three separate components.
5. Confirm each selected component highlights and shows a different path.
6. Click empty space to clear selection.
7. Test Fit view and Reset camera.
8. Toggle the grid and wireframe.
9. Enter and leave fullscreen.
10. Test in a narrow browser window.
