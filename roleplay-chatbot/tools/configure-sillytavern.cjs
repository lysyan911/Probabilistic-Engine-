// Pre-configures SillyTavern so it connects to the local KoboldCpp engine on startup,
// uses role-play friendly sampler settings, and has the starter characters installed.
// Usage: node configure-sillytavern.cjs <SillyTavern dir> <KoboldCpp URL> <context size> <characters dir> [chat template]
// The chat template is the name of a SillyTavern preset, e.g. "ChatML" or "Llama 3 Instruct".
'use strict';
const fs = require('fs');
const path = require('path');

const [stDir, serverUrl, contextArg, charactersDir, templateName] = process.argv.slice(2);
const userDir = path.join(stDir, 'data', 'default-user');
const settingsPath = path.join(userDir, 'settings.json');
const defaultsPath = path.join(stDir, 'default', 'content', 'settings.json');

const settings = JSON.parse(fs.readFileSync(fs.existsSync(settingsPath) ? settingsPath : defaultsPath, 'utf8'));

// Connection: Text Completion API -> KoboldCpp, reconnect automatically on every launch.
settings.main_api = 'textgenerationwebui';
const textgen = (settings.textgenerationwebui_settings ??= {});
textgen.type = 'koboldcpp';
textgen.server_urls = { ...textgen.server_urls, koboldcpp: serverUrl };

// Samplers that work well for role-play: Min-P for coherence, DRY to stop repeated phrases.
Object.assign(textgen, {
    temp: 1.0,
    min_p: 0.05,
    top_p: 1,
    top_k: 0,
    rep_pen: 1.0,
    dry_multiplier: 0.8,
    dry_base: 1.75,
    dry_allowed_length: 2,
});

const powerUser = (settings.power_user ??= {});
powerUser.auto_connect = true;

// Use the model's own chat template. SillyTavern can only auto-detect some templates from
// the model, so the installer names the right one and this copies SillyTavern's preset for it.
function loadPreset(kind) {
    const file = path.join(stDir, 'default', 'content', 'presets', kind, `${templateName}.json`);
    if (!templateName || !fs.existsSync(file)) return null;
    const preset = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete preset.name;
    return { ...preset, preset: templateName };
}
const instructPreset = loadPreset('instruct');
const contextPreset = loadPreset('context');
if (instructPreset) powerUser.instruct = instructPreset;
if (contextPreset) powerUser.context = contextPreset;
(powerUser.instruct ??= {}).enabled = true;
// Still follow the model when it is switched later and its template is recognized.
powerUser.instruct_derived = true;
powerUser.context_derived = true;
powerUser.context_size_derived = true;

settings.max_context = Number(contextArg) || 8192;
powerUser.max_context_unlocked = settings.max_context > 8192;
settings.amount_gen = 350;

fs.mkdirSync(userDir, { recursive: true });
fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 4));
console.log(`    SillyTavern will connect to KoboldCpp at ${serverUrl}`);
if (instructPreset) console.log(`    Chat template: ${templateName}`);

// Starter characters (PNG character cards). Existing files are never overwritten.
if (charactersDir && fs.existsSync(charactersDir)) {
    const target = path.join(userDir, 'characters');
    fs.mkdirSync(target, { recursive: true });
    for (const file of fs.readdirSync(charactersDir).filter(f => f.endsWith('.png'))) {
        const dest = path.join(target, file);
        if (!fs.existsSync(dest)) {
            fs.copyFileSync(path.join(charactersDir, file), dest);
            console.log(`    Added character: ${path.parse(file).name}`);
        }
    }
}
