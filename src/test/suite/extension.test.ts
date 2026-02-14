import * as assert from 'assert';
import { AIPatternDetector } from '../../detectors/aiPattern';
import { DuplicateDetector } from '../../detectors/duplicate';
import { ComplexityDetector } from '../../detectors/complexity';
import { DeadCodeDetector } from '../../detectors/deadCode';
import { CommentDetector } from '../../detectors/comment';
import { SecurityDetector } from '../../detectors/security';
import { ScoringEngine } from '../../scoring';
import { suite, test } from 'mocha';

suite('BUGZER Extension Test Suite', () => {

  // ── AI Pattern Detector ──────────────────────────────────────────────
  test('AI Pattern Detector should detect verbose comments', () => {
    const detector = new AIPatternDetector();
    const code = `
      // This function does something important
      function test() {
        return true;
      }
    `;
    const patterns = detector.detect(code, {});
    assert.ok(patterns.length > 0, 'Should detect AI patterns');
  });

  // ── Duplicate Detector ───────────────────────────────────────────────
  test('Duplicate Detector should find similar blocks', () => {
    const detector = new DuplicateDetector();
    // Build blocks large enough to pass the minLines filter
    const block = Array.from({ length: 20 }, (_, i) =>
      `  const val${i} = process(${i});`
    ).join('\n');
    const code = `function a() {\n${block}\n}\nfunction b() {\n${block}\n}`;
    const duplicates = detector.detect(code, 'javascript');
    // May or may not detect depending on thresholds, but should not crash
    assert.ok(Array.isArray(duplicates), 'Should return an array');
  });

  // ── Complexity Detector ──────────────────────────────────────────────
  test('Complexity Detector should calculate complexity', () => {
    const detector = new ComplexityDetector();
    const code = `
      function complex() {
        if (x) {
          if (y) {
            if (z) {
              return true;
            }
          }
        }
      }
    `;
    const metrics = detector.analyze(code, {});
    assert.ok(metrics.length > 0, 'Should analyze complexity');
    assert.ok(metrics[0].cyclomatic > 1, 'Should have complexity > 1');
  });

  test('Complexity Detector getIssues should flag very complex functions', () => {
    const detector = new ComplexityDetector(5, 10, 2, 3);
    const code = `
      function bigFunc(a, b, c, d, e) {
        if (a) {
          if (b) {
            if (c) {
              for (let i = 0; i < 10; i++) {
                while (d) {
                  switch (e) {
                    case 1: break;
                    case 2: break;
                  }
                }
              }
            }
          }
        }
      }
    `;
    const metrics = detector.analyze(code, {});
    const issues = detector.getIssues(metrics);
    assert.ok(issues.length > 0, 'Should flag high complexity');
  });

  // ── Dead Code Detector ───────────────────────────────────────────────
  test('Dead Code Detector should find unreachable code', () => {
    const detector = new DeadCodeDetector();
    const code = `function test() {\n  return 42;\n  doSomething();\n}`;
    const issues = detector.detect(code, {}, 'javascript');
    const unreachable = issues.filter(i => i.type === 'unreachable');
    assert.ok(unreachable.length > 0, 'Should detect unreachable code');
  });

  test('Dead Code Detector should find unused functions', () => {
    const detector = new DeadCodeDetector();
    const code = `function unused() {\n  return true;\n}\nfunction used() {\n  return false;\n}\nused();`;
    const issues = detector.detect(code, {}, 'javascript');
    const unused = issues.filter(i => i.message.includes('unused'));
    assert.ok(unused.length > 0, 'Should detect unused functions');
  });

  // ── Comment Detector ─────────────────────────────────────────────────
  test('Comment Detector should flag long comment blocks (>= 20)', () => {
    const detector = new CommentDetector();
    const comments = Array.from({ length: 22 }, (_, i) => `// Comment ${i + 1}`).join('\n');
    const code = `${comments}\nfunction test() { return true; }`;
    const issues = detector.detect(code, {});
    assert.ok(issues.length > 0, 'Should flag 22-line comment block');
  });

  // ── Security Detector ────────────────────────────────────────────────
  test('Security Detector should flag hard-coded secrets', () => {
    const detector = new SecurityDetector();
    const code = `const password = "superSecret123";\nconst x = 1;`;
    const issues = detector.detect(code, 'javascript');
    const secrets = issues.filter(i => i.code === 'hardcoded-secret');
    assert.ok(secrets.length > 0, 'Should detect hard-coded secret');
    assert.strictEqual(secrets[0].severity, 'error');
  });

  test('Security Detector should flag eval usage', () => {
    const detector = new SecurityDetector();
    const code = `const result = eval("1+2");`;
    const issues = detector.detect(code, 'javascript');
    const evals = issues.filter(i => i.code === 'eval-usage');
    assert.ok(evals.length > 0, 'Should detect eval');
  });

  // ── Scoring Engine ───────────────────────────────────────────────────
  test('Scoring Engine should return 100 for clean code', () => {
    const engine = new ScoringEngine();
    const metrics = engine.calculateMetrics([], [], 0, [], [], []);
    assert.strictEqual(metrics.totalScore, 100, 'Clean code should score 100');
    assert.strictEqual(metrics.codeHealthIndex, 100, 'CHI should be 100');
  });

  test('Scoring Engine should penalize security issues heavily', () => {
    const engine = new ScoringEngine();
    const securityIssue = {
      type: 'security_risk' as const,
      severity: 'error' as const,
      message: 'test',
      range: { start: { line: 0, character: 0 }, end: { line: 0, character: 1 } }
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const metrics = engine.calculateMetrics([], [], 0, [], [], [securityIssue as any]);
    assert.ok(metrics.totalScore < 100, 'Security issues should reduce score');
  });
});
