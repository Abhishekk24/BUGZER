export interface Token {
  type: string;
  value: string;
  line: number;
  column: number;
}

export class Tokenizer {
  static tokenize(content: string, language: string): Token[] {
    switch (language.toLowerCase()) {
      case 'javascript':
      case 'typescript':
        return this.tokenizeJS(content);
      case 'python':
        return this.tokenizePython(content);
      case 'rust':
        return this.tokenizeRust(content);
      default:
        return this.tokenizeGeneric(content);
    }
  }

  private static tokenizeJS(content: string): Token[] {
    const tokens: Token[] = [];
    const lines = content.split('\n');
    
    // Simple tokenizer - in production, use proper parser
    const jsKeywords = /\b(function|const|let|var|if|else|for|while|return|class|interface|type|import|export)\b/g;
    // eslint-disable-next-line no-useless-escape
    const operators = /[+\-*/=<>!&|{}();,\[\]]/g;
    
    lines.forEach((line, lineNum) => {
      let match;
      
      // Keywords
      while ((match = jsKeywords.exec(line)) !== null) {
        tokens.push({
          type: 'keyword',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
      
      // Operators
      while ((match = operators.exec(line)) !== null) {
        tokens.push({
          type: 'operator',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
    });
    
    return tokens;
  }

  private static tokenizePython(content: string): Token[] {
    const tokens: Token[] = [];
    const lines = content.split('\n');
    
    const pyKeywords = /\b(def|class|if|else|elif|for|while|return|import|from|try|except|with|async|await)\b/g;
    // eslint-disable-next-line no-useless-escape
    const operators = /[+\-*/=<>!&|{}();,\[\]]/g;
    
    lines.forEach((line, lineNum) => {
      let match;
      
      while ((match = pyKeywords.exec(line)) !== null) {
        tokens.push({
          type: 'keyword',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
      
      while ((match = operators.exec(line)) !== null) {
        tokens.push({
          type: 'operator',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
    });
    
    return tokens;
  }

  private static tokenizeRust(content: string): Token[] {
    const tokens: Token[] = [];
    const lines = content.split('\n');
    
    const rustKeywords = /\b(fn|let|mut|const|struct|enum|impl|trait|if|else|for|while|match|return|use|pub|async|await)\b/g;
    // eslint-disable-next-line no-useless-escape
    const operators = /[+\-*/=<>!&|{}();,\[\]]/g;
    
    lines.forEach((line, lineNum) => {
      let match;
      
      while ((match = rustKeywords.exec(line)) !== null) {
        tokens.push({
          type: 'keyword',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
      
      while ((match = operators.exec(line)) !== null) {
        tokens.push({
          type: 'operator',
          value: match[0],
          line: lineNum,
          column: match.index
        });
      }
    });
    
    return tokens;
  }

  private static tokenizeGeneric(content: string): Token[] {
    const tokens: Token[] = [];
    const lines = content.split('\n');
    
    lines.forEach((line, lineNum) => {
      const words = line.split(/\s+/);
      words.forEach((word, wordIndex) => {
        if (word.trim()) {
          tokens.push({
            type: 'word',
            value: word,
            line: lineNum,
            column: wordIndex
          });
        }
      });
    });
    
    return tokens;
  }

  static createShingles(tokens: Token[], size: number = 5): string[] {
    const shingles: string[] = [];
    for (let i = 0; i <= tokens.length - size; i++) {
      const shingle = tokens.slice(i, i + size)
        .map(t => t.value)
        .join(' ');
      shingles.push(shingle);
    }
    return shingles;
  }
}

