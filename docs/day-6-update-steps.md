# Exact Day 6 update steps

These steps update an existing Day 5 `CAD_project` folder and the live Oracle website without deleting users, projects, models or issues.

## Part 1: update the project on your Windows computer

1. Download `collabcad-day6-update.zip`.
2. Right-click the ZIP file.
3. Select **Extract All**.
4. Open the extracted `collabcad-day6` folder.
5. Press `Ctrl+A` to select everything inside that folder.
6. Press `Ctrl+C`.
7. Open your existing `CAD_project` folder.
8. Press `Ctrl+V`.
9. When Windows asks, select **Replace the files in the destination**.

Do not delete your `.git` folder if one exists in `CAD_project`.

## Part 2: push Day 6 to GitHub

Open PowerShell inside your existing `CAD_project` folder.

Run:

```powershell
git status
git add .
git commit -m "feat: add secure read-only sharing"
git push
```

If Git says there is nothing to commit, confirm that you copied the files into the correct existing folder rather than leaving them only inside the extracted ZIP folder.

## Part 3: connect to Oracle

Open Windows PowerShell.

Run the same SSH command you used previously. It has this form:

```powershell
ssh -i "C:\Users\YOUR-NAME\Downloads\YOUR-ORACLE-KEY.key" ubuntu@YOUR-ORACLE-PUBLIC-IP
```

When the connection succeeds, the prompt should begin with something similar to:

```text
ubuntu@cad-project:~$
```

## Part 4: download the update onto Oracle

Run:

```bash
cd ~/CAD_project
git reset --hard HEAD
git pull
```

`git reset --hard HEAD` removes old manual code edits on the server. It does not remove the ignored `.env.production` file or Docker’s saved database and upload volumes.

Confirm that the new migration exists:

```bash
ls backend/alembic/versions/20260806_0005_create_share_links.py
```

It should print that filename rather than an error.

## Part 5: rebuild and restart the website

Run:

```bash
chmod +x scripts/*.sh
./scripts/deploy.sh
```

The frontend rebuild can take several minutes. Do not close the SSH window while it is building.

When it finishes, run:

```bash
./scripts/status.sh
```

You should see the database, backend and frontend as running. The database and backend should report healthy.

## Part 6: confirm the database update

Run:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  exec backend alembic current
```

The result must include:

```text
20260806_0005 (head)
```

## Part 7: test the owner page

1. Open `https://cad-project.duckdns.org` in your normal browser.
2. Log in.
3. Open a project containing a model.
4. Confirm there is a **Share review** button beside **Delete project**.
5. Click **Share review**.
6. Leave the expiry field empty for the first test.
7. Click **Create read-only link**.
8. Click **Copy link**.

The full secret link is only shown immediately after it is created. Existing links can be listed and revoked, but the secret URL cannot be reconstructed from the database.

## Part 8: test the public page

1. Open an Incognito or InPrivate browser window.
2. Paste the copied link.
3. Confirm the page opens without asking for a login.
4. Rotate, pan and zoom the model.
5. Select parts using the model and component tree.
6. Hide and isolate a component.
7. Open an existing issue.
8. Filter the issues.
9. Measure between two points.
10. Confirm there is no **Add issue** button.
11. Confirm there are no upload, edit, delete or project-setting controls.

## Part 9: test revocation

1. Return to the signed-in owner page.
2. Open **Share review** again.
3. Click **Revoke** beside the active link.
4. Return to the private browser window.
5. Refresh the shared page.

It should now display that the review link is invalid, expired or revoked.

## Part 10: test an expiring link

1. Create another link.
2. Set an expiry a few minutes in the future.
3. Open it in the private browser window and confirm it works.
4. After the expiry time, refresh the page.
5. Confirm access is refused.

## If deployment fails

Show the frontend build logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 frontend
```

Show the backend logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 backend
```

Show the database logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=250 database
```

Do not run `docker compose down -v`. The `-v` option deletes the saved database and uploaded model volume.
