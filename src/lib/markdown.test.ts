import { describe, expect, it } from 'vitest';
import { inline, parseMarkdown } from './markdown';

describe('markdown', () => {
  it('styles bold, italic, code and https links', () => {
    const spans = inline('a **b** *c* `d` [e](https://x.org) [f](javascript:alert(1))');
    expect(spans.filter((s) => s.bold).map((s) => s.text)).toEqual(['b']);
    expect(spans.filter((s) => s.italic).map((s) => s.text)).toEqual(['c']);
    expect(spans.filter((s) => s.code).map((s) => s.text)).toEqual(['d']);
    expect(spans.filter((s) => s.href).map((s) => s.href)).toEqual(['https://x.org']);
  });

  it('closes italic before punctuation', () => {
    expect(inline('*Sun*, then Moon').map((s) => [s.text, s.italic])).toEqual([['Sun', true], [', then Moon', false]]);
  });

  it('leaves a lone asterisk alone', () => {
    expect(inline('5 * 3').map((s) => s.text).join('')).toBe('5 * 3');
  });

  it('reads headings, nested and numbered lists, rules and wrapped paragraphs', () => {
    const blocks = parseMarkdown('## Title\nline one\nline two\n\n1. First\n  - Inner\n2. Second\n\n---\n> quoted');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'list', 'rule', 'quote']);
    const list = blocks[2];
    if (list?.kind !== 'list') throw new Error('expected a list');
    expect(list.items.map((i) => [i.marker, i.depth])).toEqual([['1.', 0], ['•', 1], ['2.', 0]]);
  });

  it('reads a table with alignment', () => {
    const [table] = parseMarkdown('| Graha | Rashi |\n|:--|--:|\n| Sun | **Mesha** |\n| Moon | Vrishabha |');
    if (table?.kind !== 'table') throw new Error('expected a table');
    expect(table.align).toEqual(['left', 'right']);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0]?.[1]?.[0]?.bold).toBe(true);
  });
});
