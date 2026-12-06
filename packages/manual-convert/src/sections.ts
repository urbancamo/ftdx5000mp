// Which printed pages make up each manual section being converted. The full map comes from the table of contents
// (printed pp. 2–3); for now it holds the conversion-trial sections.

export interface SectionSpec {
  slug: string;
  title: string;
  /** Heading path above this section, for context in search: ["Installation and Interconnections"]. */
  path: string[];
  /** Printed page numbers (inclusive). */
  printed: [number, number];
}

// Printed pages 2–3 (contents) and 142–143 (index) are left out: the site has its own navigation and search.
// Printed page 0 is “About This Manual” (PDF p. 2); 145 is the Declaration of Conformity (PDF p. 147).
export const SECTIONS: SectionSpec[] = [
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
  { slug: 'roofing-filter-installation', title: 'Installation of the Optional Roofing Filter', path: [], printed: [140, 141] },
  { slug: 'fcc-notice', title: 'FCC Notice', path: [], printed: [144, 144] },
  { slug: 'declaration-of-conformity', title: 'Declaration of Conformity', path: [], printed: [145, 145] },
];

export function printedPages(s: SectionSpec): number[] {
  const out: number[] = [];
  for (let p = s.printed[0]; p <= s.printed[1]; p++) out.push(p);
  return out;
}
