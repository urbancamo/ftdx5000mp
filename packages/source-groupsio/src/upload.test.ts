import { describe, expect, it } from 'vitest';
import { batches } from './upload.ts';

describe('batches for upload', () => {
  const docs = ['a', 'bb', 'ccc', 'd'].map((x) => ({ x }));
  it('keep every document, in order, each batch within the size allowed as JSON', () => {
    const out = batches(docs, 22);
    expect(out.flatMap((b) => JSON.parse(b) as unknown[])).toEqual(docs);
    expect(out.length).toBeGreaterThan(1);
    expect(out.every((b) => b.length <= 22)).toBe(true);
  });
  it('send a document that is too big by itself rather than drop it', () => {
    expect(batches([{ x: 'long long long' }, { x: 'b' }], 10).map((b) => JSON.parse(b))).toEqual([[{ x: 'long long long' }], [{ x: 'b' }]]);
  });
});
