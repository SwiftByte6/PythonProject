@echo off
setlocal EnableDelayedExpansion

cd /d "%~dp0"

set "OLLAMA_BIN="
where ollama >nul 2>nul
if %errorlevel%==0 (
    set "OLLAMA_BIN=ollama"
) else if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" (
    set "OLLAMA_BIN=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"
)

set "OLLAMA_TARGET_MODEL=qwen3.5:4b"
if exist ".env.local" (
    for /f "usebackq tokens=1,* delims==" %%A in (".env.local") do (
        if /i "%%A"=="OLLAMA_MODEL" if not "%%B"=="" set "OLLAMA_TARGET_MODEL=%%B"
    )
)

if defined OLLAMA_BIN (
    call :ensure_ollama
) else (
    echo [Notice] Ollama not found. Offline local mode will be unavailable until Ollama is installed.
)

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

for /l %%I in (1,1,20) do (
    curl -s http://127.0.0.1:3000 >nul 2>nul
    if not errorlevel 1 goto :app_ready
    timeout /t 1 /nobreak >nul
)
:app_ready
start "" "http://localhost:3000"

echo Application server is running.
echo Press any key to close this launcher.
pause >nul
exit /b 0

:ensure_ollama
curl -s http://127.0.0.1:11434/api/tags >nul 2>nul
if errorlevel 1 (
    echo Starting local Ollama server...
    start "Ollama Server" /min "%OLLAMA_BIN%" serve
    for /l %%I in (1,1,15) do (
        curl -s http://127.0.0.1:11434/api/tags >nul 2>nul
        if not errorlevel 1 goto :ollama_ready
        timeout /t 1 /nobreak >nul
    )
)
:ollama_ready
"%OLLAMA_BIN%" list 2>nul | findstr /i /c:"%OLLAMA_TARGET_MODEL%" >nul 2>nul
if errorlevel 1 (
    echo Pulling offline Ollama model %OLLAMA_TARGET_MODEL%...
    "%OLLAMA_BIN%" pull "%OLLAMA_TARGET_MODEL%"
)
echo Warming up local Ollama model ^(%OLLAMA_TARGET_MODEL%^)...
start "" /b "%OLLAMA_BIN%" run "%OLLAMA_TARGET_MODEL%" "" >nul 2>nul
exit /b 0
