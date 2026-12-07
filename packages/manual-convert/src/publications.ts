// The PDF side of each publication in the library: its file, page offset, running headers and footers, and sections.
// The publication itself (title, edition, publisher) is described in packages/library/src/publications.ts.
import { publicationById, type Publication } from '@ftdx5000/library/publications';
import { openPdf, type Pdf, type PdfInfo } from './pdf.ts';
import { CAT_SECTIONS, OM_SECTIONS, SM_SECTIONS, TS_SECTIONS, type SectionSpec } from './sections.ts';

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
