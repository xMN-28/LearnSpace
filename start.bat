@echo off
setlocal

cd /d "%~dp0"
title LearnSpace

echo.
echo  ========================================
echo               LearnSpace
echo  ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  call :install_node
  if errorlevel 1 exit /b 1
  goto :restart_required
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js with npm enabled.
  echo.
  pause
  exit /b 1
)

py -3.12 -c "import sys" >nul 2>nul
if not errorlevel 1 (
  set "LEARNSPACE_PYTHON=py -3.12"
) else (
  python -c "import sys; raise SystemExit(0 if sys.version_info >= (3,12) else 1)" >nul 2>nul
  if not errorlevel 1 (
    set "LEARNSPACE_PYTHON=python"
  ) else (
    call :install_python
    if errorlevel 1 exit /b 1
    goto :restart_required
  )
)

if not exist ".env.local" (
  if exist ".env.example" (
    copy /y ".env.example" ".env.local" >nul
    echo [SETUP] Created .env.local from .env.example.
    echo [SETUP] Add your OPENAI_API_KEY to .env.local for AI generation.
    echo.
  )
)

if not exist "node_modules" (
  echo [SETUP] Installing frontend dependencies...
  if exist "package-lock.json" (
    call npm ci
  ) else (
    call npm install
  )
  if errorlevel 1 goto :failed
  echo.
)

if not exist "backend\.venv\Scripts\python.exe" (
  echo [SETUP] The backend environment will be created automatically.
  echo [SETUP] This can take a few minutes on the first run.
  echo.
)

echo [START] Opening LearnSpace at http://localhost:3000
echo [START] Keep this window open while using the site.
echo [START] Press Ctrl+C to stop LearnSpace.
echo.

call npm run dev:full
if errorlevel 1 goto :failed
exit /b 0

:install_node
echo [SETUP] Node.js is required but is not installed.
call :check_winget "https://nodejs.org/en/download"
if errorlevel 1 exit /b 1
choice /C YN /N /M "Install the official Node.js LTS release with winget? [Y/N]: "
if errorlevel 2 (
  echo Installation cancelled.
  exit /b 1
)
echo.
winget install --id OpenJS.NodeJS.LTS --exact --source winget --accept-source-agreements --accept-package-agreements
if errorlevel 1 (
  echo [ERROR] Node.js installation failed.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)
exit /b 0

:install_python
echo [SETUP] Python 3.12 is required but is not installed.
call :check_winget "https://www.python.org/downloads/windows/"
if errorlevel 1 exit /b 1
choice /C YN /N /M "Install the official Python 3.12 release with winget? [Y/N]: "
if errorlevel 2 (
  echo Installation cancelled.
  exit /b 1
)
echo.
winget install --id Python.Python.3.12 --exact --source winget --accept-source-agreements --accept-package-agreements
if errorlevel 1 (
  echo [ERROR] Python installation failed.
  start "" "https://www.python.org/downloads/windows/"
  pause
  exit /b 1
)
exit /b 0

:check_winget
where winget >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Windows Package Manager ^(winget^) is unavailable.
  echo The official download page will open instead.
  start "" %~1
  echo Install the prerequisite, then run start.bat again.
  echo.
  pause
  exit /b 1
)
exit /b 0

:restart_required
echo.
echo [SETUP] Installation completed successfully.
echo Close this window, then double-click start.bat again so Windows can
echo refresh the PATH environment. The next run will finish LearnSpace setup.
echo.
pause
exit /b 0

:failed
echo.
echo [ERROR] LearnSpace could not be started. Review the messages above.
echo.
pause
exit /b 1
