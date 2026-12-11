@echo off
setlocal

cd /d "%~dp0"

echo Starting the Next.js application...

where pnpm >nul 2>nul
if %errorlevel%==0 (
    start "Next.js Server" cmd /k "cd /d ""%~dp0"" && pnpm dev"
) else (
    where npm >nul 2>nul
    if %errorlevel%==0 (
        start "Next.js Server" cmd /k "cd /d ""%~dp0"" && npm run dev"
    ) else (
        echo Neither pnpm nor npm is available in PATH.
        pause
        exit /b 1
    )
)

timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"

echo Application server is running.
echo Press any key to close this launcher.
pause >nul
