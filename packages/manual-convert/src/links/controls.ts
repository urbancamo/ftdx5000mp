// Front-panel controls, and the keypad's and microphone's keys. The manual writes a control as [NAME], and only that
// is matched. VFO-A and VFO-B twins are one entry with both descriptions. CAT pairings are by hand, each checked against
// the command's heading in the CAT reference.
import { entriesOf, type Item } from './catalogue.ts';
import type { Category, Found, Skipped } from './types.ts';

interface Control extends Item { tokens?: string[]; kind?: 'knob' | 'switch' }

const CONTROLS: Control[] = [
  { id: 'power', name: '[POWER] switch', tokens: ['POWER'],
    at: ['front-panel-controls-1#power-switch'], cat: ['command-tables-ms-rm#ps'] },
  { id: 'main-power', name: 'Main power switch', tokens: ['MAIN POWER'],
    at: ['rear-panel#main-power-switch'] },
  { id: 'dim', name: '[DIM] switch', tokens: ['DIM'],
    at: ['front-panel-controls-1#dim-switch'], cat: ['command-tables-ab-ed#ds'] },
  { id: 'mox', name: '[MOX] switch', tokens: ['MOX'],
    at: ['front-panel-controls-1#mox-switch'], cat: ['command-tables-ms-rm#mx'] },
  { id: 'vox-switch', name: '[VOX] switch', tokens: ['VOX'], kind: 'switch',
    at: ['front-panel-controls-1#vox-switch'], cat: ['command-tables-ro-xt#vx'] },
  { id: 'vox-knob', name: '[VOX] knob', tokens: ['VOX'], kind: 'knob',
    at: ['front-panel-controls-3#vox-knob'], cat: ['command-tables-ro-xt#vg'] },
  { id: 'tune', name: '[TUNE] switch', tokens: ['TUNE'],
    at: ['front-panel-controls-1#tune-switch'], cat: ['command-tables-ab-ed#ac'] },
  { id: 'moni-switch', name: '[MONI] switch', tokens: ['MONI'], kind: 'switch',
    at: ['front-panel-controls-1#moni-switch'], cat: ['command-tables-fa-mr#ml'] },
  { id: 'moni-knob', name: '[MONI] knob', tokens: ['MONI'], kind: 'knob',
    at: ['front-panel-controls-2#moni-knob'], cat: ['command-tables-fa-mr#ml'] },
  { id: 'proc-switch', name: '[PROC] switch', tokens: ['PROC'], kind: 'switch',
    at: ['front-panel-controls-1#proc-switch'], cat: ['command-tables-ms-rm#pr'] },
  { id: 'proc-knob', name: '[PROC] knob', tokens: ['PROC'], kind: 'knob',
    at: ['front-panel-controls-2#proc-knob'], cat: ['command-tables-ms-rm#pl'] },
  { id: 'rx-ant', name: '[RX ANT] switch', tokens: ['RX ANT'],
    at: ['front-panel-controls-1#rx-ant-switch'] },
  { id: 'ant-1-4', name: '[ANT 1-4] switch', tokens: ['ANT 1-4'],
    at: ['front-panel-controls-1#ant-1-4-switch'], cat: ['command-tables-ab-ed#an'] },
  { id: 'att', name: '[ATT] switch', tokens: ['ATT'],
    at: ['front-panel-controls-2#att-switch'], cat: ['command-tables-ms-rm#ra'] },
  { id: 'ipo', name: '[IPO] switch', tokens: ['IPO'],
    at: ['front-panel-controls-2#ipo-switch'], cat: ['command-tables-ms-rm#pa'] },
  { id: 'r-flt', name: '[R.FLT] switch', tokens: ['R.FLT'],
    at: ['front-panel-controls-2#r-flt-switch'], cat: ['command-tables-ms-rm#rf'] },
  { id: 'agc', name: '[AGC] switch', tokens: ['AGC'],
    at: ['front-panel-controls-2#agc-switch'], cat: ['command-tables-fa-mr#gt'] },
  { id: 'meter', name: '[METER] switch', tokens: ['METER'],
    at: ['front-panel-controls-2#meter-switch'], cat: ['command-tables-ms-rm#ms'] },
  { id: 'nb-switch', name: '[NB] switch', tokens: ['NB'], kind: 'switch',
    at: ['front-panel-controls-5#nb-switch'], cat: ['command-tables-ms-rm#nb'] },
  { id: 'nb-knob', name: '[NB] knob', tokens: ['NB'], kind: 'knob',
    at: ['front-panel-controls-2#vfo-a-nb-knob', 'front-panel-controls-2#vfo-b-nb-knob'], cat: ['command-tables-ms-rm#nl'] },
  { id: 'sql', name: '[SQL] knob', tokens: ['SQL'],
    at: ['front-panel-controls-2#vfo-a-sql-knob', 'front-panel-controls-2#vfo-b-sql-knob'], cat: ['command-tables-ro-xt#sq'] },
  { id: 'mic', name: '[MIC] knob', tokens: ['MIC'],
    at: ['front-panel-controls-3#mic-knob'], cat: ['command-tables-fa-mr#mg'] },
  { id: 'rf-pwr', name: '[RF PWR] knob', tokens: ['RF PWR'],
    at: ['front-panel-controls-3#rf-pwr-knob'], cat: ['command-tables-ms-rm#pc'] },
  { id: 'speed', name: '[SPEED] knob', tokens: ['SPEED'],
    at: ['front-panel-controls-3#speed-knob'], cat: ['command-tables-fa-mr#ks'] },
  { id: 'pitch', name: '[PITCH] knob', tokens: ['PITCH'],
    at: ['front-panel-controls-3#pitch-knob'], cat: ['command-tables-fa-mr#kp'] },
  { id: 'delay', name: '[DELAY] knob', tokens: ['DELAY'],
    at: ['front-panel-controls-3#delay-knob'], cat: ['command-tables-ro-xt#vd', 'command-tables-ro-xt#sd'] },
  { id: 'af-gain', name: '[AF GAIN] knob', tokens: ['AF GAIN'],
    at: ['front-panel-controls-3#vfo-a-af-gain-knob', 'front-panel-controls-3#vfo-b-af-gain-knob'], cat: ['command-tables-ab-ed#ag'] },
  { id: 'rf-gain', name: '[RF GAIN] knob', tokens: ['RF GAIN'],
    at: ['front-panel-controls-3#vfo-a-rf-gain-knob', 'front-panel-controls-3#vfo-b-rf-gain-knob'], cat: ['command-tables-ms-rm#rg'] },
  { id: 'a-b-select', name: '[A], [B] switches', tokens: ['A', 'B'],
    at: ['front-panel-controls-4#a-b-switches'] },
  { id: 'sto', name: '[STO] button', tokens: ['STO'],
    at: ['front-panel-controls-4#sto-button'], cat: ['command-tables-ms-rm#qi'] },
  { id: 'rcl', name: '[RCL] button', tokens: ['RCL'],
    at: ['front-panel-controls-4#rcl-button'], cat: ['command-tables-ms-rm#qr'] },
  { id: 'nar', name: '[NAR] switch', tokens: ['NAR'],
    at: ['front-panel-controls-4#nar-switch'], cat: ['command-tables-ms-rm#na'] },
  { id: 'split', name: '[SPLIT] switch', tokens: ['SPLIT'],
    at: ['front-panel-controls-4#split-switch'] },
  { id: 'txw', name: '[TXW] switch', tokens: ['TXW'],
    at: ['front-panel-controls-4#txw-switch'], cat: ['command-tables-ro-xt#ts'] },
  { id: 'class-a', name: '[CLASS-A] switch', tokens: ['CLASS-A'],
    at: ['front-panel-controls-4#class-a-switch'], cat: ['command-tables-ab-ed#ca'] },
  { id: 'c-s', name: '[C.S] switch', tokens: ['C.S'],
    at: ['front-panel-controls-4#c-s-switch'] },
  { id: 'rx', name: '[RX] indicator/switch', tokens: ['RX'],
    at: ['front-panel-controls-4#vfo-a-rx-indicator-switch', 'front-panel-controls-6#vfo-b-rx-indicator-switch'] },
  { id: 'tx', name: '[TX] indicator/switch', tokens: ['TX'],
    at: ['front-panel-controls-4#vfo-a-tx-indicator-switch', 'front-panel-controls-6#vfo-b-tx-indicator-switch'] },
  { id: 'fast', name: '[FAST] switch', tokens: ['FAST'],
    at: ['front-panel-controls-4#fast-switch'], cat: ['command-tables-fa-mr#fs'] },
  { id: 'lock', name: '[LOCK] switch', tokens: ['LOCK'],
    at: ['front-panel-controls-4#lock-switch'], cat: ['command-tables-fa-mr#lk'] },
  { id: 'band', name: '[BAND] keys', tokens: ['BAND', 'ENT'],
    at: ['front-panel-controls-4#band-keys'], cat: ['command-tables-ab-ed#bs'] },
  { id: 'mode', name: '[MODE] switches', tokens: ['MODE', 'LSB', 'USB', 'CW', 'AM/FM', 'RTTY', 'PKT'],
    at: ['front-panel-controls-4#mode-switches'], cat: ['command-tables-fa-mr#md'] },
  { id: 'a-to-b', name: '[A►B] switch', tokens: ['A►B'],
    at: ['front-panel-controls-5#a-to-b-switch'], cat: ['command-tables-ab-ed#ab'] },
  { id: 'a-b-swap', name: '[A⇆B] switch', tokens: ['A⇆B'],
    at: ['front-panel-controls-5#a-b-swap-switch'], cat: ['command-tables-ro-xt#sv'] },
  { id: 'v-m', name: '[V/M] switch', tokens: ['V/M'],
    at: ['front-panel-controls-5#v-m-switch'] },
  { id: 'm-to-a', name: '[M►A] switch', tokens: ['M►A'],
    at: ['front-panel-controls-5#m-to-a-switch'], cat: ['command-tables-fa-mr#ma'] },
  { id: 'a-to-m', name: '[A►M] switch', tokens: ['A►M'],
    at: ['front-panel-controls-5#a-to-m-switch'], cat: ['command-tables-ab-ed#am'] },
  { id: 'menu', name: '[MENU] switch', tokens: ['MENU'],
    at: ['front-panel-controls-5#menu-switch'] },
  { id: 'keyer', name: '[KEYER] switch', tokens: ['KEYER'],
    at: ['front-panel-controls-5#keyer-switch'], cat: ['command-tables-fa-mr#kr'] },
  { id: 'spot', name: '[SPOT] switch', tokens: ['SPOT'],
    at: ['front-panel-controls-5#spot-switch'], cat: ['command-tables-ab-ed#cs'] },
  { id: 'bk-in', name: '[BK-IN] switch', tokens: ['BK-IN'],
    at: ['front-panel-controls-5#bk-in-switch'], cat: ['command-tables-ab-ed#bi'] },
  { id: 'down-up', name: '[▼(DOWN)]/[▲(UP)] switches', tokens: ['▼(DOWN)', '▲(UP)'],
    at: ['front-panel-controls-5#down-up-switches'] },
  { id: 'rx-clar', name: '[RX CLAR(FAST)] switch', tokens: ['RX CLAR(FAST)', 'RX CLAR/FAST'],
    at: ['front-panel-controls-5#rx-clar-fast-switch'], cat: ['command-tables-ro-xt#rt'] },
  { id: 'clear', name: '[CLEAR] switch', tokens: ['CLEAR'],
    at: ['front-panel-controls-5#clear-switch'], cat: ['command-tables-ms-rm#rc'] },
  { id: 'tx-clar', name: '[TX CLAR/LOCK] switch', tokens: ['TX CLAR/LOCK'],
    at: ['front-panel-controls-5#tx-clar-lock-switch'], cat: ['command-tables-ro-xt#xt'] },
  { id: 'clar-grp', name: '[CLAR/GRP] switch', tokens: ['CLAR/GRP', 'CLAR/GRP)'],
    at: ['front-panel-controls-6#clar-grp-switch'] },
  { id: 'band-mch', name: '[BAND(MCH)] switch', tokens: ['BAND(MCH)', 'BAND/MCH'],
    at: ['front-panel-controls-6#band-mch-switch'] },
  { id: 'a-b', name: '[A/B] switch', tokens: ['A/B'],
    at: ['front-panel-controls-6#a-b-switch'] },
  { id: 'clar-vfo-b', name: '[CLAR(VFO-B)] knob', tokens: ['CLAR(VFO-B)', 'CLAR/VFO-B'],
    at: ['front-panel-controls-6#clar-vfo-b-knob', 'front-panel-controls-6#clar-vfo-b-knob-functions'] },
  { id: 'vrf', name: '[VRF] switch', tokens: ['VRF', 'VRF/μ-T'],
    at: ['front-panel-controls-6#vfo-a-vrf-mu-t-switch', 'front-panel-controls-7#vfo-b-vrf-switch'], cat: ['command-tables-ro-xt#vf'] },
  { id: 'shift', name: '[SHIFT] switch', tokens: ['SHIFT'],
    at: ['front-panel-controls-6#vfo-a-shift-switch', 'front-panel-controls-7#vfo-b-shift-switch'], cat: ['command-tables-fa-mr#is'] },
  { id: 'cont-apf', name: '[CONT/APF] switch', tokens: ['CONT/APF', 'CONT'],
    at: ['front-panel-controls-6#vfo-a-cont-apf-switch', 'front-panel-controls-7#vfo-b-cont-apf-switch'], cat: ['command-tables-ab-ed#co'] },
  { id: 'notch', name: '[NOTCH] switch', tokens: ['NOTCH'],
    at: ['front-panel-controls-7#vfo-a-notch-switch', 'front-panel-controls-7#vfo-b-notch-switch'], cat: ['command-tables-ab-ed#bp'] },
  { id: 'width', name: '[WIDTH] switch', tokens: ['WIDTH'],
    at: ['front-panel-controls-7#vfo-a-width-switch', 'front-panel-controls-7#vfo-b-width-switch'], cat: ['command-tables-ro-xt#sh'] },
  { id: 'reset', name: '[RESET] switch', tokens: ['RESET'],
    at: ['front-panel-controls-7#vfo-a-reset-switch', 'front-panel-controls-7#vfo-b-reset-switch'] },
  { id: 'dnr', name: '[DNR] switch', tokens: ['DNR'],
    at: ['front-panel-controls-7#vfo-a-dnr-switch', 'front-panel-controls-7#vfo-b-dnr-switch'], cat: ['command-tables-ms-rm#nr'] },
  { id: 'select', name: '[SELECT] knob', tokens: ['SELECT'],
    at: ['front-panel-controls-7#vfo-a-select-knob', 'front-panel-controls-7#vfo-b-select-knob'] },
  { id: 'dnf', name: '[DNF] switch', tokens: ['DNF'],
    at: ['front-panel-controls-7#vfo-a-dnf-switch', 'front-panel-controls-7#vfo-b-dnf-switch'], cat: ['command-tables-ab-ed#bc'] },
  { id: 'mic-up-dwn', name: 'Microphone [UP]/[DWN] switches',
    at: ['rotator-frequency-navigation#using-the-microphone-up-dwn-switches'], cat: ['command-tables-ro-xt#up', 'command-tables-ab-ed#dn'] },
  { id: 'fh-2-1-5', name: 'FH-2 [1]–[5] keys',
    at: ['fh-2-switches#fh-2-1-5-switches'] },
  { id: 'fh-2-arrows', name: 'FH-2 [◄] [►] [▲] [▼] keys',
    at: ['fh-2-switches#fh-2-arrow-switches'] },
  { id: 'fh-2-pb', name: 'FH-2 [P/B] key',
    at: ['fh-2-switches#fh-2-pb-switch'] },
  { id: 'fh-2-lock', name: 'FH-2 [LOCK] key',
    at: ['fh-2-switches#fh-2-lock-switch'] },
  { id: 'fh-2-mem', name: 'FH-2 [MEM] key',
    at: ['fh-2-switches#fh-2-mem-switch'] },
  { id: 'fh-2-dec', name: 'FH-2 [DEC] key',
    at: ['fh-2-switches#fh-2-dec-switch'] },
];

