// Invented members and call signs.
import { recredit } from './thread.ts';

const message = (n: number, userId: number, name: string, body: string) => ({ msg_num: n, user_id: userId, name, body, is_plain_text: true });
const post = (msgNum: number, author: string, callsign: string | null) => ({ msgNum, author, callsign, created: '2026-01-01T00:00:00Z', likes: 0, url: 'u', text: 't' });

describe('recredit', () => {
  const messages = [
    message(1, 7, 'Chuck Example', 'Good catch, K9ZZZ !!!\n\nChuck, N0XXX'),
    message(2, 7, 'Chuck Example', 'No signature this time.'),
    message(3, 8, 'Ann Example', 'Ask K9ZZZ.'),
  ];
  const thread = { topicId: 1, subject: 's', url: 'u', created: '', updated: '', hashtags: [], posts: [post(1, 'Chuck Example', 'K9ZZZ'), post(2, 'Chuck Example', null), post(3, 'Ann Example', 'K9ZZZ')] };
  const fixed = recredit(messages)(thread);

  it('gives every post its writer’s own call sign, or none, and their id', () => {
    expect(fixed.thread.posts.map((p) => [p.callsign, p.userId])).toEqual([['N0XXX', 7], ['N0XXX', 7], [null, 8]]);
  });

  it('corrects the same names where a summary of the thread repeats them', () => {
    expect(fixed.correct('Chuck Example (K9ZZZ) agreed with Ann Example (K9ZZZ).')).toBe('Chuck Example (N0XXX) agreed with Ann Example.');
    expect(fixed.correct('Bo Other (K9ZZZ) said no.')).toBe('Bo Other (K9ZZZ) said no.');
  });
});

describe('recredit and the words themselves', () => {
  const thread = (posts: ReturnType<typeof post>[]) => ({ topicId: 1, subject: 's', url: 'u', created: '', updated: '', hashtags: [], posts });

  it('cleans each post again from its message, and drops one with nothing left of its own', () => {
    const fixed = recredit([message(1, 7, 'A', 'Mine.<br /><blockquote>theirs</blockquote>'), message(2, 8, 'B', '<blockquote>only a quote</blockquote><br />')])(
      thread([post(1, 'A', null), post(2, 'B', null)]));
    expect(fixed.thread.posts.map((p) => p.text)).toEqual(['Mine.']);
  });
});
