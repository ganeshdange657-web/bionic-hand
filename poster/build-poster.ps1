<#
  Rebuilds the poster PDF and PNG from bionic-hand-poster.html.

  Usage (from the repository root or the poster folder):
      powershell -ExecutionPolicy Bypass -File poster\build-poster.ps1
  Optional:
      -Browser "C:\path\to\chrome.exe"   use a specific Chrome / Edge
      -OutDir  "C:\some\folder"          write the outputs somewhere else

  Needs: Google Chrome or Microsoft Edge, and Python (for a temporary local web server
  so the poster can load ../assets images and the web fonts).
#>
param(
    [string]$Browser = "",
    [string]$OutDir = ""
)
$ErrorActionPreference = "Stop"

$posterDir = $PSScriptRoot
$repoRoot = Split-Path $posterDir -Parent
if (-not $OutDir) { $OutDir = $posterDir }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

if (-not $Browser) {
    $candidates = @(
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
    )
    $Browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $Browser) { throw "Chrome or Edge not found. Pass -Browser <path>." }

$port = 8799
$server = Start-Process -FilePath "python" -ArgumentList "-m", "http.server", "$port", "--bind", "127.0.0.1" `
    -WorkingDirectory $repoRoot -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

$profileDir = Join-Path $env:TEMP "bionic-hand-poster-profile"
$url = "http://127.0.0.1:$port/poster/bionic-hand-poster.html"
$pdf = Join-Path $OutDir "bionic-hand-poster.pdf"
$png = Join-Path $OutDir "bionic-hand-poster.png"

try {
    # A1 portrait = 594 x 841 mm = 2245 x 3179 CSS px at 96 dpi
    $common = @("--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                "--user-data-dir=$profileDir", "--virtual-time-budget=10000", "--run-all-compositor-stages-before-draw")
    & $Browser @common "--no-pdf-header-footer" "--print-to-pdf=$pdf" $url | Out-Null
    & $Browser @common "--window-size=2245,3179" "--screenshot=$png" $url | Out-Null
    Write-Host "PDF: $pdf"
    Write-Host "PNG: $png"
}
finally {
    Stop-Process -Id $server.Id -ErrorAction SilentlyContinue
}
