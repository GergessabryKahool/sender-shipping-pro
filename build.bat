@echo off
cd /d "%~dp0"
echo === Building Sender Shipping Pro v6.0 (By Gerges Sabry) ===
node build_app.js
if errorlevel 1 (
  echo [ERROR] Failed to build Smart_Shipping_App_Win11.html
  pause
  exit /b 1
)
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" (
  echo [ERROR] .NET Framework csc.exe not found at %CSC%
  pause
  exit /b 1
)
"%CSC%" /nologo /target:winexe /win32icon:app_icon.ico /out:"Sender_Shipping_Pro.exe" /optimize+ Smart_Shipping_Desktop.cs
if errorlevel 1 (
  echo [ERROR] C# compilation failed
  pause
  exit /b 1
)
copy /Y "Sender_Shipping_Pro.exe" "Smart_Shipping_Desktop.exe" >nul
echo [OK] Sender_Shipping_Pro.exe v6.0 built successfully!
