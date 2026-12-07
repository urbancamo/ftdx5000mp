import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the outline the site loads sections through', () => {
  // Vite's dev server serves JSON as a JavaScript module but leaves a dynamic import's `with: { type: 'json' }` in
  // place, so the browser rejects every section ("Expected a JSON module script"). A build hides this by bundling.
  it('imports each section without an import attribute', () => {
    const source = readFileSync(new URL('./outline.generated.ts', import.meta.url), 'utf8');
    const loaders = source.match(/import\('\.\.\/content\/[^)]*\)/g) ?? [];
    expect(loaders.length).toBeGreaterThan(80);
    expect(loaders.filter((l) => l.includes('with'))).toEqual([]);
  });
});
