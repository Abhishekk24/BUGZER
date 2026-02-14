export class HashUtils {
  // Simple hash function for token fingerprinting
  static hash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  // MinHash implementation for similarity detection
  static minHash(shingles: string[], numHashes: number = 128): number[] {
    const hashes: number[] = [];
    
    for (let i = 0; i < numHashes; i++) {
      let minHash = Infinity;
      for (const shingle of shingles) {
        const hash = this.hash(shingle + i.toString());
        minHash = Math.min(minHash, hash);
      }
      hashes.push(minHash);
    }
    
    return hashes;
  }

  // Jaccard similarity using MinHash
  static jaccardSimilarity(hash1: number[], hash2: number[]): number {
    if (hash1.length !== hash2.length) {
      return 0;
    }
    
    let matches = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] === hash2[i]) {
        matches++;
      }
    }
    
    return matches / hash1.length;
  }

  // LCS (Longest Common Subsequence) for exact matching
  static lcs(str1: string[], str2: string[]): number {
    const m = str1.length;
    const n = str2.length;
    const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
    
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }
    
    return dp[m][n];
  }

  // Calculate similarity percentage
  static similarity(str1: string[], str2: string[]): number {
    const lcsLength = this.lcs(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);
    return maxLength > 0 ? (lcsLength / maxLength) * 100 : 0;
  }
}

