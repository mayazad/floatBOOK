DOCUMENTATION: AI FLOATING NOTEBOOK

# Position: User Manual & Technical Reference

**Date:** February 2026

# 1. Introduction

The **AI Floating Notebook** is a powerful, desktop-integrated study companion. It is engineered to float effectively over other applications, allowing for seamless note-taking and intelligent synthesis without breaking the user's focus or workflow.

# 2. Core AI Features (Gemini Integration)

The application utilizes an advanced AI system characterized by **Per-Session Memory**, ensuring that every note serves as an intelligent, evolving knowledge base.

## Context-Aware Intelligence

- **Contextual Chat:** The AI analyzes the content of the active note. Users can query the AI (e.g., *"Summarize these points"*) and receive answers derived specifically from their notes.
- **Persistent Memory:** Each note file maintains its own dedicated "brain." The AI retains conversation history specific to that note, even after an application restart or session switch.
- **Session Reset:** Users may execute the /reset command to wipe the AI’s memory for the current session at any time.

## Specialized AI Toolset

- **Magic Pen (Screen Analysis) 📷:** By clicking the **Camera** icon, the AI reads the screen area behind the notebook. It summarizes key takeaways directly into the notes. This tool is stateless and does not "pollute" the primary chat history.
- **AI Tutor 🎓:** Highlighting any word or phrase and clicking the **Bulb** icon prompts the AI to provide a clear definition and a practical, real-world example.
- **Passive Prediction 🔮:** The AI monitors the last few sentences typed and suggests the next logical sentence or bullet point. Press **Tab** to accept the suggestion.

# 3. Note & Session Management

- **Session Files:** Every note is saved as a distinct file. Access the **Folder** icon to open the drawer and switch between sessions or create a **New Session**.
- **Auto-Save:** The system features background auto-saving to prevent data loss.
- **Markdown Support:** Click the **Markdown (M)** button to toggle a rich formatting preview, supporting bold, italics, and lists.
- **Privacy:** Individual tools (Magic Pen, Tutor) run in a stateless mode to maintain a clean main conversation history.

# 4. Technical Commands & Shortcuts

## Global Visibility

Operating System

Keyboard Shortcut

**macOS**

Cmd + Shift + N

**Windows**

Ctrl + Shift + N

## Slash Commands

Type these at the start of any line and press **Enter**:

Command

Description

/todo

Insert checkbox: [ ]

/done

Insert checked box: [x]

/date / /time

Insert current timestamp

/hr

Insert horizontal separator

/tags

Display a summary of all hashtags used across notes

/reset

Clear AI memory for the active session

/clear

Delete all text in the current note

# 5. Organization

Users are encouraged to use **#hashtags** (e.g., #research, #exam) within their notes. The /tags command provides an automated summary of organization labels used throughout the library.