#!/bin/sh
set -eu

API_URL_VAL="${VITE_API_URL:-${API_URL:-http://localhost:3000}}"
ESCAPED_URL=$(printf '%s' "$API_URL_VAL" | sed 's/\\/\\\\/g; s/"/\\"/g')

printf 'window.__TALKIE_CONFIG__ = { API_URL: "%s" };\n' "$ESCAPED_URL" > /tmp/config.js
