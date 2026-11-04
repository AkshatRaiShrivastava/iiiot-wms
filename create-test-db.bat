@echo off
setlocal
echo ================================================================================
echo  WMS Enterprise Platform - Test Database Creator
echo ================================================================================
echo Running create-test-db.ps1 to build [WmsDb_Test] from create_wms_test_db.sql...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0create-test-db.ps1"

echo.
echo Process complete. Press any key to exit.
pause >nul

