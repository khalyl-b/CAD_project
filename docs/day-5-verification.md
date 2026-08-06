# Day 5 verification

## Completed checks

- Backend test suite: **44 passed**
- Python compilation: passed
- Day 5 migration file added: `20260806_0004_add_project_units.py`
- Alembic revision chain check: `20260806_0004 (head)`
- TypeScript syntax transpilation: **44 files passed**
- Docker production setup retained
- No new frontend package was required

## Day 5 behaviour implemented

- Component hierarchy generation from the Three.js scene
- Tree and viewer selection synchronisation
- Hide, show, isolate, exit-isolation and show-all controls
- Previous hidden state preserved while isolation is active
- Fit camera to a selected branch or mesh
- Mutually exclusive navigation, issue-placement and measurement modes
- First-point and second-point measurement workflow
- Point markers, line and midpoint distance label
- Escape cancellation for active tools
- Project unit selection and PostgreSQL persistence
- Unit values restricted to millimetres, centimetres, metres and inches
- Interface warning that results depend on exported model scale

## Frontend build limitation in this workspace

The complete `npm install`, Vitest run and Vite production build could not be executed here because the provided package mirror does not contain `@react-three/drei`, and direct package download timed out. The Oracle deployment runs `npm install` inside Docker using its normal internet connection.

Run these checks on the Oracle server or a normal development computer:

```bash
cd frontend
npm install
npm run test:run
npm run build
```
