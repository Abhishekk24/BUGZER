import * as vscode from 'vscode';
import { Issue, AnalysisResult, ISSUE_PRIORITY, Severity } from './types';

/**
 * Converts BUGZER issues into VS Code diagnostics.
 *
 * Design goals:
 *  1. Never flood the Problems panel – cap issues per file.
 *  2. Prioritize critical issues (unreachable > security > complexity > …).
 *  3. By default only show errors + warnings. Info/hint require opt-in.
 *  4. Messages are short and actionable – no "AI Garbage Detected:" prefix spam.
 */
export class DiagnosticsManager {
  private diagnosticCollection: vscode.DiagnosticCollection;

  constructor() {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('bugzer');
  }

  // ── public API ──────────────────────────────────────────────────────────

  updateDiagnostics(uri: vscode.Uri, result: AnalysisResult): void {
    const config = vscode.workspace.getConfiguration('bugzer');
    const maxPerFile = config.get<number>('maxIssuesPerFile', 20);
    const minSeverity = config.get<string>('minSeverity', 'warning') as Severity;

    // 1. Filter by severity level
    const severityRank: Record<Severity, number> = { error: 0, warning: 1, info: 2, hint: 3 };
    const minRank = severityRank[minSeverity] ?? 1;
    const visible = result.issues.filter(i => severityRank[i.severity] <= minRank);

    // 2. Sort by priority (critical first)
    visible.sort((a, b) => {
      const pa = ISSUE_PRIORITY.indexOf(a.type);
      const pb = ISSUE_PRIORITY.indexOf(b.type);
      if (pa !== pb) {
        return pa - pb;
      }
      return severityRank[a.severity] - severityRank[b.severity];
    });

    // 3. Cap
    const capped = visible.slice(0, maxPerFile);

    // 4. De-duplicate (same range + same type = keep first)
    const seen = new Set<string>();
    const unique = capped.filter(issue => {
      const key = `${issue.range.start.line}:${issue.range.end.line}:${issue.type}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });

    // 5. Convert to VS Code diagnostics
    const diagnostics = unique.map(issue => this.toDiagnostic(issue));
    this.diagnosticCollection.set(uri, diagnostics);
  }

  clear(uri: vscode.Uri): void {
    this.diagnosticCollection.delete(uri);
  }

  clearAll(): void {
    this.diagnosticCollection.clear();
  }

  dispose(): void {
    this.diagnosticCollection.dispose();
  }

  // ── private helpers ─────────────────────────────────────────────────────

  private toDiagnostic(issue: Issue): vscode.Diagnostic {
    const severity = this.toVsSeverity(issue.severity);

    const diag = new vscode.Diagnostic(issue.range, issue.message, severity);
    diag.source = 'BUGZER';
    diag.code = issue.code || issue.type;

    // Put the first suggestion as "relatedInformation" so it shows on hover
    if (issue.suggestions && issue.suggestions.length > 0) {
      diag.relatedInformation = issue.suggestions.slice(0, 1).map(s =>
        new vscode.DiagnosticRelatedInformation(
          new vscode.Location(vscode.Uri.file(''), new vscode.Position(0, 0)),
          s
        )
      );
    }

    return diag;
  }

  private toVsSeverity(sev: Severity): vscode.DiagnosticSeverity {
    switch (sev) {
      case 'error':   return vscode.DiagnosticSeverity.Error;
      case 'warning': return vscode.DiagnosticSeverity.Warning;
      case 'info':    return vscode.DiagnosticSeverity.Information;
      case 'hint':    return vscode.DiagnosticSeverity.Hint;
      default:        return vscode.DiagnosticSeverity.Hint;
    }
  }
}
