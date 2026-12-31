/** Views other ClarityPath apps mount, so a jatakam looks the same everywhere. */
import { mount, unmount } from 'svelte';
import styles from '../../app.css?inline';
import { setAssetBase } from '../assets';
import type { Person } from '../db';
import View from './View.svelte';

/** A narrative already written for this chart. */
export interface Reading { text: string; model: string; date: string }

/** What to show and where this app's files are. */
export interface JatakamOptions {
  /** A member as `readKula` returns it, or a stored person. */
  person: Person;
  reading?: Reading | null;
  /** Address of the SURYA VADYAAR app, for its images. */
  assetBase: string;
}

/** What `body` sets in the app, applied to the shadow host instead. */
const HOST = ':host { display: block; width: 100%; background: var(--color-cream); color: var(--color-ink); font: 400 17px/1.5 var(--font-sans); text-align: left; }';

/**
 * Show a jatakam inside `target`, in a shadow root so neither app's styles
 * reach the other.
 *
 * @param target Element of the host page; anything it held is replaced.
 * @param options Person, reading and asset address.
 * @returns Removes the view and its listeners.
 */
export function mountJatakam(target: HTMLElement, { person, reading = null, assetBase }: JatakamOptions): () => void {
  setAssetBase(assetBase);
  const root = target.shadowRoot ?? target.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `${styles}\n${HOST}`;
  const holder = document.createElement('div');
  root.replaceChildren(style, holder);
  const view = mount(View, { target: holder, props: { person, reading } });
  return () => {
    void unmount(view);
    root.replaceChildren();
  };
}
