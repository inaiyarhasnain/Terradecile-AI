@echo off
setlocal
cd /d "%~dp0"
docker compose --env-file .env.services -f compose.services.yaml -f compose.observe.yaml down
pause
