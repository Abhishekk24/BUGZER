import * as vscode from 'vscode';

// ---------------------------------------------------------------------------
// Issue severity tiers (from most to least critical)
// ---------------------------------------------------------------------------
//   error   → blocks production: unreachable code, security risk, crash risk
//   warning → should fix soon: high complexity, large duplicates
//   info    → nice-to-know: style, minor dead code (HIDDEN by default)
//   hint    → background hint: never shown unless user opts in
// ---------------------------------------------------------------------------

export type Severity = 'error' | 'warning' | 'info' | 'hint';

export interface Issue {
  type: IssueType;
  severity: Severity;
  message: string;       // Short, human-readable. No prefix – DiagnosticsManager adds it.
  detail?: string;       // Longer explanation for hover tooltip
  range: vscode.Range;
  code?: string;
  suggestions?: string[];
}

export enum IssueType {
  UNREACHABLE     = 'unreachable',
  SECURITY_RISK   = 'security_risk',
  HIGH_COMPLEXITY = 'high_complexity',
  DUPLICATE       = 'duplicate',
  DEAD_CODE       = 'dead_code',
  AI_PATTERN      = 'ai_pattern',
  COMMENT_NOISE   = 'comment_noise',
  BAD_PRACTICE    = 'bad_practice'
}

// Ordered from most to least critical – used by the cap algorithm
export const ISSUE_PRIORITY: IssueType[] = [
  IssueType.UNREACHABLE,
  IssueType.SECURITY_RISK,
  IssueType.HIGH_COMPLEXITY,
  IssueType.DUPLICATE,
  IssueType.DEAD_CODE,
  IssueType.AI_PATTERN,
  IssueType.COMMENT_NOISE,
  IssueType.BAD_PRACTICE
];

export interface AnalysisResult {
  file: string;
  language: string;
  score: number;
  issues: Issue[];
  metrics: CodeMetrics;
  complexityMetrics?: ComplexityMetrics[];
  bottleneckSummary: string; // One-line summary for AI agents / status bar
  timestamp: number;
}

export interface CodeMetrics {
  totalScore: number;
  complexityScore: number;
  deadCodeCount: number;
  duplicateBlocks: number;
  aiPatternCount: number;
  commentIssues: number;
  securityFlags: number;
  codeHealthIndex: number;
}

export interface DuplicateBlock {
  ranges: vscode.Range[];
  similarity: number;  // 0-1
  file: string;
  suggestedRefactor?: string;
}

export interface ComplexityMetrics {
  name?: string;
  cyclomatic: number;
  nestingDepth: number;
  functionLength: number;
  maintainabilityIndex: number;
  cognitiveLoad: number;
  parameterCount: number;
  range?: vscode.Range;
}

export interface AIPattern {
  type: string;
  confidence: number;
  indicators: string[];
  range: vscode.Range;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface LanguageAnalyzer {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parseAST(content: string): any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detectDeadCode(ast: any, content: string): Issue[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detectDuplicates(ast: any, content: string): DuplicateBlock[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detectComplexity(ast: any, content: string): ComplexityMetrics[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detectAIPatterns(ast: any, content: string): AIPattern[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  detectComments(ast: any, content: string): Issue[];
}

export interface ProjectQuality {
  overallScore: number;
  fileScores: Map<string, number>;
  garbageDensity: number;
  worstFiles: Array<{ file: string; score: number }>;
  criticalCount: number;
  warningCount: number;
  trends: QualityTrend[];
}

export interface QualityTrend {
  timestamp: number;
  score: number;
  fileCount: number;
}
