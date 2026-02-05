const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen,
  desktopCapturer,
} = require("electron");
const path = require("path");
const fs = require("fs");

let mainWindow;
let lastCollapsedPosition = null;
let lastSnapSide = "left";
let NOTES_PATH = null;

/* ---------------- WINDOW ---------------- */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 80,
    height: 80,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
}

/* ---------------- APP READY ---------------- */

app.whenReady().then(() => {
  NOTES_PATH = path.join(app.getPath("userData"), "notes.txt");

  createWindow();

  // Toggle visibility shortcut
  globalShortcut.register("CommandOrControl+Shift+N", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

/* ---------------- IPC: WINDOW ---------------- */

ipcMain.handle("set-window-position", (_, pos) => {
  mainWindow.setPosition(pos.x, pos.y);
});

ipcMain.handle("safe-snap-window", () => {
  const display = screen.getPrimaryDisplay();
  const workArea = display.workArea;

  const orbSize = 80;
  const paddingY = 10;

  const [x, y] = mainWindow.getPosition();
  const isLeft = x + orbSize / 2 < workArea.width / 2;

  const snapX = isLeft ? workArea.x : workArea.x + workArea.width - orbSize;

  const clampedY = Math.max(
    workArea.y + paddingY,
    Math.min(y, workArea.y + workArea.height - orbSize - paddingY),
  );

  mainWindow.setPosition(snapX, clampedY);
  mainWindow.setSize(orbSize, orbSize);

  // Save this position so we know where to shrink back to
  lastCollapsedPosition = { x: snapX, y: clampedY };
  lastSnapSide = isLeft ? "left" : "right";

  return lastSnapSide;
});

ipcMain.handle("expand-panel", (_, side) => {
  const display = screen.getPrimaryDisplay();
  const workArea = display.workArea;

  // FAILSAFE: If user hasn't dragged yet, capture current position
  if (!lastCollapsedPosition) {
    const [x, y] = mainWindow.getPosition();
    lastCollapsedPosition = { x, y };
  }

  const panelWidth = 360;
  const panelHeight = 480;

  let newX =
    side === "left"
      ? lastCollapsedPosition.x
      : lastCollapsedPosition.x - (panelWidth - 80);

  // Center vertically relative to the orb
  let newY = lastCollapsedPosition.y - panelHeight / 2 + 40;

  // Keep it inside the screen vertically
  newY = Math.max(
    workArea.y,
    Math.min(newY, workArea.y + workArea.height - panelHeight),
  );

  mainWindow.setPosition(Math.round(newX), Math.round(newY));
  mainWindow.setSize(panelWidth, panelHeight);
});

ipcMain.handle("collapse-panel", () => {
  if (!lastCollapsedPosition) return;

  mainWindow.setPosition(lastCollapsedPosition.x, lastCollapsedPosition.y);
  mainWindow.setSize(80, 80);
});

ipcMain.handle("update-panel-position", (_, side) => {
  const [x, y] = mainWindow.getPosition();
  const panelWidth = 360;
  const panelHeight = 480;
  // Reverse calculate where the Orb should be based on current Panel position
  // Logic from expand-panel:
  // newX = side === "left" ? orbX : orbX - (panelWidth - 80);
  // newY = orbY - panelHeight / 2 + 40;

  // So:
  // orbY = newY + panelHeight / 2 - 40;
  // orbX = side === "left" ? newX : newX + (panelWidth - 80);

  const orbY = y + panelHeight / 2 - 40;
  const orbX = side === "left" ? x : x + (panelWidth - 80);

  lastCollapsedPosition = { x: Math.round(orbX), y: Math.round(orbY) };
  return lastCollapsedPosition;
});

/* ---------------- NOTES STORAGE (MULTI-FILE) ---------------- */

// Use local project folder so user can see their notes
const NOTES_DIR = path.join(__dirname, "..", "saved_notes");

// Ensure the folder exists when app starts
if (!fs.existsSync(NOTES_DIR)) {
  fs.mkdirSync(NOTES_DIR);
}

// 1. Get list of all note files
ipcMain.handle("get-notes-list", () => {
  try {
    const files = fs.readdirSync(NOTES_DIR).filter(file => file.endsWith(".txt"));
    // Sort by newest first (using file stats)
    return files
      .map(file => {
        const stats = fs.statSync(path.join(NOTES_DIR, file));
        return { name: file, created: stats.birthtime };
      })
      .sort((a, b) => b.created - a.created)
      .map(f => f.name);
  } catch (err) {
    return [];
  }
});

// 2. Load a specific note
ipcMain.handle("load-note", (_, filename) => {
  const filePath = path.join(NOTES_DIR, filename);
  if (!fs.existsSync(filePath)) return "";
  return fs.readFileSync(filePath, "utf8");
});

// 3. Save to a specific note
ipcMain.handle("save-note", (_, filename, text) => {
  const filePath = path.join(NOTES_DIR, filename);
  fs.writeFileSync(filePath, text, "utf8");
});

// 4. Create a new session (filename based on date)
ipcMain.handle("create-new-session", () => {
  const now = new Date();
  // Format: "Note_Jan-28_10-30-05.txt"
  const timestamp = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
    + "_" + now.toLocaleTimeString('en-US', { hour12: false }).replace(/:/g, '-');

  const filename = `Note_${timestamp}.txt`.replace(/\s/g, '-').replace(/\//g, '-');
  const filePath = path.join(NOTES_DIR, filename);

  fs.writeFileSync(filePath, "", "utf8");
  return filename;
});

// 5. Get all tags from all notes
ipcMain.handle("get-all-tags", () => {
  try {
    const files = fs.readdirSync(NOTES_DIR).filter(file => file.endsWith(".txt"));
    const tagMap = {};

    files.forEach(file => {
      const content = fs.readFileSync(path.join(NOTES_DIR, file), "utf8");
      // Regex for hashtags: #word (alphanumeric + underscore/hyphen)
      const matches = content.match(/#[a-zA-Z0-9_\-]+/g);
      if (matches) {
        matches.forEach(tag => {
          tagMap[tag] = (tagMap[tag] || 0) + 1;
        });
      }
    });

    // Return array of { tag, count } sorted by count
    return Object.entries(tagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  } catch (err) {
    return [];
  }
});

/* ---------------- SCREEN CAPTURE ---------------- */

ipcMain.handle("take-screenshot", async (_, shouldHide = true) => {
  console.log(`[Main] Taking screenshot. Hide: ${shouldHide}`);

  // 1. Hide window ONLY if requested
  if (shouldHide) {
    mainWindow.hide();
    await new Promise((r) => setTimeout(r, 300));
  }

  // 2. Get screen sources
  // Reverted to 1920x1080 to ensure compatibility / quality
  const inputSources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: 1920, height: 1080 },
  });

  console.log(`[Main] Sources found: ${inputSources.length}`);
  const primarySource = inputSources[0];
  const image = primarySource.thumbnail.toDataURL();

  console.log(`[Main] Screenshot taken. Data length: ${image.length}`);

  // 4. Show window again if it was hidden
  if (shouldHide) {
    mainWindow.show();
    mainWindow.focus();
  }

  return image; // Send base64 image back to renderer
});

/* ---------------- AI BRAIN (GOOGLE GEMINI) ---------------- */

/* ---------------- AI BRAIN (PROXY) ---------------- */

// Configuration
const PROXY_URL = "http://localhost:3000/api/chat";

// Note: storing 'history' locally to maintain continuity 
// since the proxy is stateless.
// Key: sessionId (filename), Value: Array<Content>
const HISTORY_DIR = path.join(NOTES_DIR, "history");

// Ensure history dir exists
if (!fs.existsSync(HISTORY_DIR)) {
  fs.mkdirSync(HISTORY_DIR);
}

// Helper: Load history from disk
// Returns array compatible with Gemini API: [{ role, parts: [{ text }] }]
function loadHistory(sessionId) {
  const historyPath = path.join(HISTORY_DIR, `${sessionId}.json`);
  if (fs.existsSync(historyPath)) {
    try {
      const data = fs.readFileSync(historyPath, "utf8");
      return JSON.parse(data);
    } catch (e) {
      console.error("Failed to load history for", sessionId, e);
    }
  }
  return [];
}

// Helper: Save history to disk
function saveHistory(sessionId, history) {
  const historyPath = path.join(HISTORY_DIR, `${sessionId}.json`);
  try {
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");
  } catch (e) {
    console.error("Failed to save history for", sessionId, e);
  }
}

ipcMain.handle('ask-ai', async (_, userText, screenshotBase64, mode = 'chat', sessionId = 'default') => {
  try {
    console.log(`[Ask AI] via Proxy | Mode: ${mode}, Session: ${sessionId}, Input Length: ${userText.length}`);

    // 1. Prepare Payload
    const payload = {
      message: userText,
      mode: mode,
      sessionId: sessionId
    };

    let history = [];

    if (mode === 'chat') {
      history = loadHistory(sessionId);
      payload.history = history;
    }

    if (screenshotBase64) {
      // Remove header if present
      const base64Data = screenshotBase64.replace(/^data:image\/\w+;base64,/, "");
      payload.image = base64Data;
    }

    // 2. Send to Proxy
    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Proxy Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const aiText = data.text;

    // 3. Update Local History (if chat mode)
    if (mode === 'chat') {
      console.log(`[Ask AI] Saving history for session: ${sessionId}. Current entries: ${history.length}`);
      // Append the turn manually since the proxy is stateless
      history.push({
        role: "user",
        parts: [{ text: userText }]
      });
      history.push({
        role: "model",
        parts: [{ text: aiText }]
      });

      saveHistory(sessionId, history);
    } else {
      console.log(`[Ask AI] Not saving history (mode=${mode})`);
    }

    return aiText;

  } catch (error) {
    console.error("Ask AI Error:", error);
    return "Error: " + error.message;
  }
});

ipcMain.handle('clear-chat', async (_, sessionId = 'default') => {
  // Clear disk file
  const historyPath = path.join(HISTORY_DIR, `${sessionId}.json`);
  if (fs.existsSync(historyPath)) {
    fs.unlinkSync(historyPath);
  }

  return "Chat memory cleared for this session.";
});