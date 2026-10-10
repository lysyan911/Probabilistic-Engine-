# Local AI Role-Play Chatbot

A private, offline-capable role-play chatbot that runs entirely on your own computer, using
open-weight models fine-tuned for role-play and storytelling. One installer sets up everything:

| Part | What it does |
|---|---|
| [KoboldCpp](https://github.com/LostRuins/koboldcpp) | The AI engine. Runs the model on your GPU (NVIDIA, AMD, Intel Arc, Apple Silicon) or CPU. |
| A role-play model | Picked automatically to fit your hardware (see the table below). |
| [SillyTavern](https://github.com/SillyTavern/SillyTavern) | The best role-play chat app: character cards, personas, lorebooks, group chats, message swipes. |
| 2 starter characters | **Wren**, a cozy-mystery bookshop keeper, and **The Storyteller**, a game master for adventures in any genre. |

The installer also connects SillyTavern to KoboldCpp, selects the right chat template for the
model and sets role-play friendly sampler settings, so you can start chatting right away.

Everything is installed inside this folder. It needs no admin rights and changes nothing else on
your system. Your chats never leave your computer, and once installed it works without internet.

## 1. Get the kit

Download **[this ZIP](https://github.com/lysyan911/Probabilistic-Engine-/archive/refs/heads/ccr-07b4fe9a-78nbds.zip)**,
extract it, and open the `roleplay-chatbot` folder inside it. Put it on a drive with plenty of free space
(5-45 GB depending on the model).

## 2. Install

**Windows 10/11:** double-click **`install.bat`**.
If Windows shows *"Windows protected your PC"*, click **More info**, then **Run anyway**.

**macOS (Apple Silicon M1 or newer) or Linux:** open a terminal in the `roleplay-chatbot` folder and run:

```bash
bash install.sh
```

The installer checks your hardware, downloads everything (the model is the big part, so it can
take a while), and offers to start the chatbot when it's done. If a download is interrupted, just
run the installer again: it resumes where it stopped and skips what's already done.

## 3. Chat

Start it any time with **`start.bat`** (Windows) or **`bash start.sh`** (macOS/Linux).
SillyTavern opens in your browser at <http://127.0.0.1:8000>.

1. The first time, SillyTavern asks for your **persona name** (what characters call you). Type it and click **Save**.
2. Click the **character list icon** (the ID-card icon at the top right) and pick **Wren** or **The Storyteller**.
3. Type and press Enter. Click the **arrow on the right of the AI's reply** ("swipe") to get a different response.

To stop, close the terminal window (or press `Ctrl+C` in it).

## Which model will I get?

The installer reads your GPU memory (VRAM; on Apple Silicon, about 70% of your RAM) and picks the
strongest model that fits:

| Tier | GPU memory | Model | Download |
|---|---|---|---|
| `small` | under 7 GB, or no GPU | [Stheno 3.2](https://huggingface.co/Sao10K/L3-8B-Stheno-v3.2) (Llama 3 8B). Fast, lively, a long-time community favorite. | 5-7 GB |
| `medium` | 7-14 GB | [Mag-Mell R1](https://huggingface.co/inflatebot/MN-12B-Mag-Mell-R1) (Mistral Nemo 12B). One of the most recommended role-play models, with creative prose and strong character voice. | 7.5-9 GB |
| `large` | 15-45 GB | [Dan's PersonalityEngine 1.3](https://huggingface.co/PocketDoc/Dans-PersonalityEngine-V1.3.0-24b) (Mistral Small 24B). Smarter, follows complex characters and scenarios well. | 13-17 GB |
| `xl` | 46 GB or more | [Euryale 2.3](https://huggingface.co/Sao10K/L3.3-70B-Euryale-v2.3) (Llama 3.3 70B). Top-tier depth and consistency, needs serious hardware. | 43 GB |

The installer uses [bartowski's GGUF quantizations](https://huggingface.co/bartowski) of these models.
Without a GPU, the AI runs on your CPU: it works, but replies take noticeably longer.

### Choosing a different model

Re-run the installer with options (on Windows, run them from a terminal in this folder, e.g. `.\install.bat -Tier large`):

| macOS / Linux | Windows | Effect |
|---|---|---|
| `--tier small\|medium\|large\|xl` | `-Tier ...` | Pick a model tier yourself |
| `--quant Q6_K` | `-Quant Q6_K` | Pick a quality level: `IQ4_XS` < `Q4_K_M` < `Q5_K_M` < `Q6_K` < `Q8_0` (higher is better but bigger) |
| `--model-url URL` | `-ModelUrl URL` | Use any GGUF model from Hugging Face (use the file's *download* link) |
| `--no-sillytavern` | `-NoSillyTavern` | Skip SillyTavern and use KoboldCpp's simpler built-in chat page |

Your chats and characters are kept when you re-run the installer. Older model files stay in
`models/`; delete the ones you no longer use to free space.

The current setup is stored in **`config.env`**. To switch between models you've already downloaded,
change `MODEL_FILE` there. If you use a model with a different chat format, also pick the
matching template in SillyTavern (the **A** icon > *Instruct Template*).

## Getting better role-play

- **More characters:** download character cards (PNG or JSON) from community sites and import them
  with the import button in the character list. You can also create your own there.
- **Your persona:** set a description for yourself under the smiley-face icon so characters know who you are.
- **Lorebooks / World Info** (globe icon): add facts about your world that get remembered when they come up.
- **Response length:** set under the sliders icon (*Response (tokens)*). It's preset to 350.
- **If replies get repetitive or weird:** swipe for a new reply, edit the AI's message (pencil icon) to steer
  it, or start a new chat. Small models drift more in very long chats.

## Troubleshooting

| Problem | Fix |
|---|---|
| "KoboldCpp stopped unexpectedly" | Read `logs/koboldcpp.log`. Usually the model doesn't fit: re-install with a smaller `--tier` or `--quant`, or lower `CONTEXT` in `config.env` (e.g. to `8192`). |
| Replies are very slow | The model is too big for your GPU and partly runs on the CPU. Try a smaller tier or quant. On NVIDIA, update your graphics driver. |
| Older NVIDIA GPU or old CPU fails to start | Download `koboldcpp-oldpc.exe` (Windows) or `koboldcpp-linux-x64-oldpc` (Linux) from the [KoboldCpp releases](https://github.com/LostRuins/koboldcpp/releases/latest) and save it over `bin/koboldcpp(.exe)`. |
| AMD / Intel GPU not used | Install the latest graphics driver (on Linux, Mesa Vulkan drivers: `sudo apt install mesa-vulkan-drivers`). |
| SillyTavern says "No connection" | Start with `start.bat` / `start.sh` (not SillyTavern's own Start file), and wait for "Model loaded." In SillyTavern's plug icon, the API should be *Text Completion*, type *KoboldCpp*, URL `http://127.0.0.1:5001`. |
| Antivirus flags `koboldcpp.exe` | It's a known false positive for this kind of packaged app. It comes straight from the official KoboldCpp GitHub releases. |
| Intel Mac | Not supported by KoboldCpp's ready-made app. |

**Uninstall:** delete this folder. Nothing was installed anywhere else.

## What's in this folder

```
install.bat / install.ps1   Windows installer
install.sh                  macOS / Linux installer
start.bat / start.ps1       Windows launcher
start.sh                    macOS / Linux launcher
characters/                 Starter character cards (+ their editable JSON)
tools/                      SillyTavern setup script, character card builder
-- created by the installer --
bin/  models/  node/  SillyTavern/  logs/  config.env
```

Each model has its own license; see the model pages linked above. These are creative-writing
fine-tunes with few content restrictions, so what they write depends on the characters and
prompts you give them.
