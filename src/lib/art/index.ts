/**
 * Designed artboards shown by the poster viewer. Each is finished HTML (inline
 * styles, links to public sources) exported from a design tool, with the size it
 * was drawn at. Fonts for them are in `public/fonts/`.
 */
import paths from './paths.html?raw';
import tree from './tree.html?raw';

/** An HTML artboard: its markup, drawn size in CSS pixels, and how it prints. */
export interface Art {
  /** The artboard's markup. */
  html: string;
  /** Drawn width in CSS pixels. */
  w: number;
  /** Drawn height in CSS pixels. */
  h: number;
  /** Print on landscape pages instead of portrait. */
  landscape?: boolean;
  /** Row (in drawn pixels) at which to start the second printed page, at a gap between sections. */
  splitAt?: number;
}

/** The tree of Sanātana Dharma literature, with its page break between the Smṛti and Vedāṅga sections. */
export const TREE: Art = { html: tree, w: 1600, h: 3310, splitAt: 1907 };

/** The route map of the paths of Sanātana Dharma. */
export const PATHS: Art = { html: paths, w: 2816, h: 2060, landscape: true };
