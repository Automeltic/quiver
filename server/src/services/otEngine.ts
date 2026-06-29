import { OTOperation } from '../types';

interface OTDocument {
  content: string;
  version: number;
}

export class OTEngine {
  private documents: Map<string, OTDocument> = new Map();

  getDocument(snippetId: string): OTDocument | undefined {
    return this.documents.get(snippetId);
  }

  setDocument(snippetId: string, content: string, version: number) {
    this.documents.set(snippetId, { content, version });
  }

  applyOperation(snippetId: string, ops: OTOperation[]): { content: string; version: number } | null {
    const doc = this.documents.get(snippetId);
    if (!doc) return null;

    let content = doc.content;
    for (const op of ops) {
      content = this.applySingleOp(content, op);
    }

    const newVersion = doc.version + 1;
    this.documents.set(snippetId, { content, version: newVersion });
    return { content, version: newVersion };
  }

  private applySingleOp(content: string, op: OTOperation): string {
    if (op.type === 'insert') {
      return content.slice(0, op.pos) + (op.text || '') + content.slice(op.pos);
    } else if (op.type === 'delete') {
      return content.slice(0, op.pos) + content.slice(op.pos + (op.length || 0));
    }
    return content;
  }

  transformOps(ops: OTOperation[], against: OTOperation[]): OTOperation[] {
    return ops.map(op => {
      let transformed = { ...op };
      for (const other of against) {
        transformed = this.transformSingle(transformed, other);
      }
      return transformed;
    });
  }

  private transformSingle(op: OTOperation, against: OTOperation): OTOperation {
    if (against.type === 'insert') {
      if (op.pos >= against.pos) {
        return { ...op, pos: op.pos + (against.text?.length || 0) };
      }
      return op;
    } else if (against.type === 'delete') {
      const delEnd = against.pos + (against.length || 0);
      if (op.pos >= delEnd) {
        return { ...op, pos: op.pos - (against.length || 0) };
      }
      if (op.pos >= against.pos && op.pos < delEnd) {
        return { ...op, pos: against.pos };
      }
      return op;
    }
    return op;
  }

  composeOps(ops1: OTOperation[], ops2: OTOperation[]): OTOperation[] {
    const result: OTOperation[] = [...ops1];
    for (const op of ops2) {
      const transformed = this.transformOps([op], result);
      result.push(...transformed);
    }
    return result;
  }
}

export const otEngine = new OTEngine();
