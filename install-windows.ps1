# Installs the Web Memory helper as a scheduled task that starts at login.
# Usage (in PowerShell):  .\install-windows.ps1 -Vault "C:\Users\you\Documents\MyVault"
# If scripts are blocked:  powershell -ExecutionPolicy Bypass -File .\install-windows.ps1 -Vault "..."
param([Parameter(Mandatory = $true)][string]$Vault)
$ErrorActionPreference = "Stop"

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not (Test-Path -PathType Container $Vault)) { throw "Vault folder not found: $Vault" }

$Venv = Join-Path $Here "helper\.venv"
$Req = Join-Path $Here "helper\requirements.txt"
$Script = Join-Path $Here "helper\web_memory.py"

Write-Host "==> Creating Python environment in helper\.venv"
if (Get-Command uv -ErrorAction SilentlyContinue) {
    if (-not (Test-Path (Join-Path $Venv "Scripts\python.exe"))) { uv venv --quiet --python ">=3.11" $Venv }
    uv pip install --quiet --python (Join-Path $Venv "Scripts\python.exe") -r $Req
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    py -3 -c "import sys; sys.exit(sys.version_info < (3, 11))"
    if ($LASTEXITCODE -ne 0) { throw "Python 3.11+ is required (python.org or 'winget install Python.Python.3.13')" }
    if (-not (Test-Path (Join-Path $Venv "Scripts\python.exe"))) { py -3 -m venv $Venv }
    & (Join-Path $Venv "Scripts\pip.exe") install --quiet -r $Req
} else {
    throw "Python not found. Install Python 3.11+ from python.org (or 'winget install Python.Python.3.13'), or install uv."
}
if ($LASTEXITCODE -ne 0) { throw "Installing dependencies failed" }

$Python = Join-Path $Venv "Scripts\python.exe"
$PythonW = Join-Path $Venv "Scripts\pythonw.exe"   # no console window
& $Python $Script setup --vault $Vault | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Setup failed" }
$Token = & $Python $Script token

$LogDir = Join-Path $env:LOCALAPPDATA "web-memory"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Log = Join-Path $LogDir "web-memory.log"

$TaskName = "Web Memory helper"
$Action = New-ScheduledTaskAction -Execute $PythonW -Argument "`"$Script`" serve --log-file `"$Log`""
$Trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings `
    -Description "Writes notes for pages you visit into your Obsidian vault" -Force | Out-Null
Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName $TaskName

Write-Host ""
Write-Host "==> Helper running. Logs: Get-Content -Wait `"$Log`""
Write-Host "==> Paste this token into the extension's options page:"
Write-Host $Token
