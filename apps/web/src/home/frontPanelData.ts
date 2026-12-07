/** A control on the front-panel photograph and where the manual describes it. */
export interface Hotspot {
  id: string;
  label: string;
  /** One line in the site's own words; the manual's text is shown below it. */
  summary: string;
  section: string;
  anchor: string | null;
  /** [left, top, width, height] in percent of the photograph. */
  box: [number, number, number, number];
  /** `round` for a knob; `ring` for the outer knob of a pair, whose inner knob is drawn on top of it. */
  shape?: "round" | "ring";
}

type Px = [left: number, top: number, width: number, height: number];

/** A box measured in pixels on the 2000×889 photograph. */
const box = ([x, y, w, h]: Px): Hotspot["box"] => [x / 20, y / 8.89, w / 20, h / 8.89];

const control = (section: string) =>
  (id: string, label: string, anchor: string, px: Px, summary: string, shape?: Hotspot["shape"]): Hotspot =>
    ({ id, label, summary, section, anchor, box: box(px), ...(shape && { shape }) });

type Make = ReturnType<typeof control>;
/** The seven sections of "Front Panel Controls and Switches". */
const [c1, c2, c3, c4, c5, c6, c7] = [1, 2, 3, 4, 5, 6, 7].map((n) => control(`operating-manual/front-panel-controls-${n}`)) as
  [Make, Make, Make, Make, Make, Make, Make];
const monitor = control("station-monitor/front-and-rear-panels");

/** Two knobs on one shaft: the outer ring, then the inner knob on top of it. */
type Knob = [id: string, label: string, anchor: string, px: Px, summary: string];
const pair = (make: Make, outer: Knob, inner: Knob): Hotspot[] => [make(...outer, "ring"), make(...inner, "round")];

/** The band keys, in rows of three. */
const BAND_KEYS: Hotspot[] = ["1.8", "3.5", "7.0", "10", "14", "18", "21", "24.5", "28/29", "GEN", "50", "ENT"].map((key, i) =>
  c4(`band-${key.replace(/\W/g, "-").toLowerCase()}`, `${key} band key`, "band-keys",
    [[1334, 1404, 1475][i % 3]!, [316, 358, 400, 442][Math.floor(i / 3)]!, 53, 30],
    key === "ENT" ? "Completes a frequency typed on the band keys."
      : key === "GEN" ? "General coverage; also the decimal point when typing a frequency."
        : `Selects the ${key} MHz band; also a digit for typing a frequency.`));

/** The mode switches, in rows of two. */
const MODE_SWITCHES: Hotspot[] = ["LSB", "USB", "CW", "AM/FM", "RTTY", "PKT"].map((mode, i) =>
  c4(`mode-${mode.replace(/\W/g, "-").toLowerCase()}`, `${mode} mode switch`, "mode-switches",
    [[1572, 1664][i % 2]!, [316, 374, 434][Math.floor(i / 2)]!, 77, 37],
    `Selects ${mode} operation; pressing again steps through its alternatives.`));

