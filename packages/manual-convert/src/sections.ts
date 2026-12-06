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

export const SECTIONS: SectionSpec[] = [
  { slug: 'installation-antenna-coax-grounding', title: 'Antenna, Coaxial Cable and Grounding', path: ['Installation and Interconnections'], printed: [8, 9] },
  { slug: 'connector-pinouts', title: 'Plug/Connector Pinout Diagrams', path: [], printed: [15, 15] },
  { slug: 'front-panel-controls-1', title: 'Front Panel Controls & Switches (1–13)', path: ['Front Panel Controls & Switches'], printed: [16, 17] },
  { slug: 'cw-electronic-keyer', title: 'Using the Built-in Electronic Keyer', path: ['CW Mode Operation'], printed: [88, 89] },
  { slug: 'menu-mode-using', title: 'Menu Mode: Using the Menu, and Menu Items 001–051', path: ['Menu Mode'], printed: [116, 117] },
];

export function printedPages(s: SectionSpec): number[] {
  const out: number[] = [];
  for (let p = s.printed[0]; p <= s.printed[1]; p++) out.push(p);
  return out;
}
