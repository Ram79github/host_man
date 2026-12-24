@echo off
powershell.exe -NoProfile -NonInteractive -Command "Get-CimInstance -ClassName Win32_Process | Where-Object { $_.ExecutablePath } | ForEach-Object { $_.ExecutablePath }"
