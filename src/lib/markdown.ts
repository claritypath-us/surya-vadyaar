/**
 * A small Markdown reader for model replies. It returns plain data, never
 * HTML, so the component that draws it escapes everything and a reply cannot
 * inject markup. Covers headings, paragraphs, bullet and numbered lists
 * (nested by indent), tables, quotes, rules, and bold, italic, code and
 * http(s) links inside text.
 */

/** A run of text with its styling. */
export interface Span { text: string; bold: boolean; italic: boolean; code: boolean; href?: string }

/** One line of a list, indented `depth` levels. */
export interface Item { depth: number; marker: string; spans: Span[] }

export type Block =
  | { kind: 'heading'; level: number; spans: Span[] }
  | { kind: 'paragraph'; spans: Span[] }
  | { kind: 'quote'; spans: Span[] }
  | { kind: 'list'; items: Item[] }
  | { kind: 'table'; head: Span[][]; align: ('left' | 'center' | 'right')[]; rows: Span[][][] }
  | { kind: 'rule' };

const LINK = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/;

/**
 * Split one line of text into styled spans.
 * @param source Text with `**bold**`, `*italic*`, `` `code` `` and `[label](https://…)`.
 * @returns The spans, in order; an unclosed marker styles the rest of the line.
 */
export function inline(source: string): Span[] {
  const spans: Span[] = [];
  let bold = false;
  let italic = false;
  let buffer = '';
  const flush = () => {
    if (buffer) spans.push({ text: buffer, bold, italic, code: false });
    buffer = '';
  };
  for (let i = 0; i < source.length; ) {
    const rest = source.slice(i);
    const ch = source.charAt(i);
    const link = ch === '[' ? LINK.exec(rest) : null;
    if (link) {
      flush();
      spans.push({ text: link[1] as string, bold, italic, code: false, href: link[2] });
      i += link[0].length;
    } else if (ch === '`' && source.indexOf('`', i + 1) > i) {
      flush();
      const end = source.indexOf('`', i + 1);
      spans.push({ text: source.slice(i + 1, end), bold, italic, code: true });
      i = end + 1;
    } else if (rest.startsWith('**') || rest.startsWith('__')) {
      flush();
      bold = !bold;
      i += 2;
    } else if (ch === '*' && (italic || !/\s/.test(source.charAt(i + 1) || ' '))) {
      // An opening * must touch the word after it; a closing one is any * while italic.
      flush();
      italic = !italic;
      i += 1;
    } else {
      buffer += ch;
      i += 1;
    }
  }
  flush();
  return spans;
}

const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const isDivider = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line) && line.includes('-') && line.includes('|');
const LIST = /^(\s*)([-*•+]|\d+[.)])\s+(.*)$/;

/**
 * Read Markdown into blocks.
 * @param text The reply text.
 * @returns Blocks in order.
 */
export function parseMarkdown(text: string): Block[] {
  const lines = text.replace(/\r/g, '').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const endParagraph = () => {
    if (paragraph.length) blocks.push({ kind: 'paragraph', spans: inline(paragraph.join(' ')) });
    paragraph = [];
  };

  for (let n = 0; n < lines.length; n++) {
    const line = lines[n] as string;
    const trimmed = line.trim();
    const heading = /^(#{1,6})\s+(.*?)\s*#*$/.exec(trimmed);
    const item = LIST.exec(line.replace(/\t/g, '    '));
    const next = lines[n + 1];

    if (!trimmed) endParagraph();
    else if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) { endParagraph(); blocks.push({ kind: 'rule' }); }
    else if (heading) { endParagraph(); blocks.push({ kind: 'heading', level: (heading[1] as string).length, spans: inline(heading[2] as string) }); }
    else if (trimmed.startsWith('|') && next !== undefined && isDivider(next)) {
      endParagraph();
      const align = cells(next).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left') as 'left' | 'center' | 'right');
      const rows: Span[][][] = [];
      let r = n + 2;
      while (r < lines.length && (lines[r] as string).trim().startsWith('|')) rows.push(cells(lines[r] as string).map(inline)), r++;
      blocks.push({ kind: 'table', head: cells(line).map(inline), align, rows });
      n = r - 1;
    }
    else if (trimmed.startsWith('>')) {
      endParagraph();
      const quoted = trimmed.replace(/^>\s?/, '');
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'quote') last.spans.push(...inline(' ' + quoted));
      else blocks.push({ kind: 'quote', spans: inline(quoted) });
    }
    else if (item) {
      endParagraph();
      const marker = /^\d/.test(item[2] as string) ? (item[2] as string) : '•';
      const entry: Item = { depth: Math.min(3, Math.floor((item[1] as string).length / 2)), marker, spans: inline(item[3] as string) };
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'list') last.items.push(entry);
      else blocks.push({ kind: 'list', items: [entry] });
    }
    else if (/^\s+\S/.test(line) && blocks[blocks.length - 1]?.kind === 'list' && !paragraph.length) {
      // A wrapped continuation of the previous list item.
      const list = blocks[blocks.length - 1] as Extract<Block, { kind: 'list' }>;
      list.items[list.items.length - 1]?.spans.push(...inline(' ' + trimmed));
    }
    else paragraph.push(trimmed);
  }
  endParagraph();
  return blocks;
}
