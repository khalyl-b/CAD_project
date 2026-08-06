# Automatic deployment from GitHub to Oracle

After this is configured, a push to the `main` branch runs the tests, builds the production containers and updates the live Oracle server automatically.

## 1. Open repository settings

On GitHub:

1. Open the CollabCAD repository.
2. Select **Settings**.
3. Select **Secrets and variables**.
4. Select **Actions**.

## 2. Add repository secrets

Under **Repository secrets**, add:

### `ORACLE_HOST`

Paste the Oracle public IPv4 address only, for example:

```text
129.151.123.45
```

### `ORACLE_USER`

Enter:

```text
ubuntu
```

### `ORACLE_SSH_PRIVATE_KEY`

Open the same `.key` or `.pem` file used to connect from PowerShell. Copy the complete contents, including the first and final lines, and paste them as the secret value.

Do not commit this key as a file.

## 3. Add repository variables

Open the **Variables** tab and add:

### `DEPLOY_ENABLED`

```text
true
```

### `ORACLE_PROJECT_DIR`

```text
/home/ubuntu/CAD_project
```

## 4. Trigger the first automatic deployment

Make a harmless documentation edit, then run:

```bash
git add .
git commit -m "ci: enable automatic Oracle deployment"
git push
```

Open the repository's **Actions** tab. The workflow should run these jobs in order:

```text
Backend tests
Frontend tests and build
Production container build
Deploy to Oracle
```

The deploy job runs only for successful pushes to `main` when `DEPLOY_ENABLED` is `true`.
