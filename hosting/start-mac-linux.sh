#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "===================================================="
echo "  AniMe — Запуск локального хостинга с ПК"
echo "===================================================="
echo ""
node hosting/start-hosting.mjs "$@"
