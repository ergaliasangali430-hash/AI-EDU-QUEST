@echo off
cd /d "%~dp0"
if not exist node_modules\esbuild\package.json (
  call npm.cmd ci
  if errorlevel 1 exit /b 1
)
call npm.cmd run local
if errorlevel 1 pause
