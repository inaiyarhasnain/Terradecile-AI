@echo off
setlocal
cd /d "%~dp0"
docker info >nul 2>&1 || goto docker_error
if not exist ".env.services" (
  powershell -NoProfile -Command "@(('DB_PASSWORD'+ '=' +[guid]::NewGuid().ToString('N')),('REDIS_PASSWORD'+ '=' +[guid]::NewGuid().ToString('N')),('GRAFANA_PASSWORD'+ '=' +[guid]::NewGuid().ToString('N'))) | Set-Content -Encoding ascii -Path '.env.services'" || goto failed
)
if not exist "target" mkdir target
if exist "TerraDecile.jar" copy /y TerraDecile.jar target\terradecile-1.0.0.jar >nul
if not exist "target\terradecile-1.0.0.jar" (
  echo Build the JAR using README.md first.
  goto failed
)
docker build -t terradecile:local -f deploy/runtime.Dockerfile target || goto failed
docker compose --env-file .env.services -f compose.services.yaml up -d --wait --wait-timeout 480 || goto failed
echo Open http://localhost:8080
echo To stop, double-click Stop-Microservices.cmd
start "" http://localhost:8080
pause
exit /b 0
:docker_error
echo Start Docker Desktop in Linux container mode and try again.
:failed
pause
exit /b 1
