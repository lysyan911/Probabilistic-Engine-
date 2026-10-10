# Local AI role-play chatbot installer for Windows 10/11.
#
# Installs, inside this folder only (no admin rights needed):
#   - KoboldCpp      the AI engine that runs the model (bin\)
#   - a role-play model picked for your hardware (models\)
#   - Node.js        portable copy, used only by SillyTavern (node\)
#   - SillyTavern    the role-play chat app, pre-connected to KoboldCpp
#
# Usage (normally just double-click install.bat):
#   install.bat [-Tier small|medium|large|xl] [-Quant Q5_K_M] [-ModelUrl URL] [-NoSillyTavern]
param(
    [ValidateSet('', 'small', 'medium', 'large', 'xl')][string]$Tier = '',
    [string]$Quant = '',
    [string]$ModelUrl = '',
    [switch]$NoSillyTavern
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$KitDir = $PSScriptRoot
Set-Location $KitDir

function Say($msg)  { Write-Host "`n==> $msg" -ForegroundColor Magenta }
function Info($msg) { Write-Host "    $msg" }
function Die($msg)  { Write-Host "`nERROR: $msg" -ForegroundColor Red; exit 1 }

$Curl = Join-Path $env:SystemRoot 'System32\curl.exe'
$Tar  = Join-Path $env:SystemRoot 'System32\tar.exe'
if (-not (Test-Path $Curl) -or -not (Test-Path $Tar)) { Die 'This installer needs Windows 10 (version 1803) or newer.' }

# Downloads with resume support, so an interrupted multi-GB download picks up where it left off.
function Get-Download($url, $dest) {
    & $Curl -fL --retry 5 --retry-delay 3 -C - --progress-bar -o "$dest.part" $url
    if ($LASTEXITCODE -ne 0) { Die "Download failed: $url  (run the installer again to resume)" }
    Move-Item -Force "$dest.part" $dest
}

# ---------------------------------------------------------------- hardware
Say 'Checking your hardware'
$ramGB = [math]::Floor((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
$gpuKind = 'cpu'    # cuda | vulkan | cpu
$gpuGB = 0
$gpuName = ''

$smi = Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue
if ($smi) {
    try { $lines = & $smi.Source --query-gpu=name,memory.total --format=csv,noheader,nounits } catch { $lines = $null }
    if ($LASTEXITCODE -eq 0 -and $lines) {
        $mb = 0
        foreach ($line in @($lines)) {
            $parts = $line -split ','
            $gpuName = $parts[0].Trim()
            $mb += [int]$parts[-1].Trim()
        }
        $gpuKind = 'cuda'
        $gpuGB = [math]::Floor($mb / 1024)
    }
}
if ($gpuKind -eq 'cpu') {
    # AMD / Intel Arc: read the dedicated video memory size the driver reports.
    $displayClass = 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\0*'
    foreach ($key in @(Get-ItemProperty -Path $displayClass -ErrorAction SilentlyContinue)) {
        $bytes = $key.'HardwareInformation.qwMemorySize'
        if ($null -eq $bytes) { $bytes = $key.'HardwareInformation.MemorySize' }
        if ($bytes -is [long] -or $bytes -is [int]) {
            $gb = [math]::Floor([double]$bytes / 1GB)
            if ($gb -gt $gpuGB) { $gpuGB = $gb; $gpuName = $key.DriverDesc }
        }
    }
    if ($gpuGB -ge 4) { $gpuKind = 'vulkan' } else { $gpuGB = 0 }
}

Info "System RAM: $ramGB GB"
switch ($gpuKind) {
    'cuda'   { Info "NVIDIA GPU: $gpuName, $gpuGB GB VRAM (CUDA)" }
    'vulkan' { Info "GPU: $gpuName, $gpuGB GB VRAM (Vulkan)" }
    'cpu'    { Info 'No usable GPU found - the AI will run on your CPU (slower).' }
}

# ---------------------------------------------------------------- model choice
# Picks the strongest role-play model that fits comfortably in GPU memory.
if (-not $Tier) {
    if     ($gpuKind -eq 'cpu') { $Tier = 'small' }
    elseif ($gpuGB -ge 46)      { $Tier = 'xl' }
    elseif ($gpuGB -ge 15)      { $Tier = 'large' }
    elseif ($gpuGB -ge 7)       { $Tier = 'medium' }
    else                        { $Tier = 'small' }
}

switch ($Tier) {
    'small' {
        $modelName = 'Stheno 3.2 (Llama 3 8B)'
        $modelRepo = 'bartowski/L3-8B-Stheno-v3.2-GGUF'
        $modelBase = 'L3-8B-Stheno-v3.2'
        $template = 'Llama 3 Instruct'
        $defaultQuant = if ($gpuGB -ge 6) { 'Q6_K' } else { 'Q4_K_M' }
        $context = 8192
    }
    'medium' {
        $modelName = 'Mag-Mell R1 (Mistral Nemo 12B)'
        $modelRepo = 'bartowski/MN-12B-Mag-Mell-R1-GGUF'
        $modelBase = 'MN-12B-Mag-Mell-R1'
        $template = 'ChatML'
        $defaultQuant = if ($gpuGB -ge 11) { 'Q5_K_M' } else { 'Q4_K_M' }
        $context = if ($gpuGB -ge 11) { 16384 } else { 12288 }
    }
    'large' {
        $modelName = "Dan's PersonalityEngine 1.3 (Mistral Small 24B)"
        $modelRepo = 'bartowski/PocketDoc_Dans-PersonalityEngine-V1.3.0-24b-GGUF'
        $modelBase = 'PocketDoc_Dans-PersonalityEngine-V1.3.0-24b'
        $template = 'ChatML'
        $defaultQuant = if ($gpuGB -ge 22) { 'Q5_K_M' } else { 'IQ4_XS' }
        $context = 16384
    }
    'xl' {
        $modelName = 'Euryale 2.3 (Llama 3.3 70B)'
        $modelRepo = 'bartowski/L3.3-70B-Euryale-v2.3-GGUF'
        $modelBase = 'L3.3-70B-Euryale-v2.3'
        $template = 'Llama 3 Instruct'
        $defaultQuant = 'Q4_K_M'
        $context = 16384
    }
}
if (-not $Quant) { $Quant = $defaultQuant }

# ---------------------------------------------------------------- KoboldCpp
Say 'Installing KoboldCpp (AI engine)'
New-Item -ItemType Directory -Force -Path bin, models, logs | Out-Null
$kcppAsset = if ($gpuKind -eq 'cuda') { 'koboldcpp.exe' } else { 'koboldcpp-nocuda.exe' }
$kcppExe = 'bin\koboldcpp.exe'
$assetMarker = 'bin\.asset'
if ((Test-Path $kcppExe) -and (Test-Path $assetMarker) -and ((Get-Content $assetMarker) -eq $kcppAsset)) {
    Info 'Already installed - skipping (delete the bin folder to force an update).'
} else {
    Get-Download "https://github.com/LostRuins/koboldcpp/releases/latest/download/$kcppAsset" $kcppExe
    Set-Content -Path $assetMarker -Value $kcppAsset
}

# ---------------------------------------------------------------- model
if ($ModelUrl) {
    $modelFile = [IO.Path]::GetFileName(($ModelUrl -split '\?')[0])
    $modelName = $modelFile
    $template = ''   # unknown model: let SillyTavern detect the template
} else {
    # Ask Hugging Face for the exact file name, so a renamed upload doesn't break the install.
    $modelFile = $null
    try {
        $siblings = (Invoke-RestMethod "https://huggingface.co/api/models/$modelRepo").siblings
        $modelFile = ($siblings | Where-Object { $_.rfilename -match "^[^/]*-$Quant\.gguf$" } | Select-Object -First 1).rfilename
    } catch { }
    if (-not $modelFile) { $modelFile = "$modelBase-$Quant.gguf" }
    $ModelUrl = "https://huggingface.co/$modelRepo/resolve/main/$modelFile"
}

Say "Downloading model: $modelName [$Quant]"
Info $ModelUrl
$modelPath = "models\$modelFile"
if (Test-Path $modelPath) {
    Info 'Already downloaded - skipping.'
} else {
    try {
        $freeGB = [math]::Floor((Get-PSDrive -Name (Split-Path -Qualifier $KitDir).TrimEnd(':')).Free / 1GB)
        Info "Free space on this drive: $freeGB GB"
    } catch { }
    Info 'This is a large file (several GB). If it gets interrupted, just run the installer again.'
    Get-Download $ModelUrl $modelPath
}

# ---------------------------------------------------------------- SillyTavern
$useSillyTavern = -not $NoSillyTavern
if ($useSillyTavern) {
    Say 'Installing Node.js (portable, used by SillyTavern)'
    if (Test-Path 'node\node.exe') {
        Info 'Already installed - skipping.'
    } else {
        $nodeDist = 'https://nodejs.org/dist/latest-v22.x'
        $sums = (Invoke-WebRequest -UseBasicParsing "$nodeDist/SHASUMS256.txt").Content
        $nodeZip = [regex]::Match($sums, 'node-v[\d.]+-win-x64\.zip').Value
        if (-not $nodeZip) { Die 'Could not find a Node.js download for Windows.' }
        Get-Download "$nodeDist/$nodeZip" 'node.zip'
        if (Test-Path node) { Remove-Item -Recurse -Force node }
        New-Item -ItemType Directory -Path node | Out-Null
        & $Tar -xf node.zip -C node --strip-components=1
        if ($LASTEXITCODE -ne 0) { Die 'Could not extract Node.js.' }
        Remove-Item -Force node.zip
    }
    $env:PATH = "$KitDir\node;$env:PATH"

    Say 'Installing SillyTavern (role-play chat app)'
    if (Test-Path 'SillyTavern\server.js') {
        Info 'Already installed - keeping your existing chats and characters.'
    } else {
        Get-Download 'https://github.com/SillyTavern/SillyTavern/archive/refs/heads/release.zip' 'sillytavern.zip'
        if (Test-Path SillyTavern) { Remove-Item -Recurse -Force SillyTavern }
        New-Item -ItemType Directory -Path SillyTavern | Out-Null
        & $Tar -xf sillytavern.zip -C SillyTavern --strip-components=1
        if ($LASTEXITCODE -ne 0) { Die 'Could not extract SillyTavern.' }
        Remove-Item -Force sillytavern.zip
    }
    Push-Location SillyTavern
    & "$KitDir\node\npm.cmd" install --no-audit --no-fund --loglevel=error --omit=dev
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0) { Die 'Installing SillyTavern packages failed (see messages above).' }

    Say 'Connecting SillyTavern to KoboldCpp and adding starter characters'
    & "$KitDir\node\node.exe" tools\configure-sillytavern.cjs "$KitDir\SillyTavern" 'http://127.0.0.1:5001' $context "$KitDir\characters" $template
    if ($LASTEXITCODE -ne 0) { Die 'Configuring SillyTavern failed.' }
}

# ---------------------------------------------------------------- config
$gpuFlags = switch ($gpuKind) { 'cuda' { '--usecuda' } 'vulkan' { '--usevulkan' } default { '--usecpu' } }
@(
    '# Written by install.ps1 - edit freely, then restart with start.bat'
    "MODEL_NAME=`"$modelName`""
    "MODEL_FILE=`"models\$modelFile`""
    "CONTEXT=$context"
    "GPU_FLAGS=`"$gpuFlags`""
    "USE_SILLYTAVERN=$([int]$useSillyTavern)"
) | Set-Content -Path config.env -Encoding ASCII

Say 'All done!'
Info "Model:   $modelName [$Quant], $context-token memory"
Info 'Start the chatbot any time by double-clicking start.bat'
$answer = Read-Host "`n    Start it now? [Y/n]"
if ($answer -notmatch '^[Nn]') { & (Join-Path $KitDir 'start.ps1') }
