import { LanguageAnalyzer, Issue, DuplicateBlock, ComplexityMetrics, AIPattern } from '../types';
import { AIPatternDetector } from '../detectors/aiPattern';
import { DuplicateDetector } from '../detectors/duplicate';
import { ComplexityDetector } from '../detectors/complexity';
import { DeadCodeDetector } from '../detectors/deadCode';
import { CommentDetector } from '../detectors/comment';

export class JSAnalyzer implements LanguageAnalyzer {
  private aiDetector: AIPatternDetector;
  private duplicateDetector: DuplicateDetector;
  private complexityDetector: ComplexityDetector;
  private deadCodeDetector: DeadCodeDetector;
  private commentDetector: CommentDetector;

  constructor(config?: {
    maxComplexity?: number;
    maxFunctionLength?: number;
    maxNestingDepth?: number;
    maxParameters?: number;
    duplicateThreshold?: number;
  }) {
    this.aiDetector = new AIPatternDetector();
    // Create duplicate detector with configurable threshold
    this.duplicateDetector = new DuplicateDetector(config?.duplicateThreshold);
    this.complexityDetector = new ComplexityDetector(
      config?.maxComplexity,
      config?.maxFunctionLength,
      config?.maxNestingDepth,
      config?.maxParameters
    );
    this.deadCodeDetector = new DeadCodeDetector();
    this.commentDetector = new CommentDetector();
  }

  parseAST(content: string): unknown {
    // In production, use @babel/parser or typescript compiler API
    // For now, return a simple structure
    try {
      // Simple AST-like structure
      return {
        type: 'Program',
        body: this.parseSimpleAST(content),
        sourceType: 'module'
      };
    } catch (error) {
      return { type: 'Program', body: [], error: String(error) };
    }
  }

  private parseSimpleAST(content: string): unknown[] {
    // Simplified parsing - in production, use proper parser
    const nodes: unknown[] = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (line.match(/\bfunction\b|\bconst\b|\blet\b|\bvar\b|\bclass\b/)) {
        nodes.push({
          type: 'Statement',
          line: index,
          content: line
        });
      }
    });
    
    return nodes;
  }

  detectDeadCode(_ast: unknown, content: string): Issue[] {
    return this.deadCodeDetector.detect(content, _ast, 'javascript');
  }

  detectDuplicates(_ast: unknown, content: string): DuplicateBlock[] {
    const duplicates = this.duplicateDetector.detect(content, 'javascript');
    // Set file path if available
    return duplicates.map(dup => ({
      ...dup,
      file: 'current' // Will be set by caller
    }));
  }

  detectComplexity(_ast: unknown, content: string): ComplexityMetrics[] {
    return this.complexityDetector.analyze(content, _ast);
  }

  detectAIPatterns(_ast: unknown, content: string): AIPattern[] {
    return this.aiDetector.detect(content, _ast);
  }

  detectComments(_ast: unknown, content: string): Issue[] {
    return this.commentDetector.detect(content, _ast);
  }
}

