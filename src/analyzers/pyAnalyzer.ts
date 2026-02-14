import { LanguageAnalyzer, Issue, DuplicateBlock, ComplexityMetrics, AIPattern } from '../types';
import { AIPatternDetector } from '../detectors/aiPattern';
import { DuplicateDetector } from '../detectors/duplicate';
import { ComplexityDetector } from '../detectors/complexity';
import { DeadCodeDetector } from '../detectors/deadCode';
import { CommentDetector } from '../detectors/comment';

export class PythonAnalyzer implements LanguageAnalyzer {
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
    // In production, use ast module or tree-sitter
    try {
      return {
        type: 'Module',
        body: this.parseSimpleAST(content),
        sourceType: 'module'
      };
    } catch (error) {
      return { type: 'Module', body: [], error: String(error) };
    }
  }

  private parseSimpleAST(content: string): unknown[] {
    const nodes: unknown[] = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (line.match(/\bdef\b|\bclass\b|\bimport\b|\bfrom\b/)) {
        nodes.push({
          type: 'Statement',
          line: index,
          content: line
        });
      }
    });
    
    return nodes;
  }

  detectDeadCode(ast: unknown, _content: string): Issue[] {
    return this.deadCodeDetector.detect(_content, ast, 'python');
  }

  detectDuplicates(_ast: unknown, content: string): DuplicateBlock[] {
    const duplicates = this.duplicateDetector.detect(content, 'python');
    return duplicates.map(dup => ({
      ...dup,
      file: 'current'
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

