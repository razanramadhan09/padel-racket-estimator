@echo off
echo Starting Next.js Frontend Server on http://localhost:3001 ...
cd %~dp0frontend
npm run dev -- -p 3001
pause
