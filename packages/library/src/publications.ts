// The publications in the library: one entry per converted work. To add one: catalogue it in docs/CATALOG.md, add it
// here, add its PDF settings and sections in packages/manual-convert/src/publications.ts, convert into
// content/<id>/, then `build-index`. The site, search and Ask pick it up from this list.
import type { Author } from '@ftdx5000/corpus';

export interface Publication {
  /** URL segment, collection id and content folder: `/library/<id>/…`, `content/<id>/`. */
  id: string;
  /** Its ID in docs/CATALOG.md. */
  catalogId: string;
  /** As printed on the cover. */
  title: string;
  /** Prefix of its section titles: "FTDX5000 Operating Manual — Split Operation". */
  shortTitle: string;
  /** Publisher's document code. */
  edition: string;
  year: number;
  publisher: Author;
  /** One or two sentences for the library page. */
  description: string;
  /** Where its parts lists are browsed, for a publication that has them. */
  partsUrl?: string;
  /** The publisher's PDF, where the site offers it (copied by apps/web/scripts/sync-figures.mjs). */
  pdf?: { url: string; size: string };
}

const YAESU: Author = { name: 'Yaesu Musen Co., Ltd.', url: 'https://www.yaesu.com' };
const VERTEX_STANDARD: Author = { name: 'Vertex Standard Co., Ltd.', url: 'https://www.yaesu.com' };
const MICROHAM: Author = { name: 'microHAM', url: 'https://www.microham.com' };

