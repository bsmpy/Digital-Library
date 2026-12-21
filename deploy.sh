#!/usr/bin/env bash
# library.example.com — digital library, production deploy.
#
#   library.example.com        -> frontend/dist   (nginx static)
#   library.example.com/admin/ -> admin/dist      (nginx static, vite base=/admin/)
#   api.library.example.com    -> gunicorn 127.0.0.1:1014 (nginx proxy, PM2 process "bsm_library_backend")
#
# TLS is terminated by Caddy inside OPNsense; nginx here only listens on :80.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOMAIN="${LIBRARY_DOMAIN:-library.example.com}"
PY="$ROOT/backend/venv/bin/python"

echo "==> Backend: dependencies, migrations, static files"
# Same reasoning as the npm step below: PyPI is not always reachable from this
# host, so a routine deploy must not depend on it.
if [ "${DEPLOY_INSTALL:-0}" = "1" ]; then
  "$ROOT/backend/venv/bin/pip" install -r "$ROOT/backend/requirements.txt"
fi
(cd "$ROOT/backend" && "$PY" manage.py migrate --noinput)
(cd "$ROOT/backend" && "$PY" manage.py collectstatic --noinput >/dev/null)
(cd "$ROOT/backend" && "$PY" manage.py check --deploy 2>&1 | tail -n 3)

# NOTE: this host reaches the npm registry only intermittently, and `npm ci`
# deletes node_modules *before* fetching. A failed run therefore leaves an empty
# tree, and `npm run build` then falls through to /usr/bin/vite (an unrelated Qt
# image viewer) and "succeeds" while producing nothing. So: never reinstall on a
# routine deploy, install only when the tree is actually missing, and verify the
# local binary and the emitted bundle every time.
#
#   DEPLOY_INSTALL=1 ./deploy.sh   # force a dependency install
build_spa() {
  local dir="$1" label="$2"
  echo "==> $label build ($dir)"
  cd "$ROOT/$dir"

  if [ ! -x node_modules/.bin/vite ] || [ "${DEPLOY_INSTALL:-0}" = "1" ]; then
    echo "    installing dependencies..."
    npm install --no-audit --no-fund
  fi

  if [ ! -x node_modules/.bin/vite ]; then
    echo "ERROR: $dir/node_modules/.bin/vite is missing — dependency install failed." >&2
    return 1
  fi

  ./node_modules/.bin/vite build
  [ -f dist/index.html ] || { echo "ERROR: $dir/dist/index.html was not produced." >&2; return 1; }
}

build_spa frontend "Frontend ($DOMAIN)"
build_spa admin    "Admin ($DOMAIN/admin/)"

echo "==> Restart API and reload nginx"
pm2 restart bsm_library_backend --update-env
nginx -t && nginx -s reload

echo "==> Smoke test"
for probe in "$DOMAIN /" "$DOMAIN /admin/" "api.$DOMAIN /healthz" "api.$DOMAIN /api/books/"; do
  set -- $probe
  code=$(curl -s -o /dev/null -w '%{http_code}' -H "Host: $1" -H 'X-Forwarded-Proto: https' "http://127.0.0.1$2")
  printf '  %-22s %-16s %s\n' "$1" "$2" "$code"
done

echo "Done."
