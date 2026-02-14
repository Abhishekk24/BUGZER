import * as vscode from 'vscode';
import { ComplexityMetrics, Issue, IssueType } from '../types';
import { createRange } from '../utils/ast';

export class ComplexityDetector {
  private readonly maxComplexity: number;
  private readonly maxFunctionLength: number;
  private readonly maxNestingDepth: number;
  private readonly maxParameters: number;

  constructor(
    maxComplexity = 15,
    maxFunctionLength = 100,
    maxNestingDepth = 5,
    maxParameters = 6
  ) {
    this.maxComplexity = maxComplexity;
    this.maxFunctionLength = maxFunctionLength;
    this.maxNestingDepth = maxNestingDepth;
    this.maxParameters = maxParameters;
  }

  analyze(content: string, _ast: unknown): ComplexityMetrics[] {
    return this.extractFunctions(content).map(fn => {
      const cyclomatic = this.cyclomaticComplexity(fn.content);
      const nesting = this.nestingDepth(fn.content);
      const length = fn.content.split('\n').length;
      const params = this.paramCount(fn.content);

      return {
        name: fn.name,
        cyclomatic,
        nestingDepth: nesting,
        functionLength: length,
        maintainabilityIndex: Math.max(0, 100 - cyclomatic * 2 - Math.max(0, (length - 50) * 0.5) - nesting * 5),
        cognitiveLoad: cyclomatic * 2 + nesting * 3 + Math.max(0, (length - 30) * 0.1) + params * 1.5,
        parameterCount: params,
        range: fn.range
      };
    });
  }

  /** Convert complexity metrics into issues (only truly problematic ones) */
  getIssues(metrics: ComplexityMetrics[]): Issue[] {
    const issues: Issue[] = [];

    for (const m of metrics) {
      const name = m.name || 'function';
      const range = m.range || new vscode.Range(0, 0, 0, 0);

      // Only flag truly high complexity – not every single function
      if (m.cyclomatic > this.maxComplexity) {
        issues.push({
          type: IssueType.HIGH_COMPLEXITY,
          severity: 'warning',
          message: `'${name}' has cyclomatic complexity ${m.cyclomatic} (limit ${this.maxComplexity})`,
          range,
          code: 'complexity',
          suggestions: [`Break into smaller functions`]
        });
      }

      if (m.functionLength > this.maxFunctionLength) {
        issues.push({
          type: IssueType.HIGH_COMPLEXITY,
          severity: 'warning',
          message: `'${name}' is ${m.functionLength} lines long (limit ${this.maxFunctionLength})`,
          range,
          code: 'long-fn',
          suggestions: ['Extract helpers to reduce length']
        });
      }

      if (m.nestingDepth > this.maxNestingDepth) {
        issues.push({
          type: IssueType.HIGH_COMPLEXITY,
          severity: 'warning',
          message: `'${name}' has nesting depth ${m.nestingDepth} (limit ${this.maxNestingDepth})`,
          range,
          code: 'deep-nesting',
          suggestions: ['Use early returns or extract inner blocks']
        });
      }

      if (m.parameterCount > this.maxParameters) {
        issues.push({
          type: IssueType.BAD_PRACTICE,
          severity: 'info',
          message: `'${name}' takes ${m.parameterCount} parameters (limit ${this.maxParameters})`,
          range,
          code: 'too-many-params',
          suggestions: ['Pass an options object instead']
        });
      }
    }
    return issues;
  }

  // ── helpers ─────────────────────────────────────────────────────────────

  private extractFunctions(content: string): Array<{ name: string; content: string; range: vscode.Range }> {
    const fns: Array<{ name: string; content: string; range: vscode.Range }> = [];
    const lines = content.split('\n');
    let inFn = false, start = 0, name = '', braces = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const m = line.match(/\b(function|def|fn)\s+(\w+)/);
      if (m && !inFn) {
        inFn = true;
        start = i;
        name = m[2];
        braces = 0;
      }
      if (inFn) {
        braces += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
        if (braces === 0 && ((line.match(/}/g) || []).length > 0 || line.trim().endsWith(':'))) {
          fns.push({
            name,
            content: lines.slice(start, i + 1).join('\n'),
            range: createRange(start, 0, i, lines[i].length)
          });
          inFn = false;
        }
      }
    }
    return fns;
  }

  private cyclomaticComplexity(code: string): number {
    let c = 1;
    const patterns = [/\bif\s*\(/g, /\belse\s+if\b/g, /\bfor\s*\(/g, /\bwhile\s*\(/g, /\bcase\s+/g, /\bcatch\s*\(/g, /\?\s*.*:/g, /\|\|/g, /&&/g];
    for (const p of patterns) {
      c += (code.match(p) || []).length;
    }
    return c;
  }

  private nestingDepth(code: string): number {
    let max = 0, cur = 0;
    for (const line of code.split('\n')) {
      cur += (line.match(/{/g) || []).length;
      cur -= (line.match(/}/g) || []).length;
      max = Math.max(max, cur);
    }
    return max;
  }

  private paramCount(code: string): number {
    const m = code.match(/(?:function|def|fn)\s*\w*\s*\(([^)]*)\)/);
    return m ? m[1].split(',').filter(p => p.trim()).length : 0;
  }
}
