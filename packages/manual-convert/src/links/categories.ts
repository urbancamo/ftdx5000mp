// Every kind of thing that is linked, in the order they are tried.
import type { ManualSection } from '@ftdx5000/library';
import { menu } from './menu.ts';
import { pageReferences } from './pages.ts';
import type { Category } from './types.ts';

export const categoriesFor = (sections: ManualSection[]): Category[] => [menu, pageReferences(sections)];
