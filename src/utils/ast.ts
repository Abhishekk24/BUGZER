import * as vscode from 'vscode';

export interface ASTNode {
  type: string;
  range?: vscode.Range;
  children?: ASTNode[];
  [key: string]: unknown;
}

export class ASTCache {
  private cache: Map<string, { ast: unknown; timestamp: number }> = new Map();
  private readonly ttl = 60000; // 1 minute

  get(file: string): unknown | null {
    const entry = this.cache.get(file);
    if (!entry) {
      return null;
    }
    
    const age = Date.now() - entry.timestamp;
    if (age > this.ttl) {
      this.cache.delete(file);
      return null;
    }
    
    return entry.ast;
  }

  set(file: string, ast: unknown): void {
    this.cache.set(file, { ast, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }

  invalidate(file: string): void {
    this.cache.delete(file);
  }
}

export function createRange(startLine: number, startChar: number, endLine: number, endChar: number): vscode.Range {
  return new vscode.Range(
    new vscode.Position(startLine, startChar),
    new vscode.Position(endLine, endChar)
  );
}

export function getNodeRange(node: unknown, _content: string): vscode.Range | null {
  const nodeObj = node as { loc?: { start: { line: number; column: number }; end: { line: number; column: number } }; range?: [number, number, number, number] };
  if (nodeObj.loc) {
    return createRange(
      nodeObj.loc.start.line - 1,
      nodeObj.loc.start.column,
      nodeObj.loc.end.line - 1,
      nodeObj.loc.end.column
    );
  }
  if (nodeObj.range) {
    return createRange(
      nodeObj.range[0],
      nodeObj.range[1],
      nodeObj.range[2],
      nodeObj.range[3]
    );
  }
  return null;
}

