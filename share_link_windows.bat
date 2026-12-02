@echo off
REM One-click PUBLIC link: starts SalesPilot and a free Cloudflare tunnel. Send the https://....trycloudflare.com link to anyone.
cd /d "%~dp0"
where cloudflared >nul 2>nul
if errorlevel 1 (
  echo cloudflared is not installed. Installing it now with winget...
  winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
  echo.
  echo Close this window and double-click share_link_windows.bat again.
  pause & exit /b
)
if not exist .venv ( py -m venv .venv )
call .venv\Scripts\activate
pip install -q -r requirements.txt
set NO_BROWSER=1
set BEHIND_PROXY=1
start "SalesPilot server" cmd /k python app.py
timeout /t 4 >nul
echo.
echo Look for the line  https://something.trycloudflare.com  below - that is your public link.
echo Keep BOTH windows open. The link stops working when you close them.
echo.
cloudflared tunnel --url http://localhost:5000
pause
