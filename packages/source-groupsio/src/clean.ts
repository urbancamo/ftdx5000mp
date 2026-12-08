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

/** Markup a mail client writes and a person typing plain text does not: line breaks and block elements with a close. */
const HTML = /<br\s*\/?>|<\/(div|p|blockquote|span)>|<blockquote\b/i;

/** A mail client's dated "On … wrote:" header, which long names and addresses wrap over several lines. */
const DATED_ON = /^On (?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,|\d{1,2}[ /.-])/;
const wrappedHeader = (lines: string[], i: number): boolean =>
  DATED_ON.test(lines[i]!.trim()) && lines.slice(i + 1, i + 4).some((l) => /(wrote|writes):\s*$/i.test(l));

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

/**
 * The call sign in a closing line that is the writer signing off: the call sign alone, or after their own name, "73" or
 * "de". Other people are mentioned near the end of posts too ("good catch, …"), and crediting one of them to the writer
 * would be worse than showing none.
 */
function signOff(text: string, authorName: string): string | null {
  const own = new Set(authorName.toUpperCase().split(/[^A-Z]+/).filter((w) => w.length > 1));
  const closing = text.split('\n').map((l) => l.trim()).filter(Boolean).slice(-5).reverse();
  for (const line of closing) {
    const m = new RegExp(`^((?:(?:VY )?73(?:'?S)?[\\s,.!]*)?(?:DE\\s+)?)(?:([A-Z]+)[\\s,/–-]+(?:DE\\s+)?)?(${CALLSIGN.source})(?:/[A-Z0-9]+)?[\\s,.!]*(?:73(?:'?S)?[\\s.!]*)?$`).exec(line.toUpperCase());
    if (!m || NOT_CALLSIGNS.test(m[3]!)) continue;
    // A name before it must be the writer's own, unless "73" shows that this is a sign-off.
    if (!m[2] || own.has(m[2]) || /73/.test(m[1]!)) return m[3]!;
  }
  return null;
}

/**
 * Each member's call sign, settled over all their messages: the one most of them are signed with. A member whose
 * messages disagree gets none.
 */
export function memberCallsigns(messages: { userId: number; callsign: string | null }[]): Map<number, string> {
  const seen = new Map<number, Map<string, number>>();
  for (const { userId, callsign } of messages) {
    if (!callsign) continue;
    const counts = seen.get(userId) ?? new Map<string, number>();
    seen.set(userId, counts.set(callsign, (counts.get(callsign) ?? 0) + 1));
  }
  const out = new Map<number, string>();
  for (const [userId, counts] of seen) {
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    const [callsign, n] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
    if (n * 2 > total) out.set(userId, callsign);
  }
  return out;
}

/** Stands for a line break while the parser tidies white space, which would otherwise turn a newline into a space. */
const BREAK = '\u0001';

function htmlText(root: HTMLElement): string {
  for (const br of root.querySelectorAll('br')) br.replaceWith(BREAK);
  return root.structuredText.replace(new RegExp(`[ \\t]*\\n?${BREAK}\\n?[ \\t]*`, 'g'), '\n');
}

/** Plain text of one message, without quoted messages, signatures or the group's footer. */
export function cleanMessage(body: string, isPlainText: boolean, authorName: string): CleanPost {
  let text: string;
  let signature = '';
  // The flag cannot be trusted: groups.io marks many HTML messages as plain text.
  const plain = isPlainText && !HTML.test(body);
  if (plain) {
    text = body;
  } else {
    const root = parse(body, { blockTextElements: { script: false, style: false } });
    // Quotes go first: a signature inside one belongs to somebody else.
    for (const el of root.querySelectorAll(QUOTE_SELECTORS.join(','))) el.remove();
    for (const el of root.querySelectorAll(SIGNATURE_SELECTORS.join(','))) { signature += `\n${el.textContent}`; el.remove(); }
    text = htmlText(root);
  }
  const kept: string[] = [];
  const lines = decodeEntities(text).split('\n');
  for (const [i, raw] of lines.entries()) {
    // A plain-text signature: everything below the "-- " line, unless quoted messages come first.
    if (plain && /^-- ?$/.test(raw.replace(/\r$/, ''))) { signature += `\n${lines.slice(i + 1).join('\n')}`; break; }
    const line = raw.replace(/ /g, ' ').trimEnd();
    if (QUOTE_START.some((r) => r.test(line.trim())) || wrappedHeader(lines, i)) break;
    if (/^\s*>/.test(line)) continue;
    kept.push(line);
  }
  const out = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // The call sign is looked for before anything is taken out; personal details never leave this function.
  return { text: scrub(out), callsign: findCallsign(authorName, signature) ?? signOff(out, authorName) };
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
