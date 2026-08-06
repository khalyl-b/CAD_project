# Update the existing CollabCAD website to Day 4

## 1. Update the files on your computer

1. Extract `collabcad-day4-update.zip`.
2. Open the extracted `collabcad-day4` folder.
3. Copy everything inside it into your existing `CAD_project` folder.
4. Choose **Replace the files in the destination**.
5. Open PowerShell inside your existing `CAD_project` folder.

Run:

```powershell
git status
git add .
git commit -m "feat: add persistent spatial issues"
git push
```

## 2. Update the live Oracle website

Connect with the same SSH command you used previously.

When the line begins with:

```text
ubuntu@cad-project
```

run:

```bash
cd ~/CAD_project
git reset --hard HEAD
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/status.sh
```

The deployment script automatically runs the new database migration before starting the Python server.

Do not delete `.env.production`. It is ignored by Git and remains on the server.

## 3. Confirm the migration

Run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec backend alembic current
```

Expected result:

```text
20260806_0003 (head)
```

## 4. Test the new feature

Open:

```text
https://cad-project.duckdns.org
```

Then:

1. Log in.
2. Open a project with a model.
3. Click **Add issue**.
4. Click an exact point on the model.
5. Enter a title and create the issue.
6. Refresh the page.
7. Confirm the numbered marker returns to the same point.
8. Click the marker and confirm the issue opens.
9. Change its status to **Resolved** and save.
10. Search for the issue using the issue search box.

## 5. If the update fails

Check the Python server:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 backend
```

Check the website build:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 frontend
```
