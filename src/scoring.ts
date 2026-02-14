import { CodeMetrics, AIPattern, Issue, IssueType, ComplexityMetrics } from './types';

export class ScoringEngine {
  calculateMetrics(
    aiPatterns: AIPattern[],
    deadCodeIssues: Issue[],
    duplicateBlocks: number,
    complexityMetrics: ComplexityMetrics[],
    commentIssues: Issue[],
    securityIssues: Issue[]
  ): CodeMetrics {
    // Count by type
    const deadCodeCount = deadCodeIssues.filter(i => i.type === IssueType.DEAD_CODE || i.type === IssueType.UNREACHABLE).length;
    const securityFlags = securityIssues.filter(i => i.type === IssueType.SECURITY_RISK).length;
    const aiPatternCount = aiPatterns.length;
    const commentIssuesCount = commentIssues.length;

    // Complexity penalty
    const avgComplexity = complexityMetrics.length > 0
      ? complexityMetrics.reduce((sum, m) => sum + m.cyclomatic, 0) / complexityMetrics.length
      : 0;
    const complexityScore = Math.max(0, (avgComplexity - 5) * 2);

    // Total score (100 = perfect, 0 = terrible)
    const totalScore = Math.max(0, Math.min(100,
      100
      - securityFlags * 10          // security issues are very costly
      - complexityScore * 2
      - duplicateBlocks * 1.5
      - deadCodeCount * 0.5
      - aiPatternCount * 0.3
      - commentIssuesCount * 0.2
    ));

    // Code Health Index
    const codeHealthIndex = Math.max(0, Math.min(100,
      100
      - securityFlags * 8
      - Math.max(0, (avgComplexity - 5) * 3)
      - duplicateBlocks * 2
      - deadCodeCount * 1
    ));

    return {
      totalScore,
      complexityScore,
      deadCodeCount,
      duplicateBlocks,
      aiPatternCount,
      commentIssues: commentIssuesCount,
      securityFlags,
      codeHealthIndex
    };
  }

  getScoreColor(score: number): string {
    if (score >= 85) { return 'green'; }
    if (score >= 70) { return 'yellow'; }
    return 'red';
  }

  getScoreLabel(score: number): string {
    if (score >= 90) { return 'Excellent'; }
    if (score >= 75) { return 'Good'; }
    if (score >= 60) { return 'Fair'; }
    if (score >= 40) { return 'Needs Work'; }
    return 'Critical';
  }
}
