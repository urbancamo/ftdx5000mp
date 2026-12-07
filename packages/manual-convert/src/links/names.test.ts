import { LIBRARY } from '@ftdx5000/library';
import { categoriesFor } from './categories.ts';
import type { Context } from './types.ts';

const categories = categoriesFor(LIBRARY);
const category = (id: string) => categories.find((c) => c.id === id)!;
const entries = (id: string) => category(id).entries(LIBRARY);
const find = (id: string, text: string, context: Partial<Context> = {}) =>
  category(id).find(text, entries(id), { section: 'operating-manual/basic-operation', code: [], ...context })
    .found.map((f) => [text.slice(f.start, f.end), f.to]);

describe('controls', () => {
  it('are matched only in square brackets', () => {
    expect(find('control', 'Press the [SPOT] button to SPOT.')).toEqual([['[SPOT]', 'control/spot']]);
  });

  it('tells a knob from a button of the same name by the word that follows', () => {
    expect(find('control', 'the [MONI] button')).toEqual([['[MONI]', 'control/moni-switch']]);
    expect(find('control', 'the [MONI]/[PROC] knobs')).toEqual([['[MONI]', 'control/moni-knob'], ['[PROC]', 'control/proc-knob']]);
    expect(find('control', 'adjust [VOX] now')).toEqual([]);
  });

  it('gives a VFO-A and VFO-B pair one entry with both descriptions', () => {
    expect(find('control', 'the (VFO-B)[SELECT] knob')).toEqual([['[SELECT]', 'control/select']]);
    const select = entries('control').find((e) => e.id === 'select')!;
    expect([select.home.anchor, ...select.also!.map((p) => p.anchor)]).toEqual(['vfo-a-select-knob', 'vfo-b-select-knob']);
  });

  it('reads the switch or knob past a bracketed expansion of the name', () => {
    expect(find('control', '⑩ [MONI] (Monitor) Switch')).toEqual([['[MONI]', 'control/moni-switch']]);
    expect(find('control', '⑪ [PROC] (Processor) Switch')).toEqual([['[PROC]', 'control/proc-switch']]);
  });

  it('knows the keypad’s and the microphone’s keys', () => {
    // The two ends are often emboldened separately, so each is a link of its own.
    expect(find('control', 'Press the [1] ~ [5] key on the FH-2')).toEqual([['[1]', 'control/fh-2-1-5'], ['[5]', 'control/fh-2-1-5']]);
    expect(find('control', 'the microphone [UP]/[DWN] switches').map((f) => f[1])).toEqual(['control/mic-up-dwn', 'control/mic-up-dwn']);
    expect(find('control', 'enter [5] now')).toEqual([]);
    expect(find('control', 'the [LOCK] button')).toEqual([['[LOCK]', 'control/lock']]);
    expect(find('control', 'the [LOCK] key', { section: 'operating-manual/fh-2-switches' })).toEqual([['[LOCK]', 'control/fh-2-lock']]);
  });

  it('carries the CAT command where one was checked', () => {
    const facts = entries('control').find((e) => e.id === 'rf-pwr')!.facts;
    expect(facts.map((f) => [f.label, f.value, f.at.section, f.at.anchor])).toEqual(
      [['CAT command', 'PC POWER CONTROL', 'cat-reference/command-tables-ms-rm', 'pc']]);
  });
});

describe('menu items', () => {
  it('carry their CAT command', () => {
    const item = category('menu').entries(LIBRARY).find((e) => e.id === '143')!;
    expect(item.facts.at(-1)).toEqual(expect.objectContaining({ label: 'CAT command', value: 'EX MENU, P1 = 143 (DIAL STEP)' }));
  });
});

describe('connectors, accessories and indications', () => {
  it('needs the word jack, connector or terminal', () => {
    expect(find('connector', 'plug into the KEY jack')).toEqual([['KEY', 'connector/key']]);
    expect(find('connector', 'the RX ANT IN jack')).toEqual([['RX ANT IN', 'connector/rx-ant-in']]);
    expect(find('connector', 'press the KEY now')).toEqual([]);
    expect(find('connector', 'an RCA jack')).toEqual([]);
    // A pin of another jack is not the jack of that name.
    expect(find('connector', 'from the “PACKET PTT” terminal')).toEqual([]);
  });

  it('finds accessories by model', () => {
    expect(find('accessory', 'the optional DMU-2000 and FH-2')).toEqual([['DMU-2000', 'accessory/dmu-2000'], ['FH-2', 'accessory/fh-2']]);
  });

  it('takes an indication only from a display icon or a named indicator', () => {
    expect(find('indication', 'the MONI icon', { code: [[4, 8]] })).toEqual([['MONI', 'indication/moni']]);
    expect(find('indication', 'the “HI-SWR” indicator')).toEqual([['HI-SWR', 'indication/hi-swr']]);
    expect(find('indication', 'set MONI level')).toEqual([]);
  });
});

describe('names that mean something else', () => {
  it('does not take the rear panel’s [POWER] switch for the front one', () => {
    expect(find('control', 'then turn the rear panel’s [POWER] switch “off.”')).toEqual([]);
  });

  it('knows the keypad’s keys in a range and its bare arrows', () => {
    expect(find('control', '[ ] : [100Hz]')).toEqual([]);
    expect(find('control', 'the FH-2’s keys numbered [1] through [5]'))
      .toEqual([['[1]', 'control/fh-2-1-5'], ['[5]', 'control/fh-2-1-5']]);
    expect(find('control', 'and use the [▲] and [▼] keys'))
      .toEqual([['[▲]', 'control/fh-2-arrows'], ['[▼]', 'control/fh-2-arrows']]);
  });

  it('leaves a microphone’s or another unit’s key alone', () => {
    expect(find('control', 'when the microphone [FAST] key is pressed')).toEqual([]);
    expect(find('control', 'pressing the [F SET] or [TUNE] key on the VL-1000')).toEqual([]);
    expect(find('control', 'the microphone’s [UP] key')).toEqual([['[UP]', 'control/mic-up-dwn']]);
  });

  it('is not a mode in a broadcast band or in “CW TUNE”', () => {
    expect(find('mode', 'for AM BC stations')).toEqual([]);
    expect(find('mode', 'the default “CW TUNE” selection')).toEqual([]);
  });
});

describe('features and modes', () => {
  it('finds features by name', () => {
    expect(find('feature', 'The AGC and the Speech Processor').map((f) => f[1])).toEqual(['feature/agc', 'feature/speech-processor']);
    expect(find('feature', 'the [AGC] knob')).toEqual([]);
  });

  it('finds modes as whole words, not parts of names or bracketed controls', () => {
    expect(find('mode', 'In the CW and FM modes').map((f) => f[1])).toEqual(['mode/cw', 'mode/fm']);
    expect(find('mode', 'press [CW]; the MODE-CW group; AM/PM')).toEqual([['AM', 'mode/am']]);
  });
});
