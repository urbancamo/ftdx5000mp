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
];
