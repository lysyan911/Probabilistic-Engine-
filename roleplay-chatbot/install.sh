#!/usr/bin/env bash
# Local AI role-play chatbot installer for macOS (Apple Silicon) and Linux.
#
# Installs, inside this folder only (no admin rights needed):
#   - KoboldCpp      the AI engine that runs the model (bin/)
#   - a role-play model picked for your hardware (models/)
#   - Node.js        portable copy, used only by SillyTavern (node/)
#   - SillyTavern    the role-play chat app, pre-connected to KoboldCpp
#
# Usage:  bash install.sh [--tier small|medium|large|xl] [--quant Q5_K_M]
#                         [--model-url URL] [--no-sillytavern]
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$KIT_DIR"

TIER=""
QUANT=""
MODEL_URL=""
INSTALL_ST=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tier) TIER="$2"; shift 2 ;;
    --quant) QUANT="$2"; shift 2 ;;
    --model-url) MODEL_URL="$2"; shift 2 ;;
    --no-sillytavern) INSTALL_ST=0; shift ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

say()  { printf '\n\033[1;35m==>\033[0m %s\n' "$*"; }
info() { printf '    %s\n' "$*"; }
die()  { printf '\n\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }

command -v curl >/dev/null || die "curl is required. Install it (e.g. 'sudo apt install curl') and re-run."
command -v tar  >/dev/null || die "tar is required."

# Downloads with resume support, so an interrupted multi-GB download picks up where it left off.
download() {
  local url="$1" dest="$2"
  curl -fL --retry 5 --retry-delay 3 -C - --progress-bar -o "$dest.part" "$url" \
    || die "Download failed: $url  (re-run the installer to resume)"
  mv -f "$dest.part" "$dest"
}

# ---------------------------------------------------------------- hardware
say "Checking your hardware"
OS="$(uname -s)"
ARCH="$(uname -m)"
GPU_KIND="cpu"     # cuda | vulkan | metal | cpu
GPU_GB=0

if [[ "$OS" == "Darwin" ]]; then
  [[ "$ARCH" == "arm64" ]] || die "Intel Macs are not supported by KoboldCpp's prebuilt app. An Apple Silicon (M1 or newer) Mac is required."
  RAM_GB=$(( $(sysctl -n hw.memsize) / 1024 / 1024 / 1024 ))
  GPU_KIND="metal"
  # Apple Silicon shares RAM with the GPU; macOS lets the GPU use roughly 70% of it.
  GPU_GB=$(( RAM_GB * 70 / 100 ))
  KCPP_ASSET="koboldcpp-mac-arm64"
  NODE_PLATFORM="darwin-arm64"
elif [[ "$OS" == "Linux" ]]; then
  [[ "$ARCH" == "x86_64" ]] || die "Only x86_64 Linux is supported by KoboldCpp's prebuilt binaries (found $ARCH)."
  RAM_GB=$(( $(awk '/MemTotal/ {print $2}' /proc/meminfo) / 1024 / 1024 ))
  NODE_PLATFORM="linux-x64"
  if command -v nvidia-smi >/dev/null && nvidia-smi >/dev/null 2>&1; then
    GPU_KIND="cuda"
    GPU_MB=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits | awk '{s+=$1} END {print int(s)}')
    GPU_GB=$(( GPU_MB / 1024 ))
  else
    # AMD (and some Intel) GPUs expose their VRAM size here.
    best=0
    for f in /sys/class/drm/card*/device/mem_info_vram_total; do
      [[ -r "$f" ]] || continue
      v=$(( $(cat "$f") / 1024 / 1024 / 1024 ))
      if (( v > best )); then best=$v; fi
    done
    if (( best >= 4 )); then GPU_KIND="vulkan"; GPU_GB=$best; fi
  fi
  if [[ "$GPU_KIND" == "cuda" ]]; then KCPP_ASSET="koboldcpp-linux-x64"; else KCPP_ASSET="koboldcpp-linux-x64-nocuda"; fi
else
  die "Unsupported system: $OS. On Windows, double-click install.bat instead."
