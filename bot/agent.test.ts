import { describe, expect, it } from 'vitest';
import { readUpdates } from './agent-api';

describe('WhatsApp agent updates', () => {
  it('keeps text messages and the next offset', () => {
    const payload = {
      entry: [{ changes: [{ value: { messages: [
        { from: 'user:1', id: 'a', timestamp: '1736844652', type: 'text', text: { body: 'hi' } },
        { from: 'user:1', id: 'b', timestamp: '1736844653', type: 'image' },
      ] } }] }],
      next_offset: 9,
    };
    expect(readUpdates(payload, 3)).toEqual({ messages: [{ id: 'a', from: 'user:1', text: 'hi', sentAt: 1736844652000 }], offset: 9 });
  });

  it('keeps the offset when there is nothing new', () => {
    expect(readUpdates({}, 3)).toEqual({ messages: [], offset: 3 });
  });
});
