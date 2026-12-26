// Which printed pages make up each section of each publication. The operating manual's map follows its table of
// contents (printed pp. 2–3); the CAT reference's and the SM-5000 manual's follow their headings.

export interface SectionSpec {
  slug: string;
  title: string;
  /** Heading path above this section, for context in search: ["Installation and Interconnections"]. */
  path: string[];
  /** Printed page numbers (inclusive). */
  printed: [number, number];
}

// Operating manual. Printed pages 2–3 (contents) and 142–143 (index) are left out: the site has its own navigation and
// search. Printed page 0 is “About This Manual” (PDF p. 2); 145 is the Declaration of Conformity (PDF p. 147).
export const OM_SECTIONS: SectionSpec[] = [
  { slug: 'about-this-manual', title: 'About This Manual', path: [], printed: [0, 0] },
  { slug: 'general-description', title: 'General Description', path: [], printed: [1, 1] },
  { slug: 'accessories-options', title: 'Accessories & Options', path: [], printed: [4, 4] },
  { slug: 'before-you-begin', title: 'Before You Begin', path: [], printed: [6, 7] },
  { slug: 'installation-antenna-coax-grounding', title: 'Antenna Considerations, Coaxial Cable and Grounding', path: ['Installation and Interconnections'], printed: [8, 9] },
  { slug: 'installation-connections', title: 'Connections: Antenna, Power, Microphone, Key and Linear Amplifiers', path: ['Installation and Interconnections'], printed: [10, 14] },
  { slug: 'connector-pinouts', title: 'Plug/Connector Pinout Diagrams', path: [], printed: [15, 15] },
  { slug: 'front-panel-controls-1', title: 'Front Panel Controls & Switches (1–13)', path: ['Front Panel Controls & Switches'], printed: [16, 17] },
  { slug: 'front-panel-controls-2', title: 'Front Panel Controls & Switches (14–21)', path: ['Front Panel Controls & Switches'], printed: [18, 19] },
  { slug: 'front-panel-controls-3', title: 'Front Panel Controls & Switches (22–26)', path: ['Front Panel Controls & Switches'], printed: [20, 21] },
  { slug: 'front-panel-controls-4', title: 'Front Panel Controls & Switches (27–40)', path: ['Front Panel Controls & Switches'], printed: [22, 23] },
  { slug: 'front-panel-controls-5', title: 'Front Panel Controls & Switches (41–55)', path: ['Front Panel Controls & Switches'], printed: [24, 25] },
  { slug: 'front-panel-controls-6', title: 'Front Panel Controls & Switches (56–65)', path: ['Front Panel Controls & Switches'], printed: [26, 27] },
  { slug: 'front-panel-controls-7', title: 'Front Panel Controls & Switches (66–81)', path: ['Front Panel Controls & Switches'], printed: [28, 29] },
  { slug: 'display-indications', title: 'Display Indications', path: [], printed: [30, 32] },
  { slug: 'rear-panel', title: 'Rear Panel', path: [], printed: [33, 35] },
  { slug: 'fh-2-switches', title: 'FH-2 Switches', path: [], printed: [36, 36] },
  { slug: 'basic-operation', title: 'Basic Operation: Receiving on Amateur Bands', path: [], printed: [37, 41] },
  { slug: 'dual-receive', title: 'Dual Receive', path: ['Convenience Features'], printed: [42, 44] },
  { slug: 'playback-my-bands-band-stack', title: 'P.BACK, “MY Bands”, Band Stack and C.S', path: ['Convenience Features'], printed: [45, 47] },
  { slug: 'rotator-frequency-navigation', title: 'Rotator Control and Frequency Navigation', path: ['Convenience Features'], printed: [48, 49] },
  { slug: 'receiver-front-end', title: 'Receiver Front End: IPO, ATT and RF Gain', path: ['Convenience Features'], printed: [50, 53] },
  { slug: 'vrf-roofing-filters', title: 'VRF and Roofing Filters', path: ['Advanced Interference-Suppression Features'], printed: [54, 56] },
  { slug: 'contour-shift-width', title: 'CONTOUR, IF SHIFT and WIDTH', path: ['Advanced Interference-Suppression Features'], printed: [58, 62] },
  { slug: 'notch-dnr-dnf-nar-nb', title: 'IF Notch, DNR, DNF, NAR and Noise Blanker', path: ['Advanced Interference-Suppression Features'], printed: [63, 66] },
  { slug: 'agc-mute-audio-filter', title: 'AGC, Mute and Receiver Audio Filter', path: ['Tools for Comfortable and Effective Reception'], printed: [67, 69] },
  { slug: 'ssb-am-transmission', title: 'SSB/AM Mode Transmission', path: [], printed: [70, 71] },
  { slug: 'antenna-tuner', title: 'Using the Automatic Antenna Tuner', path: [], printed: [72, 73] },
  { slug: 'mic-equalizer-speech-processor', title: 'Parametric Microphone Equalizer and Speech Processor', path: ['Enhancing Transmit Signal Quality'], printed: [74, 76] },
  { slug: 'ssb-bandwidth-class-a', title: 'SSB Transmitted Bandwidth and Class-A Operation', path: ['Enhancing Transmit Signal Quality'], printed: [77, 79] },
  { slug: 'voice-memory-vox-monitor', title: 'Voice Memory, VOX and Monitor', path: ['Transmitter Convenience Features'], printed: [80, 81] },
  { slug: 'split-operation', title: 'Split Operation', path: ['Transmitter Convenience Features'], printed: [82, 85] },
  { slug: 'cw-straight-key', title: 'Setup for Straight Key Operation', path: ['CW Mode Operation'], printed: [86, 87] },
  { slug: 'cw-electronic-keyer', title: 'Using the Built-in Electronic Keyer', path: ['CW Mode Operation'], printed: [88, 89] },
  { slug: 'cw-keyer-weight-mode', title: 'Keyer Weight and Keyer Operating Mode', path: ['CW Mode Operation'], printed: [90, 90] },
  { slug: 'cw-convenience', title: 'CW Convenience Features', path: [], printed: [91, 93] },
  { slug: 'contest-memory-keyer', title: 'Contest Memory Keyer', path: ['CW Convenience Features'], printed: [94, 97] },
  { slug: 'fm-mode', title: 'FM Mode Operation', path: [], printed: [98, 99] },
  { slug: 'memory-qmb', title: 'Memory Operation and QMB', path: ['Memory Operation'], printed: [100, 101] },
  { slug: 'memory-regular', title: 'Regular Memory Operation', path: ['Memory Operation'], printed: [102, 104] },
  { slug: 'memory-groups', title: 'Memory Groups', path: ['Memory Operation'], printed: [105, 105] },
  { slug: 'alaska-emergency', title: 'Operation on Alaska Emergency Frequency', path: [], printed: [106, 106] },
  { slug: 'scanning-pms', title: 'VFO and Memory Scanning, and PMS', path: [], printed: [107, 109] },
  { slug: 'packet-rtty', title: 'Packet and RTTY Operation', path: [], printed: [110, 111] },
  { slug: 'psk-afsk-data', title: 'PSK and Other AFSK-Based Data Modes', path: [], printed: [112, 113] },
  { slug: 'transverter', title: 'About the Transverter Output Terminal', path: [], printed: [114, 115] },
  { slug: 'menu-mode-using', title: 'Menu Mode: Using the Menu, and Menu Items 001–051', path: ['Menu Mode'], printed: [116, 117] },
  { slug: 'menu-items-052-177', title: 'Menu Items 052–177', path: ['Menu Mode'], printed: [118, 120] },
  { slug: 'menu-groups-1', title: 'Menu Group Descriptions: AGC, Display, DVS and Keyer', path: ['Menu Mode'], printed: [121, 123] },
  { slug: 'menu-groups-2', title: 'Menu Group Descriptions: General, MODE-AM and MODE-CW (030–062)', path: ['Menu Mode'], printed: [124, 126] },
  { slug: 'menu-groups-3', title: 'Menu Group Descriptions: MODE-CW, DAT, FM, PKT, RTY and SSB (063–104)', path: ['Menu Mode'], printed: [127, 129] },
  { slug: 'menu-groups-4', title: 'Menu Group Descriptions: MODE-SSB, RX AUDIO, RX GNRL, RX DSP and SCOPE (105–136)', path: ['Menu Mode'], printed: [130, 132] },
  { slug: 'menu-groups-5', title: 'Menu Group Descriptions: SCOPE, TUNING and TX AUDIO (137–169)', path: ['Menu Mode'], printed: [133, 135] },
  { slug: 'menu-groups-6', title: 'Menu Group Descriptions: TX GNRL (170–177)', path: ['Menu Mode'], printed: [136, 136] },
  { slug: 'specifications', title: 'Specifications', path: [], printed: [138, 139] },
  { slug: 'roofing-filter-installation', title: 'Installation of the Optional Roofing Filter', path: [], printed: [140, 140] },
  { slug: 'fcc-notice', title: 'FCC Notice', path: [], printed: [144, 144] },
  { slug: 'declaration-of-conformity', title: 'Declaration of Conformity', path: [], printed: [145, 145] },
];

