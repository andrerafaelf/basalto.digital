#!/usr/bin/env bash
# Basalto Digital deploy. Called by GitHub Actions; can also run manually on the VPS.
#
# Shared VPS: Vexara's nginx container (vx-nginx) owns 80/443 and proxies
# basalto.digital to this server under systemd on the docker0 gateway, the same
# way it reaches K'ART and Bisca. Its server block lives in the vexara repo:
# deploy/nginx/basalto.conf.template.
#
# This script only touches what is named basalto: /opt/basalto, /etc/basalto.env,
# basalto.service, its own UFW rule and its own certificate.

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/basalto}"
DOMAIN="${DOMAIN:-basalto.digital}"
RELEASE="${RELEASE:-$(date +%Y%m%d%H%M%S)}"
ARTIFACT="$APP_DIR/basalto-build.tar.gz"
RELEASE_DIR="$APP_DIR/releases/$RELEASE"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
SERVICE_USER=basalto
ENV_FILE=/etc/basalto.env
# docker0 gateway, the port after the Treble API (8787), the portfolio's
# contact form (8788), K'ART (8789) and Bisca (8790)
SITE_HOST=172.17.0.1
SITE_PORT=8791

echo "[deploy] Starting Basalto deploy ($RELEASE)"

if [ ! -f "$ARTIFACT" ]; then
  echo "[deploy] FATAL: build artifact missing at $ARTIFACT" >&2
  exit 1
fi

if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
  echo "[deploy] FATAL: Node $(node -v) is too old, the server needs 22+" >&2
  exit 1
fi

# Never fight another site for the port.
if ! systemctl is-active --quiet basalto && [ -n "$(ss -ltnH "sport = :$SITE_PORT")" ]; then
  echo "[deploy] FATAL: port $SITE_PORT is already used by something else on this host" >&2
  exit 1
fi

# ─── Host setup, idempotent ───────────────────────────────────────────────────
if ! id "$SERVICE_USER" &>/dev/null; then
  sudo useradd --system --no-create-home --shell /usr/sbin/nologin "$SERVICE_USER"
fi
mkdir -p "$APP_DIR/releases"

# Let the nginx container (any Docker bridge network) reach the server. Nothing
# else can: it only listens on the docker0 gateway.
sudo ufw allow proto tcp from 172.16.0.0/12 to "$SITE_HOST" port "$SITE_PORT" \
  comment 'basalto from docker nginx' > /dev/null

# ─── Release ──────────────────────────────────────────────────────────────────
mkdir -p "$RELEASE_DIR"
tar -xzf "$ARTIFACT" -C "$RELEASE_DIR"
# The service runs as $SERVICE_USER, not the deploy user
chmod -R a+rX "$RELEASE_DIR"

if [ ! -f "$RELEASE_DIR/server.mjs" ] || [ ! -f "$RELEASE_DIR/build/index.html" ] || [ ! -f "$RELEASE_DIR/teaser/index.html" ]; then
  echo "[deploy] FATAL: server.mjs, build/index.html or teaser/index.html missing from build artifact" >&2
  exit 1
fi

# Atomic swap: build the new symlink beside the old one, then rename over it
ln -sfn "$RELEASE_DIR" "$APP_DIR/current.next"
mv -T "$APP_DIR/current.next" "$APP_DIR/current"
rm -f "${ARTIFACT:?}"

echo "[deploy] Pruning old releases, keeping $KEEP_RELEASES..."
find "${APP_DIR:?}/releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' \
  | sort -nr \
  | awk "NR>$KEEP_RELEASES {print \$2}" \
  | xargs -r rm -rf

# ─── Service ──────────────────────────────────────────────────────────────────
# Rewritten on every deploy. SITE_ALLOW_IPS says who sees the full site; without it
# everyone gets the coming soon page. systemd reads the file as root.
printf '%s\n' "NODE_ENV=production" "HOST=$SITE_HOST" "PORT=$SITE_PORT" "SITE_ALLOW_IPS=${SITE_ALLOW_IPS:-}" \
  | sudo tee "$ENV_FILE" > /dev/null
sudo chmod 0600 "$ENV_FILE"

sudo cp "$APP_DIR/deploy/basalto.service" /etc/systemd/system/basalto.service
sudo systemctl daemon-reload
sudo systemctl enable --quiet basalto
sudo systemctl restart basalto

for attempt in $(seq 1 15); do
  if curl -fsS -o /dev/null "http://$SITE_HOST:$SITE_PORT/healthz"; then
    echo "[deploy] Server healthy"
    break
  fi
  if [ "$attempt" -eq 15 ]; then
    echo "[deploy] FATAL: server did not start" >&2
    sudo journalctl -u basalto --no-pager -n 50 >&2
    exit 1
  fi
  sleep 2
done

# ─── Certificate ──────────────────────────────────────────────────────────────
# vx-nginx only serves basalto.digital once this cert exists. HTTP-01 through the
# shared nginx webroot. Both names are tried with a test file first, because
# Let's Encrypt blocks a domain for a while after a few failed attempts.
if ! sudo test -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem"; then
  PROBE_FILE=/var/www/certbot/.well-known/acme-challenge/basalto-probe
  sudo mkdir -p /var/www/certbot/.well-known/acme-challenge
  echo "$RELEASE" | sudo tee "$PROBE_FILE" > /dev/null
  UNREACHED=""
  for host in "$DOMAIN" "www.$DOMAIN"; do
    if [ "$(curl -fsS --max-time 10 "http://$host/.well-known/acme-challenge/basalto-probe" 2>/dev/null || true)" != "$RELEASE" ]; then
      UNREACHED="$UNREACHED $host"
    fi
  done
  sudo rm -f /var/www/certbot/.well-known/acme-challenge/basalto-probe
  if [ -n "$UNREACHED" ]; then
    echo "[deploy] WARN: not reaching this server yet:$UNREACHED. Point the DNS A records here, then deploy again"
    echo "[deploy] Deploy complete, site running on $SITE_HOST:$SITE_PORT but not public"
    exit 0
  fi
  echo "[deploy] Issuing the $DOMAIN certificate..."
  sudo certbot certonly --webroot -w /var/www/certbot --cert-name "$DOMAIN" -d "$DOMAIN" -d "www.$DOMAIN" \
    --non-interactive --agree-tos --keep-until-expiring
  sudo chmod 0755 /etc/letsencrypt/live /etc/letsencrypt/archive
fi

# ─── Smoke test through the shared nginx edge ─────────────────────────────────
# vexara's deploy.sh only renders basalto.conf once the cert exists, so right
# after the first deploy it is still empty. That means vexara needs a deploy,
# not that this one failed.
if [ ! -s /opt/vexara/runtime/nginx/basalto.conf ]; then
  echo "[deploy] WARN: vx-nginx is not routing $DOMAIN yet, deploy vexara to pick up basalto.conf"
  echo "[deploy] Deploy complete, site running on $SITE_HOST:$SITE_PORT"
  exit 0
fi

echo "[deploy] Running local smoke test..."
for attempt in $(seq 1 12); do
  if curl -fsS -o /dev/null --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/healthz"; then
    echo "[deploy] Smoke test passed"
    echo "[deploy] Deploy complete: https://$DOMAIN"
    exit 0
  fi
  echo "[deploy] Smoke attempt $attempt failed, retrying in 5s..."
  sleep 5
done

echo "[deploy] Smoke test failed through vx-nginx" >&2
sudo docker logs --tail 30 vx-nginx >&2 || true
exit 1
