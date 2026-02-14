# BUGZER

**Catch the Bugs Before They Catch You**

BUGZER is a VS Code extension that scans code in real-time, detecting AI-generated garbage code, copy-pasted unreviewed blocks, dead code, duplicate logic, high-complexity functions, bad coding patterns, and useless comments. It provides warnings with squiggly lines, quality scores, suggestions, and dashboard insights.

## Features

### 🔍 Real-Time Code Analysis
- **AI Pattern Detection**: Identifies AI-generated code patterns, verbose comments, and boilerplate
- **Dead Code Detection**: Finds unused functions, imports, and variables
- **Duplicate Detection**: Uses token fingerprinting and MinHash to find similar code blocks
- **Complexity Analysis**: Calculates cyclomatic complexity, nesting depth, and maintainability index
- **Comment Quality**: Flags excessive, trivial, and AI-style verbose comments

### 📊 Quality Metrics
- **Quality Score**: Overall code quality score (0-100)
- **AI Garbage Density (AGD)**: Percentage of code flagged as AI-generated
- **Code Health Index (CHI)**: Comprehensive health metric
- **Real-time Status Bar**: Color-coded quality indicator

### 🎨 User Interface
- **Diagnostics**: Squiggly lines with detailed messages
- **Dashboard**: Webview panel with quality visualizations
- **Code Actions**: Quick fixes and suggestions
- **Status Bar**: Real-time quality score display

## Installation

### For Development
1. Clone this repository
2. Run `npm install` to install dependencies
3. Press `F5` to open a new VS Code window with the extension loaded

### For Use in Other Projects
1. Package the extension: `npm install -g @vscode/vsce && vsce package`
2. Install the `.vsix` file in VS Code: `Ctrl+Shift+P` → `Extensions: Install from VSIX...`
3. Open any project - BUGZER will automatically analyze supported files

**📖 See [USAGE.md](USAGE.md) for detailed instructions on using BUGZER in other codebases.**

## Usage

### Commands

- **BUGZER: Analyze Current File** - Analyze the currently open file
- **BUGZER: Analyze Entire Workspace** - Scan all supported files in the workspace
- **BUGZER: Clean Selected Code** - Clean up selected code (remove trailing whitespace, normalize)
- **BUGZER: Rewrite Section (AI)** - AI-powered code rewrite (requires API key)
- **BUGZER: Show Dashboard** - Open the quality dashboard
- **BUGZER: Export Quality Report** - Export analysis results as JSON
- **BUGZER: Toggle Real-Time Scan** - Enable/disable real-time scanning

### Configuration

Add to your `settings.json`:

```json
{
  "bugzer.enableRealTimeScan": true,
  "bugzer.complexityThreshold": 10,
  "bugzer.maxFunctionLength": 80,
  "bugzer.maxNestingDepth": 4,
  "bugzer.aiRewriteEnabled": false,
  "bugzer.minQualityScore": 70,
  "bugzer.skipLargeFiles": true
}
```

## Supported Languages

- ✅ JavaScript / TypeScript
- ✅ Python
- ✅ Rust

*More languages coming in future versions*

## Architecture

```
/bugzer
  /src
    extension.ts          # Main entry point
    diagnostics.ts        # Diagnostics manager
    scoring.ts            # Scoring engine
    workerPool.ts         # Worker pool for analysis
    registry.ts           # Language analyzer registry
    
    /analyzers
      jsAnalyzer.ts       # JS/TS analyzer
      pyAnalyzer.ts       # Python analyzer
      rustAnalyzer.ts     # Rust analyzer
    
    /detectors
      aiPattern.ts        # AI pattern detection
      duplicate.ts        # Duplicate code detection
      complexity.ts       # Complexity analysis
      deadCode.ts         # Dead code detection
      comment.ts          # Comment quality checker
    
    /utils
      ast.ts              # AST utilities and caching
      tokenizer.ts        # Code tokenization
      hashing.ts          # Hash functions (MinHash, LCS)
      fingerprint.ts      # Code fingerprinting
    
    /webview
      dashboard.ts        # Dashboard webview
```

## Development

### Prerequisites
- Node.js 16+
- VS Code 1.80+
- TypeScript 5.0+

### Build
```bash
npm install
npm run compile
```

### Test
```bash
npm test
```

### Package
```bash
npm install -g vsce
vsce package
```

## Performance

- Real-time analysis: < 30ms per edit
- AST caching per file (1 minute TTL)
- Worker pool for heavy tasks
- Throttled scanning (500ms debounce)
- Skips files > 3000 LOC by default

## Roadmap

### v2 - Git Integration
- Auto-block commits if score < threshold
- Pre-commit hooks
- Quality gates

### v3 - Web Dashboard (SaaS)
- Team scoreboards
- Code quality history
- Collaboration features

### v4 - ML Garbage Classifier
- Train internal model on garbage patterns
- Improved detection accuracy

### v5 - CI/CD Plugin
- GitHub Action
- GitLab integration
- Jenkins plugin

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

MIT License - see LICENSE file for details

## Security

- Code is analyzed locally
- No code is sent to external APIs unless AI Rewrite is explicitly enabled
- API keys stored securely in VS Code settings
- Opt-in telemetry (if implemented)

---

**Made with ❤️ for clean, reviewable, human-quality code**
