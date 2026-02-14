import { Issue, IssueType } from '../types';
import { createRange } from '../utils/ast';

/**
 * Flags comment-related issues – but only when they are genuinely noisy.
 *
 * Most comment detections are INFO or HINT so they stay out of the way
 * unless the user explicitly wants to see them.
 */
export class CommentDetector {
  detect(content: string, _ast: unknown): Issue[] {
    const issues: Issue[] = [];
    const lines = content.split('\n');

    // 1. Consecutive comment blocks ≥ 20 lines → hint
    let blockStart = -1, count = 0;
    lines.forEach((line, i) => {
      const t = line.trim();
      const isComment = t.startsWith('//') || t.startsWith('#') || t.startsWith('*') || t.startsWith('/*');
      if (isComment) {
        if (blockStart === -1) { blockStart = i; }
        count++;
      } else {
        if (count >= 20) {
          issues.push({
            type: IssueType.COMMENT_NOISE,
            severity: 'hint',
            message: `${count}-line comment block – consider extracting to docs`,
            range: createRange(blockStart, 0, i - 1, 0),
            code: 'comment-block'
          });
        }
        blockStart = -1;
        count = 0;
      }
    });
    // trailing block
    if (count >= 20) {
      issues.push({
        type: IssueType.COMMENT_NOISE,
        severity: 'hint',
        message: `${count}-line comment block – consider extracting to docs`,
        range: createRange(blockStart, 0, lines.length - 1, 0),
        code: 'comment-block'
      });
    }

    // 2. File-level comment ratio > 60% and file > 150 lines → info
    const total = lines.length;
    const commentLines = lines.filter(l => {
      const t = l.trim();
      return t.startsWith('//') || t.startsWith('#') || t.startsWith('*') || t.startsWith('/*');
    }).length;
    if (total > 150 && commentLines / total > 0.6) {
      issues.push({
        type: IssueType.COMMENT_NOISE,
        severity: 'info',
        message: `${Math.round(commentLines / total * 100)}% of this file is comments`,
        range: createRange(0, 0, 0, 1),
        code: 'high-comment-ratio'
      });
    }

    return issues;
  }
}
