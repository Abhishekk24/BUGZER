import * as vscode from 'vscode';
import { WorkerPool } from './workerPool';
import { DiagnosticsManager } from './diagnostics';
import { StatusBar } from './statusBar';
import { Dashboard } from './webview/dashboard';
import { AnalysisResult, ProjectQuality } from './types';

let workerPool: WorkerPool;
let diagnosticsManager: DiagnosticsManager;
let statusBar: StatusBar;
let dashboard: Dashboard;
let realTimeScanEnabled = true;
const analysisResults: Map<string, AnalysisResult> = new Map();

// ═══════════════════════════════════════════════════════════════════════════
// Activation
// ═══════════════════════════════════════════════════════════════════════════

export function activate(context: vscode.ExtensionContext) {
  console.log('[BUGZER] Extension activated');

  const config = vscode.workspace.getConfiguration('bugzer');

  workerPool = new WorkerPool({
    maxComplexity: config.get<number>('complexityThreshold', 15),
    maxFunctionLength: config.get<number>('maxFunctionLength', 100),
    maxNestingDepth: config.get<number>('maxNestingDepth', 5),
    maxParameters: 6,
    duplicateThreshold: config.get<number>('duplicateSimilarityThreshold', 85)
  });

  diagnosticsManager = new DiagnosticsManager();
  statusBar = new StatusBar();
  dashboard = new Dashboard(context.extensionUri);
  realTimeScanEnabled = config.get<boolean>('enableRealTimeScan', true);

  // ── Commands ─────────────────────────────────────────────────────────
  const commands = [
    vscode.commands.registerCommand('bugzer.analyzeCurrentFile', cmdAnalyzeFile),
    vscode.commands.registerCommand('bugzer.analyzeWorkspace', cmdAnalyzeWorkspace),
    vscode.commands.registerCommand('bugzer.showDashboard', cmdShowDashboard),
    vscode.commands.registerCommand('bugzer.exportReport', cmdExportReport),
    vscode.commands.registerCommand('bugzer.toggleRealTimeScan', cmdToggleScan),
    vscode.commands.registerCommand('bugzer.cleanSelectedCode', cmdClean),
    vscode.commands.registerCommand('bugzer.rewriteSection', cmdRewrite)
  ];
  commands.forEach(c => context.subscriptions.push(c));

  // ── Real-time scanning ──────────────────────────────────────────────
  if (realTimeScanEnabled) {
    const onChange = debounce(async (e: unknown) => {
      const event = e as vscode.TextDocumentChangeEvent;
      if (event.document.uri.scheme === 'file') {
        await analyzeDocument(event.document);
      }
    }, 800);

    context.subscriptions.push(
      vscode.workspace.onDidChangeTextDocument(onChange as (e: vscode.TextDocumentChangeEvent) => void),
      vscode.workspace.onDidOpenTextDocument(doc => {
        if (doc.uri.scheme === 'file') { analyzeDocument(doc); }
      })
    );
  }

  // Analyze already-open documents
  vscode.workspace.textDocuments.forEach(doc => {
    if (doc.uri.scheme === 'file') { analyzeDocument(doc); }
  });

  context.subscriptions.push({ dispose: () => { diagnosticsManager.dispose(); statusBar.dispose(); } });
}

// ═══════════════════════════════════════════════════════════════════════════
// Commands
// ═══════════════════════════════════════════════════════════════════════════

async function cmdAnalyzeFile() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) { return vscode.window.showWarningMessage('No active editor'); }
  statusBar.showScanning();
  await analyzeDocument(editor.document);
  vscode.window.showInformationMessage('BUGZER: Analysis complete');
}

async function cmdAnalyzeWorkspace() {
  const files = await vscode.workspace.findFiles('**/*.{js,ts,jsx,tsx,py,rs}', '**/node_modules/**');
  if (files.length === 0) { return vscode.window.showInformationMessage('No files found'); }

  vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: 'BUGZER: Scanning workspace…',
    cancellable: true
  }, async (progress, _token) => {
    statusBar.showScanning();
    const results = await workerPool.analyzeWorkspace(files);

    let done = 0;
    for (const result of results) {
      const uri = vscode.Uri.file(result.file);
      diagnosticsManager.updateDiagnostics(uri, result);
      analysisResults.set(result.file, result);
      done++;
      progress.report({ increment: (done / results.length) * 100, message: `${done}/${results.length}` });
    }

    const avg = results.length > 0 ? results.reduce((s, r) => s + r.score, 0) / results.length : 100;
    statusBar.update(avg);

    const criticals = results.reduce((s, r) => s + r.issues.filter(i => i.severity === 'error').length, 0);
    const msg = criticals > 0
      ? `${results.length} files scanned — ${criticals} critical issue${criticals > 1 ? 's' : ''} found`
      : `${results.length} files scanned — score ${Math.round(avg)}/100`;
    vscode.window.showInformationMessage(`BUGZER: ${msg}`);
  });
}

