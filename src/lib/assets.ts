/** Addresses of this app's public files, also when another app shows its views. */
let base: string = import.meta.env.BASE_URL;

/** Point at the app's address; used when mounted from elsewhere. */
export function setAssetBase(url: string): void {
  base = url.endsWith('/') ? url : `${url}/`;
}

/** The address of a public file, such as `graha/sun.jpeg`. */
export const asset = (path: string): string => `${base}${path}`;
