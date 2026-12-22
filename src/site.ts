const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Path to a page on this site, under the deployed base path. */
export const page = (path = '') => `${base}${path}`;

export const paragraphs = (text: string) => text.split('\n\n');

export const stars = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n));
