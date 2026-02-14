# BUGZER Quick Reference

## 🚀 Quick Start (3 Steps)

### 1. Package Extension
```bash
npm install -g @vscode/vsce
vsce package
```

### 2. Install in VS Code
- `Ctrl+Shift+P` → `Extensions: Install from VSIX...`
- Select `bugzer-1.0.0.vsix`

### 3. Use in Any Project
- Open any project folder
- Open a `.js`, `.ts`, `.py`, or `.rs` file
- Check status bar for quality score! 🎯

## ⌨️ Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Command Palette | `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac) |
| Problems Panel | `Ctrl+Shift+M` |
| Settings | `Ctrl+,` |

## 📋 Common Commands

1. **`BUGZER: Analyze Current File`** - Check current file
2. **`BUGZER: Analyze Entire Workspace`** - Scan all files
3. **`BUGZER: Show Dashboard`** - View quality metrics
4. **`BUGZER: Export Quality Report`** - Export JSON report

## 🎨 Status Bar Colors

- 🟢 **Green (85-100)**: Excellent
- 🟡 **Yellow (70-84)**: Good  
- 🔴 **Red (<70)**: Needs work

## ⚙️ Quick Config

Add to `.vscode/settings.json`:

```json
{
  "bugzer.enableRealTimeScan": true,
  "bugzer.complexityThreshold": 10,
  "bugzer.maxFunctionLength": 80
}
```

## 📁 Supported Files

- JavaScript: `.js`, `.jsx`
- TypeScript: `.ts`, `.tsx`
- Python: `.py`
- Rust: `.rs`

## 🔍 What It Finds

- 🤖 AI-generated code patterns
- 💀 Dead code (unused functions/imports)
- 🔁 Duplicate code blocks
- 🧩 High complexity functions
- 💬 Comment spam

## 🆘 Troubleshooting

**Not working?**
- Open a supported file type
- Reload window: `Ctrl+Shift+P` → `Developer: Reload Window`

**No issues shown?**
- Run: `BUGZER: Analyze Current File`
- Check Problems panel: `Ctrl+Shift+M`

---

📖 **Full Guide**: See [USAGE.md](USAGE.md) for detailed instructions