fi

info "System RAM: ${RAM_GB} GB"
case "$GPU_KIND" in
  cuda)   info "NVIDIA GPU: ${GPU_GB} GB VRAM (CUDA)" ;;
  vulkan) info "GPU: ${GPU_GB} GB VRAM (Vulkan)" ;;
  metal)  info "Apple Silicon GPU: ~${GPU_GB} GB usable (Metal)" ;;
  cpu)    info "No usable GPU found - the AI will run on your CPU (slower)." ;;
esac

# ---------------------------------------------------------------- model choice
# Picks the strongest role-play model that fits comfortably in GPU memory.
if [[ -z "$TIER" ]]; then
  if   [[ "$GPU_KIND" == "cpu" ]]; then TIER="small"
  elif (( GPU_GB >= 46 )); then TIER="xl"
  elif (( GPU_GB >= 15 )); then TIER="large"
  elif (( GPU_GB >= 7 ));  then TIER="medium"
  else TIER="small"
  fi
fi

case "$TIER" in
  small)
    MODEL_NAME="Stheno 3.2 (Llama 3 8B)"
    MODEL_REPO="bartowski/L3-8B-Stheno-v3.2-GGUF"
    MODEL_BASE="L3-8B-Stheno-v3.2"
    TEMPLATE="Llama 3 Instruct"
    DEFAULT_QUANT="Q4_K_M"; if (( GPU_GB >= 6 )); then DEFAULT_QUANT="Q6_K"; fi
    CONTEXT=8192 ;;
  medium)
    MODEL_NAME="Mag-Mell R1 (Mistral Nemo 12B)"
    MODEL_REPO="bartowski/MN-12B-Mag-Mell-R1-GGUF"
    MODEL_BASE="MN-12B-Mag-Mell-R1"
    TEMPLATE="ChatML"
    DEFAULT_QUANT="Q4_K_M"; CONTEXT=12288
    if (( GPU_GB >= 11 )); then DEFAULT_QUANT="Q5_K_M"; CONTEXT=16384; fi ;;
  large)
    MODEL_NAME="Dan's PersonalityEngine 1.3 (Mistral Small 24B)"
    MODEL_REPO="bartowski/PocketDoc_Dans-PersonalityEngine-V1.3.0-24b-GGUF"
    MODEL_BASE="PocketDoc_Dans-PersonalityEngine-V1.3.0-24b"
    TEMPLATE="ChatML"
    DEFAULT_QUANT="IQ4_XS"; if (( GPU_GB >= 22 )); then DEFAULT_QUANT="Q5_K_M"; fi
    CONTEXT=16384 ;;
  xl)
    MODEL_NAME="Euryale 2.3 (Llama 3.3 70B)"
    MODEL_REPO="bartowski/L3.3-70B-Euryale-v2.3-GGUF"
    MODEL_BASE="L3.3-70B-Euryale-v2.3"
    TEMPLATE="Llama 3 Instruct"
    DEFAULT_QUANT="Q4_K_M"
    CONTEXT=16384 ;;
  *) die "Unknown tier '$TIER' (use small, medium, large or xl)" ;;
esac
QUANT="${QUANT:-$DEFAULT_QUANT}"

# ---------------------------------------------------------------- KoboldCpp
say "Installing KoboldCpp (AI engine)"
mkdir -p bin models logs
KCPP_BIN="bin/koboldcpp"
if [[ -x "$KCPP_BIN" && "$(cat bin/.asset 2>/dev/null)" == "$KCPP_ASSET" ]]; then
  info "Already installed - skipping (delete the bin folder to force an update)."
else
  download "https://github.com/LostRuins/koboldcpp/releases/latest/download/$KCPP_ASSET" "$KCPP_BIN"
  chmod +x "$KCPP_BIN"
  echo "$KCPP_ASSET" > bin/.asset
fi

# ---------------------------------------------------------------- model
if [[ -n "$MODEL_URL" ]]; then
  MODEL_FILE="$(basename "${MODEL_URL%%\?*}")"
  MODEL_NAME="$MODEL_FILE"
  TEMPLATE=""   # unknown model: let SillyTavern detect the template
