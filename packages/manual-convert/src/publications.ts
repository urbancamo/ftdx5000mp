// The PDF side of each publication in the library: its file, page offset, running headers and footers, and sections.
// The publication itself (title, edition, publisher) is described in packages/library/src/publications.ts.
import { publicationById, type Publication } from '@ftdx5000/library/publications';
import { openPdf, type Pdf, type PdfInfo } from './pdf.ts';
import { CAT_SECTIONS, OM_SECTIONS, SCU17_SECTIONS, DMU_SECTIONS, MK2_SECTIONS, MK3_SECTIONS, SM_SECTIONS, TS_SECTIONS, DMUSM_SECTIONS, VL1000_SECTIONS, VP1000_SECTIONS, VLSM_SECTIONS, type SectionSpec } from './sections.ts';

export interface PdfPublication extends PdfInfo {
  id: string;
  /** Lines that are running footers or headers, not content: removed before checking. */
  furniture: RegExp[];
  /** False when the first line of a page is content, not a running header (the default drops it). */
  runningHeader?: boolean;
  sections: SectionSpec[];
}

export const PDF_PUBLICATIONS: PdfPublication[] = [
  {
    id: 'operating-manual',
    pdf: 'FTDX5000_OM_ENG_EH036H207.pdf',
    printedOffset: 2,
    furniture: [/^\s*Page \d+\s*$/, /^\s*FTDX5000 OPERATING MANUAL\s*$/],
    sections: OM_SECTIONS,
  },
  {
    id: 'cat-reference',
    pdf: 'FTDX5000_CAT_OM_ENG_1907-D.pdf',
    printedOffset: 1,
    symbols: { '\uf020': ' ', '\uf03a': ':', '\uf05f': '_', '\uf07d': '}', '\uf06e': '↔' },
    furniture: [/^\s*(Page \d+)?\s*(FTDX5000 SERIES CAT OPERATION REFERENCE)?\s*(Page \d+)?\s*$/, /^\s*CAT \(COMPUTER AIDED TRANSCEIVER\) OPERATION\s*$/],
    sections: CAT_SECTIONS,
  },
  {
    id: 'station-monitor',
    pdf: 'SM-5000_OM_ENG_EAG02X104_V2-1.pdf',
    printedOffset: 0,
    furniture: [/^\s*-\d+-\s*$/],
    runningHeader: false,
    sections: SM_SECTIONS,
  },
  {
    // One booklet for many transceivers, English then Japanese: only the pages that apply to the FTDX5000 are sections.
    id: 'scu-17',
    pdf: 'SCU-17_EAK21X704_1801R-ES.pdf',
    printedOffset: 2,
    furniture: [/^\s*(\d+\s+)?SCU-17 USB I\s?nterface U\s?nit(\s+\d+)?\s*$/i, /^\s*\d{1,2}\s*$/],
    runningHeader: false,
    sections: SCU17_SECTIONS,
  },
  {
    id: 'dmu-2000',
    pdf: 'DMU-2000_USA_EXP_OM_ENG_EAE96X105.pdf',
    printedOffset: 2,
    furniture: [/^\s*(Page \d+\s+)?DMU-2000 D\s?ATA M\s?ANAGEMENT U\s?NIT(\s+Page \d+)?\s*$/i, /^\s*Page \d+\s*$/],
    // The first line of a page is its chapter banner, which the chapter's first section keeps as its heading.
    runningHeader: false,
    // Its symbol font: key arrows, the box bullet, the circled callout numbers, and the arrows drawn between screens.
    symbols: {
      '\uf070': '▲', '\uf071': '▼', '\uf072': '❒', '\uf073': '▽', '\uf074': '◀', '\uf075': '▶', '\uf0e0': '➔', '\uf0e9': ' ', '\uf0f2': ' ',
      '\uf081': '①', '\uf082': '②', '\uf083': '③', '\uf084': '④', '\uf085': '⑤', '\uf086': '⑥', '\uf087': '⑦', '\uf088': '⑧', '\uf089': '⑨', '\uf08a': '⑩',
    },
    sections: DMU_SECTIONS,
  },
  {
    // Parts lists are converted by parts.ts and drawings by supplement-drawings.ts; this is the text section.
    id: 'dmu-2000-supplement',
    pdf: 'FT-2000_DMU-2000_serv_2006.pdf',
    printedOffset: 0,
    furniture: [/^\s*\d{1,2}\s*$/],
    runningHeader: false,
    sections: DMUSM_SECTIONS,
  },
  {
    id: 'vl-1000',
    pdf: 'vl1000um.pdf',
    printedOffset: 1,
    furniture: [/^\s*(Page \d+\s+)?VL-1000 Operating Manual(\s+Page \d+)?\s*$/, /^\s*Page \d+\s*$/],
    runningHeader: false,
    sections: VL1000_SECTIONS,
  },
  {
    id: 'vp-1000',
    pdf: 'vp1000um.pdf',
    printedOffset: 0,
    furniture: [],
    runningHeader: false,
    sections: VP1000_SECTIONS,
  },
  {
    // Parts lists and drawings are converted by their own scripts; these are the text sections.
    id: 'vl-1000-supplement',
    pdf: 'vl1000_vp1000sm.pdf',
    printedOffset: 0,
    furniture: [/VL-1000 Technical Supplement/, /^\s*\d[A-C]?\s*[–-]\s*\d+\s*$/],
    runningHeader: false,
    sections: VLSM_SECTIONS,
  },
  {
    id: 'micro-keyer-iii',
    pdf: 'MK3_English_Manual.pdf',
    printedOffset: 0,
    furniture: [/^\s*microHAM © \d{4}\s+All rights reserved\s*$/, /^\s*\d{1,2}\s*$/],
    symbols: { '\uf0fc': '✓' },
    runningHeader: false,
    sections: MK3_SECTIONS,
  },
  {
    id: 'micro-keyer-ii',
    pdf: 'MK2_English_Manual.pdf',
    printedOffset: 0,
    furniture: [/^\s*microHAM © \d{4}\s+All rights reserved\s*$/, /^\s*\d{1,2}\s*$/],
    symbols: { '\uf0fc': '✓' },
    runningHeader: false,
    sections: MK2_SECTIONS,
  },
  {
    // Parts lists are converted by parts.ts and drawings by layouts.ts; these are the text sections.
    id: 'technical-supplement',
    pdf: 'yaesu_ftdx5000_sm.pdf',
    printedOffset: 0,
    furniture: [/Technical Supplement/],
    runningHeader: false,
    sections: TS_SECTIONS,
  },
];

export interface Selected { pub: PdfPublication; meta: Publication; pdf: Pdf; slugs: string[] }

/**
 * Command-line selection: `[publication] [slug…]`. With no publication, every publication (and all its sections).
 */
export function select(args: string[]): Selected[] {
  const named = PDF_PUBLICATIONS.find((p) => p.id === args[0]);
  const pubs = named ? [named] : PDF_PUBLICATIONS;
  const slugs = named ? args.slice(1) : args;
  return pubs.map((pub) => {
    const meta = publicationById(pub.id);
    if (!meta) throw new Error(`${pub.id} is not in packages/library/src/publications.ts`);
    return { pub, meta, pdf: openPdf(pub), slugs };
  });
}
