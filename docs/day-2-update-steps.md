# Apply Day 2 to the live website

## On the Windows computer

1. Extract the Day 2 ZIP.
2. Open the extracted `collabcad-day2` folder.
3. Copy everything inside it into the existing local GitHub project folder.
4. Choose **Replace the files in the destination** when Windows asks.
5. Open PowerShell inside the existing project folder.
6. Run:

```powershell
git status
git add .
git commit -m "feat: add projects and model uploads"
git push
```

Do not copy or commit `.env.production`. The supplied ZIP does not contain it.

## On the Oracle server

Connect to the server using the same SSH command used during setup. Once the line begins with `ubuntu@cad-project`, run:

```bash
cd ~/CAD_project
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/status.sh
```

The backend runs the new database migration automatically before it starts.

## Test the update

Open:

```text
https://cad-project.duckdns.org
```

Then:

1. Log in.
2. Press **New project**.
3. Create a project.
4. Open it.
5. Download the included demo model from the upload card.
6. Upload that GLB file.
7. Confirm its filename and size appear on the project page.
8. Refresh the page and confirm the project and model remain.

If deployment fails, run:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs --tail=200 backend
```
