import { useCallback, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppLinks } from '../types/math';

const HTTPS_URL_PATTERN = /^https:\/\/[^\s]+$/;
export const MAX_SHORTCUT_URL_LENGTH = 300;

/** Strictly validate an external HTTPS shortcut URL (empty allowed when unset). */
export function isValidShortcutUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return trimmed.length <= MAX_SHORTCUT_URL_LENGTH && HTTPS_URL_PATTERN.test(trimmed);
}

/** Return sanitized HTTPS URL only when enabled and non-empty, otherwise null. */
export function resolveActiveEnglishUrl(links: Partial<AppLinks> | null | undefined): string | null {
  if (!links?.englishEnabled) return null;
  const trimmed = typeof links.englishUrl === 'string' ? links.englishUrl.trim() : '';
  if (!trimmed || trimmed.length > MAX_SHORTCUT_URL_LENGTH || !HTTPS_URL_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/** Fetches the public non-PII /settings/links shortcut config once on mount. */
export function useEnglishShortcut() {
  const [englishUrl, setEnglishUrl] = useState<string | null>(null);

  const applyLinks = useCallback((links: Partial<AppLinks> | null | undefined) => {
    setEnglishUrl(resolveActiveEnglishUrl(links));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'links'));
      if (snap.exists()) {
        applyLinks(snap.data() as Partial<AppLinks>);
      } else {
        setEnglishUrl(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'settings/links');
    }
  }, [applyLinks]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { englishUrl, applyLinks, refresh };
}
