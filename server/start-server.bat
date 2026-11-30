@echo off
title CampusHub School Server
color 0A
echo ========================================================
echo   CAMPUSHUB - HE THONG KET NOI HOAT DONG HOC SINH
echo   Dang khoi dong may chu backend tren cong 8080...
echo ========================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080
pause
