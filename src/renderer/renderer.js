const orb = document.getElementById("orb");
const panel = document.getElementById("panel");
const closeBtn = document.getElementById("close-panel");
const notes = document.getElementById("notes");
const magicPen = document.getElementById('magic-pen');
const tutorBtn = document.getElementById('tutor-btn');

// Globals
let isDragging = false;
let grabOffsetX = 0;
let grabOffsetY = 0;
let isPanelOpen = false;
let didDrag = false;
let snapSide = "left";
let saveTimer; // Defined here for the save logic below

// ---- DRAGGING ----
function startDrag(e, element) {
  isDragging = true;
  didDrag = false;
  const rect = element.getBoundingClientRect();
  grabOffsetX = e.clientX - rect.left;
  grabOffsetY = e.clientY - rect.top;
}

orb.addEventListener("mousedown", (e) => {
  if (isPanelOpen) return;
  startDrag(e, orb);
});

// New: Drag from Panel Header
const panelHeader = document.getElementById("panel-header");
panelHeader.addEventListener("mousedown", (e) => {
  // Prevent dragging if clicking buttons
  if (e.target.tagName === 'BUTTON') return;
  startDrag(e, panel); // Drag relative to panel's position?
  // Actually, for Electron frameless, we just need the offset relative to the click target 
  // to maintain position under cursor. 
  // If we drag the 'panel', we might need to adjust.
  // The 'setWindowPosition' moves the whole window.
  // Let's stick to the same logic:
  // We want to calculate where the top-left of the WINDOW should be.
  // e.screenX/Y is global mouse pos. 
  // grabOffsetX/Y is mouse pos relative to top-left of content.
});

window.addEventListener("mousemove", (e) => {
  if (!isDragging) return; // Removed '|| isPanelOpen' to allow dragging panel
  didDrag = true;
  window.windowAPI.setWindowPosition({
    x: Math.round(e.screenX - grabOffsetX),
    y: Math.round(e.screenY - grabOffsetY),
  });
});

window.addEventListener("mouseup", async () => {
  if (!isDragging) return;
  isDragging = false;
  // If panel is open, update the stored "collapsed" position to reflect the new location
  if (isPanelOpen) {
    await window.windowAPI.updatePanelPosition(snapSide || 'left');
  } else {
    // If orb, snap it
    snapSide = await window.windowAPI.safeSnapWindow();
  }
});

// ---- PANEL TOGGLE ----
orb.addEventListener("click", () => {
  if (didDrag) return;
  openPanel();
});

closeBtn.addEventListener("click", closePanel);

function openPanel() {
  console.log("Opening Panel. Current Filename:", currentFilename);
  isPanelOpen = true;
  orb.classList.add("hidden");
  panel.classList.remove("hidden");

  const header = document.getElementById("panel-header");
  header.classList.remove("right");
  if (snapSide === "right") {
    header.classList.add("right");
    panel.dataset.side = "right";
  } else {
    panel.dataset.side = "left";
  }
  window.windowAPI.expandPanel(snapSide);
}

function closePanel() {
  isPanelOpen = false;
  panel.classList.add("hidden");
  orb.classList.remove("hidden");
  window.windowAPI.collapsePanel(snapSide);
}



async function handleSlashCommands(e) {
  const value = notes.value;
  const cursor = notes.selectionStart;
  const before = value.slice(0, cursor);
  const after = value.slice(cursor);
  const lines = before.split("\n");
  const currentLine = lines[lines.length - 1];
  let replacement = null;

  switch (currentLine.trim()) {
    case "/todo": replacement = "☐ "; break;
    case "/done": replacement = "☑ "; break;
    case "/date": replacement = new Date().toLocaleDateString(); break;
    case "/time": replacement = new Date().toLocaleTimeString(); break;
    case "/hr": replacement = "────────────"; break;
    case "/reset":
      if (currentFilename) {
        await window.windowAPI.clearChat(currentFilename);
        replacement = "🧠 *AI Memory Cleared for this session*";
      } else {
        replacement = "❌ *Save the file first*";
      }
      break;
    case "/tags":
      const tags = await window.windowAPI.getAllTags();
      const tagStr = tags.map(t => `#${t.tag}(${t.count})`).join(" ");
      replacement = `🏷️ Tags: ${tagStr || "None found"}`;
      break;
    case "/clear":
      e.preventDefault();
      notes.value = "";
      if (currentFilename) window.windowAPI.saveNote(currentFilename, "");
      return;
  }

  if (replacement !== null) {
    e.preventDefault();
    lines[lines.length - 1] = replacement;
    const newBefore = lines.join("\n");
    notes.value = newBefore + after;
    requestAnimationFrame(() => {
      notes.selectionStart = notes.selectionEnd = newBefore.length;
    });
  }
}

