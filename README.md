# AI Marker

A lightweight VS Code extension to **select and export only important code ranges** for AI tools like Aider, ChatGPT, etc.

Instead of copying entire files, you can quickly mark specific sections and generate clean context files.

---

## 🚀 Features

### 🎯 Smart Range Selection
- Press `Alt + M` to mark lines
- First press → 🔵 start
- Second press → 🟣 create range
- Click inside a range → ❌ removes it
- Click same start again → ❌ cancel

---

### 🧠 Clean Context Extraction
Export only selected code into a structured format:


.aiprompt/
file1.php.txt
file2.js.txt
context.md


---

### 📤 Export Modes

- **Separate files**
  - One file per source file

- **All in one file**
  - Combined into `context.md` (perfect for AI prompts)

---

### 🧹 Reset Options

- Reset current file
- Reset entire workspace
- Automatically deletes `.aiprompt` folder

---

### 🎨 Visual Indicators

- 🔵 Blue → Start marker
- 🟣 Purple → Selected range

---

## ⚡ Usage

### Mark Code

Alt + M


### Export
Click:

⬆ Export (bottom status bar)


### Reset
Click:

🗑 Reset (bottom status bar)


---

## 📁 Output Location

All generated files are saved in:


<your-project>/.aiprompt/


---

## 🎯 Why this exists

AI tools work best with **focused context**, not entire files.

This extension helps you:
- reduce tokens
- improve AI responses
- stay fast and organized

---

## ⚙️ Requirements

No dependencies.

Works with any language supported by VS Code.

---

## ⚠️ Known Issues

- VS Code does not allow creating a custom gutter column
- Mouse-based selection is limited by VS Code API

---

## 📝 Release Notes

### 0.0.1
- Initial release
- Range selection system
- Export (separate + combined)
- Reset functionality
- Status bar controls

---

## 👤 Author

Kiran Aryal

---

## 💡 Future Ideas

- Hover preview of selected ranges
- Direct integration with AI tools (Aider, etc.)
- Persistent sessions