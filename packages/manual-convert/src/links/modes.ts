// Operating modes. Like features: once in a section, never in a table. Parts of other names (MODE-CW, [CW]) are not
// the mode.
import { entriesOf, type Item } from './catalogue.ts';
import { named, PROSE_ONLY } from './words.ts';
import type { Category } from './types.ts';

const MODES: (Item & { words: string[] })[] = [
  { id: 'cw', name: 'CW', words: ['CW'],
    at: ['cw-straight-key', 'cw-electronic-keyer', 'cw-keyer-weight-mode', 'cw-convenience'] },
  { id: 'ssb', name: 'SSB', words: ['SSB', 'LSB', 'USB'],
    at: ['ssb-am-transmission'] },
  { id: 'am', name: 'AM', words: ['AM'],
    at: ['ssb-am-transmission'] },
  { id: 'fm', name: 'FM', words: ['FM'],
    at: ['fm-mode'] },
  { id: 'rtty', name: 'RTTY', words: ['RTTY'],
    at: ['packet-rtty#rtty-operation', 'packet-rtty#setting-up-for-rtty'] },
  { id: 'packet', name: 'Packet', words: ['Packet', 'PKT'],
    at: ['packet-rtty#packet-operation', 'packet-rtty#packet-setup'] },
  { id: 'psk', name: 'PSK', words: ['PSK'],
    at: ['psk-afsk-data#psk-operation', 'psk-afsk-data#psk-setup'] },
];

export const modes: Category = {
  id: 'mode', ...PROSE_ONLY, entries: (sections) => entriesOf('mode', MODES, sections), // "AM BC stations" are a broadcast band, and "CW TUNE" is a setting of the Tuning Offset Indicator.
  find: named('mode', MODES, { notAfter: /^ (?:BC\b|broadcast|TUNE)/ }),
};
