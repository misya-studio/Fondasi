export type HapticKind = 'tap' | 'success' | 'error' | 'celebrate';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 10,
  success: [14, 30, 18],
  error: [28, 36, 28],
  celebrate: [18, 35, 18, 35, 32],
};

/**
 * Triggers subtle device vibration on supported mobile browsers (e.g. Android Chrome).
 * Safely no-ops on desktop, iOS Safari, or when sound/feedback is muted.
 */
export function triggerHaptic(kind: HapticKind, enabled = true): void {
  if (!enabled || typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(HAPTIC_PATTERNS[kind]);
  } catch {
    // Gracefully ignore when blocked by browser policy
  }
}