// CAT Operation Reference Book (printed pp. 1–18; PDF p. 1 is the cover, p. 20 the back cover).
// Printed p. 1–3 are the introduction and the command list; the command tables (pp. 4–18) are split into page groups,
// each named by the commands it covers, as the operating manual's front panel sections are.
export const CAT_SECTIONS: SectionSpec[] = [
  { slug: 'overview', title: 'Overview and CAT Jack', path: [], printed: [1, 1] },
  { slug: 'control-command', title: 'Control Command', path: [], printed: [2, 2] },
  { slug: 'control-command-list', title: 'Control Command List', path: [], printed: [3, 3] },
  { slug: 'command-tables-ab-ed', title: 'Control Command Tables (AB–ED)', path: ['Control Command Tables'], printed: [4, 6] },
  { slug: 'command-tables-eu-ex', title: 'Control Command Tables (EU–EX, Menu Tables)', path: ['Control Command Tables'], printed: [7, 9] },
  { slug: 'command-tables-fa-mr', title: 'Control Command Tables (FA–MR)', path: ['Control Command Tables'], printed: [10, 12] },
  { slug: 'command-tables-ms-rm', title: 'Control Command Tables (MS–RM)', path: ['Control Command Tables'], printed: [13, 15] },
  { slug: 'command-tables-ro-xt', title: 'Control Command Tables (RO–XT)', path: ['Control Command Tables'], printed: [16, 18] },
];

