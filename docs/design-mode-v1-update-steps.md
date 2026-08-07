# Design Mode V1 update steps

These steps update the existing Day 7 `CAD_project` without deleting the live database or `.env.production` file.

## 1. Update the copy on your computer

1. Extract `collabcad-design-v1-update.zip`.
2. Open the extracted `collabcad-design-v1` folder.
3. Copy everything inside it into your existing `CAD_project` folder.
4. Choose **Replace the files in the destination** when Windows asks.
5. Open PowerShell inside `CAD_project`.

Run:

```powershell
git status
git add .
git commit -m "feat: add browser CAD design mode"
git push
```

## 2. Update the Oracle website

Connect to the same Oracle server used for the existing CollabCAD deployment.

Then run:

```bash
cd ~/CAD_project
git reset --hard HEAD
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/status.sh
```

The frontend build now downloads `manifold-3d`, so the first rebuild can take longer than previous updates.

## 3. Confirm the database update

Run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec backend alembic current
```

Expected result:

```text
20260807_0006 (head)
```

## 4. Test Design Mode

Open the live website and:

1. Log in.
2. Open a project.
3. Click **Design model**.
4. Add a box.
5. Change its exact dimensions.
6. Add a cylinder.
7. Move the cylinder so that it passes through the box.
8. In **Join or cut**, choose the box as A and the cylinder as B.
9. Click **Cut B from A**.
10. Confirm a hole appears.
11. Click **Save**.
12. Refresh the page and confirm the design returns.
13. Click **Download GLB** and confirm a `.glb` file downloads.
14. Click **Publish to Review**.
15. Return to Review Mode and confirm the generated model loads and its final parts can be selected.

## 5. Replacing an existing review model

If the project already has a review model, **Publish to Review** displays a warning. Accepting it replaces the review model and removes old issue markers. This is deliberate because issue coordinates from the old model cannot safely be assumed to match new geometry.

## 6. If the frontend build fails

Run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=300 frontend
```

If the backend fails, run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=300 backend
```
