import { Issue, IssueType } from '../types';
import { createRange } from '../utils/ast';

/**
 * Lightweight security/bottleneck checks that flag real production risks.
 * These are always severity: error or warning.
 */
export class SecurityDetector {
  detect(content: string, language: string): Issue[] {
    const issues: Issue[] = [];
    const lines = content.split('\n');

    lines.forEach((line, i) => {
      const trimmed = line.trim();

      // Skip comment lines
      if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('*')) {
        return;
      }

      // ── Hard-coded secrets ───────────────────────────────────────────
      if (/(?:password|secret|api_?key|token|auth)\s*[:=]\s*['"][^'"]{4,}/i.test(trimmed)) {
        issues.push({
          type: IssueType.SECURITY_RISK,
          severity: 'error',
          message: 'Possible hard-coded secret – use environment variables',
          range: createRange(i, 0, i, line.length),
          code: 'hardcoded-secret'
        });
      }

      // ── eval / exec ─────────────────────────────────────────────────
      if (/\beval\s*\(/.test(trimmed) || /\bexec\s*\(/.test(trimmed)) {
        issues.push({
          type: IssueType.SECURITY_RISK,
          severity: 'warning',
          message: 'eval/exec is a security risk – avoid dynamic code execution',
          range: createRange(i, 0, i, line.length),
          code: 'eval-usage'
        });
      }

      // ── console.log in production code ──────────────────────────────
      if (/\bconsole\.(log|debug|info)\s*\(/.test(trimmed) && (language === 'typescript' || language === 'javascript')) {
        issues.push({
          type: IssueType.BAD_PRACTICE,
          severity: 'hint',
          message: 'Remove console.log before shipping to production',
          range: createRange(i, 0, i, line.length),
          code: 'console-log'
        });
      }

      // ── TODO / FIXME / HACK in production ───────────────────────────
      if (/\b(TODO|FIXME|HACK|XXX)\b/i.test(trimmed)) {
        issues.push({
          type: IssueType.BAD_PRACTICE,
          severity: 'hint',
          message: `Resolve ${trimmed.match(/\b(TODO|FIXME|HACK|XXX)\b/i)?.[0]} before production`,
          range: createRange(i, 0, i, line.length),
          code: 'todo-fixme'
        });
      }

      // ── any type in TypeScript ──────────────────────────────────────
      if (language === 'typescript' || language === 'typescriptreact') {
        if (/:\s*any\b/.test(trimmed) && !trimmed.startsWith('//')) {
          issues.push({
            type: IssueType.BAD_PRACTICE,
            severity: 'info',
            message: 'Avoid `any` – use a specific type for safety',
            range: createRange(i, 0, i, line.length),
            code: 'ts-any'
          });
        }
      }
    });

    return issues;
  }
}
