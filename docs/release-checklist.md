# Version 1.0.0 release checklist

## Code and data

- [ ] Day 7 files copied into the existing repository
- [ ] Backend tests pass
- [ ] Frontend tests pass
- [ ] Frontend production build passes
- [ ] GitHub Actions is green
- [ ] Oracle deployment is healthy
- [ ] Database migration reports `20260806_0005 (head)`
- [ ] Demo project has been seeded

## Manual demonstration

- [ ] Register or log in
- [ ] Create and open a project
- [ ] Upload a GLB
- [ ] Rotate and inspect the model
- [ ] Select and isolate a component
- [ ] Add an issue to a model point
- [ ] Refresh and confirm the marker remains
- [ ] Measure between two points
- [ ] Create a read-only link
- [ ] Open the link while logged out
- [ ] Revoke the link and confirm it stops working

## Portfolio material

- [ ] Five screenshots added to `docs/screenshots`
- [ ] 60 to 90-second demonstration recorded
- [ ] Live demo address added to the README
- [ ] Demo credentials added only if the account is intended to be public
- [ ] Known limitations reviewed

## Git release

```bash
git status
git tag -a v1.0.0 -m "CollabCAD portfolio release"
git push origin main --tags
```