// SM-5000 Station Monitor manual: eight printed pages (printed page = PDF page), grouped by its headings.
export const SM_SECTIONS: SectionSpec[] = [
  { slug: 'installation', title: 'Safety Information and Installation', path: [], printed: [1, 1] },
  { slug: 'front-and-rear-panels', title: 'Front Panel Switches and Rear Panel Connections', path: [], printed: [2, 2] },
  { slug: 'spectrum-scope', title: 'Spectrum Scope', path: [], printed: [3, 5] },
  { slug: 'audio-and-display-settings', title: 'Audio Setting and Display Setting', path: [], printed: [6, 7] },
  { slug: 'options-reset-specifications', title: 'Supplied Option, Resetting the Microprocessor and Specifications', path: [], printed: [8, 8] },
];

// SCU-17 USB Interface Unit (printed pp. 1–32, English then Japanese). Only what applies to the FTDX5000: the wiring
// pages for other transceivers (pp. 5–9, 12–14) and the Japanese pages (18–32) are left out.
export const SCU17_SECTIONS: SectionSpec[] = [
  { slug: 'introduction', title: 'Introduction', path: [], printed: [1, 1] },
  { slug: 'driver-installation', title: 'Virtual COM Port Driver Installation', path: [], printed: [2, 2] },
  { slug: 'accessories', title: 'Accessories', path: [], printed: [3, 3] },
  { slug: 'controls-connections', title: 'Controls & Connections', path: [], printed: [4, 4] },
  { slug: 'system-setup-ftdx5000', title: 'System Setup: FTDX5000 Series', path: ['System Setup'], printed: [10, 11] },
  { slug: 'ptt-fsk-attenuator', title: 'PTT/FSK Control and Attenuator Setting', path: [], printed: [15, 15] },
  { slug: 'specifications', title: 'Specifications', path: [], printed: [16, 16] },
  { slug: 'notices', title: 'Note', path: [], printed: [17, 17] },
];

// The DMU-2000 serves the FT-2000, FT-950 and FTDX5000, and all of it is included.
export const DMU_SECTIONS: SectionSpec[] = [
  { slug: 'installation', title: 'Installation and Connection', path: [], printed: [1, 3] },
  { slug: 'switches-connectors', title: 'Switches and Connectors', path: [], printed: [4, 5] },
  { slug: 'please-read-first', title: 'Please Read This First', path: [], printed: [6, 9] },
  { slug: 'external-monitor-operation', title: 'About DMU-2000 Data Management Unit Operation', path: ['Before Using an External Monitor'], printed: [10, 11] },
  { slug: 'monitor-display', title: 'About the Monitor Display', path: ['Before Using an External Monitor'], printed: [12, 13] },
  { slug: 'world-clock', title: 'About the World Clock', path: ['How to Use the World Clock'], printed: [14, 14] },
  { slug: 'local-time-format', title: 'SET (LOCAL-TIME1) and FORMAT (TIME FORMAT) Setup', path: ['How to Use the World Clock'], printed: [15, 15] },
  { slug: 'city-selection', title: 'City Selection', path: ['How to Use the World Clock'], printed: [16, 16] },
  { slug: 'world-clock-options', title: 'Miscellaneous World Clock Setup Options', path: ['How to Use the World Clock'], printed: [17, 17] },
  { slug: 'off-timer-alarm', title: 'OFF Timer and Alarm Setup', path: ['How to Use the World Clock'], printed: [18, 18] },
  { slug: 'spectrum-scope', title: 'About the Spectrum Scope', path: ['Spectrum Scope'], printed: [20, 21] },
  { slug: 'scope-ctr-mode', title: 'Using the CTR (Center) Display Mode', path: ['Spectrum Scope'], printed: [22, 23] },
  { slug: 'scope-lbws', title: 'Using the LBWS (Limited Band Width Sweep) Function', path: ['Spectrum Scope'], printed: [24, 24] },
  { slug: 'scope-fix-mode', title: 'Using the FIX (Fixed) Mode', path: ['Spectrum Scope'], printed: [25, 25] },
  { slug: 'audio-scope', title: 'About the Audio Scope and Oscilloscope', path: ['Audio Scope and Oscilloscope'], printed: [26, 27] },
  { slug: 'oscilloscope', title: 'Using the Oscilloscope', path: ['Audio Scope and Oscilloscope'], printed: [28, 28] },
  { slug: 'log-book', title: 'About the Log Book', path: ['Log Book Function'], printed: [30, 31] },
  { slug: 'log-book-config', title: 'CONFIG Setting', path: ['Log Book Function'], printed: [32, 33] },
  { slug: 'log-book-entries', title: 'Log Book Data Input, Check and Editing', path: ['Log Book Function'], printed: [34, 35] },
  { slug: 'log-book-files', title: 'Saving and Loading Log Data, Summary Check', path: ['Log Book Function'], printed: [36, 37] },
  { slug: 'temperature-swr', title: 'About the Temperature/SWR Indication', path: ['Temperature / SWR Indication'], printed: [38, 39] },
  { slug: 'swept-swr', title: 'Swept SWR Display', path: ['Temperature / SWR Indication'], printed: [40, 41] },
  { slug: 'great-circle-map', title: 'About the Great Circle Map/Rotator Control Function', path: ['Great Circle Map / Rotator Control Function'], printed: [42, 43] },
  { slug: 'rotator-modes', title: 'Manual, Preset and Memory Modes', path: ['Great Circle Map / Rotator Control Function'], printed: [44, 46] },
  { slug: 'memory-channel-list', title: 'Using the Memory Channel List', path: ['Using the Memory Channel List'], printed: [47, 49] },
  { slug: 'menu-mode', title: 'Using the MENU Mode', path: ['Using the MENU Mode'], printed: [50, 52] },
];

