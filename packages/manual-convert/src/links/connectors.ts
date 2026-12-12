// Jacks, connectors and terminals: a name is only taken as one when one of those words follows it. "RCA jack" and the
// like name a kind of plug, not a place on the radio, and are not listed. "PACKET PTT" is a pin, not the PTT jack.
import type { Block } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';
import { entriesOf, type Item } from './catalogue.ts';
import { named } from './words.ts';
import type { Category } from './types.ts';

const CONNECTORS: (Item & { words: string[] })[] = [
  { id: 'key', name: 'KEY jack', words: ['KEY'],
    at: ['front-panel-controls-1#key-jack', 'rear-panel#rear-key-jack', 'connector-pinouts#key'] },
  { id: 'phones', name: 'PHONES jack', words: ['PHONES'],
    at: ['front-panel-controls-1#phones-jack', 'connector-pinouts#phone'] },
  { id: 'mic', name: 'Microphone connector', words: ['MIC', 'Microphone'],
    at: ['front-panel-controls-1#microphone-connector', 'connector-pinouts#mic'] },
  { id: 'if-out', name: 'IF OUT jacks', words: ['IF OUT'],
    at: ['rear-panel#if-out-jacks'] },
  { id: 'ant', name: 'ANT 1–4 jacks', words: ['ANT 1, 2, 3, 4', 'ANT 1', 'ANT'],
    at: ['rear-panel#ant-1-2-3-4-jacks'] },
  { id: 'rx-ant-in', name: 'RX ANT IN jack', words: ['RX ANT IN', 'RX ANT'],
    at: ['rear-panel#rx-ant-in-jack'] },
  { id: 'gnd', name: 'GND terminal', words: ['GND'],
    at: ['rear-panel#gnd-terminal'] },
  { id: 'rotator', name: 'ROTATOR jack', words: ['ROTATOR'],
    at: ['rear-panel#rotator-jack', 'connector-pinouts#rotator'] },
  { id: 'band-data', name: 'BAND DATA jack', words: ['BAND DATA'],
    at: ['rear-panel#band-data-jack', 'connector-pinouts#band-data'] },
  { id: 'packet', name: 'PACKET jack', words: ['PACKET'],
    at: ['rear-panel#packet-jack', 'connector-pinouts#packet'] },
  { id: 'rtty', name: 'RTTY jack', words: ['RTTY'],
    at: ['rear-panel#rtty-jack', 'connector-pinouts#rtty'] },
  { id: 'af-out', name: 'AF OUT jack', words: ['AF OUT'],
    at: ['rear-panel#af-out-jack', 'connector-pinouts#af-out'] },
  { id: 'v-af', name: 'V-AF jack', words: ['V-AF'],
    at: ['rear-panel#v-af-jack', 'connector-pinouts#v-af'] },
  { id: 'ext-spkr', name: 'EXT SPKR jack', words: ['EXT SPKR', 'EXT SP'],
    at: ['rear-panel#ext-spkr-jack', 'connector-pinouts#ext-spkr'] },
  { id: 'ptt', name: 'PTT jack', words: ['PTT'],
    at: ['rear-panel#ptt-jack'] },
  { id: 'trv', name: 'TRV jack', words: ['TRV'],
    at: ['rear-panel#trv-jack'] },
  { id: 'ext-alc', name: 'EXT ALC jack', words: ['EXT ALC'],
    at: ['rear-panel#ext-alc-jack'] },
  { id: 'tx-gnd', name: 'TX GND jack', words: ['TX GND'],
    at: ['rear-panel#tx-gnd-jack'] },
  { id: 'mic-patch', name: 'MIC (PATCH) jack', words: ['MIC (PATCH)'],
    at: ['rear-panel#mic-patch-jack'] },
  { id: 'rec', name: 'REC jack', words: ['REC'],
    at: ['rear-panel#rec-jack'] },
  { id: 'tx-req', name: 'TX REQ jack', words: ['TX REQ'],
    at: ['rear-panel#tx-req-jack'] },
  { id: '13-8-v', name: '+13.8 V jack', words: ['+13.8 V', '+13.8V'],
    at: ['rear-panel#13-8-v-jack'] },
  { id: 'mu-tune', name: 'μ-TUNE jacks', words: ['μ-TUNE'],
    at: ['rear-panel#tune-jacks', 'rear-panel#mu-tune-control-jack'] },
  { id: 'dmu', name: 'DMU jack', words: ['DMU'],
    at: ['rear-panel#dmu-jack'] },
  { id: 'cat', name: 'CAT jack', words: ['CAT'],
    at: ['rear-panel#cat-jack', 'connector-pinouts#cat'] },
  { id: 'remote', name: 'REMOTE jack', words: ['REMOTE'],
    at: ['rear-panel#remote-jack', 'connector-pinouts#remote'] },
];

const find = named('connector', CONNECTORS, { after: /^[”"]?\s+(?:jacks?|connectors?|terminals?)\b/i, before: /PACKET $/ });

// The SCU-17 manual's two tables of the transceiver's jacks are headed by the bare name, which the rule above cannot take.
const PIN_TABLES: Record<string, string> = { PACKET: 'connector/packet', RTTY: 'connector/rtty' };

function fixed(section: ManualSection, block: Block): { slot: string; to: string }[] {
  if (section.id !== 'scu-17/system-setup-ftdx5000' || block.type !== 'table') return [];
  const to = PIN_TABLES[block.header[0] ?? ''];
  return to ? [{ slot: 'header.0', to }] : [];
}

export const connectors: Category = { id: 'connector', entries: (sections) => entriesOf('connector', CONNECTORS, sections), find, fixed };
