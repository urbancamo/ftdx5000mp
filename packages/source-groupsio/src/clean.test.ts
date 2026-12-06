import { cleanMessage, displayName, findCallsign } from './clean.ts';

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
