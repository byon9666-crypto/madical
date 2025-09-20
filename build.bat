@echo off
echo ========================================
echo Building Pharmacy Management System
echo ========================================
echo.

echo Checking dependencies...
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo Error: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo.
echo Checking Bootstrap assets...
if not exist "src\assets\css\bootstrap.min.css" (
    echo Downloading Bootstrap assets...
    node download-assets.js
    if %errorlevel% neq 0 (
        echo Error: Failed to download assets
        pause
        exit /b 1
    )
)

echo.
echo Building Windows installer...
call npm run build-win
if %errorlevel% neq 0 (
    echo Error: Failed to build installer
    pause
    exit /b 1
)

echo.
echo ========================================
echo Build completed successfully!
echo ========================================
echo.
echo Installer created in 'dist' folder
echo.
pause
