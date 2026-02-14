import * as vscode from 'vscode';
import { DuplicateBlock } from '../types';
import { Tokenizer } from '../utils/tokenizer';
import { FingerprintGenerator } from '../utils/fingerprint';
import { createRange } from '../utils/ast';

export class DuplicateDetector {
  private readonly threshold: number;  // 0-1
  private readonly minLines = 15;      // ignore small blocks

  constructor(thresholdPercent?: number) {
    this.threshold = (thresholdPercent ?? 85) / 100;
  }

  detect(content: string, language: string): DuplicateBlock[] {
    const lines = content.split('\n');
    if (lines.length < this.minLines * 2) {
      return []; // file too small to have meaningful duplicates
    }

    const tokens = Tokenizer.tokenize(content, language);
    const simpleTokens = tokens.map(t => ({ line: t.line, value: t.value }));
    const blocks = this.extractBlocks(lines, simpleTokens);

    const fps = blocks.map(b => ({
      block: b,
      fp: FingerprintGenerator.generate(
        b.content,
        b.tokens.map(t => ({ type: 'token', value: t.value, line: t.line, column: 0 }))
      )
    }));

    const dupes: DuplicateBlock[] = [];

    for (let i = 0; i < fps.length; i++) {
      for (let j = i + 1; j < fps.length; j++) {
        const sim = FingerprintGenerator.compare(fps[i].fp, fps[j].fp) / 100;
        if (sim >= this.threshold) {
          dupes.push({
            ranges: [fps[i].block.range, fps[j].block.range],
            similarity: Math.min(1, sim),
            file: '',
            suggestedRefactor: 'Extract shared logic into a helper function'
          });
        }
      }
    }

    return dupes;
  }

  private extractBlocks(lines: string[], tokens: Array<{ line: number; value: string }>): Array<{
    content: string;
    tokens: Array<{ line: number; value: string }>;
    range: vscode.Range;
  }> {
    const blocks: Array<{ content: string; tokens: Array<{ line: number; value: string }>; range: vscode.Range }> = [];
    let start = 0, braces = 0, inBlock = false;

    for (let i = 0; i < lines.length; i++) {
      const opens = (lines[i].match(/{/g) || []).length;
      const closes = (lines[i].match(/}/g) || []).length;

      if (!inBlock && opens > 0) {
        inBlock = true;
        start = i;
        braces = 0;
      }
      if (inBlock) {
        braces += opens - closes;
        if (braces === 0) {
          inBlock = false;
          const len = i - start + 1;
          if (len >= this.minLines) {
            const content = lines.slice(start, i + 1).join('\n');
            // Skip trivial blocks (mostly whitespace / braces)
            if (content.replace(/[\s{}();]/g, '').length > 80) {
              blocks.push({
                content,
                tokens: tokens.filter(t => t.line >= start && t.line <= i),
                range: createRange(start, 0, i, lines[i].length)
              });
            }
          }
        }
      }
    }
    return blocks;
  }
}
