@echo off
echo ========================================
echo   Urban Complaint Intelligence System
echo   Starting All Services...
echo ========================================
echo.

REM Check if MongoDB is running
echo [1/4] Checking MongoDB...
mongosh --eval "db.version()" > nul 2>&1
if errorlevel 1 (
    echo [!] MongoDB is not running!
    echo     Please start MongoDB first:
    echo     - Run: net start MongoDB
    echo     - Or run: mongod
    echo.
    pause
    exit /b 1
)
echo [OK] MongoDB is running!
echo.

REM Start Backend
echo [2/4] Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm run dev"
timeout /t 3 > nul
echo [OK] Backend started on http://localhost:5000
echo.

REM Start AI Service (Optional)
echo [3/4] Starting AI Service...
echo     (This is optional - backend has fallback)
start "AI Service" cmd /k "cd ai-service && venv\Scripts\activate && uvicorn app.main:app --reload"
timeout /t 3 > nul
echo [OK] AI Service started on http://localhost:8000
echo.

REM Start Frontend
echo [4/4] Starting Frontend...
start "Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 3 > nul
echo [OK] Frontend started on http://localhost:3000
echo.

echo ========================================
echo   All Services Started Successfully!
echo ========================================
echo.
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:5000
echo   AI Service: http://localhost:8000
echo.
echo   Login credentials:
echo   Email:    admin@example.com
echo   Password: password
echo.
echo   Press any key to open the application...
pause > nul

REM Open browser
start http://localhost:3000

echo.
echo   Don't close this window or the terminal windows!
echo   To stop all services, close the terminal windows.
echo.
pause
