# Apply Day 3 to the live website

## On the Windows computer

1. Extract `collabcad-day3-update.zip`.
2. Open the extracted `collabcad-day3` folder.
3. Copy everything inside it into the existing local `CAD_project` folder.
4. Choose **Replace the files in the destination** when Windows asks.
5. Do not delete or copy `.env.production`.
6. Open PowerShell inside the existing `CAD_project` folder.
7. Run:

```powershell
git status
git add .
git commit -m "feat: add interactive 3D model viewer"
git push
```

## On the Oracle server

Use the same SSH command you used previously. When the line begins with:

```text
ubuntu@cad-project
```

run:

```bash
cd ~/CAD_project
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/status.sh
```

The frontend rebuild will take longer than Day 2 because it now installs the 3D packages.

## Test the live update

Open:

```text
https://cad-project.duckdns.org
```

Then:

1. Log in.
2. Open the project containing the demonstration model.
3. Wait for the model to appear.
4. Hold the left mouse button and drag to rotate it.
5. Hold the right mouse button and drag to move it sideways.
6. Use the mouse wheel to zoom.
7. Click the enclosure lid, board and connectors.
8. Confirm the clicked part changes colour and its details appear on the right.
9. Click empty space and confirm the details clear.
10. Test **Fit view**, **Reset camera**, **Grid**, **Wireframe**, **Show all** and **Fullscreen**.
11. Refresh the page and confirm the model still loads.

## If deployment fails

Show all services:

```bash
cd ~/CAD_project
./scripts/status.sh
```

Show the frontend build error:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 frontend
```

Show the Python server error:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 backend
```

Do not run `docker compose down -v`, because `-v` deletes the saved database and uploaded models.
