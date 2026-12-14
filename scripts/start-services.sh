#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ ! -f .env.services ]]; then
  umask 077
  for key in DB_PASSWORD REDIS_PASSWORD GRAFANA_PASSWORD; do
    printf '%s=%s\n' "$key" "$(openssl rand -hex 24)"
  done >.env.services
fi
mkdir -p target
if [[ -f TerraDecile.jar ]]; then cp TerraDecile.jar target/terradecile-1.0.0.jar; fi
test -s target/terradecile-1.0.0.jar || { echo 'Build the JAR using README.md first.'; exit 1; }
docker build -f deploy/runtime.Dockerfile -t terradecile:local target
docker compose --env-file .env.services -f compose.services.yaml up -d --wait --wait-timeout 480
echo 'Open http://localhost:8080'
