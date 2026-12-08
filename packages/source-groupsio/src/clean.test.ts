import { cleanMessage, displayName, findCallsign, memberCallsigns } from './clean.ts';

describe('cleanMessage', () => {
  it('keeps the post and takes the call sign from the groups.io signature', () => {
    const body = '<div>Yaesu has their PCC-5000 software. I can&#39;t run it.</div>\n<div class="groupsio-signature">\n<div>--</div>\n<div>73<br/>Warren / NI5L</div>\n</div>';
    expect(cleanMessage(body, false, 'Warren Dean')).toEqual({ text: 'Yaesu has their PCC-5000 software. I can\'t run it.', callsign: 'NI5L' });
  });

  it('drops quoted earlier messages in HTML and plain text', () => {
    const html = '<div>Try menu 031.</div><div class="gmail_quote"><div>On Mon, Bob wrote:</div><blockquote>old text</blockquote></div>';
    expect(cleanMessage(html, false, 'Al - G4XYZ').text).toBe('Try menu 031.');
    const plain = 'Agreed, it fixed mine.\n\nOn 3 Dec 2026, at 10:00, Bob via groups.io wrote:\n> old text\n> more';
    expect(cleanMessage(plain, true, 'Al').text).toBe('Agreed, it fixed mine.');
  });

  it('drops a plain-text signature and "Sent from" lines', () => {
    expect(cleanMessage('Works fine.\nSent from my iPhone', true, 'X').text).toBe('Works fine.');
    expect(cleanMessage('Works fine.\n-- \n73 de K2YWE', true, 'Dan')).toEqual({ text: 'Works fine.', callsign: 'K2YWE' });
  });
});

describe('findCallsign', () => {
  it('finds call signs but not radio model numbers', () => {
    expect(findCallsign('danzee-K2YWE')).toBe('K2YWE');
    expect(findCallsign('my FT5000 and SM5000 and IC7300')).toBeNull();
    expect(findCallsign('73 de 2E0ABC')).toBe('2E0ABC');
  });
});

describe('displayName', () => {
  it('drops email addresses', () => {
    expect(displayName('Bob Gibson <w5rg@...>')).toBe('Bob Gibson');
    expect(displayName('w5rg@example.com')).toBe('A member');
    expect(displayName('Ken, WA2LBI')).toBe('Ken, WA2LBI');
  });
});

// Invented call signs and members.
describe('whose call sign it is', () => {
  const of = (body: string, name = 'Chuck Example') => cleanMessage(body, true, name).callsign;

  it('is the one signed with, not one mentioned on the way', () => {
    expect(of('Larry, mine does it too.\nGood catch, K9ZZZ !!!\n\nChuck, N0XXX')).toBe('N0XXX');
    expect(of('I use the box made by Bob K9ZZZ. It works.\n\n73\n\nCharlie EI0XX', 'Charlie Example')).toBe('EI0XX');
    expect(of('Try the lead.\n73 de G0XXX')).toBe('G0XXX');
    expect(of('Try the lead.\n\nG0XXX')).toBe('G0XXX');
  });

  it('is nobody’s when the post only talks about other people', () => {
    expect(of('Ask Bob K9ZZZ about that.')).toBeNull();
    expect(of('Thanks K9ZZZ')).toBeNull();
    expect(of('I had the same.\nSee the note from K9ZZZ')).toBeNull();
    expect(of('Hi Bob K9ZZZ')).toBeNull();
    expect(of('73 to you and to Bob K9ZZZ for the tip')).toBeNull();
  });

  it('is the one in their name or signature block first', () => {
    expect(of('Thanks\nChuck N0XXX', 'Chuck Example K1AAA')).toBe('K1AAA');
    expect(of('Hello\n-- \nChuck\nK1AAA, grid FN00')).toBe('K1AAA');
  });
});

describe('a signature inside a quoted message', () => {
  it('is not taken for the writer’s', () => {
    const html = '<div>Same here.</div><blockquote><div class="groupsio-signature">73 K9ZZZ</div></blockquote>';
    expect(cleanMessage(html, false, 'Al').callsign).toBeNull();
    expect(cleanMessage('Same here.\n\nOn Monday Bob wrote:\n> hi\n-- \nK9ZZZ', true, 'Al').callsign).toBeNull();
  });
});

describe('a member’s call sign across their messages', () => {
  const seen = (userId: number, ...callsigns: (string | null)[]) => callsigns.map((callsign) => ({ userId, callsign }));

  it('is the one they mostly sign with, used for all their posts', () => {
    const found = memberCallsigns([...seen(1, 'N0XXX', null, 'N0XXX', 'K9ZZZ'), ...seen(2, 'G0XXX')]);
    expect([found.get(1), found.get(2)]).toEqual(['N0XXX', 'G0XXX']);
  });

  it('is left out when their messages do not agree', () => {
    expect(memberCallsigns([...seen(1, 'N0XXX', 'K9ZZZ'), ...seen(2, null)]).size).toBe(0);
  });
});

describe('HTML that groups.io marks as plain text', () => {
  it('is read as HTML, so tags and quoted messages do not survive', () => {
    const body = 'I can&#39;t either.<br /><br />73 de G0XXX<br /><blockquote>On Monday Bob wrote:<br />old words<br />73 K9ZZZ</blockquote>';
    expect(cleanMessage(body, true, 'Al')).toEqual({ text: 'I can\'t either.\n\n73 de G0XXX', callsign: 'G0XXX' });
  });

  it('leaves real plain text with angle brackets alone', () => {
    expect(cleanMessage('Set it to <b> or < 10 W.', true, 'Al').text).toBe('Set it to <b> or < 10 W.');
  });
});

describe('line breaks in HTML', () => {
  it('are kept, so paragraphs stay apart and a quoted message below is found', () => {
    const body = '<div>First.<br><br>Second.<br>On Monday Bob wrote:<br>old words</div>';
    expect(cleanMessage(body, false, 'Al').text).toBe('First.\n\nSecond.');
  });
});

describe('a quote header wrapped over lines', () => {
  it('ends the post', () => {
    expect(cleanMessage('Great news!\n\nOn Mon, Feb 17, 2020 at 3:07 PM somebody\n<somebody@...>\nwrote:\nold words', true, 'Al').text).toBe('Great news!');
    expect(cleanMessage('Same.\nOn Thu, 2 Jan 2020 09:48:29 +1100 "Bob"\n<@bob> writes:', true, 'Al').text).toBe('Same.');
  });

  it('is not seen in a sentence that merely starts with On', () => {
    const body = 'On Monday I tried it.\nIt failed.';
    expect(cleanMessage(body, true, 'Al').text).toBe(body);
  });
});
