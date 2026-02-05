# FloatBook AI

FloatBook is a modern, transparent, always-on-top AI notebook designed for seamless study assistance and note-taking. It features a unique "Floating Orb" interface that stays out of your way until you need it.

![FloatBook UI](./src/renderer/images/icon.png)

## 🚀 Features

*   **Floating Orb Interface**: Collapses into a small, unobtrusive orb when not in use.
*   **AI Tutor (Gemini Flash)**: Integrated AI that keeps track of your notes and conversation history.
*   **Contextual Awareness**: The AI understands the context of the notes you are typing.
*   **Markdown Support**: Write and preview notes in Markdown.
*   **Screen Capture**: Built-in tool to capture screen context for the AI.
*   **Secure Architecture**: Uses a separate "Brain" (Proxy Server) to handle API keys securely.

## 🏗️ Architecture

This project uses a dual-process architecture to ensure security and performance:

1.  **The Brain (Proxy Server)**: 
    *   Located in `/proxy`.
    *   Runs an Express server.
    *   Handles all communication with the Google Gemini API.
    *   Stores the API Key.
2.  **The Body (Electron App)**:
    *   Located in `/src`.
    *   The visual window you interact with.
    *   Sends user queries to the Brain via HTTP.

## 🛠️ Installation

### Prerequisites
*   Node.js installed on your machine.
*   A Google Gemini API Key.

### Setup
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/mayazad/floatBOOK.git
    cd floatbook
    ```

2.  **Install App Dependencies**:
    ```bash
    npm install
    ```

3.  **Install Proxy Dependencies**:
    ```bash
    cd proxy
    npm install
    ```

4.  **Configure API Key**:
    *   The `.env` file in `proxy/` should contain your key: `GEMINI_API_KEY=your_key_here`.
    *   *(Note: This repo includes the config, so it should work out of the box if you are the owner).*

## 🏃‍♂️ Usage

To run the application, you need to start **both** the Brain and the Body.

**Terminal 1 (Start the Brain):**
```bash
cd proxy
npm start
```

**Terminal 2 (Start the Body):**
```bash
npm start
```

## 📝 License

Create by Md Adnan Hossain Mayaz
Founder at Beyond Limiter
