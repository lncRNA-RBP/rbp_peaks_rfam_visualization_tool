#!/usr/bin/env bash
set -euo pipefail

# Gunicorn must not start until the Chisel DB tunnel is accepting connections,
# or Django's first DB access would fail on boot. Poll the local tunnel port
# (via bash /dev/tcp) until it answers, then exec gunicorn.

CHISEL_UPSUN_HOST="${CHISEL_UPSUN_HOST:-0.0.0.0}"
CHISEL_UPSUN_PORT="${CHISEL_UPSUN_PORT:-3306}"
CHISEL_TIMEOUT="${CHISEL_TIMEOUT:-30}"

echo "Waiting for database tunnel at ${CHISEL_UPSUN_HOST}:${CHISEL_UPSUN_PORT}..."
for ((i = 1; i <= CHISEL_TIMEOUT; i++)); do
    if (echo >/dev/tcp/"${CHISEL_UPSUN_HOST}"/"${CHISEL_UPSUN_PORT}") >/dev/null 2>&1; then
        echo "Database tunnel is available."
        break
    fi
    if ((i == CHISEL_TIMEOUT)); then
        echo "Timed out waiting for database tunnel." >&2
        exit 1
    fi
    sleep 1
done

# The Django project lives in backend/; --chdir puts it on gunicorn's path so
# `config.wsgi` imports cleanly. $SOCKET is the unix socket Upsun provides.
exec gunicorn config.wsgi:application \
    --chdir "${PLATFORM_APP_DIR}/backend" \
    --bind "unix:${SOCKET}" \
    --workers "${GUNICORN_WORKERS:-4}" \
    --timeout "${GUNICORN_TIMEOUT:-120}"