/** The DSP buttons of one receiver: three across, two down, under its sub-display. */
const dsp = (vfo: "A" | "B", columns: [number, number, number]): Hotspot[] => {
  const v = vfo.toLowerCase();
  const at = (col: number, row: number): Px => [columns[col]!, row ? 601 : 554, 62, row ? 43 : 42];
  // The manual describes VFO-A's top row in the section before the rest.
  const top = vfo === "A" ? c6 : c7;
  return [
    top(`vfo-${v}-vrf`, `VFO-${vfo} ${vfo === "A" ? "VRF/μ-T" : "VRF"} switch`, vfo === "A" ? "vfo-a-vrf-mu-t-switch" : "vfo-b-vrf-switch",
      at(0, 0), `Turns the VFO-${vfo} VRF filter on and off, tuned with the VFO-${vfo} SELECT knob.`),
    top(`vfo-${v}-shift`, `VFO-${vfo} SHIFT switch`, `vfo-${v}-shift-switch`, at(1, 0),
      `Lets the VFO-${vfo} SELECT knob move the IF passband higher or lower.`),
    top(`vfo-${v}-cont-apf`, `VFO-${vfo} CONT/APF switch`, `vfo-${v}-cont-apf-switch`, at(2, 0),
      `The VFO-${vfo} contour filter, or the audio peak filter in CW.`),
    c7(`vfo-${v}-notch`, `VFO-${vfo} NOTCH switch`, `vfo-${v}-notch-switch`, at(0, 1),
      `The VFO-${vfo} IF notch filter, tuned with the VFO-${vfo} SELECT knob.`),
    c7(`vfo-${v}-width`, `VFO-${vfo} WIDTH switch`, `vfo-${v}-width-switch`, at(1, 1),
      `Lets the VFO-${vfo} SELECT knob set the DSP filter bandwidth.`),
    c7(`vfo-${v}-reset`, `VFO-${vfo} RESET switch`, `vfo-${v}-reset-switch`, at(2, 1),
      "Returns the selected DSP function to its factory setting."),
  ];
};

