import { LanguageAnalyzer } from './types';
import { JSAnalyzer } from './analyzers/jsAnalyzer';
import { PythonAnalyzer } from './analyzers/pyAnalyzer';
import { RustAnalyzer } from './analyzers/rustAnalyzer';

export class AnalyzerRegistry {
  private analyzers: Map<string, LanguageAnalyzer> = new Map();
  private config: {
    maxComplexity?: number;
    maxFunctionLength?: number;
    maxNestingDepth?: number;
    maxParameters?: number;
    duplicateThreshold?: number;
  };

  constructor(config?: {
    maxComplexity?: number;
    maxFunctionLength?: number;
    maxNestingDepth?: number;
    maxParameters?: number;
    duplicateThreshold?: number;
  }) {
    this.config = config || {};
    this.initialize();
  }

  private initialize(): void {
    // JavaScript/TypeScript
    this.analyzers.set('javascript', new JSAnalyzer(this.config));
    this.analyzers.set('typescript', new JSAnalyzer(this.config));
    this.analyzers.set('javascriptreact', new JSAnalyzer(this.config));
    this.analyzers.set('typescriptreact', new JSAnalyzer(this.config));

    // Python
    this.analyzers.set('python', new PythonAnalyzer(this.config));

    // Rust
    this.analyzers.set('rust', new RustAnalyzer(this.config));
  }

  get(language: string): LanguageAnalyzer | null {
    return this.analyzers.get(language.toLowerCase()) || null;
  }

  getSupportedLanguages(): string[] {
    return Array.from(this.analyzers.keys());
  }

  isSupported(language: string): boolean {
    return this.analyzers.has(language.toLowerCase());
  }
}

