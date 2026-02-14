import { Token } from './tokenizer';
import { HashUtils } from './hashing';

export interface CodeFingerprint {
  hash: number;
  tokens: string[];
  minHash: number[];
  shingles: string[];
}

export class FingerprintGenerator {
  static generate(content: string, tokens: Token[]): CodeFingerprint {
    const tokenValues = tokens.map(t => t.value);
    const shingles = this.createShingles(tokenValues, 5);
    const minHash = HashUtils.minHash(shingles);
    const hash = HashUtils.hash(tokenValues.join(' '));
    
    return {
      hash,
      tokens: tokenValues,
      minHash,
      shingles
    };
  }

  static createShingles(tokens: string[], size: number = 5): string[] {
    const shingles: string[] = [];
    for (let i = 0; i <= tokens.length - size; i++) {
      const shingle = tokens.slice(i, i + size).join(' ');
      shingles.push(shingle);
    }
    return shingles;
  }

  static compare(fp1: CodeFingerprint, fp2: CodeFingerprint): number {
    // Use MinHash for fast similarity estimation
    const minHashSimilarity = HashUtils.jaccardSimilarity(fp1.minHash, fp2.minHash);
    
    // Use LCS for more accurate comparison
    const lcsSimilarity = HashUtils.similarity(fp1.tokens, fp2.tokens);
    
    // Weighted average
    return (minHashSimilarity * 0.3 + lcsSimilarity * 0.7) * 100;
  }
}