else
  # Ask Hugging Face for the exact file name, so a renamed upload doesn't break the install.
  MODEL_FILE="$(curl -fsSL "https://huggingface.co/api/models/$MODEL_REPO" 2>/dev/null \
    | grep -o "\"rfilename\":\"[^\"/]*-${QUANT}\.gguf\"" | head -n1 | cut -d'"' -f4 || true)"
  MODEL_FILE="${MODEL_FILE:-$MODEL_BASE-$QUANT.gguf}"
  MODEL_URL="https://huggingface.co/$MODEL_REPO/resolve/main/$MODEL_FILE"
fi

say "Downloading model: $MODEL_NAME [$QUANT]"
info "$MODEL_URL"
if [[ -f "models/$MODEL_FILE" ]]; then
  info "Already downloaded - skipping."
else
  info "This is a large file (several GB). If it gets interrupted, just run the installer again."
  download "$MODEL_URL" "models/$MODEL_FILE"
fi

# ---------------------------------------------------------------- SillyTavern
if (( INSTALL_ST )); then
  say "Installing Node.js (portable, used by SillyTavern)"
  if [[ -x node/bin/node ]]; then
    info "Already installed - skipping."
  else
    NODE_DIST="https://nodejs.org/dist/latest-v22.x"
    NODE_TGZ="$(curl -fsSL "$NODE_DIST/SHASUMS256.txt" | grep -o "node-v[0-9.]*-$NODE_PLATFORM\.tar\.gz" | head -n1 || true)"
    [[ -n "$NODE_TGZ" ]] || die "Could not find a Node.js download for $NODE_PLATFORM."
    download "$NODE_DIST/$NODE_TGZ" "node.tar.gz"
    rm -rf node && mkdir node
    tar -xzf node.tar.gz -C node --strip-components=1
    rm -f node.tar.gz
  fi
  export PATH="$KIT_DIR/node/bin:$PATH"

  say "Installing SillyTavern (role-play chat app)"
  if [[ -f SillyTavern/server.js ]]; then
    info "Already installed - keeping your existing chats and characters."
  else
    download "https://github.com/SillyTavern/SillyTavern/archive/refs/heads/release.tar.gz" "sillytavern.tar.gz"
    rm -rf SillyTavern && mkdir SillyTavern
    tar -xzf sillytavern.tar.gz -C SillyTavern --strip-components=1
    rm -f sillytavern.tar.gz
  fi
  ( cd SillyTavern && npm install --no-audit --no-fund --loglevel=error --omit=dev )

  say "Connecting SillyTavern to KoboldCpp and adding starter characters"
  node tools/configure-sillytavern.cjs "$KIT_DIR/SillyTavern" "http://127.0.0.1:5001" "$CONTEXT" "$KIT_DIR/characters" "$TEMPLATE"
fi

# ---------------------------------------------------------------- config
case "$GPU_KIND" in
  cuda)   GPU_FLAGS="--usecuda" ;;
  vulkan) GPU_FLAGS="--usevulkan" ;;
  metal)  GPU_FLAGS="" ;;            # Metal is built into the Mac app and used automatically
  cpu)    GPU_FLAGS="--usecpu" ;;
esac

cat > config.env <<EOF
# Written by install.sh - edit freely, then restart with start.sh
MODEL_NAME="$MODEL_NAME"
MODEL_FILE="models/$MODEL_FILE"
CONTEXT=$CONTEXT
GPU_FLAGS="$GPU_FLAGS"
USE_SILLYTAVERN=$INSTALL_ST
EOF
chmod +x start.sh

say "All done!"
info "Model:   $MODEL_NAME [$QUANT], ${CONTEXT}-token memory"
info "Start the chatbot any time with:   bash start.sh"
echo
read -r -p "    Start it now? [Y/n] " answer || answer="n"
if [[ ! "$answer" =~ ^[Nn] ]]; then exec bash start.sh; fi
