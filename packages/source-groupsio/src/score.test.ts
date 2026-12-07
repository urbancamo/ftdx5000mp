import { describe, expect, it } from 'vitest';
import { score, type Labels } from './score.ts';
import type { PilotResult } from './pilot.ts';

const result = (relevant: boolean) => ({ thread: { subject: 's' }, triage: { relevant, kind: 'setup', outcome: 'confirmed' } }) as unknown as PilotResult;
// 8 threads kept by triage, 2 dropped.
const results = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [String(i), result(i < 8)]));

describe('score', () => {
  it('weights each side by how much of it was reviewed', () => {
    // 2 of 8 kept reviewed (both right); both dropped reviewed (one should have been kept).
    const labels: Labels = { 0: { keep: 'keep' }, 1: { keep: 'keep' }, 8: { keep: 'keep' }, 9: { keep: 'drop' } };
    const s = score(labels, results);
    expect(s.labelled).toBe(4);
    expect(s.precision).toBe(1);
    expect(s.recall).toBeCloseTo(8 / 9); // 8 true keeps estimated, 1 missed
  });

  it('gives no recall when none of the dropped threads were reviewed', () => {
    expect(score({ 0: { keep: 'keep' } }, results).recall).toBeUndefined();
  });
});
