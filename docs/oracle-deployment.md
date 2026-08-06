# Host CollabCAD for £0 on Oracle Cloud

This guide deploys the current CollabCAD Day 1 project as one public website:

- Caddy serves the React website and gives it HTTPS.
- Caddy sends `/api` requests to FastAPI.
- FastAPI handles registration and login.
- PostgreSQL stores users.
- Docker restarts all parts after a server reboot.

## Important limitation

Oracle may reclaim an Always Free server that remains below its CPU, network and memory activity thresholds for seven days. Therefore, this is the closest zero-cost setup, but it is not a contractual guarantee of permanent uptime.

## A. Put this folder on GitHub

Create an empty GitHub repository called `collabcad`.

From this folder on your computer:

```bash
git init
git add .
git commit -m "feat: prepare CollabCAD for Oracle deployment"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-NAME/collabcad.git
git push -u origin main
```

If the folder already has Git history, skip `git init`. If it already has an `origin`, use:

```bash
git remote set-url origin https://github.com/YOUR-GITHUB-NAME/collabcad.git
git push -u origin main
```

## B. Create the Oracle server

1. Create an Oracle Cloud Free Tier account.
2. Keep the account on the free tier and do not press **Upgrade**.
3. Choose the home region carefully. Always Free compute must be created in the home region.
4. Open **Compute → Instances → Create instance**.
5. Name it `collabcad`.
6. Choose **Ubuntu 24.04**.
7. Choose `VM.Standard.A1.Flex`.
8. Set it to **2 OCPUs and 12 GB RAM**.
9. Keep the boot disk at 50 GB.
10. Create a new network and public subnet if Oracle offers that option.
11. Make sure **Assign a public IPv4 address** is enabled.
12. Generate an SSH key pair and download the private key.
13. Create the instance.
14. Copy its public IP address.

If Oracle says **out of host capacity**, try another availability domain or try again later.

## C. Open ports 80 and 443 in Oracle

1. Open the instance.
2. Open its subnet.
3. Open the subnet's default security list.
4. Add a stateful ingress rule:
   - Source: `0.0.0.0/0`
   - Protocol: TCP
   - Destination port: `80`
   - Description: `HTTP`
5. Add another stateful ingress rule:
   - Source: `0.0.0.0/0`
   - Protocol: TCP
   - Destination port: `443`
   - Description: `HTTPS`
6. Leave port 22 enabled for SSH.

Do not expose ports 5432 or 8000.

## D. Connect from Windows PowerShell

Replace both placeholders:

```powershell
ssh -i "C:\PATH\TO\YOUR\oracle-key.key" ubuntu@YOUR_ORACLE_PUBLIC_IP
```

If Windows says the key permissions are too open:

```powershell
icacls "C:\PATH\TO\YOUR\oracle-key.key" /inheritance:r
icacls "C:\PATH\TO\YOUR\oracle-key.key" /grant:r "$($env:USERNAME):(R)"
```

Then try the SSH command again.

## E. Open the server's own firewall

Run these after connecting:

```bash
sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
sudo apt update
sudo DEBIAN_FRONTEND=noninteractive apt install -y iptables-persistent
sudo netfilter-persistent save
```

## F. Install Git and Docker

```bash
sudo apt update
sudo apt install -y ca-certificates curl git

sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
newgrp docker

docker run --rm hello-world
docker compose version
```

## G. Download CollabCAD from GitHub

```bash
cd ~
git clone https://github.com/YOUR-GITHUB-NAME/collabcad.git
cd collabcad
```

For the simplest setup, keep the repository public while deploying. Never commit `.env.production`.

## H. Create a free DuckDNS address

1. Open DuckDNS in your browser.
2. Sign in.
3. Enter a unique name, for example `collabcad-khalyl`.
4. Press **add domain**.
5. Put the Oracle public IP in the IP field.
6. Press **update IP**.
7. Your address will be similar to:
   `collabcad-khalyl.duckdns.org`
8. Copy the DuckDNS token shown on the page.

Back on the Oracle server, check that the name points to your server:

```bash
getent hosts collabcad-khalyl.duckdns.org
```

The output should contain the Oracle public IP.

## I. Keep DuckDNS pointed at the server

