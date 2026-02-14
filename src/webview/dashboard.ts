import * as vscode from 'vscode';
import { ProjectQuality } from '../types';

export class Dashboard {
  private panel: vscode.WebviewPanel | undefined;
  private disposables: vscode.Disposable[] = [];

  constructor(private readonly extensionUri: vscode.Uri) {}

  show(quality: ProjectQuality): void {
    if (this.panel) {
      this.panel.reveal();
      this.panel.webview.html = this.html(quality);
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'bugzerDashboard',
      'BUGZER Dashboard',
      vscode.ViewColumn.Two,
      { enableScripts: true, localResourceRoots: [this.extensionUri] }
    );

    this.panel.webview.html = this.html(quality);

    this.panel.onDidDispose(() => {
      this.panel = undefined;
      this.disposables.forEach(d => d.dispose());
    }, null, this.disposables);
  }

  // ── HTML ────────────────────────────────────────────────────────────────

  private html(q: ProjectQuality): string {
    const scoreColor = this.color(q.overallScore);
    const scoreLabel = this.label(q.overallScore);
    const fileCount = q.fileScores.size;

    const worstRows = q.worstFiles
      .slice(0, 10)
      .map(f => {
        const c = this.color(f.score);
        const name = f.file.split(/[/\\]/).pop() || f.file;
        return `<tr><td class="fname">${this.esc(name)}</td><td style="color:${c};font-weight:700">${Math.round(f.score)}</td></tr>`;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>BUGZER</title>
<style>
  :root { --bg: var(--vscode-editor-background); --fg: var(--vscode-foreground); --muted: var(--vscode-descriptionForeground); --border: var(--vscode-panel-border); --card: var(--vscode-sideBar-background); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: var(--vscode-font-family); color: var(--fg); background: var(--bg); padding: 24px 32px; }
  h1 { font-size: 22px; margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
  .sub { color: var(--muted); font-size: 13px; margin-bottom: 28px; }
  
  /* ─ Score ring ─ */
  .ring-wrap { text-align: center; margin-bottom: 28px; }
  .ring { width: 140px; height: 140px; border-radius: 50%; border: 6px solid ${scoreColor}; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; }
  .ring .num { font-size: 42px; font-weight: 800; color: ${scoreColor}; line-height: 1; }
  .ring .lbl { font-size: 12px; color: var(--muted); }
  .verdict { font-size: 16px; margin-top: 8px; font-weight: 600; color: ${scoreColor}; }

  /* ─ Metric cards ─ */
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 6px; padding: 14px 16px; }
  .card .label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
  .card .val { font-size: 28px; font-weight: 700; margin-top: 2px; }
  .card .val.good { color: #4caf50; }
  .card .val.warn { color: #ff9800; }
  .card .val.bad  { color: #f44336; }

  /* ─ Files table ─ */
  h2 { font-size: 15px; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid var(--border); }
  th { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
  .fname { font-family: var(--vscode-editor-font-family); font-size: 13px; }
  .empty { color: var(--muted); padding: 20px; text-align: center; }
</style>
</head>
<body>
  <h1>BUGZER</h1>
  <p class="sub">Production Readiness Report</p>

  <div class="ring-wrap">
    <div class="ring">
      <span class="num">${Math.round(q.overallScore)}</span>
      <span class="lbl">/ 100</span>
    </div>
    <div class="verdict">${scoreLabel}</div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="label">Files Analyzed</div>
      <div class="val">${fileCount}</div>
    </div>
    <div class="card">
      <div class="label">Critical Issues</div>
      <div class="val ${q.criticalCount > 0 ? 'bad' : 'good'}">${q.criticalCount}</div>
    </div>
    <div class="card">
      <div class="label">Warnings</div>
      <div class="val ${q.warningCount > 5 ? 'warn' : 'good'}">${q.warningCount}</div>
    </div>
    <div class="card">
      <div class="label">Health Index</div>
      <div class="val ${q.overallScore >= 75 ? 'good' : q.overallScore >= 50 ? 'warn' : 'bad'}">${Math.round(q.overallScore)}</div>
    </div>
  </div>

  <h2>Files Needing Attention</h2>
  ${worstRows
    ? `<table><thead><tr><th>File</th><th>Score</th></tr></thead><tbody>${worstRows}</tbody></table>`
    : '<div class="empty">All files look good!</div>'
  }

  <script>const vscode = acquireVsCodeApi();</script>
</body>
</html>`;
  }

  // ── helpers ─────────────────────────────────────────────────────────────

  private color(score: number): string {
    if (score >= 85) { return '#4caf50'; }
    if (score >= 70) { return '#ff9800'; }
    return '#f44336';
  }

  private label(score: number): string {
    if (score >= 90) { return 'Production Ready'; }
    if (score >= 75) { return 'Almost There'; }
    if (score >= 60) { return 'Needs Attention'; }
    if (score >= 40) { return 'Significant Issues'; }
    return 'Not Ready';
  }

  private esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
