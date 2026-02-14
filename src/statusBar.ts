import * as vscode from 'vscode';
import { ScoringEngine } from './scoring';

export class StatusBar {
  private item: vscode.StatusBarItem;
  private scoring: ScoringEngine;

  constructor() {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.item.command = 'bugzer.showDashboard';
    this.scoring = new ScoringEngine();
    this.showIdle();
    this.item.show();
  }

  /** Update with analysis result */
  update(score: number, summary?: string): void {
    const rounded = Math.round(score);
    const color = this.scoring.getScoreColor(score);
    const label = this.scoring.getScoreLabel(score);

    const icon = score >= 85 ? '$(pass-filled)' : score >= 60 ? '$(warning)' : '$(error)';
    this.item.text = `${icon} BUGZER ${rounded}`;
    this.item.color = this.colorHex(color);
    this.item.tooltip = summary
      ? `BUGZER: ${rounded}/100 (${label}) — ${summary}`
      : `BUGZER: ${rounded}/100 (${label})`;
  }

  /** Show scanning state */
  showScanning(): void {
    this.item.text = '$(sync~spin) BUGZER';
    this.item.tooltip = 'Analyzing…';
    this.item.color = undefined;
  }

  /** Show idle state */
  showIdle(): void {
    this.item.text = '$(bug) BUGZER';
    this.item.tooltip = 'Click to open BUGZER Dashboard';
    this.item.color = undefined;
  }

  dispose(): void {
    this.item.dispose();
  }

  private colorHex(color: string): string | undefined {
    switch (color) {
      case 'green':  return '#4caf50';
      case 'yellow': return '#ff9800';
      case 'red':    return '#f44336';
      default:       return undefined;
    }
  }
}