// The Technical Supplement's text sections; its parts lists are converted by parts.ts. Its pages are cited by PDF page.
export const TS_SECTIONS: SectionSpec[] = [
  { slug: 'introduction', title: 'Introduction', path: [], printed: [1, 1] },
  { slug: 'specifications', title: 'Specifications', path: [], printed: [2, 3] },
  { slug: 'exploded-view', title: 'Exploded View', path: ['Mechanical Drawings'], printed: [5, 12] },
  { slug: 'block-connection-diagrams', title: 'Block and Connection Diagrams', path: [], printed: [13, 16] },
  { slug: 'alignment-preparation', title: 'Introduction, Test Equipment and Preparation', path: ['Alignment'], printed: [17, 17] },
  { slug: 'alignment-meters', title: 'Analog Meter and Cooling Fan Adjustment', path: ['Alignment'], printed: [18, 19] },
  { slug: 'alignment-local', title: 'Local Adjustment', path: ['Alignment'], printed: [20, 21] },
  { slug: 'alignment-main-receiver', title: 'Main Receiver Adjustment', path: ['Alignment'], printed: [22, 27] },
  { slug: 'alignment-sub-receiver', title: 'Sub Receiver Adjustment', path: ['Alignment'], printed: [28, 32] },
  { slug: 'alignment-transmitter', title: 'Transmitter Adjustment', path: ['Alignment'], printed: [33, 33] },
  { slug: 'alignment-pa-unit', title: 'PA-B Unit Adjustment', path: ['Alignment'], printed: [34, 35] },
  { slug: 'alignment-transmitter-mode', title: 'Transmitter Section Alignment Mode and Meter Adjustment', path: ['Alignment'], printed: [36, 42] },
  { slug: 'alignment-scp-unit', title: 'SCP Unit Adjustment', path: ['Alignment'], printed: [43, 44] },
  { slug: 'circuit-trx', title: 'TRX Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [45, 54] },
  { slug: 'circuit-vrf', title: 'VRF Unit (VFO-B) Circuit Diagram', path: ['Circuit Diagrams'], printed: [85, 85] },
  { slug: 'circuit-bpf', title: 'BPF Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [91, 91] },
  { slug: 'circuit-scp', title: 'SCP Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [99, 99] },
  { slug: 'circuit-dvs', title: 'DVS Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [105, 105] },
  { slug: 'circuit-rx-1', title: 'RX-1 Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [107, 115] },
  { slug: 'circuit-local', title: 'LOCAL Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [133, 133] },
  { slug: 'circuit-cntl', title: 'CNTL Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [149, 153] },
  { slug: 'circuit-pa-b', title: 'PA-B Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [167, 167] },
  { slug: 'circuit-tuner', title: 'TUNER Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [177, 181] },
  { slug: 'circuit-tuner-c', title: 'TUNER-C Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [187, 187] },
  { slug: 'circuit-ant', title: 'ANT Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [193, 197] },
  { slug: 'circuit-vrf-a', title: 'VRF-A Unit (VFO-A) Circuit Diagram', path: ['Circuit Diagrams'], printed: [205, 205] },
  { slug: 'circuit-dsp', title: 'DSP Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [211, 216] },
  { slug: 'circuit-vr-a', title: 'VR-A Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [227, 227] },
  { slug: 'circuit-vr-b', title: 'VR-B Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [231, 231] },
  { slug: 'circuit-enc', title: 'ENC Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [235, 235] },
  { slug: 'circuit-back-light', title: 'BACK-LIGHT Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [237, 237] },
  { slug: 'circuit-sw-a', title: 'SW-A Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [239, 239] },
  { slug: 'circuit-sw-b', title: 'SW-B Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [245, 245] },
  { slug: 'circuit-sw-c', title: 'SW-C Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [251, 251] },
  { slug: 'circuit-sw-d', title: 'SW-D Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [259, 259] },
  { slug: 'circuit-jack', title: 'JACK Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [263, 263] },
  { slug: 'circuit-mic', title: 'MIC Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [265, 265] },
  { slug: 'circuit-uel', title: 'UEL Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [267, 267] },
  { slug: 'circuit-link', title: 'LINK Unit Circuit Diagram', path: ['Circuit Diagrams'], printed: [271, 275] },
];

/** The pages of each section that is made of drawings (see diagrams.ts). */
export const DIAGRAM_PAGES: Record<string, number[]> = {
  'exploded-view': [5, 6, 7, 8, 9, 10, 11, 12],
  'block-connection-diagrams': [13, 14, 15, 16],
  'circuit-trx': [45, 46, 49, 50, 53, 54],
  'circuit-vrf': [85],
  'circuit-bpf': [91],
  'circuit-scp': [99],
  'circuit-dvs': [105],
  'circuit-rx-1': [107, 111, 115],
  'circuit-local': [133],
  'circuit-cntl': [149, 153],
  'circuit-pa-b': [167],
  'circuit-tuner': [177, 181],
  'circuit-tuner-c': [187],
  'circuit-ant': [193, 197],
  'circuit-vrf-a': [205],
  'circuit-dsp': [211, 212, 215, 216],
  'circuit-vr-a': [227],
  'circuit-vr-b': [231],
  'circuit-enc': [235],
  'circuit-back-light': [237],
  'circuit-sw-a': [239],
  'circuit-sw-b': [245],
  'circuit-sw-c': [251],
  'circuit-sw-d': [259],
  'circuit-jack': [263],
  'circuit-mic': [265],
  'circuit-uel': [267],
  'circuit-link': [271, 275],
};

/** The pages each unit's parts layout is printed on. The DVS unit's shares the page of its circuit diagram. */
export const LAYOUT_PAGES: Record<string, number[]> = {
  trx: [47, 48, 51, 52, 55, 56], vrf: [86], bpf: [93, 94], scp: [100], dvs: [105], 'rx-1': [109, 110, 113, 114, 117, 118],
  local: [135, 136], cntl: [151, 152, 155, 156], 'pa-b': [169, 170], tuner: [179, 180, 183, 184], 'tuner-c': [189, 190],
  ant: [195, 196, 199, 200], 'vrf-a': [206], dsp: [213, 214, 217, 218], 'vr-a': [228], 'vr-b': [232], enc: [236],
  'back-light': [238], 'sw-a': [241, 242], 'sw-b': [247, 248], 'sw-c': [253, 254], 'sw-d': [260], jack: [264],
  mic: [266], uel: [268], link: [273, 274, 277, 278],
};

// A parts layout section for each unit that has a circuit diagram, in the same order.
TS_SECTIONS.push(...TS_SECTIONS.filter((s) => s.slug.startsWith('circuit-')).map((s): SectionSpec => {
  const unit = s.slug.slice('circuit-'.length), pages = LAYOUT_PAGES[unit]!;
  return { slug: `layout-${unit}`, title: s.title.replace('Circuit Diagram', 'Parts Layout'), path: ['Parts Layouts'], printed: [pages[0]!, pages.at(-1)!] };
}));

export function printedPages(s: SectionSpec): number[] {
  const out: number[] = [];
  for (let p = s.printed[0]; p <= s.printed[1]; p++) out.push(p);
  return out;
}

// microHAM micro KEYER III (printed page = PDF page). Pp. 1–3 are the cover and contents.
export const MK3_SECTIONS: SectionSpec[] = [
  { slug: 'features', title: 'Features and Functions', path: [], printed: [4, 5] },
  { slug: 'warnings', title: 'Important Warnings', path: [], printed: [5, 5] },
  { slug: 'panels', title: 'Panel Description', path: [], printed: [6, 8] },
  { slug: 'cables', title: 'Cables Connection and OLED Screen', path: ['Installation'], printed: [9, 12] },
  { slug: 'microphones', title: 'Clipping and Microphones Setup', path: ['Installation'], printed: [13, 15] },
  { slug: 'usb-audio', title: 'Software Installation: USB Audio', path: ['Software Installation'], printed: [16, 16] },
  { slug: 'macos', title: 'macOS Installation', path: ['Software Installation'], printed: [17, 19] },
  { slug: 'linux', title: 'Linux Installation', path: ['Software Installation'], printed: [20, 23] },
  { slug: 'windows', title: 'Windows Installation', path: ['Software Installation'], printed: [24, 27] },
  { slug: 'device-router', title: 'Configuring the USB Device Router and Virtual Serial Ports', path: [], printed: [28, 29] },
  { slug: 'ports-cat', title: 'Ports Tab: CAT and 2nd CAT Ports', path: ['Device Configuration'], printed: [30, 35] },
  { slug: 'ports-keying', title: 'FSK, CW, PTT, WinKey, Auxiliary and Control Ports', path: ['Device Configuration'], printed: [36, 40] },
  { slug: 'audio-switching', title: 'Audio Switching Tab', path: ['Device Configuration'], printed: [41, 43] },
  { slug: 'audio-levels', title: 'Computer Audio Levels Setup', path: ['Device Configuration'], printed: [44, 45] },
  { slug: 'ptt', title: 'PTT Tab', path: ['Device Configuration'], printed: [45, 47] },
  { slug: 'cw-winkey', title: 'CW / WinKey Tab', path: ['Device Configuration'], printed: [48, 48] },
  { slug: 'messages', title: 'CW Messages, FSK Messages and DVK Tabs', path: ['Device Configuration'], printed: [49, 51] },
  { slug: 'keyboard', title: 'Keyboard Tab', path: ['Device Configuration'], printed: [52, 55] },
  { slug: 'display-system', title: 'Display and System Settings Tabs', path: ['Device Configuration'], printed: [56, 57] },
  { slug: 'router-menu', title: 'Router Menu Items', path: [], printed: [58, 62] },
  { slug: 'help-and-system', title: 'Help Menu and System Considerations', path: [], printed: [63, 63] },
  { slug: 'specifications', title: 'Hardware Specifications', path: [], printed: [64, 64] },
  { slug: 'package-warranty', title: 'Package Contents and Warranty', path: [], printed: [65, 65] },
  { slug: 'conformity', title: 'Declaration of Conformity', path: [], printed: [66, 66] },
  { slug: 'connectors', title: 'Appendix A: Connectors', path: ['Appendices'], printed: [67, 68] },
  { slug: 'rfi', title: 'Appendix B: RFI Considerations', path: ['Appendices'], printed: [69, 69] },
];

// microHAM microKEYER II. Pp. 1–2 are the cover and contents.
export const MK2_SECTIONS: SectionSpec[] = [
  { slug: 'features', title: 'Features and Functions', path: [], printed: [3, 4] },
  { slug: 'warnings', title: 'Important Warnings', path: [], printed: [4, 4] },
  { slug: 'panels', title: 'Panel Description', path: [], printed: [5, 7] },
  { slug: 'preparing', title: 'Preparing microKEYER II for Use', path: ['Installation'], printed: [8, 9] },
  { slug: 'macos', title: 'Macintosh (OS X) Installation', path: ['Installation'], printed: [9, 9] },
  { slug: 'windows', title: 'Windows Installation', path: ['Installation'], printed: [10, 13] },
  { slug: 'device-router', title: 'microHAM USB Device Router', path: [], printed: [14, 18] },
  { slug: 'ports', title: 'Device Configuration and Ports Tab', path: ['Device Configuration'], printed: [19, 28] },
  { slug: 'audio-switching', title: 'Audio Switching Tab', path: ['Device Configuration'], printed: [29, 31] },
  { slug: 'ptt', title: 'PTT Tab', path: ['Device Configuration'], printed: [32, 34] },
  { slug: 'cw-winkey', title: 'CW/WinKey Tab', path: ['Device Configuration'], printed: [35, 35] },
  { slug: 'messages', title: 'CW Messages, FSK Messages and DVK Tabs', path: ['Device Configuration'], printed: [36, 38] },
  { slug: 'keyboard', title: 'Keyboard Tab', path: ['Device Configuration'], printed: [39, 39] },
  { slug: 'display-system', title: 'Display and System Settings Tabs', path: ['Device Configuration'], printed: [40, 41] },
  { slug: 'audio-levels', title: 'Setting Audio Levels', path: [], printed: [42, 44] },
  { slug: 'system', title: 'System Considerations', path: [], printed: [45, 45] },
  { slug: 'keypad', title: 'External Keyboard/Keypad', path: [], printed: [46, 47] },
  { slug: 'specifications', title: 'Hardware Specifications', path: [], printed: [48, 48] },
  { slug: 'package-warranty', title: 'Package Contents and Warranty', path: [], printed: [49, 49] },
  { slug: 'conformity', title: 'Declaration of Conformity', path: [], printed: [50, 50] },
  { slug: 'db37', title: 'Appendix A: DB37 Radio Connector and Other Connectors', path: ['Appendices'], printed: [51, 52] },
  { slug: 'rfi', title: 'Appendix B: RFI Considerations', path: ['Appendices'], printed: [53, 53] },
  { slug: 'tracking', title: 'Appendix C: Tracking', path: ['Appendices'], printed: [54, 54] },
  { slug: 'cables', title: 'Appendix D: Cables and Bridges', path: ['Appendices'], printed: [55, 55] },
];

// VL-1000 linear amplifier (PDF page = printed + 1). The cover and back cover are left out.
export const VL1000_SECTIONS: SectionSpec[] = [
  { slug: 'general-description', title: 'General Description', path: [], printed: [1, 1] },
  { slug: 'installation', title: 'Installation', path: ['Installation'], printed: [2, 4] },
  { slug: 'plug-pinout', title: 'Plug Pinout', path: ['Installation'], printed: [5, 5] },
  { slug: 'front-panel', title: 'Front Panel Controls and Switches', path: [], printed: [6, 7] },
  { slug: 'rear-panel', title: 'Rear Panel Connectors and Switch', path: [], printed: [8, 9] },
  { slug: 'band-changes', title: 'Preliminary Checks, Band Changes and Antenna Selection', path: ['Operation'], printed: [10, 10] },
  { slug: 'metering', title: 'Metering and Self-Test', path: ['Operation'], printed: [11, 11] },
  { slug: 'drive-alc-tuning', title: 'Drive Power, ALC Alignment and Antenna Matching', path: ['Operation'], printed: [12, 13] },
  { slug: 'linear-operation', title: 'Linear Amplifier Operation', path: ['Operation'], printed: [14, 14] },
  { slug: 'warning-messages', title: 'WARNING Messages', path: [], printed: [15, 15] },
  { slug: 'specifications', title: 'Specifications', path: [], printed: [16, 16] },
];

// VP-1000 power supply sheet: two A3 pages, cited by PDF page.
export const VP1000_SECTIONS: SectionSpec[] = [
  { slug: 'power-supply', title: 'AC Power Supply', path: [], printed: [1, 1] },
  { slug: 'installation', title: 'Installation and Circuit Diagram', path: [], printed: [2, 2] },
];

// The VL-1000 Technical Supplement's text sections; its drawings and parts lists are converted by vl-supplement.ts.
// Its page labels restart per chapter, so it is cited by PDF page.
export const VLSM_SECTIONS: SectionSpec[] = [
  { slug: 'introduction', title: 'Introduction', path: [], printed: [3, 3] },
  { slug: 'specifications', title: 'Specifications', path: [], printed: [4, 4] },
  { slug: 'chip-components', title: 'Chip Component Information', path: [], printed: [5, 7] },
  { slug: 'alignment', title: 'Alignment', path: [], printed: [15, 19] },
];

// The VL-1000 Technical Supplement's drawings (see vl1000-drawings.ts): each page as a picture under the titles it
// prints. Pages with no text layer (the VP-1000's drawings) have their titles read from the page, and a box by hand.
export interface DrawingPage {
  page: number;
  /** The unit or view the page is headed with, then what it prints under that. */
  title: string;
  sub?: string;
  kind: 'view' | 'circuit' | 'layout' | 'list';
  box?: [number, number, number, number];
  /** Something on our copy of the page that is not the publisher's: kept out of the picture. */
  stamp?: [number, number, number, number];
  /** Labelled in colours that fade in grey. */
  colour?: true;
}
export interface DrawingSection { slug: string; title: string; path: string[]; pages: DrawingPage[] }

const view = (page: number, title: string, sub?: string, box?: DrawingPage['box']): DrawingPage => ({ page, title, sub, kind: 'view', box });

const VL_VIEW = 'VL-1000 Exploded View & Miscellaneous Parts', VP_VIEW = 'VP-1000 Exploded View & Miscellaneous Parts';
const VP = '(AC Power Supply VP-1000)';

/** Scanned pages' boxes, in points. */
const SCAN_BOXES: Record<number, [number, number, number, number]> = {
  115: [40, 160, 1100, 600], 117: [270, 75, 1040, 765], 118: [280, 118, 1056, 802],
  121: [140, 72, 1100, 762], 123: [270, 74, 1036, 760], 124: [280, 126, 1056, 806],
};

/** One board: the pages of its circuit diagram and of its parts layout, with what each set of lots prints. */
function board(unit: string, name: string, pages: { circuit: [number, string?][]; layout: [number, string?][] }): DrawingSection[] {
  const shared = pages.layout.some(([p]) => pages.circuit.some(([c]) => c === p));
  const of = (kind: 'circuit' | 'layout', label: string, list: [number, string?][]): DrawingSection => ({
    slug: `${kind}-${unit}`, title: `${name} ${label}`, path: [kind === 'circuit' ? 'Circuit Diagrams' : 'Parts Layouts'],
    pages: list.map(([page, lots]) => ({
      page, title: lots ? `${name} ${lots}` : name, kind,
      // A shared page is one picture, headed as the circuit diagram, with the layout lettered further down.
      // The scanned second sides print no sub-heading (the lettered pages are checked against their words).
      sub: page === 118 || page === 124 ? undefined : shared && kind === 'layout' ? 'Parts Layout' : label, box: SCAN_BOXES[page],
    })),
  });
  return [of('circuit', 'Circuit Diagram', pages.circuit), of('layout', 'Parts Layout', pages.layout)];
}

const boards: DrawingSection[][] = [
  board('cntl', 'CNTL Unit', { circuit: [[23], [27, '(Lot. 2~)']], layout: [[25], [26], [29, '(Lot. 2~)'], [30, '(Lot. 2~)']] }),
  board('tuner', 'Tuner Unit', { circuit: [[37], [41, '(Lot. 4~)']], layout: [[39], [40], [43, '(Lot. 4~)'], [44, '(Lot. 4~)'], [45, '(Lot. 7~)'], [46, '(Lot. 7~)']] }),
  board('lpf', 'LPF Unit', { circuit: [[51], [55, '(Lot. 4~)']], layout: [[53], [54], [57, '(Lot. 4~)'], [58, '(Lot. 4~)']] }),
  board('divider', 'Divider Unit', { circuit: [[63], [67, '(Lot. 3~)']], layout: [[65], [66], [69, '(Lot. 3~)'], [70, '(Lot. 3~)']] }),
  board('pa', 'PA Unit', { circuit: [[73], [77, '(Lot. 5~)']], layout: [[75], [76], [79, '(Lot. 5~)'], [80, '(Lot. 5~)']] }),
  board('display', 'Display Unit', { circuit: [[85]], layout: [[87], [88]] }),
  board('ant-sw', 'ANT-SW Unit', { circuit: [[93]], layout: [[95]] }),
  board('connector', 'Connector Unit', { circuit: [[97]], layout: [[97]] }),
  board('line-filter', 'Line-Filter Unit', { circuit: [[99]], layout: [[101]] }),
  board('sensor', 'Sensor Unit', { circuit: [[105]], layout: [[105]] }),
  board('jack', 'Jack Unit', { circuit: [[107]], layout: [[107]] }),
  board('relay', 'Relay Unit', { circuit: [[109]], layout: [[109]] }),
  board('filter', `Filter Unit ${VP}`, { circuit: [[111]], layout: [[111]] }),
  board('psu-pb1', `Power Supply Unit PB1 ${VP}`, { circuit: [[115]], layout: [[117], [118]] }),
  board('psu-pb2', `Power Supply Unit PB2 ${VP}`, { circuit: [[121]], layout: [[123], [124]] }),
];

// Some parts lists have no text (the VP-1000 supply boards' are scans, four others are drawn as outlines), so they are
// shown as printed rather than transcribed. parts.ts reads the rest.
const listPages = (unit: string, name: string, pages: number[], printed = name): DrawingSection => ({
  slug: `parts-list-${unit}`, title: `${name} Parts List`, path: ['Parts Lists'],
  pages: pages.map((page) => ({ page, title: printed, sub: 'Parts List', kind: 'list' })),
});

export const VLSM_DRAWINGS: DrawingSection[] = [
  { slug: 'exploded-view', title: 'VL-1000 Exploded View', path: ['Mechanical Drawings'], pages: [view(9, VL_VIEW), view(10, VL_VIEW)] },
  {
    slug: 'exploded-view-vp-1000', title: 'VP-1000 Exploded View', path: ['Mechanical Drawings'], pages: [
      view(11, VP_VIEW, undefined, [30, 66, 1180, 750]), view(12, VP_VIEW, undefined, [100, 100, 1186, 795]),
      view(13, VP_VIEW, 'PCB1-Unit', [40, 68, 600, 745]), view(14, 'VP-1000 Exploded View & Miscellaneous', 'PCB2-Unit', [20, 66, 580, 740]),
    ],
  },
  { slug: 'block-connection-diagrams', title: 'Block and Interconnection Diagrams', path: [], pages: [view(21, 'Block Diagram'), view(22, 'Interconnection Diagram')] },
  ...boards.map((b) => b[0]!),
  ...boards.map((b) => b[1]!),
  listPages('ant-sw', 'ANT-SW Unit', [96]),
  listPages('connector', 'Connector Unit', [98]),
  listPages('jack', 'Jack Unit', [108]),
  listPages('filter', 'Filter Unit', [113], `Filter Unit ${VP}`),
  listPages('psu-pb1', 'Power Supply Unit PB1', [119, 120], `Power Supply Unit PB1 ${VP}`),
  listPages('psu-pb2', 'Power Supply Unit PB2', [125, 126, 127, 128, 129], `Power Supply Unit PB2 ${VP}`),
];

// The manual's order: its text sections, with the drawings where the manual prints them.
{
  const drawings = VLSM_DRAWINGS.map((d): SectionSpec => ({ slug: d.slug, title: d.title, path: d.path, printed: [d.pages[0]!.page, d.pages.at(-1)!.page] }));
  const alignment = VLSM_SECTIONS.pop()!;
  VLSM_SECTIONS.push(...drawings.slice(0, 2), alignment, ...drawings.slice(2));
}

// DMU-2000 Technical Supplement (EAE96X90A). Printed pages are PDF pages. Its parts lists (pp. 16–21) are read by
// parts.ts.
export const DMUSM_SECTIONS: SectionSpec[] = [
  { slug: 'specifications', title: 'Supplied Parts and Specifications', path: [], printed: [1, 1] },
];

/** The download stamp on some pages of our copy, [x0, y0, x1, y1] in points: left out of the drawings. */
const STAMPS: Record<number, [number, number, number, number]> = {
  2: [46, 86, 99, 246], 4: [73, 437, 126, 598], 6: [1042, 472, 1095, 633], 11: [993, 570, 1046, 731], 15: [224, 521, 383, 576],
};
const dmu = (page: number, title: string, kind: DrawingPage['kind']): DrawingPage => ({ page, title, kind, stamp: STAMPS[page] });

/** Each board's slug and name, and the pages of its circuit diagram and parts layout. */
const DMU_BOARDS: [string, string, number, number][] = [
  ['memory', 'MEMORY Unit', 4, 10], ['scp', 'SCOPE (SCP) Unit', 5, 11], ['connect-a', 'CONNECT-A Unit', 6, 12],
  ['connect-b', 'CONNECT-B Unit', 7, 13], ['interface', 'INTERFACE Unit', 8, 14], ['sw', 'SW Unit', 9, 15],
];
const printedName = (name: string) => name.replace('SCOPE (SCP) Unit', 'SCOPE (SCP)-UNIT').replace(' Unit', '-UNIT');

export const DMUSM_DRAWINGS: DrawingSection[] = [
  { slug: 'exploded-view', title: 'Exploded View', path: ['Mechanical Drawings'], pages: [{ ...dmu(2, 'Exploded Views & Mechanical Parts', 'view'), colour: true }] },
  { slug: 'connection-diagram', title: 'Connection Diagram', path: [], pages: [dmu(3, 'Connection Diagram', 'view')] },
  ...DMU_BOARDS.map(([unit, name, page]): DrawingSection => ({
    slug: `circuit-${unit}`, title: `${name} Circuit Diagram`, path: ['Circuit Diagrams'],
    pages: [dmu(page, `${printedName(name)} Circuit Diagram`, 'circuit')],
  })),
  // Page 12 is the CONNECT-A board's layout, though it is headed "Circuit Diagram" (errata.md).
  ...DMU_BOARDS.map(([unit, name, , page]): DrawingSection => ({
    slug: `layout-${unit}`, title: `${name} Parts Layout`, path: ['Parts Layouts'],
    pages: [dmu(page, `${printedName(name)} ${page === 12 ? 'Circuit Diagram' : 'Parts Layout'}`, 'layout')],
  })),
];
DMUSM_SECTIONS.push(...DMUSM_DRAWINGS.map((d): SectionSpec => ({ slug: d.slug, title: d.title, path: d.path, printed: [d.pages[0]!.page, d.pages[0]!.page] })));

