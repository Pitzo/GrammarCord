# GrammarCord

> Autocorrect, but it actually works. A [Vencord](https://vencord.dev) plugin that fixes your grammar with AI before you embarrass yourself.

Highlight text anywhere in Discord, right-click, hit **Grammar Check**, and the AI-corrected version replaces it instantly. Powered by [Groq](https://groq.com) (fast, free tier available).

## Features

- **In the chat input** — right-click selected text → "Grammar Check" → the selection is replaced in place with a corrected version. Plays nicely with undo/redo.
- **In sent messages** — right-click highlighted text → "Grammar Check (copy)" → the corrected version is copied to your clipboard.
- **Configurable model** — pick between Llama 3.1 8B (fastest), Llama 3.3 70B (best quality), and GPT-OSS variants.
- **Tone-preserving prompt** — by default the AI is instructed to keep your voice, casing, markdown, mentions, and emoji intact, fix only what's broken, and never add commentary or quotes.
- **Native fetch** — the API call runs in Electron's main process, so no CORS headaches and your key never appears in the renderer's network panel.

## Requirements

- A working [Vencord dev install](https://docs.vencord.dev/installing/) (Discord Desktop or Vesktop).
- A free Groq API key — [console.groq.com/keys](https://console.groq.com/keys).

## Install

GrammarCord is a Vencord **userplugin**, so you install it by dropping its folder into your Vencord source tree and rebuilding.

```bash
# 1. Get a dev build of Vencord set up (only needed once)
#    https://docs.vencord.dev/installing/

# 2. From inside your Vencord folder:
mkdir -p src/userplugins
git clone https://github.com/Pitzo/GrammarCord src/userplugins/grammarCheck

# 3. Rebuild Vencord
pnpm build

# 4. Inject (only needed once, or after Discord updates)
pnpm inject
```

> **Note:** the folder name must be `grammarCheck` (camelCase). If you cloned it as `GrammarCord`, rename or symlink it.

Then fully quit and restart Discord. Open `User Settings → Vencord → Plugins`, find **GrammarCheck**, toggle it on, and paste your Groq API key into the plugin's settings.

### Updating

```bash
cd <your-vencord>/src/userplugins/grammarCheck
git pull
cd ../../..
pnpm build
```

Then restart Discord.

## Usage

1. **Select text** anywhere — the chat input, an existing message, a thread, a forum post, etc.
2. **Right-click** the selection.
3. Click **Grammar Check** (in the chat input) or **Grammar Check (copy)** (everywhere else).
4. A toast appears, the AI runs, and the corrected text is dropped back in place / your clipboard.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| **API Key** | _(empty)_ | Your Groq API key. Required. |
| **Model** | `llama-3.1-8b-instant` | Which Groq model to call. 8B is fast; 70B is more careful. |
| **System Prompt** | (built-in) | The instruction sent to the model. Edit to change the AI's behavior (e.g. force British English, never use em-dashes, etc.). |
| **Show in messages** | `true` | Whether the "Grammar Check (copy)" entry appears on highlighted text inside sent messages. |

## How it works

- Listens to Discord's `textarea-context` and `message` context menus via Vencord's Context Menu API.
- Reads the highlighted text from `window.getSelection()`.
- Forwards `{ apiKey, model, text, systemPrompt }` over IPC to a native handler that calls Groq's OpenAI-compatible Chat Completions endpoint.
- For chat input, dispatches Discord's internal `INSERT_TEXT` event with the corrected text — the same mechanism Discord's own "Cut" uses, which is why undo/redo keeps working.
- For sent messages, drops the corrected text on the clipboard (since Discord doesn't let you edit other people's messages, and editing your own would require a different flow).

## Privacy

- Your selected text is sent to Groq's API and nowhere else.
- Your API key is stored locally by Vencord in its plugin settings on your machine. It's only used to authorize requests to `api.groq.com`. It is **not** included in any bundle, log, or telemetry.
- This plugin makes no analytics or telemetry calls of its own.

## Roadmap / ideas

- [ ] Optional in-place edit for your own already-sent messages (auto-trigger Discord's edit flow, run grammar check, save).
- [ ] Pluggable provider (OpenAI / Anthropic / OpenRouter / local Ollama) selectable from settings.
- [ ] Diff preview before applying instead of instant replace.
- [ ] Hotkey to grammar-check the entire current draft.

PRs welcome.

## License

[GPL-3.0-or-later](./LICENSE) — same as Vencord, because this plugin runs inside it.

## Disclaimer

Not affiliated with Discord or Vencord. Using client mods is technically against Discord's ToS. Be reasonable, don't be the person who gets banned showing this off in support DMs.
