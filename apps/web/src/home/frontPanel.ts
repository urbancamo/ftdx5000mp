// Hotspots on the front-panel photograph: each names a control, says in a line what it does, and points at the
// operating manual's own description of it (a section, and the heading within it). The box is in percent of the photo
// (x, y, width, height), measured on public/images/ftdx5000-front-*.jpg.

export interface Hotspot {
  id: string;
  label: string;
  /** A one-line summary in this site's words; the manual's text is shown with it. */
  summary: string;
  /** Library section id, and the heading anchor within it (null: the section's opening). */
  section: string;
  anchor: string | null;
  box: [number, number, number, number];
}

export const FRONT_PANEL: Hotspot[] = [
  { id: "power", label: "POWER switch", summary: "Turns the transceiver on and off.", section: "operating-manual/front-panel-controls-1", anchor: "power-switch", box: [1.1, 37.3, 4.2, 10.5] },
  { id: "phones", label: "PHONES jack", summary: "Headphone jack (mono or stereo); plugging in disables the loudspeaker.", section: "operating-manual/front-panel-controls-1", anchor: "phones-jack", box: [1.5, 58.9, 3.9, 8.3] },
  { id: "mic", label: "Microphone connector", summary: "Front-panel microphone socket.", section: "operating-manual/front-panel-controls-1", anchor: "microphone-connector", box: [1.0, 82.7, 4.8, 9.2] },
  { id: "tx-switches", label: "MOX, VOX, TUNE and MONI switches", summary: "Transmit-related switches: manual transmit (MOX), voice-operated transmit (VOX), the antenna tuner (TUNE) and the transmit monitor (MONI).", section: "operating-manual/front-panel-controls-1", anchor: "mox-switch", box: [6.7, 57.3, 6.5, 19.7] },
  { id: "antenna", label: "RX ANT and ANT 1-4 switches", summary: "Choose the antenna socket in use and the separate receive antenna.", section: "operating-manual/front-panel-controls-1", anchor: "rx-ant-switch", box: [13.9, 57.3, 7.9, 8.3] },
  { id: "front-end", label: "ATT, IPO, R.FLT and AGC switches", summary: "Receiver front end: attenuator, preamplifier/IPO, roofing filter and AGC speed.", section: "operating-manual/front-panel-controls-2", anchor: "att-switch", box: [22.0, 57.3, 17.8, 8.3] },
  { id: "meter-knob", label: "METER switch", summary: "Selects what the meter shows while transmitting (COMP, ALC, PO, SWR, ID, VDD).", section: "operating-manual/front-panel-controls-2", anchor: "meter-switch", box: [13.3, 65.4, 6.1, 13.3] },
  { id: "mic-rf-pwr", label: "MIC and RF PWR knobs", summary: "Microphone gain (inner) and transmit power (outer).", section: "operating-manual/front-panel-controls-3", anchor: "mic-rf-pwr-knobs", box: [6.8, 80.0, 5.6, 12.4] },
  { id: "speed-pitch", label: "SPEED and PITCH knobs", summary: "CW keyer speed (inner) and CW pitch (outer).", section: "operating-manual/front-panel-controls-3", anchor: "speed-pitch-knobs", box: [13.2, 80.0, 5.6, 12.4] },
  { id: "af-rf-gain", label: "AF GAIN and RF GAIN knobs", summary: "Audio volume (inner) and RF gain (outer) for each receiver.", section: "operating-manual/front-panel-controls-3", anchor: "vfo-a-af-rf-gain-knobs", box: [26.1, 77.3, 13.3, 15.2] },
  { id: "display", label: "Main display", summary: "The main display: frequencies, mode, filters and status for both receivers.", section: "operating-manual/display-indications", anchor: null, box: [25.9, 33.2, 39.7, 17.8] },
  { id: "qmb", label: "QMB (Quick Memory Bank)", summary: "Quick Memory Bank: store frequency, mode and bandwidth with one press, and recall them.", section: "operating-manual/front-panel-controls-4", anchor: "qmb-switches", box: [41.0, 64.2, 4.4, 8.3] },
  { id: "split", label: "SPLIT switch", summary: "Split operation: receive on VFO-A and transmit on VFO-B.", section: "operating-manual/front-panel-controls-4", anchor: "split-switch", box: [41.0, 77.2, 4.4, 4.4] },
  { id: "class-a", label: "CLASS-A switch", summary: "Class-A transmit for an ultra-clean SSB signal, at up to 75 watts.", section: "operating-manual/front-panel-controls-4", anchor: "class-a-switch", box: [41.0, 85.9, 3.7, 4.8] },
  { id: "dial", label: "Main tuning dial", summary: "The main tuning dial for VFO-A.", section: "operating-manual/front-panel-controls-4", anchor: "main-tuning-dial-knob", box: [45.8, 58.9, 14.5, 32.7] },
  { id: "menu", label: "MENU switch", summary: "Opens the menu system, where the transceiver is configured.", section: "operating-manual/front-panel-controls-5", anchor: "menu-switch", box: [59.3, 85.6, 5.4, 5.1] },
  { id: "bands", label: "BAND keys", summary: "One-touch band selection (1.8 to 50 MHz), also used to type in a frequency.", section: "operating-manual/front-panel-controls-4", anchor: "band-keys", box: [66.3, 34.8, 10.5, 18.7] },
  { id: "modes", label: "MODE switches", summary: "Select the operating mode: LSB, USB, CW, AM/FM, RTTY and PKT.", section: "operating-manual/front-panel-controls-4", anchor: "mode-switches", box: [78.3, 34.8, 9.7, 18.7] },
  { id: "keyer", label: "NB, SPOT, KEYER and BK-IN switches", summary: "Noise blanker, CW spot, the internal electronic keyer and break-in.", section: "operating-manual/front-panel-controls-5", anchor: "keyer-switch", box: [89.1, 34.8, 9.3, 13.7] },
  { id: "clar", label: "CLAR (VFO-B) knob", summary: "Clarifier, or VFO-B tuning, depending on the three switches above it.", section: "operating-manual/front-panel-controls-6", anchor: "clar-vfo-b-knob", box: [67.7, 75.4, 8.2, 18.4] },
  { id: "dsp", label: "SHIFT, WIDTH, NOTCH and CONT/APF", summary: "IF DSP controls: VRF/µ-tune, IF shift, width, contour/APF and notch.", section: "operating-manual/front-panel-controls-6", anchor: "vfo-a-shift-switch", box: [77.8, 61.5, 10.5, 9.8] },
  { id: "select", label: "SELECT knob", summary: "Adjusts whichever VFO-A DSP function is selected by the buttons above it.", section: "operating-manual/front-panel-controls-7", anchor: "vfo-a-select-knob", box: [79.0, 75.4, 8.2, 18.4] },
  { id: "sm5000", label: "SM-5000 Station Monitor (option)", summary: "The optional SM-5000 Station Monitor (on top of the transceiver in this photo).", section: "operating-manual/accessories-options", anchor: null, box: [24.1, 9.1, 39.7, 19.7] },
];
