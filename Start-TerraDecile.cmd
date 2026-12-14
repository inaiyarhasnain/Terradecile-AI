@echo off
setlocal
cd /d "%~dp0"
where java >nul 2>nul
if errorlevel 1 (
 echo Install Java 21 and add java to PATH.
 pause
 exit /b 1
)
if not defined PORT set PORT=3000
echo Once the server starts, open http://localhost:%PORT% in your browser.
echo Use Ctrl+C to stop TerraDecile.
java -jar TerraDecile.jar
if errorlevel 1 pause
