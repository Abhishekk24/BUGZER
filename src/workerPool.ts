import * as vscode from 'vscode';
import { AnalysisResult, Issue, IssueType } from './types';
import { AnalyzerRegistry } from './registry';
import { ScoringEngine } from './scoring';
import { SecurityDetector } from './detectors/security';
import { ComplexityDetector } from './detectors/complexity';
import { ASTCache } from './utils/ast';

export class WorkerPool {
  private registry: AnalyzerRegistry;
  private scoringEngine: ScoringEngine;
  private securityDetector: SecurityDetector;
  private complexityDetector: ComplexityDetector;
  private astCache: ASTCache;
  private maxWorkers: number;
  private activeWorkers = 0;

  constructor(config?: {
    maxComplexity?: number;
    maxFunctionLength?: number;
    maxNestingDepth?: number;
    maxParameters?: number;
    maxWorkers?: number;
    duplicateThreshold?: number;
  }) {
    this.registry = new AnalyzerRegistry(config);
    this.scoringEngine = new ScoringEngine();
    this.securityDetector = new SecurityDetector();
    this.complexityDetector = new ComplexityDetector(
      config?.maxComplexity,
      config?.maxFunctionLength,
      config?.maxNestingDepth,
      config?.maxParameters
    );
    this.astCache = new ASTCache();
    this.maxWorkers = config?.maxWorkers || 4;
  }

  async analyzeFile(
    uri: vscode.Uri,
    content: string,
    language: string
  ): Promise<AnalysisResult | null> {
    if (!this.registry.isSupported(language)) {
      return null;
    }

    const config = vscode.workspace.getConfiguration('bugzer');
    if (config.get<boolean>('skipLargeFiles', true) && content.split('\n').length > 3000) {
      return null;
    }

    const analyzer = this.registry.get(language);
    if (!analyzer) { return null; }

    let ast = this.astCache.get(uri.fsPath);
    if (!ast) {
      ast = analyzer.parseAST(content);
      this.astCache.set(uri.fsPath, ast);
    }

    try {
      const [deadCode, duplicates, complexity, aiPatterns, comments] = await Promise.all([
        Promise.resolve(analyzer.detectDeadCode(ast, content)),
        Promise.resolve(analyzer.detectDuplicates(ast, content)),
        Promise.resolve(analyzer.detectComplexity(ast, content)),
        Promise.resolve(analyzer.detectAIPatterns(ast, content)),
        Promise.resolve(analyzer.detectComments(ast, content))
      ]);

      // Security + bad-practice detection (runs separately, not in LanguageAnalyzer)
      const securityIssues = this.securityDetector.detect(content, language);

      // Complexity → issues
      const complexityIssues = this.complexityDetector.getIssues(complexity);

      // AI patterns → issues (only high confidence)
      const aiIssues: Issue[] = aiPatterns
        .filter(p => p.confidence >= 0.7)
        .map(p => ({
          type: IssueType.AI_PATTERN,
          severity: 'info' as const,
          message: p.indicators[0] || 'AI-generated pattern detected',
          range: p.range,
          code: p.type
        }));

      // Duplicate → issues
      const dupIssues: Issue[] = duplicates.map(d => ({
        type: IssueType.DUPLICATE,
        severity: 'warning' as const,
        message: `Duplicate block (${Math.round(d.similarity * 100)}% similar)`,
        range: d.ranges[0],
        code: 'duplicate',
        suggestions: d.suggestedRefactor ? [d.suggestedRefactor] : undefined
      }));

      // Combine all issues
      const allIssues = [
        ...deadCode,
        ...complexityIssues,
        ...dupIssues,
        ...aiIssues,
        ...comments,
        ...securityIssues
      ];

      // Metrics
      const metrics = this.scoringEngine.calculateMetrics(
        aiPatterns, deadCode, duplicates.length, complexity, comments, securityIssues
      );

      // One-line bottleneck summary for AI tools / status bar
      const bottleneckSummary = this.buildBottleneckSummary(allIssues, metrics.totalScore);

      return {
        file: uri.fsPath,
        language,
        score: metrics.totalScore,
        issues: allIssues,
        metrics,
        complexityMetrics: complexity,
        bottleneckSummary,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`[BUGZER] Error analyzing ${uri.fsPath}:`, error);
      return null;
    }
  }

  async analyzeWorkspace(uris: vscode.Uri[]): Promise<AnalysisResult[]> {
    const results: AnalysisResult[] = [];
    const promises: Promise<void>[] = [];

    for (const uri of uris) {
      if (this.activeWorkers >= this.maxWorkers) {
        await Promise.race(promises);
      }

      const promise = (async () => {
        this.activeWorkers++;
        try {
          const doc = await vscode.workspace.openTextDocument(uri);
          const result = await this.analyzeFile(uri, doc.getText(), doc.languageId);
          if (result) { results.push(result); }
        } catch (error) {
          console.error(`[BUGZER] Error processing ${uri.fsPath}:`, error);
        } finally {
          this.activeWorkers--;
        }
      })();

      promises.push(promise);
    }

    await Promise.all(promises);
    return results;
  }

  invalidateCache(uri: vscode.Uri): void {
    this.astCache.invalidate(uri.fsPath);
  }

  clearCache(): void {
    this.astCache.clear();
  }

  // ── private ─────────────────────────────────────────────────────────────

  private buildBottleneckSummary(issues: Issue[], score: number): string {
    const counts: Partial<Record<IssueType, number>> = {};
    for (const i of issues) {
      counts[i.type] = (counts[i.type] || 0) + 1;
    }

    const parts: string[] = [];
    if (counts[IssueType.SECURITY_RISK]) { parts.push(`${counts[IssueType.SECURITY_RISK]} security`); }
    if (counts[IssueType.UNREACHABLE]) { parts.push(`${counts[IssueType.UNREACHABLE]} unreachable`); }
    if (counts[IssueType.HIGH_COMPLEXITY]) { parts.push(`${counts[IssueType.HIGH_COMPLEXITY]} complexity`); }
    if (counts[IssueType.DUPLICATE]) { parts.push(`${counts[IssueType.DUPLICATE]} duplicate`); }

    if (parts.length === 0) {
      return score >= 85 ? 'Clean — ready for production' : 'Minor issues only';
    }
    return parts.join(', ');
  }
}
