@echo off
cd /d "%~dp0"
if exist "%~dp0Sender_Shipping_Pro.exe" (
  start "" "%~dp0Sender_Shipping_Pro.exe"
) else (
  start "" "%~dp0Smart_Shipping_Desktop.exe"
)
