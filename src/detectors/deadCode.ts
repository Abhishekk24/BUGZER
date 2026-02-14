import { Issue, IssueType } from '../types';
import { createRange } from '../utils/ast';

export class DeadCodeDetector {
  detect(content: string, _ast: unknown, _language: string): Issue[] {
    const issues: Issue[] = [];
    const lines = content.split('\n');

    issues.push(...this.detectUnreachable(lines));
    issues.push(...this.detectUnusedFunctions(content, lines));
    issues.push(...this.detectUnusedImports(content, lines));

    return issues;
  }

  // ── Unreachable code → ERROR (blocks production) ────────────────────────
  private detectUnreachable(lines: string[]): Issue[] {
    const issues: Issue[] = [];

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      if (!line.trim().match(/^return\b/)) {
        continue;
      }

      // Walk forward looking for non-trivial code before the closing brace
      for (let i = idx + 1; i < lines.length; i++) {
        const next = lines[i].trim();
        if (!next || next.startsWith('//') || next.startsWith('#') || next.startsWith('*')) {
          continue;
        }
        if (next === '}' || next.startsWith('}')) {
          break;
        }
        // Found real code after return
        issues.push({
          type: IssueType.UNREACHABLE,
          severity: 'error',
          message: `Unreachable code after return`,
          range: createRange(i, 0, i, lines[i].length),
          code: 'unreachable',
          suggestions: ['Remove this code or move the return statement']
        });
        break; // one diagnostic per return
      }
    }
    return issues;
  }

  // ── Unused functions → INFO (nice-to-know) ──────────────────────────────
  private detectUnusedFunctions(content: string, lines: string[]): Issue[] {
    const issues: Issue[] = [];
    const funcs: Array<{ name: string; line: number }> = [];

    lines.forEach((line, i) => {
      const m = line.match(/\b(function|def|fn)\s+(\w+)/);
      if (m && !line.includes('export') && !line.includes('pub')) {
        funcs.push({ name: m[2], line: i });
      }
    });

    for (const fn of funcs) {
      const re = new RegExp(`\\b${fn.name}\\b`, 'g');
      const hits = (content.match(re) || []).length;
      if (hits <= 1) {
        issues.push({
          type: IssueType.DEAD_CODE,
          severity: 'info',
          message: `'${fn.name}' is declared but never called`,
          range: createRange(fn.line, 0, fn.line, lines[fn.line].length),
          code: 'unused-fn'
        });
      }
    }
    return issues;
  }

  // ── Unused imports → INFO ───────────────────────────────────────────────
  private detectUnusedImports(content: string, lines: string[]): Issue[] {
    const issues: Issue[] = [];

    lines.forEach((line, idx) => {
      if (!line.trim().startsWith('import')) {
        return;
      }
      // Skip type-only imports
      if (line.includes('import type') || line.includes('type {')) {
        return;
      }

      // Named imports: import { X, Y } from '...'
      const named = line.match(/import\s+{([^}]+)}\s+from/);
      if (named) {
        for (const raw of named[1].split(',')) {
          const name = raw.replace(/\s+as\s+\w+/, '').trim();
          if (!name) {
            continue;
          }
          const re = new RegExp(`\\b${name}\\b`, 'g');
          if ((content.match(re) || []).length <= 1) {
            issues.push({
              type: IssueType.DEAD_CODE,
              severity: 'info',
              message: `Unused import '${name}'`,
              range: createRange(idx, 0, idx, line.length),
              code: 'unused-import'
            });
          }
        }
      }

      // Default import: import X from '...'
      const def = line.match(/import\s+(\w+)\s+from/);
      if (def && !named) {
        const name = def[1];
        const re = new RegExp(`\\b${name}\\b`, 'g');
        if ((content.match(re) || []).length <= 1) {
          issues.push({
            type: IssueType.DEAD_CODE,
            severity: 'info',
            message: `Unused import '${name}'`,
            range: createRange(idx, 0, idx, line.length),
            code: 'unused-import'
          });
        }
      }
    });

    return issues;
  }
}
