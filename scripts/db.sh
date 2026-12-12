#!/usr/bin/env bash
# Local development Postgres for GAP Financial (localhost:54329, no password, localhost-only).
# Data lives outside the project so it isn't synced or committed: ~/.local/share/gap-financial/pgdata
set -euo pipefail
DATA="${GAP_PGDATA:-$HOME/.local/share/gap-financial/pgdata}"
LOG="$(dirname "$DATA")/postgres.log"
PORT=54329

init() {
  if [ -f "$DATA/PG_VERSION" ]; then echo "Already initialized: $DATA"; return; fi
  mkdir -p "$(dirname "$DATA")"
  initdb -D "$DATA" -U postgres --auth=trust --encoding=UTF8 --locale=en_US.UTF-8 >/dev/null
  printf "\n# GAP Financial dev database — localhost only\nlisten_addresses = 'localhost'\nport = %s\nunix_socket_directories = ''\n" "$PORT" >> "$DATA/postgresql.conf"
  pg_ctl -D "$DATA" -l "$LOG" -w start >/dev/null
  createdb -h localhost -p "$PORT" -U postgres gapfin
  createdb -h localhost -p "$PORT" -U postgres gapfin_test
  echo "Created $DATA with databases gapfin and gapfin_test. Next: pnpm prisma migrate deploy && pnpm db:seed"
}

case "${1:-status}" in
  init) init ;;
  start) pg_ctl -D "$DATA" status >/dev/null 2>&1 && echo "Already running on :$PORT" || pg_ctl -D "$DATA" -l "$LOG" -w start ;;
  stop) pg_ctl -D "$DATA" stop -m fast ;;
  status) pg_ctl -D "$DATA" status ;;
  psql) exec psql -h localhost -p "$PORT" -U postgres gapfin ;;
  backup)
    out="$(dirname "$DATA")/backups/gapfin-$(date +%Y%m%d-%H%M%S).dump"
    mkdir -p "$(dirname "$out")"
    pg_dump -h localhost -p "$PORT" -U postgres -Fc gapfin -f "$out" && echo "Saved $out" ;;
  *) echo "Usage: scripts/db.sh init|start|stop|status|psql|backup"; exit 1 ;;
esac
