const RAW_BASE = import.meta.env.BASE_URL || '/';

/** Normalized base URL always starting and ending with "/" (e.g. "/" or "/rintik-lab/"). */
export const BASE_URL = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`;

/** Prefix a root-relative public asset or route path with Vite's configured base URL. */
export function withBase(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return `${BASE_URL}${clean}`;
}

export const HOME_URL = BASE_URL;
export const ENGLISH_URL = withBase('english');

/** Check whether a browser pathname refers to the /english sub-page under any base path. */
export function isEnglishPathname(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const baseNoTrail = BASE_URL.replace(/\/+$/, '');
  const relative =
    baseNoTrail && normalized.startsWith(baseNoTrail)
      ? normalized.slice(baseNoTrail.length)
      : normalized;
  return relative === '/english' || relative.startsWith('/english/');
}