Replace all three placeholders:

```bash
mkdir -p "$HOME/duckdns"

cat > "$HOME/duckdns/update.sh" <<'EOF'
#!/usr/bin/env bash
curl -fsS "https://www.duckdns.org/update?domains=YOUR_DUCKDNS_NAME&token=YOUR_DUCKDNS_TOKEN&ip=" \
  -o "$HOME/duckdns/result.txt"
EOF

sed -i "s/YOUR_DUCKDNS_NAME/collabcad-khalyl/g" "$HOME/duckdns/update.sh"
sed -i "s/YOUR_DUCKDNS_TOKEN/PASTE_YOUR_REAL_TOKEN/g" "$HOME/duckdns/update.sh"

chmod 700 "$HOME/duckdns/update.sh"
"$HOME/duckdns/update.sh"
cat "$HOME/duckdns/result.txt"

(crontab -l 2>/dev/null; \
 echo "*/5 * * * * $HOME/duckdns/update.sh >/dev/null 2>&1") | crontab -
```

The result should say `OK`.

## J. Create the production secrets

From `~/collabcad`:

```bash
POSTGRES_PASSWORD="$(openssl rand -hex 24)"
JWT_SECRET="$(openssl rand -hex 32)"

cat > .env.production <<EOF
DOMAIN=collabcad-khalyl.duckdns.org
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
JWT_SECRET=$JWT_SECRET
EOF

chmod 600 .env.production
cat .env.production
```

Replace `collabcad-khalyl.duckdns.org` with your real DuckDNS address.

Do not share the password or JWT secret.

## K. Start the website

```bash
chmod +x scripts/*.sh
./scripts/deploy.sh
```

Check the containers:

```bash
./scripts/status.sh
```

Watch startup logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs -f
```

Press `Ctrl+C` to stop viewing logs. This does not stop the website.

## L. Test the live website

Test the backend:

```bash
curl https://YOUR_DUCKDNS_ADDRESS/api/health
```

Expected result:

```json
{"status":"healthy"}
```

Then open:

```text
https://YOUR_DUCKDNS_ADDRESS
```

Create an account and log in.

Caddy requests and renews the HTTPS certificate automatically. DNS must already point at the server, and ports 80 and 443 must be open.

## M. Confirm it survives a restart

```bash
sudo reboot
```

Reconnect after the server restarts:

```powershell
ssh -i "C:\PATH\TO\YOUR\oracle-key.key" ubuntu@YOUR_ORACLE_PUBLIC_IP
```

Then:

```bash
cd ~/collabcad
./scripts/status.sh
```

All three services should show as running or healthy.

## N. Add a daily database backup

Run:

```bash
cd ~/collabcad
./scripts/backup.sh
```

Then schedule it every day at 03:00:

```bash
(crontab -l 2>/dev/null; \
 echo "0 3 * * * $HOME/collabcad/scripts/backup.sh >> $HOME/collabcad/backups/backup.log 2>&1") | crontab -
```

These backups remain on the same server. Download important backups to your computer because they will not survive deletion of the Oracle server.

Download one from Windows PowerShell:

```powershell
scp -i "C:\PATH\TO\YOUR\oracle-key.key" `
  ubuntu@YOUR_ORACLE_PUBLIC_IP:/home/ubuntu/collabcad/backups/BACKUP_FILE.sql.gz `
  "$HOME\Downloads\"
```

## O. Update the website later

After pushing new code to GitHub:

```bash
ssh -i "C:\PATH\TO\YOUR\oracle-key.key" ubuntu@YOUR_ORACLE_PUBLIC_IP
cd ~/collabcad
git pull
./scripts/deploy.sh
```

The backend runs database updates automatically when it starts.

## P. Useful checks

Show running services:

```bash
cd ~/collabcad
./scripts/status.sh
```

Show only backend logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=100 backend
```

Show website and HTTPS logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=100 frontend
```

Show database logs:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  logs --tail=100 database
```

Restart everything:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  restart
```

Stop everything without deleting saved data:

```bash
docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml \
  down
```

Start it again:

```bash
./scripts/deploy.sh
```

Never run `docker compose down -v` unless you deliberately want to delete the database and uploaded files.