// ---- MAGIC PEN (AI SCREENSHOT) ----
magicPen.addEventListener('click', async () => {
  const originalIcon = magicPen.innerText
  magicPen.innerText = '🧠'
  notes.setAttribute('placeholder', 'AI is reading your screen...')

  try {
    const imageData = await window.windowAPI.takeScreenshot(true)
    const prompt = `
      You are a study assistant. Analyze this image.
      Summarize the key takeaways in simple bullet points and small paragraphs where needed.
      CRITICAL FORMATTING RULES:
      1. Do NOT use LaTeX or math symbols (like $ \equiv $).
      2. Use plain text only.
      3. Do NOT use headers (like ###). Just start with the bullet points.
    `
    const aiResponse = await window.windowAPI.askAi(prompt, imageData, 'single', currentFilename)
    const currentText = notes.value
    const separator = currentText ? '\n\n---\n' : ''

    notes.value = currentText + separator + "-> Summarize:\n" + aiResponse

    // Trigger save immediately after AI writes
    if (currentFilename) {
      window.windowAPI.saveNote(currentFilename, notes.value);
    }

  } catch (err) {
    console.error(err)
    alert('AI Failed: ' + err.message)
  } finally {
    magicPen.innerText = originalIcon
    notes.setAttribute('placeholder', 'Start typing your notes...')
  }
})

// ---- AI TUTOR ----
tutorBtn.addEventListener('click', async () => {
  const start = notes.selectionStart
  const end = notes.selectionEnd
  const selectedText = notes.value.substring(start, end)

  if (!selectedText || selectedText.trim() === '') {
    alert('Please highlight a word first!')
    return
  }

  const originalIcon = tutorBtn.innerText
  tutorBtn.innerText = '🤔'

  try {
    const prompt = `Define "${selectedText}" clearly and simply. 
    Then give one brief real-world example. 
    IMPORTANT: Do not use markdown, bold (**), or italics. Use plain text only.`

    let aiResponse = await window.windowAPI.askAi(prompt, null, 'single', currentFilename)
    aiResponse = aiResponse.replace(/\*\*/g, '').replace(/__/g, '')

    const marker = ` (*)`
    const explanationBlock = `\n\n──────────────────────────────────────\n💡 EXP: ${selectedText}\n\n${aiResponse.trim()}\n──────────────────────────────────────\n`

    const currentVal = notes.value
    const before = currentVal.slice(0, end)
    const after = currentVal.slice(end)

    notes.value = before + marker + after + explanationBlock
    notes.scrollTop = notes.scrollHeight

    if (currentFilename) {
      window.windowAPI.saveNote(currentFilename, notes.value);
    }

  } catch (err) {
    console.error(err)
    alert('Tutor Error: ' + err.message)
  } finally {
    tutorBtn.innerText = originalIcon
  }

})

// ---- CHAT (General AI) ----
const chatBtn = document.getElementById('chat-btn');

chatBtn.addEventListener('click', async () => {
  const start = notes.selectionStart;
  const end = notes.selectionEnd;
  let selectedText = notes.value.substring(start, end);

  // If no selection, grab the current paragraph/line
  if (!selectedText || selectedText.trim() === '') {
    const value = notes.value;
    // Find limits of current line
    const before = value.substring(0, start).lastIndexOf('\n') + 1;
    let after = value.indexOf('\n', start);
    if (after === -1) after = value.length;
    selectedText = value.substring(before, after);
  }

  if (!selectedText || selectedText.trim() === '') {
    alert('Type something or select text to ask the AI!');
    return;
  }

  const originalIcon = chatBtn.innerText;
  chatBtn.innerText = '💭';

  try {
    // Inject the full note content as context for the AI
    const fullNoteContext = `
<context>
${notes.value}
</context>

<question>
${selectedText}
</question>
`;

    // Send context + question to history-enabled chat
    const aiResponse = await window.windowAPI.askAi(fullNoteContext, null, 'chat', currentFilename);

    // Append response
    const currentText = notes.value;
    const separator = '\n\n🤖 AI:\n';

    // Insert at end
    notes.value = currentText + separator + aiResponse + '\n\n---\n';
    notes.scrollTop = notes.scrollHeight;

    if (currentFilename) {
      window.windowAPI.saveNote(currentFilename, notes.value);
    }

  } catch (err) {
    alert('Chat Error: ' + err.message);
  } finally {
    chatBtn.innerText = originalIcon;
  }
});

