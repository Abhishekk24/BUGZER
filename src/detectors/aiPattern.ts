import { AIPattern } from '../types';
import { createRange } from '../utils/ast';

/**
 * Detects patterns commonly found in AI-generated / copy-pasted code.
 *
 * Only high-confidence patterns bubble up.
 */
export class AIPatternDetector {
  private readonly commentPatterns = [
    /This function does/i,
    /In summary/i,
    /Handles the scenario/i,
    /This method is responsible for/i,
    /The following code/i,
    /As we can see/i,
    /It is important to note/i
  ];

  private readonly namePatterns = [
    /processThisDataFunctionHandler/i,
    /handleThisRequestV\d+/i,
    /processDataFunction/i,
    /handlerFunction/i,
    /utilityFunction/i
  ];

  detect(content: string, _ast: unknown): AIPattern[] {
    const patterns: AIPattern[] = [];
    const lines = content.split('\n');

    // 1. AI-style verbose comments
    lines.forEach((line, i) => {
      const trimmed = line.trim();
      if (!(trimmed.startsWith('//') || trimmed.startsWith('#'))) {
        return;
      }
      for (const re of this.commentPatterns) {
        if (re.test(trimmed)) {
          patterns.push({
            type: 'verbose_comment',
            confidence: 0.75,
            indicators: ['AI-style explanatory comment'],
            range: createRange(i, 0, i, line.length)
          });
          break; // one match per line
        }
      }
    });

    // 2. Suspicious function names
    lines.forEach((line, i) => {
      for (const re of this.namePatterns) {
        if (re.test(line)) {
          patterns.push({
            type: 'ai_fn_name',
            confidence: 0.8,
            indicators: ['AI-generated function name'],
            range: createRange(i, 0, i, line.length)
          });
          break;
        }
      }
    });

    // 3. Massive pasted blocks (>250 lines in single braces)
    let braces = 0, blockStart = 0, inBlock = false;
    lines.forEach((line, i) => {
      braces += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      if (braces > 0 && !inBlock) { inBlock = true; blockStart = i; }
      if (braces === 0 && inBlock) {
        inBlock = false;
        if (i - blockStart > 250) {
          patterns.push({
            type: 'massive_block',
            confidence: 0.9,
            indicators: [`${i - blockStart}-line code block – likely pasted`],
            range: createRange(blockStart, 0, i, 0)
          });
        }
      }
    });

    return patterns;
  }

  /** Sum up a garbage-density score (0-100) from detected patterns */
  calculateGarbageScore(patterns: AIPattern[]): number {
    const weights: Record<string, number> = {
      verbose_comment: 3,
      ai_fn_name: 8,
      massive_block: 15
    };
    let score = 0;
    for (const p of patterns) {
      score += p.confidence * (weights[p.type] || 3);
    }
    return Math.min(100, score);
  }
}
