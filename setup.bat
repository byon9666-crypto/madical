@echo off
echo ========================================
echo Pharmacy Management System Setup
echo ========================================
echo.

echo Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Error: Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo Downloading Bootstrap assets...
node download-assets.js
if %errorlevel% neq 0 (
    echo Error: Failed to download assets
    pause
    exit /b 1
)

echo.
echo ========================================
echo Setup completed successfully!
echo ========================================
echo.
echo You can now run the application:
echo - Development mode: npm run dev
echo - Build installer: npm run build-win
echo.
pause
