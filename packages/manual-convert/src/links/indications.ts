// Display indications: only the manual's own display icon (`code` in the content), or a quoted name followed by "icon"
// or "indicator". The same words in running text mean the feature or the mode.
import { entriesOf, type Item } from './catalogue.ts';
import type { Category, Found } from './types.ts';

const INDICATIONS: (Item & { words: string[] })[] = [
  { id: 'nar', name: 'NAR indicator', words: ['NAR'],
    at: ['display-indications#vfo-a-nar', 'display-indications#vfo-b-nar'] },
  { id: 'nb-w', name: 'NB indicator', words: ['NB W', 'NB'],
    at: ['display-indications#vfo-a-nb-w', 'display-indications#vfo-b-nb-w'] },
  { id: 'mode', name: 'Mode indicators', words: ['LSB', 'USB', 'CW', 'AM', 'FM', 'RTTY', 'PKT'],
    at: ['display-indications#vfo-a-mode-indicators', 'display-indications#vfo-b-mode-indicators'] },
  { id: 'moni', name: 'MONI indicator', words: ['MONI'],
    at: ['display-indications#moni-indicator'] },
  { id: 'keyer', name: 'KEYER indicator', words: ['KEYER'],
    at: ['display-indications#keyer-indicator'] },
  { id: 'bk-in', name: 'BK-IN indicator', words: ['BK-IN'],
    at: ['display-indications#bk-in-indicator'] },
  { id: 'proc', name: 'PROC indicator', words: ['PROC'],
    at: ['display-indications#proc-indicator'] },
  { id: 'tuner', name: 'TUNER indicator', words: ['TUNER'],
    at: ['display-indications#tuner-indicator'] },
  { id: 'hi-swr', name: 'HI-SWR indicator', words: ['HI-SWR'],
    at: ['display-indications#hi-swr-indicator'] },
  { id: 'play', name: 'PLAY indicator', words: ['PLAY'],
    at: ['display-indications#play-indicator'] },
  { id: 'rec', name: 'REC indicator', words: ['REC'],
    at: ['display-indications#rec-indicator'] },
  { id: 'mic-eq', name: 'MIC EQ indicator', words: ['MIC EQ'],
    at: ['display-indications#mic-eq-indicator'] },
  { id: 'class-a', name: 'CLASS-A indicator', words: ['CLASS-A'],
    at: ['display-indications#class-a-indicator'] },
  { id: 'clar', name: 'CLAR indicator', words: ['CLAR'],
    at: ['display-indications#clar-indicator'] },
  { id: 'mr', name: 'M R indicator', words: ['M R', 'MR'],
    at: ['display-indications#mr-indicator'] },
  { id: 'mt', name: 'M T indicator', words: ['M T', 'MT'],
    at: ['display-indications#mt-indicator'] },
];

const idOf = (word: string) => INDICATIONS.find((i) => i.words.includes(word.trim()))?.id;

export const indications: Category = {
  id: 'indication',
  entries: (sections) => entriesOf('indication', INDICATIONS, sections),
  find(plain, _entries, { code }) {
    const found: Found[] = [];
    const add = (start: number, end: number) => {
      const id = idOf(plain.slice(start, end));
      if (id && !found.some((f) => f.start === start)) found.push({ start, end, to: `indication/${id}` });
    };
    for (const [start, end] of code) add(start, end);
    for (const m of plain.matchAll(/[“"]([^”"\n]{1,10})[”"](?=\s*(?:icon|indicator|indication|annunciator)s?\b)/g)) add(m.index + 1, m.index + 1 + m[1]!.length);
    return { found, skipped: [] };
  },
};
