# Day 5 update steps

This update adds the component tree, hide/isolate controls, fit selection, distance measurement and saved project units.

## On your Windows computer

1. Download and extract `collabcad-day5-update.zip`.
2. Open the extracted `collabcad-day5` folder.
3. Copy everything inside it into your existing `CAD_project` folder.
4. Choose **Replace the files in the destination**.
5. Open PowerShell inside `CAD_project`.
6. Run:

```powershell
git status
git add .
git commit -m "feat: add component controls and distance measurement"
git push
```

## On the Oracle server

Connect with the same SSH command used previously. When the line begins with `ubuntu@cad-project`, run:

```bash
cd ~/CAD_project
git reset --hard HEAD
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/status.sh
```

The deploy script rebuilds the website and runs the new database update automatically.

## Confirm the database update

Run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec backend alembic current
```

The result must contain:

```text
20260806_0004 (head)
```

## Test the live update

1. Open `https://cad-project.duckdns.org`.
2. Log in and open a project with a model.
3. Use the component tree on the left of the viewer.
4. Click a part in the tree and then click a part in the model.
5. Hide a part and confirm it disappears.
6. Isolate a part and confirm the other parts disappear.
7. Press **Exit isolation** and confirm the previous hidden state returns.
8. Press **Show all** and confirm every part returns.
9. Double-click a component or press **Fit selection**.
10. Press **Measure distance**.
11. Click the first point and then the second point.
12. Confirm two numbered markers, a line and a distance appear.
13. Change **Model units** in the right-hand model information section.
14. Confirm the distance label changes to the selected unit name.
15. Start measuring again, press Escape and confirm the active measurement is cancelled.

## If deployment fails

Check the website build:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 frontend
```

Check the Python server:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 backend
```
