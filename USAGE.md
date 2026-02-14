# Using BUGZER in Other Codebases

This guide explains how to install and use BUGZER in any codebase/project.

## Method 1: Install from VSIX Package (Recommended)

### Step 1: Package the Extension

From the BUGZER project directory:

```bash
# Install VS Code Extension Manager (if not already installed)
npm install -g @vscode/vsce

# Package the extension
vsce package
```

This creates a file named `bugzer-1.0.0.vsix` in the current directory.

### Step 2: Install in VS Code

1. Open VS Code
2. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac) to open the Command Palette
3. Type: `Extensions: Install from VSIX...`
4. Select the `bugzer-1.0.0.vsix` file
5. VS Code will install the extension

### Step 3: Use in Your Project

1. Open any project folder in VS Code
2. Open a JavaScript, TypeScript, Python, or Rust file
3. BUGZER will automatically start analyzing (if real-time scan is enabled)
4. Check the status bar (bottom right) for your quality score

## Method 2: Development Mode (For Testing)

### Step 1: Open BUGZER Project

```bash
cd /path/to/BUGZER
npm install
npm run compile
```

### Step 2: Launch Extension Development Host

1. Open the BUGZER folder in VS Code
2. Press `F5` to launch a new VS Code window with the extension loaded
3. In the new window, open your target project folder
4. The extension will be active in this window

## Using BUGZER in Your Project

### Automatic Analysis (Real-Time)

By default, BUGZER analyzes files automatically when you:
- Open a file
- Edit a file
- Save a file

**Status Bar Indicator:**
- 🟢 Green (85-100): Excellent quality
- 🟡 Yellow (70-84): Good quality
- 🔴 Red (<70): Needs improvement

### Manual Analysis Commands

Press `Ctrl+Shift+P` and run:

1. **`BUGZER: Analyze Current File`**
   - Analyzes the currently open file
   - Shows issues in the Problems panel

2. **`BUGZER: Analyze Entire Workspace`**
   - Scans all supported files in your project
   - Shows progress notification
   - Updates status bar with overall score

3. **`BUGZER: Show Dashboard`**
   - Opens a webview with:
     - Overall quality score
     - AI garbage density
     - Worst performing files
     - Code health metrics

4. **`BUGZER: Export Quality Report`**
   - Exports analysis results as JSON
   - Useful for CI/CD integration

### Viewing Issues

1. **Problems Panel**: Press `Ctrl+Shift+M` to see all detected issues
2. **Inline Diagnostics**: Squiggly lines in the editor show issues
3. **Hover**: Hover over squiggly lines for details and suggestions

## Configuration

### Workspace Settings (Project-Specific)

Create or edit `.vscode/settings.json` in your project root:

```json
{
  "bugzer.enableRealTimeScan": true,
  "bugzer.complexityThreshold": 10,
  "bugzer.maxFunctionLength": 80,
  "bugzer.maxNestingDepth": 4,
  "bugzer.minQualityScore": 70,
  "bugzer.skipLargeFiles": true
}
```

### User Settings (Global)

Press `Ctrl+,` to open Settings, then search for "BUGZER" to configure globally.

### Configuration Options

| Setting | Default | Description |
|---------|---------|-------------|
| `bugzer.enableRealTimeScan` | `true` | Enable automatic analysis on file changes |
| `bugzer.complexityThreshold` | `10` | Maximum cyclomatic complexity before warning |
| `bugzer.maxFunctionLength` | `80` | Maximum function length in lines |
| `bugzer.maxNestingDepth` | `4` | Maximum nesting depth before warning |
| `bugzer.minQualityScore` | `70` | Minimum acceptable quality score |
| `bugzer.skipLargeFiles` | `true` | Skip files larger than 3000 LOC |
| `bugzer.aiRewriteEnabled` | `false` | Enable AI rewrite features (requires API key) |

## Example Workflow

### 1. Open Your Project

```bash
cd /path/to/your/project
code .
```

### 2. Check Initial Quality

