import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

// The short address claritypath.us/vadyaar is outside the service worker's scope,
// so send it to the canonical path, where install and offline use work.
if (/^\/vadyaar(\/|$)/.test(location.pathname)) location.replace(`${import.meta.env.BASE_URL}${location.hash}`);

mount(App, { target: document.getElementById('app') as HTMLElement });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}
