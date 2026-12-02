export type HapticPattern = 'light' | 'success' | 'error' | 'toggle';

const PATTERN_MAP: Record<HapticPattern, number | number[]> = {
  light: 10,
  toggle: 8,
  success: [15, 35, 15],
  error: [30, 40, 30],
};

export function isHapticSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Triggers a gentle tactile vibration on supported devices (gracefully no-ops on desktop/iOS Safari).
 */
export function triggerHaptic(pattern: HapticPattern = 'light'): void {
  if (!isHapticSupported() || prefersReducedMotion()) {
    return;
  }
  try {
    navigator.vibrate(PATTERN_MAP[pattern]);
  } catch {
    // Gracefully ignore blocked vibration calls
  }
}
