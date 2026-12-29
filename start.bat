@echo off
chcp 65001 >nul
title ALVIA Shop
cd /d "%~dp0"
if not defined ALVIA_PORT set ALVIA_PORT=3300

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte die LTS-Version von https://nodejs.org installieren und nochmals starten.
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=13?0:1)"
if errorlevel 1 (
  echo Node.js ist zu alt, noetig ist 22.13 oder neuer: https://nodejs.org
  pause
  exit /b 1
)

rem 0 = Port frei, 2 = Shop laeuft schon (Browser geht auf), 3 = ein anderes Programm belegt den Port
node server\oeffnen.mjs pruefen
if errorlevel 3 (
  echo.
  echo Port %ALVIA_PORT% wird von einem anderen Programm benutzt. Anderer Port, zum Beispiel:  set ALVIA_PORT=3301  und dann  start.bat
  pause
  exit /b 1
)
if errorlevel 2 exit /b 0

if not exist data\stadt.mmdb (
  echo Hole die Ortsdatei fuer die Besucherkarte, rund 60 MB. Das passiert nur einmal ...
  node server\ortsdatei.mjs
  if errorlevel 1 echo Ohne Ortsdatei laeuft der Shop auch, die Besucherkarte bleibt vorerst leer.
)

start "" /b node server\oeffnen.mjs warten
node server\server.mjs
echo.
echo Der Shop ist beendet.
pause