export const PUBLICATIONS: Publication[] = [
  {
    id: 'operating-manual',
    catalogId: 'om',
    title: 'FTDX5000 Series Operating Manual',
    shortTitle: 'FTDX5000 Operating Manual',
    edition: 'EH036H207',
    year: 2013,
    publisher: YAESU,
    description: 'The complete operating manual: installation, controls, every operating mode, the menu system, maintenance and specifications.',
  },
  {
    id: 'station-monitor',
    catalogId: 'sm5000',
    title: 'SM-5000 Station Monitor Operating Manual',
    shortTitle: 'SM-5000 Station Monitor Manual',
    edition: 'EAG02X104',
    year: 2011,
    // Credited as its copyright line reads ("Copyright 2011 VERTEX STANDARD CO., LTD."): Vertex Standard was Yaesu's
    // company name then, so the link goes to Yaesu.
    publisher: VERTEX_STANDARD,
    description: 'The optional SM-5000 Station Monitor: installation, front and rear panels, the spectrum scope display modes, audio and display settings, and specifications.',
  },
  {
    id: 'technical-supplement',
    catalogId: 'ts',
    title: 'FTDX5000 Series Technical Supplement',
    shortTitle: 'FTDX5000 Technical Supplement',
    edition: 'EH036H90C',
    year: 2011,
    // Its cover reads "©2011 VERTEX STANDARD CO., LTD.": credited as printed, like the station monitor manual.
    publisher: VERTEX_STANDARD,
    description: 'The service manual: introduction, specifications, exploded views, block, connection and circuit diagrams, parts layouts, alignment procedures, and the parts lists of every board unit with each part’s position on its board.',
    partsUrl: '/parts',
    pdf: { url: '/library/technical-supplement/yaesu_ftdx5000_sm.pdf', size: '35 MB' },
  },
  {
    id: 'dmu-2000',
    catalogId: 'dmu2000',
    title: 'DMU-2000 Data Management Unit Operating Manual',
    shortTitle: 'DMU-2000 Operating Manual',
    edition: 'EAE96X105',
    year: 2010,
    publisher: VERTEX_STANDARD,
    description: 'The optional DMU-2000 Data Management Unit and its external monitor: world clock, spectrum and audio scopes, log book, temperature and SWR, rotator control, memory list and menu files.',
  },
  {
    id: 'dmu-2000-supplement',
    catalogId: 'dmu2000sm',
    title: 'DMU-2000 Technical Supplement',
    shortTitle: 'DMU-2000 Technical Supplement',
    edition: 'EAE96X90A',
    year: 2006,
    publisher: VERTEX_STANDARD,
    description: 'The service manual for the DMU-2000 Data Management Unit: supplied parts, specifications, exploded view, connection and circuit diagrams, parts layouts and the parts lists of its boards.',
    partsUrl: '/parts',
    pdf: { url: '/library/dmu-2000-supplement/FT-2000_DMU-2000_serv_2006.pdf', size: '1.5 MB' },
  },
  {
    id: 'cat-reference',
    catalogId: 'cat',
    title: 'FTDX5000 Series CAT Operation Reference Book',
    shortTitle: 'FTDX5000 CAT Reference',
    edition: '1907-D',
    year: 2019,
    publisher: YAESU,
    description: 'Computer control (CAT): the serial connection, the command format, and every command with its parameters.',
  },
  {
    id: 'scu-17',
    catalogId: 'scu17',
    title: 'SCU-17 USB Interface Unit Instruction Manual',
    shortTitle: 'SCU-17 USB Interface Manual',
    edition: '1801R-ES',
    year: 2018,
    publisher: YAESU,
    description: 'The optional SCU-17 USB Interface Unit for computer control and digital modes: driver, accessories, connectors, connection to the FTDX5000, PTT/FSK setting and specifications.',
  },
  {
    id: 'vl-1000',
    catalogId: 'vl1000',
    title: 'VL-1000 Operating Manual',
    shortTitle: 'VL-1000 Operating Manual',
    edition: 'E08971000',
    year: 1997,
    publisher: YAESU,
    description: 'The VL-1000 1 kW solid-state linear amplifier with its antenna tuner: installation, connections, controls, operation, warning messages and specifications.',
    pdf: { url: '/library/vl-1000/vl1000um.pdf', size: '0.8 MB' },
  },
  {
    id: 'vp-1000',
    catalogId: 'vp1000',
    title: 'VP-1000 AC Power Supply',
    shortTitle: 'VP-1000 AC Power Supply',
    edition: 'E09101002',
    year: 2006,
    publisher: VERTEX_STANDARD,
    description: 'The VL-1000’s external AC power supply: specifications, installation, AC connections and circuit diagram.',
    pdf: { url: '/library/vp-1000/vp1000um.pdf', size: '0.6 MB' },
  },
  {
    id: 'vl-1000-supplement',
    catalogId: 'vl1000sm',
    title: 'VL-1000 Technical Supplement',
    shortTitle: 'VL-1000 Technical Supplement',
    edition: 'E08979100',
    year: 2004,
    publisher: VERTEX_STANDARD,
    description: 'The service manual for the VL-1000 amplifier and VP-1000 power supply: specifications, exploded views, alignment, block and circuit diagrams, parts layouts and parts lists.',
    partsUrl: '/parts',
    pdf: { url: '/library/vl-1000-supplement/vl1000_vp1000sm.pdf', size: '10 MB' },
  },
  {
    id: 'micro-keyer-iii',
    catalogId: 'mk3',
    title: 'micro KEYER III Manual',
    shortTitle: 'micro KEYER III Manual',
    edition: 'Version 1.2',
    year: 2025,
    publisher: MICROHAM,
    description: 'microHAM’s micro KEYER III station interface (CAT, FSK, CW, PTT and audio): installation, the USB Device Router software and connectors.',
  },
  {
    id: 'micro-keyer-ii',
    catalogId: 'mk2',
    title: 'microKEYER II Manual',
    shortTitle: 'microKEYER II Manual',
    edition: 'Version 8.0',
    year: 2016,
    publisher: MICROHAM,
    description: 'microHAM’s earlier microKEYER II station interface: installation, the USB Device Router software, audio levels and connectors.',
  },
];

export const publicationById = (id: string): Publication | undefined => PUBLICATIONS.find((p) => p.id === id);

/** How a publication is cited: "FTDX5000 Series Operating Manual (EH036H207)". */
export const citationTitle = (p: Publication): string => `${p.title} (${p.edition})`;
