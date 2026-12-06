@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo ====================================================
echo   AniMe — Запуск локального хостинга с ПК
echo ====================================================
echo.
node hosting\start-hosting.mjs
pause
