<div align="center">

<img src="src/renderer/icon.png" alt="FloatBook" width="80" height="80" />

# FloatBook

**A floating AI-powered notebook that lives on your screen.**

Take notes, explain concepts, capture your screen, and chat with AI — all without leaving your workflow.

[![Electron](https://img.shields.io/badge/Electron-40-47848F?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Groq](https://img.shields.io/badge/Powered%20by-Groq-F55036?style=flat-square)](https://groq.com/)
[![License](https://img.shields.io/badge/license-ISC-blue?style=flat-square)](LICENSE)
[![macOS](https://img.shields.io/badge/macOS-Apple%20Silicon-black?style=flat-square&logo=apple)](https://www.apple.com/mac/)

</div>

---

## ✨ What is FloatBook?

FloatBook is a **floating, always-on-top notebook** for macOS. It collapses into a small orb on the edge of your screen and expands into a full panel when you need it. It's powered by Groq's ultra-fast AI to help you study, take notes, and understand anything on your screen.

---

## 🎬 Features

| Feature | Description |
|---------|-------------|
| 🔮 **Floating Orb** | Sits on the edge of your screen, always accessible, never in the way |
| 📝 **Smart Notes** | Multi-session note-taking with auto-save |
| 💬 **AI Chat** | Chat with AI using your notes as context |
| 💡 **Explain Selection** | Highlight any word → get a plain-English explanation instantly |
| 📷 **Screen Capture** | Take a screenshot and get an AI summary of what's on screen |
| 🔮 **Autocomplete** | AI predicts your next sentence as you type (press Tab to accept) |
| 👁️ **Markdown Preview** | Toggle between edit and rendered Markdown view |
| 🏷️ **Tag System** | Use `#tags` in your notes to organize and filter them |
| ⌨️ **Slash Commands** | `/todo`, `/done`, `/date`, `/time`, `/hr`, `/reset`, `/clear`, `/tags` |
| 🧠 **Persistent Memory** | AI remembers your conversation per session |

---

## 🚀 Getting Started

### Prerequisites

- macOS (Apple Silicon recommended) or Windows 10+
- [Node.js](https://nodejs.org/) v20+
- A free [Groq API key](https://console.groq.com) (get yours in 30 seconds)

### Installation

```bash
# Clone the repo
git clone https://github.com/mayazad/floatBOOK.git
cd floatBOOK

# Install dependencies
npm install

# Set up your API key
cp .env.example .env
# Edit .env and paste your Groq API key(s)
```

### Running the App

```bash
npm start
```

The floating orb will appear on the right edge of your screen. Click it to open the panel.

---

## 📦 Installing the Built App (macOS)

If you downloaded the `.dmg` file directly:

1. Open the `.dmg` and drag **FloatBook** to your Applications folder
2. Try to open it — macOS may show **"FloatBook is damaged and can't be opened"**

This happens because the app isn't code-signed with an Apple Developer certificate. It's safe — just run this once in Terminal to remove the quarantine flag:

```bash
xattr -cr /Applications/FloatBook.app
```

Then open the app normally — it will work from then on.

---

## 🔑 Configuration

Create a `.env` file in the project root:

```env
# Required: at least one Groq API key
GROQ_API_KEY_1=your_first_key_here

# Optional: second key for automatic rate-limit fallback
GROQ_API_KEY_2=your_second_key_here
```

> **Get a free Groq key** at [console.groq.com](https://console.groq.com) — no credit card needed.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Tab` | Accept AI autocomplete suggestion |
| `Escape` | Dismiss autocomplete suggestion |
| `Enter` after `/command` | Execute slash command |
| `Ctrl/Cmd + Shift + N` | Toggle app visibility |

## ✏️ Slash Commands

Type these at the start of a line and press `Enter`:

| Command | Output |
|---------|--------|
| `/todo` | `☐ ` — a checkbox |
| `/done` | `☑ ` — a checked box |
| `/date` | Today's date |
| `/time` | Current time |
| `/hr` | Horizontal divider `────────────` |
| `/reset` | Clears AI memory for this session |
| `/clear` | Clears the entire note |
| `/tags` | Lists all `#tags` used across all notes |

---

## 🏗️ Project Structure

```
floatbook/
├── src/
│   ├── main.js           # Electron main process
│   ├── preload.js        # Context bridge (IPC)
│   ├── ai_service.js     # Groq AI integration (key rotation)
│   └── renderer/
│       ├── index.html    # App UI
│       ├── renderer.js   # UI logic, AI triggers, autocomplete
│       └── style.css     # Glassmorphism UI styles
├── libs/
│   └── markdown-it.min.js
├── saved_notes/          # Your notes (auto-created)
│   └── history/          # Per-session AI chat history
├── .env                  # API keys (not committed)
├── .env.example          # Template
└── package.json
```

---

## 🤖 AI Models Used

FloatBook uses [Groq](https://groq.com/) for blazing-fast inference:

| Task | Model |
|------|-------|
| Chat, explain, summarize | `openai/gpt-oss-120b` |
| Screen capture analysis | `meta-llama/llama-4-scout-17b-16e-instruct` (vision) |

Both keys rotate automatically — if Key 1 hits the rate limit, Key 2 kicks in seamlessly.

---

## 🛠️ Built With

- [Electron](https://www.electronjs.org/) — cross-platform desktop shell
- [Groq SDK](https://groq.com/) — ultra-fast LLM inference
- [markdown-it](https://github.com/markdown-it/markdown-it) — Markdown rendering
- [dotenv](https://github.com/motdotla/dotenv) — environment config

---

## 🗺️ Roadmap

- [ ] Windows & Linux support
- [ ] Voice input (speech-to-text)
- [ ] Export notes as PDF / Markdown file
- [ ] Custom AI system prompt per note
- [ ] Pinned notes / favorites
- [ ] Search across all sessions

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

1. Fork the repo
2. Create your branch (`git checkout -b feature/cool-thing`)
3. Commit your changes (`git commit -m 'Add cool thing'`)
4. Push and open a PR

---

## 📄 License

ISC © FloatBook Contributors

---

<div align="center">
  <sub>Built with ☕ and too many late nights</sub>
</div>
