/** Mentions the rules get wrong, put right by hand. Each says why; one that no longer matches anything stops the build. */
export interface Exception {
  section: string;
  /** Only under this heading; otherwise anywhere in the section. */
  under?: string;
  /** The linked words, as the reader sees them: every mention of them there. */
  text: string;
  action: 'suppress' | { to: string };
  reason: string;
}

export const EXCEPTIONS: Exception[] = [
  // Slips in the manual: it names one thing and means another, so neither is linked.
  {
    section: 'operating-manual/front-panel-controls-3', under: 'pitch-knob', text: '[SPEED]', action: 'suppress',
    reason: 'Printed in the [PITCH] knob’s note; the outer knob turned there is [PITCH].',
  },
  {
    section: 'operating-manual/front-panel-controls-3', under: 'delay-knob', text: '[SPEED]', action: 'suppress',
    reason: 'Printed in the [DELAY] knob’s note; the outer knob turned there is [DELAY].',
  },
  {
    section: 'operating-manual/cw-convenience', under: 'cw-pitch-adjustment', text: '[PROC]', action: 'suppress',
    reason: 'Printed under CW Pitch Adjustment, where the knob meant is [PITCH].',
  },
  {
    section: 'operating-manual/notch-dnr-dnf-nar-nb', under: 'vfo-a-dnr-operation', text: '[NOTCH]', action: 'suppress',
    reason: '“To switch the DNR system off”: the button meant is [DNR].',
  },
  {
    section: 'operating-manual/notch-dnr-dnf-nar-nb', under: 'vfo-b-dnr-operation', text: '[NOTCH]', action: 'suppress',
    reason: '“To switch the DNR system off”: the button meant is [DNR].',
  },
  {
    section: 'operating-manual/front-panel-controls-6', under: 'vfo-b-dial-lock', text: '[RX CLAR/FAST]', action: 'suppress',
    reason: 'The dial lock is set and released with [TX CLAR/LOCK].',
  },
  {
    section: 'operating-manual/agc-mute-audio-filter', under: 'vfo-a-agc-selection', text: 'ATT', action: 'suppress',
    reason: 'Printed in the AGC steps, where the display meant is AGC’s.',
  },
  {
    section: 'operating-manual/agc-mute-audio-filter', under: 'vfo-b-agc-selection', text: 'ATT', action: 'suppress',
    reason: 'Printed in the AGC steps, where the display meant is AGC’s.',
  },
  {
    section: 'operating-manual/connector-pinouts', under: 'rtty', text: 'RTTY', action: 'suppress',
    reason: 'The heading of the RTTY jack’s pinout, not the mode.',
  },
  ...['alignment-main-receiver', 'alignment-sub-receiver'].map((slug): Exception => ({
    section: `technical-supplement/${slug}`, under: 'rf-agc-adjustment', text: 'AGC', action: 'suppress',
    reason: 'The RF AGC circuit being aligned, not the AGC setting.',
  })),
  {
    section: 'station-monitor/spectrum-scope', text: 'ATT', action: 'suppress',
    reason: 'A setting in the scope’s own menu, not the transceiver’s attenuator.',
  },
  {
    section: 'operating-manual/installation-connections', text: 'FM', action: 'suppress',
    reason: '“TV/FM antennas” means broadcast FM, not the transceiver’s mode.',
  },
  // The SCU-17 manual: its own words that are also names on the transceiver.
  ...['introduction', 'driver-installation', 'accessories', 'controls-connections'].map((slug): Exception => ({
    section: `scu-17/${slug}`, text: 'USB', action: 'suppress',
    reason: 'The computer’s USB (Universal Serial Bus), not the upper sideband mode.',
  })),
  ...([['controls-connections', 'attenuator'], ['ptt-fsk-attenuator', 'attenuator'], ['ptt-fsk-attenuator', 'Attenuator']] as const)
    .map(([slug, text]): Exception => ({
      section: `scu-17/${slug}`, text, action: 'suppress',
      reason: 'The SCU-17’s own audio output attenuator, not the transceiver’s ATT.',
    })),
  // The DMU-2000 booklet serves three transceivers, and has switches and controls of its own.
  {
    section: 'dmu-2000/switches-connectors', text: 'USB', action: 'suppress',
    reason: 'The keyboard’s bus, not the sideband mode.',
  },
  {
    section: 'dmu-2000/please-read-first', text: 'USB', action: 'suppress',
    reason: 'The keyboard’s bus, not the sideband mode.',
  },
  {
    section: 'dmu-2000/city-selection', text: 'USB', action: 'suppress',
    reason: 'The keyboard’s bus, not the sideband mode.',
  },
  {
    section: 'dmu-2000/log-book', text: 'USB', action: 'suppress',
    reason: 'The keyboard’s bus, not the sideband mode.',
  },
  {
    section: 'dmu-2000/switches-connectors', text: '[POWER]', action: 'suppress',
    reason: 'The DMU-2000’s own power button.',
  },
  {
    section: 'dmu-2000/please-read-first', text: '[POWER]', action: 'suppress',
    reason: 'Mixes the DMU-2000’s switches with those of four transceivers and the FP-2000.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: '[CLAR/VFO-B]', action: 'suppress',
    reason: 'The FT-950’s knob.',
  },
  {
    section: 'dmu-2000/scope-fix-mode', text: '[CLAR/VFO-B]', action: 'suppress',
    reason: 'The FT-950’s knob.',
  },
  {
    section: 'dmu-2000/menu-mode', text: '[CLAR/VFO-B]', action: 'suppress',
    reason: 'The FT-950’s knob.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: '107 SCP 1.8 FIX', action: 'suppress',
    reason: 'The FT-2000’s menu item.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: '117 SCP 50.0 FIX', action: 'suppress',
    reason: 'The FT-2000’s menu item.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: '073 SCP 1.8 FIX', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: '083 SCP 50.0 FIX', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/scope-fix-mode', text: '107 SCP 1.8 FIX', action: 'suppress',
    reason: 'The FT-2000’s menu item.',
  },
  {
    section: 'dmu-2000/scope-fix-mode', text: '117 SCP 50.0 FIX', action: 'suppress',
    reason: 'The FT-2000’s menu item.',
  },
  {
    section: 'dmu-2000/scope-fix-mode', text: '073 SCP 1.8 FIX', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/scope-fix-mode', text: '083 SCP 50.0 FIX', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/scope-ctr-mode', text: '013 DISP QMB MKR', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/great-circle-map', text: '011 DISP RTR STU', action: 'suppress',
    reason: 'The FT-950’s menu item.',
  },
  {
    section: 'dmu-2000/great-circle-map', text: 'CW', action: 'suppress',
    reason: 'Clockwise, not the mode.',
  },
  {
    section: 'dmu-2000/spectrum-scope', text: 'Attenuator', action: 'suppress',
    reason: 'The scope’s own attenuator, not ATT.',
  },
  {
    section: 'dmu-2000/audio-scope', text: 'Attenuator', action: 'suppress',
    reason: 'The audio scope’s own attenuator, not ATT.',
  },
  {
    section: 'dmu-2000/audio-scope', text: 'attenuator', action: 'suppress',
    reason: 'The audio scope’s own attenuator, not ATT.',
  },
  // microHAM’s keyer manuals: names that here belong to something else.
  ...['micro-keyer-ii/ports', 'micro-keyer-iii/ports-keying'].map((section): Exception => ({
    section, text: 'electronic keyer', action: 'suppress',
    reason: 'Any keyer with a paddle input, which the port is compared to, not the transceiver’s.',
  })),
  ...['micro-keyer-ii/windows', 'micro-keyer-iii/device-router'].map((section): Exception => ({
    section, text: 'CW', action: 'suppress',
    reason: 'Part of “CW Keyer”, the name of a microHAM product.',
  })),
  {
    section: 'micro-keyer-iii/display-system', text: 'Antenna Tuner', action: 'suppress',
    reason: 'An external automatic tuner that speaks the Icom protocol, not the transceiver’s.',
  },
  // The VL-1000 amplifier has its own attenuator and antenna tuner. One sentence in band-changes does mean the
  // transceiver's tuner, and stays linked.
  ...([
    ['vl-1000/front-panel', ['ATT', 'attenuator']], ['vl-1000/drive-alc-tuning', ['ATT', 'attenuator']], ['vl-1000/linear-operation', ['ATT']],
    ['vl-1000/warning-messages', ['ATT']], ['vl-1000-supplement/alignment', ['ATT']],
  ] as const).flatMap(([section, texts]) => texts.map((text): Exception => ({
    section, text, action: 'suppress', reason: 'The VL-1000’s own ATT switch and attenuator, not the transceiver’s ATT.',
  }))),
  ...([
    ['vl-1000/general-description', ['antenna tuner']], ['vl-1000/front-panel', ['antenna tuner', 'TUNER']],
    ['vl-1000/metering', ['Antenna Tuner']], ['vl-1000/drive-alc-tuning', ['antenna tuner']],
    ['vl-1000/linear-operation', ['antenna tuner']], ['vl-1000/specifications', ['Antenna Tuner']],
    ['vl-1000-supplement/specifications', ['Antenna Tuner']], ['vl-1000-supplement/alignment', ['Antenna Tuner']],
  ] as const).flatMap(([section, texts]) => texts.map((text): Exception => ({
    section, text, action: 'suppress', reason: 'The VL-1000’s own antenna tuner, not the transceiver’s.',
  }))),
];
