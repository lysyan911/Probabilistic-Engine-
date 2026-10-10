# Starts the AI engine (KoboldCpp) and the chat app (SillyTavern).
# Close this window or press Ctrl+C to stop everything.
$ErrorActionPreference = 'Stop'
$KitDir = $PSScriptRoot
Set-Location $KitDir
if (-not (Test-Path config.env)) { Write-Host 'Not installed yet - double-click install.bat first.'; exit 1 }

$cfg = @{}
foreach ($line in Get-Content config.env) {
    if ($line -match '^\s*([A-Z_]+)=(.*)$') { $cfg[$Matches[1]] = $Matches[2].Trim().Trim('"') }
}

$port = 5001
$apiUrl = "http://127.0.0.1:$port/api/v1/model"
function Test-Engine {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 $apiUrl | Out-Null; return $true } catch { return $false }
}

New-Item -ItemType Directory -Force -Path logs | Out-Null
$kcpp = $null
try {
    if (Test-Engine) {
        Write-Host "KoboldCpp is already running on port $port."
    } else {
        Write-Host "Loading $($cfg.MODEL_NAME) ... (first load can take a minute)"
        # Windows PowerShell does not quote arguments for us, so paths are quoted by hand.
        $kcppArgs = @(
            "--model `"$KitDir\$($cfg.MODEL_FILE)`""
            "--contextsize $($cfg.CONTEXT)"
            "--port $port"
            '--skiplauncher'
            '--quiet'
            $cfg.GPU_FLAGS
        )
        $kcpp = Start-Process -FilePath "$KitDir\bin\koboldcpp.exe" -ArgumentList $kcppArgs -NoNewWindow -PassThru `
            -RedirectStandardOutput "$KitDir\logs\koboldcpp.log" -RedirectStandardError "$KitDir\logs\koboldcpp-errors.log"
        while (-not (Test-Engine)) {
            if ($kcpp.HasExited) {
                Write-Host 'KoboldCpp stopped unexpectedly. Last lines of its log:' -ForegroundColor Red
                Get-Content "$KitDir\logs\koboldcpp.log", "$KitDir\logs\koboldcpp-errors.log" -Tail 25 -ErrorAction SilentlyContinue
                exit 1
            }
            Start-Sleep -Seconds 2
        }
        Write-Host 'Model loaded.'
    }

    if ($cfg.USE_SILLYTAVERN -eq '1' -and (Test-Path "$KitDir\SillyTavern\server.js")) {
        Write-Host 'Starting SillyTavern - it opens in your browser at http://127.0.0.1:8000'
        Write-Host 'Close this window (or press Ctrl+C) to stop the chatbot.'
        Set-Location "$KitDir\SillyTavern"
        & "$KitDir\node\node.exe" server.js
    } else {
        Write-Host "Chat is ready at http://127.0.0.1:$port  (close this window to stop)"
        Start-Process "http://127.0.0.1:$port"
        if ($kcpp) { $kcpp.WaitForExit() }
    }
} finally {
    if ($kcpp -and -not $kcpp.HasExited) {
        Write-Host 'Stopping KoboldCpp...'
        Stop-Process -Id $kcpp.Id -Force -ErrorAction SilentlyContinue
    }
}
