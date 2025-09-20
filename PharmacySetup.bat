@echo off
echo ========================================
echo Pharmacy Management System Setup
echo ========================================
echo.

echo Step 1: Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Error: Failed to install dependencies
    pause
    exit /b 1
)
echo Dependencies installed successfully.
echo.

echo Step 2: Building the Windows installer...
call npm run build-win
if %errorlevel% neq 0 (
    echo Error: Failed to build the installer
    pause
    exit /b 1
)
echo Installer built successfully.
echo.

echo ========================================
echo Setup process completed.
echo The installer can be found in the 'dist' folder.
echo ========================================
echo.
pause
