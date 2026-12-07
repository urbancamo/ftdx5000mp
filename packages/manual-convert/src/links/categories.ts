// Every kind of thing that is linked. Where two matches start at the same place the longer wins, then the earlier here.
import type { ManualSection } from '@ftdx5000/library';
import { accessories } from './accessories.ts';
import { connectors } from './connectors.ts';
import { controls } from './controls.ts';
import { features } from './features.ts';
import { indications } from './indications.ts';
import { menu } from './menu.ts';
import { modes } from './modes.ts';
import { pageReferences } from './pages.ts';
import type { Category } from './types.ts';

export const categoriesFor = (sections: ManualSection[]): Category[] =>
  [menu, pageReferences(sections), controls, connectors, indications, accessories, features, modes];
