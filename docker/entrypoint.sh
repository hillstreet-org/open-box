#!/bin/sh
set -eu

: "${RCLONE_GUI_USER:?RCLONE_GUI_USER must be set at runtime}"
: "${RCLONE_GUI_PASS:?RCLONE_GUI_PASS must be set at runtime}"

exec rclone gui /app/dist \
  --addr "0.0.0.0:${PORT:-5572}" \
  --api-addr "0.0.0.0:${API_PORT:-5573}" \
  --user "$RCLONE_GUI_USER" \
  --pass "$RCLONE_GUI_PASS"
