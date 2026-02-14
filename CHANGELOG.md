# BUGZER Changelog

## Version 1.0.1 - Reduced False Positives & Less Intrusive

### Fixed Issues

1. **Duplicate Detection Bug**
   - Fixed similarity percentage calculation (was showing >100% incorrectly)
   - Increased default threshold from 70% to 85% to reduce false positives
   - Added minimum block size requirement (10 lines) to avoid trivial matches
   - Improved block filtering to skip simple/meaningless blocks

2. **Reduced Visual Noise**
   - Changed most diagnostics from `warning` to `info` severity (less visually intrusive)
   - Added `showInfoDiagnostics` setting (default: false) to hide info-level issues
   - Info-level issues are now hidden by default - only warnings/errors show

3. **Improved Detection Accuracy**
   - AI pattern detection: Only shows high-confidence patterns (>=70%)
   - Dead code: Skips simple getters/setters and common unused patterns
   - Unused imports: Ignores TypeScript type-only imports
   - Comment detection: Increased thresholds (15+ consecutive comments, >50% ratio)

4. **Better Messages**
   - More concise and actionable messages
   - Removed overly verbose explanations
   - Fixed similarity percentage display (now correctly shows 0-100%)

### New Configuration Options

Add to `.vscode/settings.json`:

```json
{
  "bugzer.showInfoDiagnostics": false,  // Hide info-level issues (default: false)
  "bugzer.duplicateSimilarityThreshold": 85  // Minimum similarity % (default: 85)
}
```

### Recommended Settings for Less Intrusive Experience

```json
{
  "bugzer.showInfoDiagnostics": false,  // Hide most issues
  "bugzer.enableRealTimeScan": true,    // Keep real-time analysis
  "bugzer.duplicateSimilarityThreshold": 90,  // Only flag very similar code
  "bugzer.complexityThreshold": 15,     // Higher threshold = fewer warnings
  "bugzer.maxFunctionLength": 100       // More lenient
}
```

### What Changed

- **Before**: 593 problems showing everywhere
- **After**: Only critical issues shown by default (info-level hidden)
- **Before**: Similarity showing 1400%, 800% (broken)
- **After**: Correctly shows 0-100%
- **Before**: Too many false positives
- **After**: Higher thresholds, better filtering

### Migration

If you want to see all issues (including info-level):
```json
{
  "bugzer.showInfoDiagnostics": true
}
```

If you want even fewer issues:
```json
{
  "bugzer.duplicateSimilarityThreshold": 95,  // Only 95%+ similar
  "bugzer.showInfoDiagnostics": false
}
```

