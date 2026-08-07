# Version 1.1.0 release checklist

## Code and data

- [ ] Design Mode V1 files copied into the existing repository
- [ ] Backend tests pass
- [ ] Frontend tests pass
- [ ] Frontend production build passes
- [ ] GitHub Actions is green
- [ ] Oracle deployment is healthy
- [ ] Database migration reports `20260807_0006 (head)`
- [ ] Existing Review Mode projects still open correctly

## Design Mode demonstration

- [ ] Create and open a project
- [ ] Open **Design model**
- [ ] Add a box, cylinder and sphere
- [ ] Enter exact dimensions
- [ ] Change position and rotation
- [ ] Duplicate and delete a part
- [ ] Undo and redo a change
- [ ] Join two solids
- [ ] Cut one solid from another
- [ ] Save the design
- [ ] Refresh and confirm the editable design returns
- [ ] Download a GLB
- [ ] Publish the design to Review Mode
- [ ] Confirm the published parts can be selected in Review Mode

## Existing review demonstration

- [ ] Add an issue to a model point
- [ ] Refresh and confirm the marker remains
- [ ] Measure between two points
- [ ] Create and open a read-only link

## Git release

```bash
git status
git tag -a v1.1.0 -m "CollabCAD Design Mode V1"
git push origin main --tags
```
