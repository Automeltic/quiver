import { describe, it, expect } from 'vitest';
import { OTEngine } from '../src/services/otEngine';

describe('OTEngine', () => {
  const engine = new OTEngine();

  it('should apply insert operation', () => {
    engine.setDocument('test1', 'hello', 0);
    const result = engine.applyOperation('test1', [{ type: 'insert', pos: 5, text: ' world' }]);
    expect(result?.content).toBe('hello world');
    expect(result?.version).toBe(1);
  });

  it('should apply delete operation', () => {
    engine.setDocument('test2', 'hello world', 0);
    const result = engine.applyOperation('test2', [{ type: 'delete', pos: 5, length: 6 }]);
    expect(result?.content).toBe('hello');
  });

  it('should transform ops against concurrent ops', () => {
    const op1: any = { type: 'insert', pos: 0, text: 'a' };
    const op2: any = { type: 'insert', pos: 0, text: 'b' };
    const transformed = engine.transformOps([op2], [op1]);
    expect(transformed[0].pos).toBe(1);
  });

  it('should handle multiple operations', () => {
    engine.setDocument('test3', '', 0);
    const result = engine.applyOperation('test3', [
      { type: 'insert', pos: 0, text: 'abc' },
      { type: 'insert', pos: 3, text: 'def' },
    ]);
    expect(result?.content).toBe('abcdef');
  });
});
