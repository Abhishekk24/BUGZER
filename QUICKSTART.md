# BUGZER Quick Start Guide

## Development Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Compile TypeScript**
   ```bash
   npm run compile
   ```

3. **Run Extension in Development Mode**
   - Press `F5` in VS Code
   - A new VS Code window will open with the extension loaded
   - Open a JavaScript, TypeScript, Python, or Rust file
   - The extension will automatically analyze the code

## Testing the Extension

### Manual Testing

1. **Create a test file** (`test.js`):
   ```javascript
   // This function does something important
   function unusedFunction() {
     return true;
   }

   function complexFunction(x, y, z, a, b, c) {
     if (x) {
       if (y) {
         if (z) {
           if (a) {
             return true;
           }
         }
       }
     }
   }

   function duplicate1() {
     const x = 1;
     const y = 2;
     return x + y;
   }

   function duplicate2() {
     const x = 1;
     const y = 2;
     return x + y;
   }
   ```

2. **Run Analysis**
   - Open the file in VS Code
   - Run command: `BUGZER: Analyze Current File`
   - Check the Problems panel for issues
   - Check the status bar for quality score

3. **View Dashboard**
   - Run command: `BUGZER: Show Dashboard`
   - See quality metrics and worst files

### Automated Testing

```bash
npm test
```

## Commands Reference

- `BUGZER: Analyze Current File` - Analyze the active file
- `BUGZER: Analyze Entire Workspace` - Scan all supported files
- `BUGZER: Show Dashboard` - Open quality dashboard
- `BUGZER: Toggle Real-Time Scan` - Enable/disable real-time analysis
- `BUGZER: Export Quality Report` - Export analysis as JSON
- `BUGZER: Clean Selected Code` - Clean up selected code
- `BUGZER: Rewrite Section (AI)` - AI rewrite (requires API key)

## Configuration

Edit `.vscode/settings.json` or User Settings:

```json
{
  "bugzer.enableRealTimeScan": true,
  "bugzer.complexityThreshold": 10,
  "bugzer.maxFunctionLength": 80,
  "bugzer.maxNestingDepth": 4,
  "bugzer.skipLargeFiles": true
}
```

## Packaging for Distribution

```bash
npm install -g vsce
vsce package
```

This creates a `.vsix` file that can be installed in VS Code.

## Troubleshooting

- **Extension not activating**: Check that you have supported file types open
- **No diagnostics showing**: Ensure real-time scan is enabled
- **Performance issues**: Disable real-time scan for large workspaces
- **Type errors**: Run `npm run compile` to check for TypeScript errors

