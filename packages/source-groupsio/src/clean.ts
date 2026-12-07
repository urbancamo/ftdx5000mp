// Turn a groups.io message into the member's own words: HTML to text, quoted replies, signatures and footers removed.
// Pure functions, so the rules are tested on real-looking samples.
import { parse, type HTMLElement } from 'node-html-parser';

/** Elements that hold quoted earlier messages or signatures in the mail clients seen in the group. */
const QUOTE_SELECTORS = [
  'blockquote', '.gmail_quote', '.gmail_extra', '[class*=yahoo_quoted]', '[class*=yahooQuoted]', '#divRplyFwdMsg',
  '[id*=appendonsend]', '.moz-cite-prefix', '[id*=divRplyFwdMsg]',
];
const SIGNATURE_SELECTORS = ['.groupsio-signature', '[class*=signature]', '.gmail_signature'];

/** Lines that start a quoted earlier message: everything from here on is dropped. */
const QUOTE_START = [
  /^On .{4,200}(wrote|écrit|schrieb):?\s*$/i,
  /^-{2,}\s*Original Message\s*-{2,}/i,
  /^_{5,}\s*$/,
  /^From:\s.+/,
  /^Sent from my /i,
  /^Sent from (Mail|Yahoo|Outlook)/i,
  /^Get Outlook for /i,
];

export interface CleanPost { text: string; callsign: string | null }

/** An amateur call sign: a prefix of letters/digits with one digit, then a 1–3 letter suffix (G4ABC, K2YWE, NI5L, 2E0XYZ). */
const CALLSIGN = /\b(?:[A-Z]{1,2}|\d[A-Z]|[A-Z]\d)\d[A-Z]{1,3}\b/;
/** Radio model numbers look like call signs only when they end in letters; these are not call signs. */
const NOT_CALLSIGNS = /^(FT\d|TS\d|IC\d|SM\d|DM\d|PCC\d|FTDX|MP\d)/;

export function findCallsign(...texts: string[]): string | null {
  for (const t of texts) {
    for (const m of t.toUpperCase().matchAll(new RegExp(CALLSIGN, 'g'))) if (!NOT_CALLSIGNS.test(m[0])) return m[0];
  }
  return null;
}

function htmlText(root: HTMLElement): string {
  for (const br of root.querySelectorAll('br')) br.replaceWith('\n');
  return root.structuredText;
}

/** Plain text of one message, without quoted messages, signatures or the group's footer. */
export function cleanMessage(body: string, isPlainText: boolean, authorName: string): CleanPost {
  let text: string;
  let signature = '';
  if (isPlainText) {
    text = body;
    const sig = /\n-- ?\n([\s\S]*)$/.exec(text);
    if (sig) { signature = sig[1]!; text = text.slice(0, sig.index); }
  } else {
    const root = parse(body, { blockTextElements: { script: false, style: false } });
    for (const el of root.querySelectorAll(SIGNATURE_SELECTORS.join(','))) { signature += `\n${el.textContent}`; el.remove(); }
    for (const el of root.querySelectorAll(QUOTE_SELECTORS.join(','))) el.remove();
    text = htmlText(root);
  }
  const kept: string[] = [];
  for (const raw of decodeEntities(text).split('\n')) {
    const line = raw.replace(/ /g, ' ').trimEnd();
    if (QUOTE_START.some((r) => r.test(line.trim()))) break;
    if (/^\s*>/.test(line)) continue;
    kept.push(line);
  }
  const out = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // The call sign is looked for before anything is taken out; personal details never leave this function.
  return { text: scrub(out), callsign: findCallsign(authorName, signature, out.slice(-300)) };
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** Telephone numbers as members write them: "(555) 010-2030", "555-010-2030", "+44 7700 900123". */
const PHONE = /(?<![\w.+-])(?:\(\d{3}\)\s?\d{3}\s?-\s?\d{4}|\d{3}[- ]\d{3}-\d{4}|\+\d{1,3}[ -]?\d[\d -]{7,}\d)(?![\w-])/g;

/** Removes contact details, which are not needed to credit anyone, and says that it has. */
export const scrub = (s: string): string => s.replace(EMAIL, '[email address removed]').replace(PHONE, '[phone number removed]');

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** A member's name as shown, without any (partial) email address groups.io includes: "Bob Gibson <w5rg@...>" → "Bob Gibson". */
export function displayName(name: string): string {
  return name.replace(/<[^>]*@[^>]*>/g, '').replace(/\S+@\S+/g, '').replace(/\s{2,}/g, ' ').trim() || 'A member';
}
