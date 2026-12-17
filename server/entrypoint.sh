#!/bin/sh
set -eu

DATA_DIR="${BRUFIN_DATA_DIR:-/data}"
mkdir -p "$DATA_DIR"

# Bind mounts and volumes created by older root-run images may not be owned by
# the unprivileged "brufin" user. When the container starts as root (the default),
# take ownership of the data directory recursively, then drop privileges.
if [ "$(id -u)" = "0" ]; then
  chown -R brufin:brufin "$DATA_DIR" 2>/dev/null || true

  if command -v runuser >/dev/null 2>&1; then
    exec runuser -u brufin -- "$@"
  elif command -v setpriv >/dev/null 2>&1; then
    exec setpriv --reuid=brufin --regid=brufin --init-groups -- "$@"
  else
    exec su -s /bin/sh brufin -c 'exec "$@"' -- "$@"
  fi
fi

exec "$@"
