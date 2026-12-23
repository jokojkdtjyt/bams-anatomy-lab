@echo off
setlocal
cd /d "%~dp0"
title BAMS Anatomy Lab

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Install the current Node.js LTS version from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 goto install_failed
)

if not exist src\components\organ-viewer.tsx (
  echo Installing OrganUI anatomy components...
  call npx shadcn@4.22.1 add @organui/lungs @organui/intestines @organui/vessels --yes
  if errorlevel 1 goto organui_failed
)

echo.
echo Starting BAMS Anatomy Lab...
echo Open the local address shown below in your browser.
echo Press Ctrl+C in this window to stop the app.
echo.
call npm run dev
goto end

:install_failed
echo.
echo Dependency installation failed. Check your internet connection and try again.
pause
exit /b 1

:organui_failed
echo.
echo OrganUI component installation failed. Check your internet connection.
echo You can retry by running this file again.
pause
exit /b 1

:end
endlocal