function cmdShowDashboard() {
  dashboard.show(calculateProjectQuality());
}

function cmdExportReport() {
  const quality = calculateProjectQuality();
  const report = JSON.stringify({
    timestamp: new Date().toISOString(),
    overallScore: Math.round(quality.overallScore),
    criticalIssues: quality.criticalCount,
    warnings: quality.warningCount,
    filesAnalyzed: quality.fileScores.size,
    worstFiles: quality.worstFiles.map(f => ({ file: f.file, score: Math.round(f.score) }))
  }, null, 2);

  vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file('bugzer-report.json'),
    filters: { JSON: ['json'] }
  }).then(uri => {
    if (uri) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const fs = require('fs');
      fs.writeFileSync(uri.fsPath, report, 'utf8');
      vscode.window.showInformationMessage(`BUGZER: Report saved to ${uri.fsPath}`);
    }
  });
}

function cmdToggleScan() {
  realTimeScanEnabled = !realTimeScanEnabled;
  vscode.workspace.getConfiguration('bugzer').update('enableRealTimeScan', realTimeScanEnabled, vscode.ConfigurationTarget.Global);
  vscode.window.showInformationMessage(`BUGZER: Real-time scan ${realTimeScanEnabled ? 'enabled' : 'disabled'}`);
}

function cmdClean() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) { return vscode.window.showWarningMessage('No active editor'); }
  const sel = editor.selection;
  if (sel.isEmpty) { return vscode.window.showWarningMessage('Select some code first'); }

  const text = editor.document.getText(sel);
  const cleaned = text.split('\n').map(l => l.trimEnd()).join('\n');
  editor.edit(b => b.replace(sel, cleaned));
  vscode.window.showInformationMessage('BUGZER: Code cleaned');
}

function cmdRewrite() {
  const config = vscode.workspace.getConfiguration('bugzer');
  if (!config.get<boolean>('aiRewriteEnabled', false)) {
    return vscode.window.showWarningMessage('AI Rewrite is disabled. Enable it in settings.');
  }
  vscode.window.showInformationMessage('AI Rewrite requires API integration — coming in v2.');
}

// ═══════════════════════════════════════════════════════════════════════════
// Core analysis
// ═══════════════════════════════════════════════════════════════════════════

async function analyzeDocument(doc: vscode.TextDocument) {
  if (doc.uri.scheme !== 'file') { return; }

  const result = await workerPool.analyzeFile(doc.uri, doc.getText(), doc.languageId);
  if (result) {
    diagnosticsManager.updateDiagnostics(doc.uri, result);
    statusBar.update(result.score, result.bottleneckSummary);
    analysisResults.set(result.file, result);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

function calculateProjectQuality(): ProjectQuality {
  const results = Array.from(analysisResults.values());
  const overallScore = results.length > 0 ? results.reduce((s, r) => s + r.score, 0) / results.length : 100;

  const fileScores = new Map<string, number>();
  results.forEach(r => fileScores.set(r.file, r.score));

  const garbageDensity = results.length > 0
    ? results.reduce((s, r) => s + r.metrics.aiPatternCount, 0) / results.length
    : 0;

  const criticalCount = results.reduce((s, r) => s + r.issues.filter(i => i.severity === 'error').length, 0);
  const warningCount = results.reduce((s, r) => s + r.issues.filter(i => i.severity === 'warning').length, 0);

  const worstFiles = results
    .map(r => ({ file: r.file, score: r.score }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 10);

  return { overallScore, fileScores, garbageDensity, worstFiles, criticalCount, warningCount, trends: [] };
}

function debounce<T extends (...args: unknown[]) => unknown>(func: T, wait: number): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return function run(...args: Parameters<T>) {
    if (timeout) { clearTimeout(timeout); }
    timeout = setTimeout(() => { timeout = null; func(...args); }, wait);
  };
}

export function deactivate() {
  diagnosticsManager?.dispose();
  statusBar?.dispose();
}
