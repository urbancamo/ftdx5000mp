// Accessories, by model name.
import { entriesOf, type Item } from './catalogue.ts';
import { named } from './words.ts';
import type { Category } from './types.ts';

const ACCESSORIES: (Item & { words: string[] })[] = [
  { id: 'fh-2', name: 'FH-2 Remote Control Keypad', words: ['FH-2'],
    at: ['fh-2-switches', 'accessories-options#supplied-accessories'] },
  { id: 'mh-31b8', name: 'MH-31B8 Hand Microphone', words: ['MH-31B8'],
    at: ['accessories-options#supplied-accessories', 'rotator-frequency-navigation#using-the-microphone-up-dwn-switches'] },
  { id: 'dmu-2000', name: 'DMU-2000 Data Management Unit', words: ['DMU-2000'],
    at: ['accessories-options#available-options'] },
  { id: 'sm-5000', name: 'SM-5000 Station Monitor', words: ['SM-5000'],
    at: ['accessories-options#available-options'] },
  { id: 'sp-2000', name: 'SP-2000 External Speaker', words: ['SP-2000'],
    at: ['accessories-options#available-options'] },
  { id: 'md-200a8x', name: 'MD-200A8X Desk-Top Microphone', words: ['MD-200A8X'],
    at: ['accessories-options#available-options'] },
  { id: 'yh-77sta', name: 'YH-77STA Stereo Headphone', words: ['YH-77STA'],
    at: ['accessories-options#available-options'] },
  { id: 'vl-1000', name: 'VL-1000 Linear Amplifier', words: ['VL-1000'],
    at: ['installation-connections#vl-1000-linear-amplifier-interconnections', 'accessories-options#available-options'] },
];

export const accessories: Category = {
  id: 'accessory', entries: (sections) => entriesOf('accessory', ACCESSORIES, sections), find: named('accessory', ACCESSORIES),
};