/** In the order the manual numbers them. */
export const FRONT_PANEL: Hotspot[] = [
  c1("power", "POWER switch", "power-switch", [39, 317, 60, 106], "Turns the transceiver on and off: hold it for two seconds."),
  c1("cat-indicator", "CAT indicator", "cat-indicator", [50, 430, 38, 30], "Flashes while a computer is exchanging CAT commands with the radio."),
  c1("phones", "PHONES jack", "phones-jack", [32, 523, 72, 78], "Headphone socket; plugging in mutes the speaker."),
  c1("key", "KEY jack", "key-jack", [32, 619, 72, 74], "Front-panel socket for a CW key or paddles."),
  c1("mic", "Microphone connector", "microphone-connector", [27, 710, 88, 115], "The 8-pin microphone socket."),
  c1("dim", "DIM switch", "dim-switch", [142, 519, 48, 60], "Dims the meter and display illumination."),
  c1("mox", "MOX switch", "mox-switch", [142, 580, 48, 55], "Switches the transmitter on and off by hand."),
  c1("vox", "VOX switch", "vox-switch", [142, 636, 48, 56], "Voice-operated transmit in SSB, AM and FM."),
  c1("tune", "TUNE switch", "tune-switch", [210, 519, 48, 60], "Switches the automatic antenna tuner in and starts tuning."),
  c1("moni", "MONI switch", "moni-switch", [210, 580, 48, 55], "Turns the transmit monitor on and off."),
  c1("proc", "PROC switch", "proc-switch", [210, 636, 48, 56], "Turns the speech processor on and off."),
  c1("rx-ant", "RX ANT switch", "rx-ant-switch", [300, 520, 47, 60], "Receives on the antenna connected to the RX ANT jack."),
  c1("ant", "ANT 1-4 switch", "ant-1-4-switch", [372, 520, 57, 60], "Chooses which of the four antenna jacks is used."),
  c2("att", "ATT switch", "att-switch", [452, 520, 56, 60], "Sets the receiver's input attenuator."),
  c2("ipo", "IPO switch", "ipo-switch", [556, 520, 57, 60], "Chooses the receiver's front-end preamplifier setting."),
  c2("r-flt", "R.FLT switch", "r-flt-switch", [638, 520, 56, 60], "Chooses the roofing filter bandwidth."),
  c2("agc", "AGC switch", "agc-switch", [718, 520, 57, 60], "Chooses how quickly the receiver gain recovers."),
  c2("meter", "METER switch", "meter-switch", [300, 618, 66, 76], "Chooses what the meter shows while transmitting."),
  ...pair(c2,
    ["proc-knob", "PROC knob", "proc-knob", [429, 613, 80, 81], "The outer ring: the speech processor's compression level."],
    ["moni-knob", "MONI knob", "moni-knob", [444, 643, 43, 50], "The inner knob: the transmit monitor's volume."]),
  ...pair(c2,
    ["vfo-b-sql", "VFO-B SQL knob", "vfo-b-sql-knob", [560, 613, 80, 81], "The outer ring: the squelch threshold of the VFO-B receiver."],
    ["vfo-b-nb", "VFO-B NB knob", "vfo-b-nb-knob", [575, 643, 43, 50], "The inner knob: the noise blanker level of the VFO-B receiver."]),
  ...pair(c2,
    ["vfo-a-sql", "VFO-A SQL knob", "vfo-a-sql-knob", [692, 613, 80, 81], "The outer ring: the squelch threshold of the VFO-A receiver."],
    ["vfo-a-nb", "VFO-A NB knob", "vfo-a-nb-knob", [707, 643, 43, 50], "The inner knob: the noise blanker level of the VFO-A receiver."]),
  ...pair(c3,
    ["rf-pwr", "RF PWR knob", "rf-pwr-knob", [145, 736, 82, 82], "The outer ring: transmit power."],
    ["mic-gain", "MIC knob", "mic-knob", [160, 761, 44, 52], "The inner knob: microphone gain."]),
  ...pair(c3,
    ["pitch", "PITCH knob", "pitch-knob", [273, 736, 82, 82], "The outer ring: the CW tone pitch."],
    ["speed", "SPEED knob", "speed-knob", [288, 761, 44, 52], "The inner knob: the speed of the built-in keyer."]),
  ...pair(c3,
    ["delay", "DELAY knob", "delay-knob", [401, 736, 82, 82], "The outer ring: how long VOX or CW break-in holds the transmitter on."],
    ["vox-gain", "VOX knob", "vox-knob", [416, 761, 44, 52], "The inner knob: how loud your voice must be to trigger VOX."]),
  ...pair(c3,
    ["vfo-b-rf-gain", "VFO-B RF GAIN knob", "vfo-b-rf-gain-knob", [529, 729, 98, 98], "The outer ring: the RF gain of the VFO-B receiver."],
    ["vfo-b-af-gain", "VFO-B AF GAIN knob", "vfo-b-af-gain-knob", [546, 759, 62, 65], "The inner knob: the volume of the VFO-B receiver."]),
  ...pair(c3,
    ["vfo-a-rf-gain", "VFO-A RF GAIN knob", "vfo-a-rf-gain-knob", [676, 729, 98, 98], "The outer ring: the RF gain of the VFO-A receiver."],
    ["vfo-a-af-gain", "VFO-A AF GAIN knob", "vfo-a-af-gain-knob", [693, 759, 62, 65], "The inner knob: the volume of the VFO-A receiver."]),
  c4("a", "A switch", "a-b-switches", [816, 528, 48, 33], "Makes the band, mode and other main controls act on VFO-A."),
  c4("b", "B switch", "a-b-switches", [869, 526, 52, 35], "Makes the band, mode and other main controls act on VFO-B."),
  c4("sto", "STO button", "sto-button", [826, 572, 76, 31], "Stores the current settings in the Quick Memory Bank."),
  c4("rcl", "RCL button", "rcl-button", [826, 611, 64, 31], "Recalls a Quick Memory Bank memory."),
  c4("nar", "NAR switch", "nar-switch", [826, 651, 55, 30], "Selects the narrow DSP filter bandwidth."),
  c4("split", "SPLIT switch", "split-switch", [826, 690, 60, 30], "Transmits on one VFO while receiving on the other."),
  c4("txw", "TXW switch", "txw-switch", [826, 728, 74, 30], "Listens on the transmit frequency while held, during split operation."),
  c4("class-a", "CLASS-A switch", "class-a-switch", [825, 771, 58, 30], "Runs the transmitter in Class A for the cleanest signal, at reduced power."),
  c4("c-s", "C.S switch", "c-s-switch", [892, 776, 42, 25], "Jumps to the menu item you have chosen as a short-cut."),
  c4("vfo-a-rx", "VFO-A RX switch", "vfo-a-rx-indicator-switch", [934, 514, 62, 20], "Turns the VFO-A receiver on or mutes it; glows green."),
  c4("vfo-a-tx", "VFO-A TX switch", "vfo-a-tx-indicator-switch", [1123, 514, 60, 20], "Puts the transmitter on VFO-A; glows red."),
  c4("dial", "Main tuning dial", "main-tuning-dial-knob", [916, 534, 292, 292], "Tunes VFO-A or the recalled memory.", "round"),
  c4("fast", "FAST switch", "fast-switch", [1199, 529, 52, 31], "Makes the main dial tune in larger steps."),
  c4("lock", "LOCK switch", "lock-switch", [1255, 529, 47, 31], "Locks the main dial against accidental changes."),
  ...BAND_KEYS,
  ...MODE_SWITCHES,
  c5("a-to-b", "A►B switch", "a-to-b-switch", [1217, 575, 74, 28], "Copies VFO-A to VFO-B."),
  c5("a-swap-b", "A⇆B switch", "a-b-swap-switch", [1229, 614, 62, 28], "Exchanges the contents of VFO-A and VFO-B."),
  c5("v-m", "V/M switch", "v-m-switch", [1234, 652, 57, 28], "Switches between VFO and memory operation."),
  c5("m-to-a", "M►A switch", "m-to-a-switch", [1229, 690, 62, 29], "Shows a memory's contents, or copies it to VFO-A."),
  c5("a-to-m", "A►M switch", "a-to-m-switch", [1216, 729, 75, 29], "Stores VFO-A in the selected memory channel."),
  c5("menu", "MENU switch", "menu-switch", [1181, 773, 110, 31], "Opens the menu system that configures the radio."),
  c5("nb", "NB switch", "nb-switch", [1793, 316, 70, 39], "Turns the IF noise blanker on and off."),
  c5("keyer", "KEYER switch", "keyer-switch", [1793, 375, 70, 39], "Turns the built-in CW keyer on and off."),
  c5("spot", "SPOT switch", "spot-switch", [1889, 316, 71, 39], "Sounds a tone for zero-beating a CW signal."),
  c5("bk-in", "BK-IN switch", "bk-in-switch", [1889, 375, 71, 39], "Turns CW break-in on and off."),
  c5("down", "DOWN switch", "down-up-switches", [1793, 434, 70, 39], "Steps the frequency down by 100 kHz."),
  c5("up", "UP switch", "down-up-switches", [1889, 434, 71, 39], "Steps the frequency up by 100 kHz."),
  c5("sub-display-i", "SUB DISPLAY-I", "sub-display-i", [1338, 502, 184, 45], "Shows the VFO-B frequency, and the menu list in menu mode."),
  c5("rx-clar", "RX CLAR(FAST) switch", "rx-clar-fast-switch", [1335, 553, 62, 43], "The receive clarifier, or fast tuning for VFO-B."),
  c5("clear", "CLEAR switch", "clear-switch", [1400, 553, 62, 43], "Sets the clarifier offset back to zero."),
  c5("tx-clar", "TX CLAR/LOCK switch", "tx-clar-lock-switch", [1465, 553, 62, 43], "The transmit clarifier, or the VFO-B dial lock."),
  c6("clar-grp", "CLAR/GRP switch", "clar-grp-switch", [1335, 601, 62, 43], "Sets the CLAR(VFO-B) knob to clarifier tuning or memory groups."),
  c6("band-mch", "BAND/MCH switch", "band-mch-switch", [1400, 601, 62, 43], "Sets the CLAR(VFO-B) knob to choose bands or memory channels."),
  c6("a-b", "A/B switch", "a-b-switch", [1465, 601, 62, 43], "Chooses whether the CLAR(VFO-B) knob acts on VFO-A or VFO-B."),
  c6("vfo-b-rx", "VFO-B RX switch", "vfo-b-rx-indicator-switch", [1322, 651, 52, 42], "Turns the VFO-B receiver on and off; glows green."),
  c6("vfo-b-tx", "VFO-B TX switch", "vfo-b-tx-indicator-switch", [1498, 651, 46, 42], "Puts the transmitter on VFO-B; glows red."),
  c6("clar-knob", "CLAR(VFO-B) knob", "clar-vfo-b-knob", [1356, 684, 154, 154], "Clarifier and VFO-B tuning, depending on the switches above it.", "round"),
  c6("sub-display-ii", "SUB DISPLAY-II", "sub-display-ii", [1567, 502, 186, 45], "Shows the VFO-A DSP settings."),
  ...dsp("A", [1561, 1625, 1690]),
  c7("vfo-a-dnr", "VFO-A DNR switch", "vfo-a-dnr-switch", [1553, 651, 36, 46], "Digital noise reduction for VFO-A."),
  c7("vfo-a-select", "VFO-A SELECT knob", "vfo-a-select-knob", [1591, 690, 140, 142], "Adjusts the VFO-A DSP function chosen above it.", "round"),
  c7("vfo-a-dnf", "VFO-A DNF switch", "vfo-a-dnf-switch", [1727, 651, 36, 46], "The automatic digital notch filter for VFO-A."),
  c7("sub-display-iii", "SUB DISPLAY-III", "sub-display-iii", [1788, 502, 178, 45], "Shows the VFO-B DSP settings."),
  ...dsp("B", [1781, 1845, 1910]),
  c7("vfo-b-dnr", "VFO-B DNR switch", "vfo-b-dnr-switch", [1772, 651, 36, 46], "Digital noise reduction for VFO-B."),
  c7("vfo-b-select", "VFO-B SELECT knob", "vfo-b-select-knob", [1814, 690, 140, 142], "Adjusts the VFO-B DSP function chosen above it.", "round"),
  c7("vfo-b-dnf", "VFO-B DNF switch", "vfo-b-dnf-switch", [1946, 651, 36, 46], "The automatic digital notch filter for VFO-B."),
  {
    id: "display", label: "Main display",
    summary: "Receiver block diagram, S-meter, frequency and status indications.",
    section: "operating-manual/display-indications", anchor: null, box: box([518, 295, 794, 158]),
  },
  monitor("sm-speaker-left", "SM-5000 left speaker", "speaker", [30, 98, 440, 150], "One of the Station Monitor's two speakers."),
  monitor("sm-display", "SM-5000 display", "display", [530, 118, 766, 130], "The Station Monitor's spectrum scope of VFO-A band activity."),
  monitor("sm-contrast-down", "SM-5000 contrast − switch", "contrast-switch", [1342, 124, 72, 50], "Adjusts the display contrast or the audio setting downwards."),
  monitor("sm-contrast-up", "SM-5000 contrast + switch", "contrast-switch", [1436, 124, 72, 50], "Adjusts the display contrast or the audio setting upwards."),
  monitor("sm-a-b", "SM-5000 A+B switch", "a-b-switch", [1340, 195, 48, 75], "Chooses separate or mixed audio from the two receivers."),
  monitor("sm-mute-a", "SM-5000 mute A switch", "mute-a-mute-b-switches", [1405, 195, 48, 75], "Mutes the VFO-A receiver's audio."),
  monitor("sm-mute-b", "SM-5000 mute B switch", "mute-a-mute-b-switches", [1466, 195, 48, 75], "Mutes the VFO-B receiver's audio."),
  monitor("sm-speaker-right", "SM-5000 right speaker", "speaker", [1555, 98, 415, 150], "One of the Station Monitor's two speakers."),
];