- Look at the status bar for overall score
- Run `BUGZER: Show Dashboard` for detailed metrics

### 3. Analyze Specific File

- Open a file you want to check
- Run `BUGZER: Analyze Current File`
- Review issues in Problems panel

### 4. Fix Issues

- Click on issues in Problems panel to jump to code
- Read suggestions in the hover tooltip
- Fix issues and see score improve

### 5. Export Report

- Run `BUGZER: Export Quality Report`
- Save JSON file for documentation or CI/CD

## Supported File Types

BUGZER automatically detects and analyzes:

- **JavaScript**: `.js`, `.jsx`
- **TypeScript**: `.ts`, `.tsx`
- **Python**: `.py`
- **Rust**: `.rs`

## What BUGZER Detects

### 1. AI-Generated Code Patterns
- Verbose, over-explained comments
- Repetitive boilerplate code
- Long pasted blocks (>200 lines)
- AI-style function names
- Placeholder-heavy logic

### 2. Dead Code
- Unused functions
- Unused imports
- Unused variables
- Unreachable code

### 3. Duplicate Code
- Similar code blocks (>70% similarity)
- Exact duplicates
- Near-duplicates with minor variations

### 4. High Complexity
- Functions with high cyclomatic complexity
- Deep nesting (>4 levels)
- Long functions (>80 lines)
- Too many parameters (>5)

### 5. Comment Issues
- Excessive comments (>40% of file)
- Trivial/redundant comments
- AI-style verbose comments
- Long comment blocks (>10 consecutive)

## Tips for Best Results

1. **Start with Workspace Analysis**: Run `BUGZER: Analyze Entire Workspace` first to get an overview
2. **Focus on Red Files**: Check files with low scores in the dashboard
3. **Fix High-Impact Issues**: Address AI garbage and duplicates first
4. **Use Real-Time Scan**: Keep it enabled for immediate feedback
5. **Disable for Large Projects**: If performance is slow, disable real-time scan and analyze manually

## Troubleshooting

### Extension Not Working

1. **Check Activation**: Open a supported file type (`.js`, `.ts`, `.py`, `.rs`)
2. **Reload Window**: Press `Ctrl+Shift+P` → `Developer: Reload Window`
3. **Check Output**: View → Output → Select "BUGZER" from dropdown

### No Issues Detected

1. **Verify File Type**: Ensure file extension is supported
2. **Check Settings**: Verify `bugzer.enableRealTimeScan` is `true`
3. **Run Manual Analysis**: Try `BUGZER: Analyze Current File`

### Performance Issues

1. **Disable Real-Time Scan**: Set `bugzer.enableRealTimeScan` to `false`
2. **Skip Large Files**: Ensure `bugzer.skipLargeFiles` is `true`
3. **Analyze Selectively**: Use manual analysis instead of workspace scan

### Status Bar Not Showing

1. **Check Extension Status**: View → Extensions → Search "BUGZER"
2. **Reload Window**: Press `Ctrl+Shift+P` → `Developer: Reload Window`
3. **Open Supported File**: Open a `.js`, `.ts`, `.py`, or `.rs` file

## Integration with CI/CD

### Export Report for CI

```bash
# In your CI script
code --command "bugzer.exportReport"
# Or use the VS Code CLI to trigger analysis
```

### Quality Gate Example

```bash
# Check if quality score meets threshold
BUGZER_SCORE=$(cat bugzer-report.json | jq '.overallScore')
if [ "$BUGZER_SCORE" -lt 70 ]; then
  echo "Quality score $BUGZER_SCORE is below threshold of 70"
  exit 1
fi
```

## Next Steps

- **Customize Thresholds**: Adjust settings based on your team's standards
- **Review Dashboard**: Regularly check the dashboard for trends
- **Fix Issues Gradually**: Don't try to fix everything at once
- **Share Reports**: Export and share quality reports with your team

---

**Need Help?** Check the [README.md](README.md) or open an issue on GitHub.

