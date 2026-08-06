# Day 7 update steps

These steps update the existing `CAD_project` repository and the live Oracle website.

## Part 1: Replace the files on your computer

1. Download and extract `collabcad-day7-update.zip`.
2. Open the extracted `collabcad-day7` folder.
3. Copy everything inside it.
4. Paste it into the existing `CAD_project` folder.
5. Choose **Replace the files in the destination**.

Do not copy your Oracle `.env.production` file onto GitHub. It should remain only on the Oracle server.

## Part 2: Push Day 7 to GitHub

Open PowerShell inside the local `CAD_project` folder:

```powershell
git status
git add .
git commit -m "chore: prepare CollabCAD portfolio release"
git push
```

Open the repository's **Actions** tab. The new checks should run automatically.

## Part 3: Update Oracle manually for the first time

Connect using the same PowerShell command that you used previously. After the prompt changes to `ubuntu@cad-project`, run:

```bash
cd ~/CAD_project
git reset --hard HEAD
git pull
chmod +x scripts/*.sh
./scripts/deploy.sh
./scripts/verify-release.sh
```

The final command must print:

```text
Release verification passed.
```

## Part 4: Seed the demonstration project

On the Oracle server:

```bash
cd ~/CAD_project
./scripts/seed-demo.sh
```

The script asks for:

1. A demo email address
2. A demo password of at least 12 characters

It creates:

- one enclosure project,
- one eight-part GLB model,
- three realistic issues,
- one resolved issue,
- one high-priority issue,
- one read-only link.

Save the printed share URL.

## Part 5: Test the complete demonstration

Open:

```text
https://cad-project.duckdns.org
```

Test this sequence:

```text
Log in
→ Open PCB Enclosure Review
→ Rotate the model
→ Select USB Connector
→ Add an issue
→ Refresh the page
→ Confirm the marker remains
→ Isolate a part
→ Measure a distance
→ Open the read-only link
```

## Part 6: Turn on automatic deployment

Follow `docs/automatic-deployment.md` exactly.

After it is configured, successful pushes to `main` update the Oracle website automatically.

## Part 7: Add screenshots and the video

Follow:

```text
docs/screenshots/README.md
docs/demo-video-script.md
```

These files cannot be captured before the updated website is running in your browser.

## Part 8: Create version 1.0.0

After all checks in `docs/release-checklist.md` are complete, run on your computer:

```powershell
git status
git tag -a v1.0.0 -m "CollabCAD portfolio release"
git push origin main --tags
```

Then open GitHub, select **Releases**, select **Draft a new release**, choose `v1.0.0`, and publish it.