// ---- PASSIVE AUTOCOMPLETE (Phase 4) ----
const suggestionBox = document.getElementById('suggestion-box');
const suggestionText = document.getElementById('suggestion-text');
let predictionTimer;
let currentPrediction = '';

function hideSuggestion() {
  suggestionBox.classList.add('hidden');
  currentPrediction = '';
}

function showSuggestion(text) {
  if (!text) return;
  suggestionText.innerText = text;
  suggestionBox.classList.remove('hidden');
  currentPrediction = text;
}

// Low-Priority Passive Prediction
async function triggerPassivePrediction() {
  if (notes.value.trim().length < 20 || isMarkdownMode) return;

  try {
    const cursor = notes.selectionStart;
    const textBefore = notes.value.slice(0, cursor);
    const textAfter = notes.value.slice(cursor);

    // Use last 10 lines for richer context, and peek at what comes after cursor
    const lastLines = textBefore.split('\n').slice(-10).join('\n');
    const nextLines = textAfter.split('\n').slice(0, 3).join('\n');

    const prompt = `You are a smart note-taking autocomplete assistant.

NOTES WRITTEN SO FAR (ending at cursor):
"""
${lastLines}
"""
${nextLines ? `CONTENT AFTER CURSOR:\n"""\n${nextLines}\n"""` : ''}

TASK: Predict ONLY the next few words or one short sentence that naturally continues what the user is currently typing. 
RULES:
- Output the continuation text only — no explanation, no prefix, no quotes.
- Match the writing style and topic of the notes.
- If the user is mid-sentence, complete that sentence only.
- If at the start of a new line, suggest the next bullet point or idea.
- Keep it short: 5–15 words maximum.
- Do NOT repeat what's already written.`;

    const prediction = await window.windowAPI.askAi(prompt, null, 'single', currentFilename);
    if (prediction && prediction.trim()) showSuggestion(prediction.trim());

  } catch (err) {
    console.error('Passive Prediction Fail:', err);
  }
}

// Unified Input Listener (Save + Predict)
// Unified Input Listener (Save + Predict)
notes.addEventListener("input", () => {
  hideSuggestion();
  clearTimeout(predictionTimer);
  predictionTimer = setTimeout(triggerPassivePrediction, 2500); // 2.5s pause

  // Save Logic
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    // Robustness: If no filename, create one now!
    if (!currentFilename) {
      console.warn("Auto-save: No active session. Creating one now...");
      try {
        currentFilename = await window.windowAPI.createSession();
        console.log("Created session:", currentFilename);
        if (!document.querySelector('.file-item.active')) {
          // Refresh list to show new file
          // We can't easily access refreshFileList here without moving it up, 
          // but at least the file exists.
        }
      } catch (e) {
        console.error("Failed to create session on auto-save", e);
        return;
      }
    }

    if (currentFilename) {
      console.log("Auto-saving to:", currentFilename);
      window.windowAPI.saveNote(currentFilename, notes.value);
    }
  }, 300);
});

// Key Listener (Tab to Accept + Slash Commands)
notes.addEventListener('keydown', (e) => {
  // Accept Suggestion via Tab
  if (!suggestionBox.classList.contains('hidden') && e.key === 'Tab') {
    e.preventDefault();
    const cursor = notes.selectionStart;
    // Smart spacing: add space only if previous char isn't a space/newline
    const prevChar = notes.value[cursor - 1];
    const prefix = (prevChar && prevChar !== ' ' && prevChar !== '\n') ? ' ' : '';
    notes.setRangeText(prefix + currentPrediction, cursor, cursor, 'end');

    // Immediate save on tab
    if (currentFilename) window.windowAPI.saveNote(currentFilename, notes.value);

    hideSuggestion();
    return;
  }

  if (e.key === 'Escape') hideSuggestion();

  // Slash Commands
  if (e.key === "Enter") handleSlashCommands(e);
});