/** The band keys, however the manual writes them: [14], [14/5], [14(5)], [GEN/.], [1(1.8)]. */
// The service manual writes the first three with the digit first: [1(1.8)].
const BAND_KEY = /^(?:(?:1\.8|3\.5|7(?:\.0)?|10|14|18|21|24|28|50|GEN)(?:[/(][\d.]\)?)?|1\(1\.8\)|2\(3\.5\)|3\(7\))$/;
// The word for the control may follow a run of names: "[MONI]/[PROC] knobs", "[UP] or [DWN] button".
const KIND = /^(?:\s*(?:\/|,|~|and|or)?\s*(?:\([^)]*\))?\[[^\]\n]*\])*(?:\s*\([^)\n]*\))?\s*(?:mode |MHz band |scanning )?(knob|control|switch|button|key)/i;

/** Which control a bracketed name means here, or why that cannot be told. */
function meaning(token: string, before: string, after: string, section: string): { id: string } | { reason: string } | undefined {
  // The rear panel's [POWER] switch is not the front panel's.
  if (token === 'POWER' && /rear panel(?:’s)? $/.test(before)) return { reason: 'the rear panel switch' };
  // "[1] ~ [5]" is only ever the keypad's five keys; its two ends are often emboldened apart, so each links.
  if ((token === '1' && /^ ?(?:~|through) ?\[5\]/.test(after)) || (token === '5' && /\[1\] ?(?:~|through) ?$/.test(before))) return { id: 'fh-2-1-5' };
  // A key on the microphone or the amplifier is not the transceiver's control of that name.
  if (/microphone(?:’s)? $/.test(before) && token !== 'UP' && token !== 'DWN') return { reason: 'a microphone key' };
  if (/^[^.]{0,20}\bon the VL-1000/.test(after)) return { reason: 'a key on the VL-1000' };
  const keypad = section === 'operating-manual/fh-2-switches' || /FH-2(?:’s)? $/.test(before);
  if (token === 'UP' || token === 'DWN') return { id: 'mic-up-dwn' };
  if (token === 'MEM') return { id: 'fh-2-mem' };
  if (token === 'DEC') return { id: 'fh-2-dec' };
  if (token === 'P/B') return { id: 'fh-2-pb' };
  // The transceiver's own arrow buttons are written [▲(UP)] and [▼(DOWN)]: a bare arrow is the keypad's.
  if (/^[◄►▲▼]$/.test(token)) return { id: 'fh-2-arrows' };
  if (token === 'LOCK' && keypad) return { id: 'fh-2-lock' };
  if (/^[1-5]$/.test(token)) return keypad ? { id: 'fh-2-1-5' } : { reason: 'which key?' };
  if (BAND_KEY.test(token)) return { id: 'band' };

  const named = CONTROLS.filter((c) => c.tokens?.includes(token));
  if (!named.length) return undefined;
  if (named.length === 1) return { id: named[0]!.id };
  const word = KIND.exec(after)?.[1]?.toLowerCase();
  const kind = word === 'knob' || word === 'control' ? 'knob' : word ? 'switch' : undefined;
  const match = named.find((c) => c.kind === kind);
  return match ? { id: match.id } : { reason: 'knob or button?' };
}

export const controls: Category = {
  id: 'control',
  entries: (sections) => entriesOf('control', CONTROLS, sections),
  find(plain, _entries, { section }) {
    const found: Found[] = [];
    const skipped: Skipped[] = [];
    for (const m of plain.matchAll(/\[([^\]\n]{1,20})\]/g)) {
      const token = m[1]!.trim();
      const start = m.index;
      const end = start + m[0].length;
      const what = meaning(token, plain.slice(0, start), plain.slice(end), section);
      if (!what) skipped.push({ text: m[0], reason: 'no control has this name' });
      else if ('reason' in what) skipped.push({ text: m[0], reason: what.reason });
      else found.push({ start, end, to: `control/${what.id}` });
    }
    return { found, skipped };
  },
};
