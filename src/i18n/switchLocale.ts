import { routing, type Locale } from './routing';

/**
 * Builds the URL for the same page in another locale, keeping path and query.
 * `pathWithLocale` is the raw browser pathname (including the locale segment),
 * `search` is `location.search` (with or without the leading "?").
 */
export function switchLocalePath(pathWithLocale: string, search: string, to: Locale): string {
  const segments = pathWithLocale.split('/').filter(Boolean);
  if (segments.length > 0 && (routing.locales as readonly string[]).includes(segments[0])) {
    segments.shift();
  }
  const path = `/${[to, ...segments].join('/')}${pathWithLocale.endsWith('/') || segments.length === 0 ? '/' : ''}`;
  const query = search && search !== '?' ? (search.startsWith('?') ? search : `?${search}`) : '';
  return path + query;
}