// ---- SESSION MANAGER & STORAGE ----
const historyBtn = document.getElementById('history-btn')
const historyDrawer = document.getElementById('history-drawer')
const newSessionBtn = document.getElementById('new-session-btn')
const fileList = document.getElementById('file-list')

let currentFilename = null;

// Toggle Drawer
historyBtn.addEventListener('click', async () => {
  const isHidden = historyDrawer.classList.contains('hidden')
  if (isHidden) {
    historyDrawer.classList.remove('hidden')
    await refreshFileList()
  } else {
    historyDrawer.classList.add('hidden')
  }
})

// Load File List & Tags
async function refreshFileList() {
  // 1. Files
  const files = await window.windowAPI.getNotesList()
  fileList.innerHTML = ''

  files.forEach(file => {
    const div = document.createElement('div')
    div.className = 'file-item'
    div.innerText = file.replace('.txt', '').replace(/_/g, ' ')
    if (file === currentFilename) div.classList.add('active')
    div.addEventListener('click', () => switchSession(file))
    fileList.appendChild(div)
  })

  // 2. Tags
  const tags = await window.windowAPI.getAllTags();
  const tagList = document.getElementById('tag-list');
  if (tagList) {
    tagList.innerHTML = '';
    tags.forEach(item => {
      const span = document.createElement('span');
      span.className = 'tag-item';
      span.innerText = `${item.tag} ${item.count > 1 ? '(' + item.count + ')' : ''}`;
      // Click tag to search/filter notes containing it
      span.addEventListener('click', () => {
        const tagText = item.tag;
        const content = notes.value;
        const idx = content.indexOf(tagText);
        if (idx !== -1) {
          notes.focus();
          notes.setSelectionRange(idx, idx + tagText.length);
          notes.scrollTop = Math.max(0, notes.scrollHeight * (idx / content.length) - 60);
        }
      });
      tagList.appendChild(span);
    });
  }
}

// Switch Session
async function switchSession(filename) {
  currentFilename = filename
  const content = await window.windowAPI.loadNote(filename)
  notes.value = content
  historyDrawer.classList.add('hidden')
}

// Create New Session
newSessionBtn.addEventListener('click', async () => {
  currentFilename = await window.windowAPI.createSession()
  notes.value = ""
  historyDrawer.classList.add('hidden')
  // alert('New Session Started: ' + currentFilename)
})

// ---- MARKDOWN TOGGLE ----
const mdBtn = document.getElementById('md-btn');
const mdPreview = document.getElementById('md-preview');
let isMarkdownMode = false;

mdBtn.addEventListener('click', () => {
  isMarkdownMode = !isMarkdownMode;

  if (isMarkdownMode) {
    // Switch to Preview
    notes.classList.add('hidden');
    mdPreview.classList.remove('hidden');
    mdBtn.classList.add('active'); // You might want to style this state
    mdBtn.style.background = 'rgba(16, 185, 129, 0.6)'; // Active state style override

    // Render Markdown
    const md = window.markdownit();
    mdPreview.innerHTML = md.render(notes.value);
  } else {
    // Switch to Edit
    mdPreview.classList.add('hidden');
    notes.classList.remove('hidden');
    mdBtn.classList.remove('active');
    mdBtn.style.background = ''; // Revert to CSS hover logic
    notes.focus();
  }
});

// Initial Load
window.addEventListener("DOMContentLoaded", async () => {
  try {
    // Sync snapSide with actual window position on launch
    snapSide = await window.windowAPI.safeSnapWindow();

    const files = await window.windowAPI.getNotesList()
    console.log("Found notes files:", files);
    if (files.length > 0) {
      await switchSession(files[0])
    } else {
      console.log("No existing notes, creating new session...");
      currentFilename = await window.windowAPI.createSession()
      console.log("Created new session:", currentFilename);
    }
  } catch (e) {
    console.error("Error during initialization:", e);
  }
});